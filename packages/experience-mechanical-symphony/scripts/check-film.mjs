import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { openingCaptions } from "./opening-captions.mjs";
import { fixedCaptions, fixedPose } from "./fixed-camera.mjs";
import { selectedPrint } from "./print-order.mjs";

const [, , folder, report, tracks] = process.argv;
if (!report) throw Error("Use node scripts/check-film.mjs film-folder checks.json [camera-tracks]");
const { openings, fixed, order } = await selectedPrint();
const files = {}, studies = {};
const hashes = new Map();

function probe(file,...fields) {
  return JSON.parse(execFileSync("ffprobe",["-v","error","-of","json",...fields,file],
    { maxBuffer:8*1024*1024,encoding:"utf8" }));
}

// Validate every display timestamp, including pictures encoded out of order.
// Compare packet contents in display order after independently demuxing each
// clip. Container offsets, edit lists and the new AAC boundaries can differ.
function pictures(file,frames,keys) {
  const { packets } = probe(file,"-select_streams","v:0","-show_packets",
    "-show_entries","packet=pts_time,flags,data_hash","-show_data_hash","sha256");
  assert.equal(packets.length,frames);
  packets.sort((a,b)=>Number(a.pts_time)-Number(b.pts_time));
  for (const frame of keys) assert.ok(packets[frame].flags.includes("K"),"Missing keyframe at "+frame);
  return packets.map(({ pts_time,data_hash },index)=>{
    assert.ok(Math.abs(Number(pts_time)-index/60)<.000001,"Bad timestamp in "+file+" at "+index);
    assert.match(data_hash,/^SHA256:[a-f0-9]{64}$/);
    return data_hash.slice(7);
  });
}

function decode(file,frames) {
  const result = spawnSync("ffmpeg",[
    "-hide_banner","-nostdin","-nostats","-xerror","-threads","16","-i",file,
    "-map","0:v:0","-map","0:a:0","-filter_threads","8",
    "-vf","blackdetect=d=0.06:pix_th=0.03:pic_th=0.995,freezedetect=n=-65dB:d=0.55",
    "-af","ebur128=peak=true:framelog=verbose","-progress","pipe:1","-stats_period","600","-f","null","-",
  ],{ stdio:["ignore","pipe","pipe"],encoding:"utf8" });
  // The log channel carries the EBU summary and interval detections. The
  // progress channel counts decoded frames rather than trusting metadata.
  if (result.error) throw result.error;
  assert.equal(result.status,0,result.stderr.slice(-1200));
  assert.equal(Number([...result.stdout.matchAll(/^frame=\s*(\d+)/gm)].at(-1)?.[1]),frames);
  assert.doesNotMatch(result.stderr,/black_start:|freeze_start:/);
  const summary = result.stderr.split("Summary:").at(-1);
  const lufs = Number(/I:\s+([-\d.]+) LUFS/.exec(summary)?.[1]);
  const truePeakDb = Number(/Peak:\s+([-\d.]+) dBFS/.exec(summary)?.[1]);
  const rangeLu = Number(/LRA:\s+([-\d.]+) LU/.exec(summary)?.[1]);
  assert.ok([lufs,truePeakDb,rangeLu].every(Number.isFinite) && truePeakDb<0);
  return { lufs,truePeakDb,rangeLu };
}

async function check(key,name,width,height,seconds,start=0) {
  const file = resolve(folder,name+".mp4");
  const { streams,chapters,format } = probe(file,"-show_chapters","-show_streams","-show_format");
  const video = streams.find(s=>s.codec_type==="video");
  const audio = streams.find(s=>s.codec_type==="audio");
  const frames = seconds*60;
  assert.deepEqual([video.width,video.height,video.codec_name,video.pix_fmt,video.r_frame_rate],
    [width,height,"h264","yuv420p","60/1"]);
  assert.deepEqual([video.color_space,video.color_transfer,video.color_primaries],["bt709","bt709","bt709"]);
  assert.equal(Number(video.nb_frames),frames);
  assert.deepEqual([audio.codec_name,Number(audio.sample_rate),audio.channels],["aac",48000,2]);
  for (const stream of [video,audio]) assert.deepEqual([Number(stream.start_time),Number(stream.duration)],[0,seconds]);
  const master = seconds===order.duration;
  assert.deepEqual(chapters.map(ch=>Number(ch.start_time)),master ? order.chapters.map(ch=>ch.time) : []);
  const packets = pictures(file,frames,master ? order.cues.map(c=>c.start*60) : [0]);
  if (master) hashes.set(key,packets);
  else {
    const hd = hashes.get("1080p");
    for (const [i,digest] of packets.entries()) assert.equal(digest,hd[start*60+i],key+" picture "+i);
  }
  const levels = decode(file,frames);
  const row = { name:name+".mp4",width,height,frames,seconds,bytes:Number(format.size),
    packetDigest:createHash("sha256").update(packets.join(""),"hex").digest("hex"),
    chapters:chapters.map(c=>c.tags.title),...levels };
  if (!master) row.matchedFrames = frames;
  if (openings || fixed) {
    const captions = await readFile(resolve(folder,master ? order.name+"-English.vtt" : name+".vtt"),"utf8");
    assert.equal(captions,fixed ? fixedCaptions(order) : openingCaptions(order,master ? undefined : key));
    row.captions = captions.split(" --> ").length-1;
  }
  files[key] = row;
  console.log(key,frames,"pictures,",levels.lufs,"LUFS,",levels.truePeakDb,"dBTP");
}

await check("4K",order.name+"-4K",3840,2160,order.duration);
await check("1080p",order.name+"-1080p",1920,1080,order.duration);
if (openings || fixed) {
  const { contacts } = await import("../src/sound/events.ts");
  const { melody } = await import("../src/motion.ts");
  for (const [i,{id:piece,time:start}] of order.chapters.entries()) {
    const end = order.chapters[i+1]?.time ?? order.duration;
    if (openings) await check(piece,"openings/"+piece,1920,1080,end-start,start);
    if (!tracks) continue;
    const row = openings ? files[piece] : { start,frames:(end-start)*60 };
    const data = JSON.parse(await readFile(resolve(tracks,piece+".json"),"utf8"));
    assert.deepEqual([data.piece,data.fps,data.track.length],[piece,60,row.frames]);
    let time = 0;
    const hits = [], continuous = [];
    for (const mark of data.track) {
      assert.equal(mark.time,time);
      assert.ok(mark.end>=time && Object.values(mark).every(Number.isFinite));
      contacts(piece,time,mark.end,melody,hit=>hits.push(hit));
      time = mark.end;
    }
    contacts(piece,0,time,melody,hit=>continuous.push(hit));
    const byTime = (a,b)=>a.at-b.at;
    assert.deepEqual(hits.sort(byTime),continuous.sort(byTime));
    const range = key=>{
      const values = data.track.map(mark=>mark[key]);
      return [Math.min(...values),Math.max(...values)];
    };
    Object.assign(row,{ mechanicalSeconds:time,contacts:hits.length,
      lens:range("lens"),focus:range("focus"),bearing:range("bearing") });
    if (fixed) {
      row.tripods = order.cues.filter(c=>c.piece===piece).map(cue=>{
        const frames = data.track.slice((cue.start-start)*60,(cue.end-start)*60);
        const { lens,focus,ev } = frames[0];
        let drift = 0;
        for (const [index,mark] of frames.entries()) {
          const pose = fixedPose(cue,cue.start*60+index,60);
          assert.deepEqual([mark.time,mark.end,mark.speed,mark.explode],[pose.time,pose.end,pose.speed,pose.explode]);
          assert.ok(mark.drift<=1e-10 && mark.lens===lens && Math.abs(mark.focus-focus)<1e-9 && mark.ev===ev);
          drift = Math.max(drift,mark.drift);
        }
        return { shot:cue.shot,start:cue.start,end:cue.end,lens,focus,ev,drift };
      });
      studies[piece] = row;
    }
  }
}
await writeFile(report,JSON.stringify({
  title:order.title,seconds:order.duration,fps:60,channels:2,sampleRate:48000,
  criteria:"Decode all pictures. Reject black intervals from 60 ms at 99.5% coverage, freezes from 550 ms at -65 dB and audio peaks at or above 0 dBTP.",
  hash:"SHA-256 over the concatenated raw SHA-256 packet digests in presentation order.",
  files, ...(fixed ? {studies} : {}),
},null,2)+"\n");

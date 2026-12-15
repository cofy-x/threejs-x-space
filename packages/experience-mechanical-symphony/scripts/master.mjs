import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, open, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { separateOpenings } from "./opening-clips.mjs";
import { selectedPrint } from "./print-order.mjs";
import { fixedCaptions } from "./fixed-camera.mjs";

const { openings, fixed, order } = await selectedPrint();
const { cues, duration, chapters, title, name: prefix } = order;
const [, , input, audio, output] = process.argv;
if (!output) throw Error("Use node scripts/master.mjs png-folder score.wav output-folder");
const fps = 60;
const files = (await readdir(input)).filter(name=>name.endsWith(".png")).sort();
assert.equal(files.length,duration*fps);
const head = Buffer.alloc(24);
const end = Buffer.alloc(12);
for (const [i,name] of files.entries()) {
  assert.equal(name,String(i).padStart(5,"0")+".png");
  const file = await open(resolve(input,name));
  try {
    await file.read(head,0,24,0);
    assert.equal(head.toString("hex",0,8),"89504e470d0a1a0a",name);
    assert.equal(head.readUInt32BE(16),3840,name);
    assert.equal(head.readUInt32BE(20),2160,name);
    await file.read(end,0,12,(await file.stat()).size-12);
    assert.equal(end.toString("hex"),"0000000049454e44ae426082",name);
  } finally { await file.close(); }
}
const wav = await readFile(audio);
assert.equal(wav.toString("ascii",8,12),"WAVE");
assert.equal(wav.readUInt16LE(22),2);
assert.equal(wav.readUInt32LE(24),48000);
assert.equal(wav.readUInt16LE(34),16);
assert.equal(wav.readUInt32LE(40),duration*48000*4);
console.log(files.length,"UHD exposures and",duration,"s of stereo PCM verified");

const metadata = [
  ";FFMETADATA1","title="+title,"artist=Three.js X Space",
  ...chapters.flatMap(({ time,title },i)=>[
    "[CHAPTER]","TIMEBASE=1/1000","START="+time*1000,"END="+(chapters[i+1]?.time ?? duration)*1000,"title="+title,
  ]),"",
].join("\n");
const editions = [
  { title:"4K",width:3840,height:2160,crf:16,threads:16 },
  { title:"1080p",width:1920,height:1080,crf:17,threads:16 },
];
const scale = "flags=lanczos+accurate_rnd:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p";
const filter = "[0:v]split=2[wide][small];[wide]scale=3840:2160:"+scale+"[4K];[small]scale=1920:1080:"+scale+"[1080p]";
const names = editions.map(edition=>resolve(output,prefix+"-"+edition.title+".mp4"));
await mkdir(output,{recursive:true});
execFileSync("ffmpeg",[
  "-hide_banner","-n","-xerror","-loglevel","warning","-stats","-stats_period","10",
  "-thread_queue_size","48","-threads","16","-framerate",String(fps),"-start_number","0","-i",resolve(input,"%05d.png"),
  "-channel_layout","stereo","-i",audio,"-f","ffmetadata","-i","pipe:0","-filter_complex_threads","12","-filter_complex",filter,
  ...editions.flatMap(({ title,crf,threads },i)=>[
    "-map","["+title+"]","-map","1:a:0","-map_metadata","2","-map_chapters","2",
    "-c:v","libx264","-threads:v",String(threads),"-crf",String(crf),"-preset","medium","-g","240",
    "-force_key_frames",cues.map(c=>c.start).join(","),"-pix_fmt","yuv420p","-color_range","tv",
    "-color_primaries","bt709","-colorspace","bt709","-color_trc","bt709",
    "-c:a","aac","-b:a","256k","-movflags","+faststart",names[i],
  ]),
],{ input:metadata,stdio:["pipe","inherit","inherit"] });

for (const [i,file] of names.entries()) {
  const report=JSON.parse(execFileSync("ffprobe",[
    "-v","error","-of","json","-show_format","-show_streams","-show_chapters",file,
  ],{encoding:"utf8"}));
  const video=report.streams.find(track=>track.codec_type==="video");
  const sound=report.streams.find(track=>track.codec_type==="audio");
  assert.equal(video.width,editions[i].width);
  assert.equal(video.height,editions[i].height);
  assert.equal(video.r_frame_rate,"60/1");
  assert.equal(+video.nb_frames,files.length);
  assert.equal(+video.duration,duration);
  assert.equal(+sound.duration,duration);
  assert.equal(+sound.sample_rate,48000);
  assert.equal(sound.channels,2);
  assert.deepEqual(report.chapters.map(ch=>+ch.start_time),chapters.map(ch=>ch.time));
  console.log(file,report.format.size,"bytes",video.nb_frames,"pictures",sound.duration,"s",report.chapters.length,"chapters");
}

if (openings) await separateOpenings(names[1],audio,resolve(output,"openings"),order);
if (fixed) await writeFile(resolve(output,prefix+"-English.vtt"),fixedCaptions(order));

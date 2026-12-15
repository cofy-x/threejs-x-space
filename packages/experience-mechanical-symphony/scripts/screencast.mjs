import assert from "node:assert/strict";
import { mkdir,rename,rm,writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

// Record real presentation timestamps. The hardware cursor is outside
// Chromium's captured surface, so echo only pointer activity in the recording.
export async function recorder(page, folder) {
  await mkdir(folder,{recursive:true});
  await page.addInitScript(()=>{
    const connect = AudioNode.prototype.connect;
    let tap;
    AudioNode.prototype.connect = function(...args) {
      const result = connect.apply(this,args);
      if (args[0]===this.context.destination && !tap) {
        tap = this.context.createMediaStreamDestination();
        connect.call(this,tap);
      }
      return result;
    };
    let recorder, cursor, timer;
    const blocks=[];
    const now = ()=>performance.timeOrigin+performance.now();
    window.startCapture = ()=>{
      if (!tap) throw Error("Enable the real output bus before recording");
      recorder = new MediaRecorder(tap.stream,{mimeType:"audio/webm;codecs=opus",audioBitsPerSecond:256000});
      recorder.ondataavailable = e=>blocks.push(e.data);
      recorder.start();
      const origin = now();
      cursor = document.createElement("i");
      Object.assign(cursor.style,{
        position:"fixed",top:0,left:0,width:"15px",height:"15px",borderRadius:"50%",
        background:"#fff9d6c5",border:"1px solid #0e1113b0",boxShadow:"0 1px 6px #0008",
        zIndex:2147483647,pointerEvents:"none",opacity:0,translate:"-50% -50%",
        transition:"scale .12s ease, opacity .27s ease",
      });
      const move = event=>{
        cursor.style.top = event.clientY+"px";
        cursor.style.left = event.clientX+"px";
        cursor.style.opacity="1";
        cursor.style.scale=event.buttons ? "1.55" : "1";
        cursor.style.background=event.buttons ? "#e7bb6ce0" : "#fff9d6d9";
        clearTimeout(timer);
        timer=setTimeout(()=>{cursor.style.opacity="0";},650);
      };
      document.body.appendChild(cursor);
      for (const type of ["pointermove","pointerdown","pointerup"]) document.addEventListener(type,move);
      return origin;
    };
    window.endCapture = async()=>{
      const end = now();
      await new Promise(done=>{recorder.onstop=done;recorder.stop();});
      const data = new Uint8Array(await new Blob(blocks).arrayBuffer());
      let text="";
      for(let i=0;i<data.byteLength;i+=16384) text+=String.fromCharCode(...data.subarray(i,i+16384));
      return { end, audio:btoa(text) };
    };
  });
  const cdp = await page.context().newCDPSession(page);
  const frames = [], jobs=[];
  let audioStart;
  cdp.on("Page.screencastFrame",({data,metadata,sessionId})=>{
    void cdp.send("Page.screencastFrameAck",{sessionId}).catch(()=>{});
    const name = String(frames.length).padStart(5,"0")+".jpg";
    frames.push({ name, time:metadata.timestamp*1000 });
    jobs.push(writeFile(resolve(folder,name),Buffer.from(data,"base64")));
  });
  return {
    async start() {
      await cdp.send("Page.startScreencast",{format:"jpeg",quality:95,everyNthFrame:1});
      audioStart = await page.evaluate(()=>window.startCapture());
    },
    async finish() {
      const { end,audio }=await page.evaluate(()=>window.endCapture());
      await cdp.send("Page.stopScreencast");
      await Promise.all(jobs);
      assert.ok(frames.length>1);
      const last = frames.at(-1);
      const offset = (audioStart-frames[0].time)/1000;
      const duration = (end-frames[0].time)/1000;
      const records = frames.map(({name,time},i)=>{
        const dt=Math.max(.001,((frames[i+1]?.time ?? end)-time)/1000);
        return "file "+name+"\noption framerate 1000\nduration "+dt.toFixed(6);
      });
      records.push("file "+last.name+"\noption framerate 1000");
      await writeFile(resolve(folder,"video.ffconcat"),"ffconcat version 1.0\n"+records.join("\n")+"\n");
      await writeFile(resolve(folder,"sound.webm"),Buffer.from(audio,"base64"));
      const timing = { offset,duration,count:frames.length,frames };
      await writeFile(resolve(folder,"timing.json"),JSON.stringify(timing,null,2)+"\n");
      assert.ok(Math.abs(offset)<2, "Video and audio clocks differ by "+offset);
      console.log("Captured",frames.length,"updates over",duration.toFixed(2),"s. Audio offset",offset.toFixed(3),"s");
      return timing;
    },
  };
}

export async function encode(folder,timing,destination) {
  const ffmpeg = (...args)=>run("ffmpeg",["-nostdin","-hide_banner","-nostats","-y",...args],{cwd:folder});
  async function measure(file) {
    const { stderr } = await ffmpeg("-i",file,"-vn","-af","ebur128=peak=true:framelog=verbose","-f","null","-");
    const summary = stderr.split("Summary:").at(-1);
    const loudness = Number(summary.match(/I:\s+(-?[.\d]+) LUFS/)?.[1]);
    const peak = Number(summary.match(/Peak:\s+(-?[.\d]+) dBFS/)?.[1]);
    assert.ok(Number.isFinite(loudness) && Number.isFinite(peak),"No measured audio in "+file);
    return { loudness,peak };
  }

  // A single gain preserves the dynamics. AAC can overshoot on short metal
  // strikes. Measure its decoded output and adjust from the original take.
  const raw = await measure("sound.webm");
  let gain = Math.min(-21-raw.loudness,-2-raw.peak,16);
  const sync = timing.offset<0 ? "atrim=start="+(-timing.offset)+",asetpts=PTS-STARTPTS"
    : "adelay="+Math.round(timing.offset*1000)+":all=1";
  const fade = "apad,afade=t=out:st="+(timing.duration-.33)+":d=0.33";
  for (let attempt=0;attempt<4;attempt++) {
    await ffmpeg("-i","sound.webm","-t",String(timing.duration),
      "-af",sync+",volume="+gain+"dB,"+fade,"-c:a","aac","-b:a","224k","sound.m4a");
    const { loudness,peak } = await measure("sound.m4a");
    console.log("AAC",loudness,"LUFS, peak",peak,"dBTP, presentation gain",gain.toFixed(1),"dB");
    if (peak<=-2) break;
    assert.ok(attempt<3,"Encoded audio needs more headroom");
    gain -= 2.5+peak;
  }

  const target = resolve(destination);
  const temporary = target+".partial.mp4";
  try {
    await ffmpeg("-v","error","-f","concat","-safe","0","-i","video.ffconcat",
      "-i","sound.m4a","-t",String(timing.duration),
      "-vf","fps=30,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p","-c:v","libx264",
      "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-threads","10",
      "-crf","15","-preset","medium","-c:a","copy","-movflags","+faststart",temporary);
    await rename(temporary,target);
  } finally { await rm(temporary,{force:true}); }
}

import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { exhibition, file, launch, offline } from "./browser.mjs";
import { recorder, encode } from "./screencast.mjs";
import "./register.mjs";

const { duration, voiceLevel, melody, cues } = await import("../src/motion.ts");
const { contacts } = await import("../src/sound/events.ts");
const output = process.argv[2];
const take = process.argv[3];
const [width,height] = (process.env.OPUS_SIZE ?? "1280x800").split("x").map(Number);
// The two stops of the logarithmic slider give exact tempo ratios.
const tempo = Number(process.env.OPUS_TEMPO ?? 120);
assert.ok([60,120,180].includes(tempo), "Use 60, 120 or 180 bpm for a calibrated pass");
const rate = tempo/120;
const expected = {};
contacts("finale",0,duration,melody,hit=>{
  if (voiceLevel(hit.piece,hit.at)>0) (expected[hit.piece]??=[]).push(hit.at);
});
const browser=await launch();
try {
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  await offline(page,errors);
  const folder=take && resolve(take,"finale");
  const capture=folder ? await recorder(page,folder) : undefined;
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if (e.type()==="error") errors.push(e.text().slice(0,320));});
  await page.addInitScript(()=>{
    // Observe scheduling and presentation without replacing the application
    // clock, seeking, suppressing audio, or overriding any drawing operation.
    let audio;
    const events=[],updates=[],buffering=[];
    let first, start, wasLoading=false;
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(...args) {
      if (args[0]===this.context.destination) audio=this.context;
      return connect.apply(this,args);
    };
    const play=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (first!==undefined) events.push([args[0]-start,this.buffer.duration,this.context.currentTime-start]);
      return play.apply(this,args);
    };
    const sample=()=>{
      const elapsed = (performance.now()-first)/1000;
      const clock = audio.currentTime-start;
      const position = document.querySelector(".op-timeline input").valueAsNumber;
      const loading = document.querySelector(".opus").classList.contains("is-loading");
      if (loading!==wasLoading) {
        buffering.push({loading,elapsed,clock,position});
        wasLoading=loading;
      }
      updates.push([elapsed,clock,position]);
      if (position<120) requestAnimationFrame(sample);
    };
    document.addEventListener("click",event=>{
      if (event.target.closest("button")?.ariaLabel!=="Play") return;
      first=performance.now();
      start=audio.currentTime;
      requestAnimationFrame(sample);
    },true);
    window.readConcert=()=>({events,updates,buffering,sampleRate:audio.sampleRate});
  });
  await page.goto(exhibition+"?piece=finale");
  const button=name=>page.getByRole("button",{name,exact:true}).first();
  await page.waitForSelector(".opus:not(.is-loading)",{timeout:90000});
  await button("Stop and rewind").click();
  const tempoSlider=page.getByRole("slider",{name:"Tempo",exact:true});
  if (tempo!==120) await tempoSlider.press(tempo===60 ? "Home" : "End");
  assert.equal(await tempoSlider.getAttribute("aria-valuetext"),tempo+" bpm");
  await button("Enable sound").click();
  await button("Mute sound").waitFor();
  if (capture) {
    // Settle the rewind, type and lens before recording a fresh play gesture.
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(1300);
    await capture.start();
  }
  await button("Play").click();
  await page.waitForFunction(()=>document.querySelector(".op-wheel button")?.ariaLabel==="Play again" ||
    document.querySelector(".op-failure"),null,{timeout:(duration/rate+110)*1000,polling:250});
  await page.waitForTimeout(300);
  const timing=await capture?.finish();
  const recording=await page.evaluate(()=>{
    const gl=document.querySelector("canvas").getContext("webgl2");
    const assets=window.unpackedModels ?? performance.getEntriesByType("resource").filter(e=>e.name.match(/\.glb($|\?)/)).map(e=>({
      file:e.name.split("/").at(-1), transferred:e.transferSize, duration:e.duration, start:e.startTime,
    }));
    return {...window.readConcert(),assets,active:document.querySelector(".op-timeline input").valueAsNumber,
      lost:gl.isContextLost(), alert:document.querySelector(".op-failure")?.textContent};
  });
  const { events,updates,buffering,assets }=recording;
  const last=updates.at(-1);
  assert.ok(last,"No samples were captured");
  const viewCounts = cues.map(c=>({ piece:c.piece,shot:c.shot,at:c.start, samples:
    updates.filter(u=>u[2]>=c.start && u[2]<c.end).length }));
  const intervals = updates.slice(1).map((row,i)=>(row[0]-updates[i][0])*1000).sort((a,b)=>a-b);
  const percentile = (values,fraction) => +values[Math.floor((values.length-1)*fraction)]?.toFixed(4);
  const analysis = { version:browser.version(),offline:!!file,width,height,tempo,clock:last[1],wallSeconds:last[0],
    medianFrameMs:percentile(intervals,.5),p95FrameMs:percentile(intervals,.95),maxFrameMs:percentile(intervals,1),
    updates:updates.length, buffering, models:assets.length, distinct:new Set(assets.map(a=>a.file)).size, cues:viewCounts, voices:{} };
  const sounds={tourbillon:.063,loom:.38,projector:.057,v12:.46,hummingbird:2.6};
  const pauseAt=at=>{
    let offset=0;
    for (let i=0;i<buffering.length;i+=2) {
      const a=buffering[i], b=buffering[i+1];
      if (a && b && a.clock<at) offset+=Math.min(b.clock,at)-a.clock;
    }
    return offset;
  };
  for (const [piece,len] of Object.entries(sounds)) {
    const target=expected[piece].sort((a,b)=>a-b);
    const onsets=events.filter(([,d])=>Math.abs(d-len)<.0001 || (piece==="loom"&&Math.abs(d-.29)<.0001));
    const ordered=onsets.sort(([a],[b])=>a-b);
    const deviations = ordered.map(([t],i)=>Math.abs(t-.008-pauseAt(t)-target[i]/rate)*1000).sort((a,b)=>a-b);
    const lead = ordered.map(([t,,sent])=>(t-sent)*1000).sort((a,b)=>a-b);
    analysis.voices[piece]={expected:target.length,scheduled:onsets.length,minLeadMs:percentile(lead,0),
      medianErrorMs:percentile(deviations,.5),p95ErrorMs:percentile(deviations,.95),maxErrorMs:percentile(deviations,1)};
  }
  analysis.beds = events.filter(([,length])=>length===4).length;
  console.log({...analysis,cues:viewCounts.filter(v=>!v.samples)},errors);
  if (output) await writeFile(output,JSON.stringify({analysis,errors,recording},null,2)+"\n");
  assert.deepEqual(errors,[]);
  assert.ok(!recording.lost && !recording.alert);
  assert.equal(recording.active,duration);
  assert.equal(analysis.distinct,6);
  assert.equal(viewCounts.filter(v=>!v.samples).length,0);
  assert.equal(analysis.models,6,"A returning instrument downloaded its GLB twice");
  assert.deepEqual(buffering,[],"The clock paused to fetch an instrument");
  assert.equal(analysis.beds,2);
  for (const [voice,notes] of Object.entries(analysis.voices)) {
    assert.equal(notes.scheduled,notes.expected,voice+" missed a note");
    assert.ok(notes.minLeadMs>0,voice+" posted a late strike");
    assert.ok(notes.maxErrorMs<12,voice+" drifted from the score");
  }
  if (timing) await encode(folder,timing,resolve(take,"finale.mp4"));
} finally { await browser.close(); }

import { open, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { selectedPrint } from "./print-order.mjs";
import { launch, root, server } from "./browser.mjs";

// The offline and interactive paths use the same Web Audio voices, contacts
// and master bus. No recorded samples are needed to play the work.
const file = process.argv[2];
if (!file) throw Error("Supply a WAV destination.");
const { openings, fixed, order } = await selectedPrint();
const solo = openings || fixed ? null : process.argv[3] ?? null;
const tracks = [];
if (openings || fixed) {
  const folder = process.argv[3];
  if (!folder) throw Error("Supply the folder with the six camera tracks.");
  for (const [index,{id:piece,time:start}] of order.chapters.entries()) {
    const end = order.chapters[index+1]?.time ?? order.duration;
    const row = JSON.parse(await readFile(resolve(folder,piece+".json"),"utf8"));
    assert.equal(row.piece,piece);
    assert.equal(row.track.length,(end-start)*row.fps,piece);
    let previous = 0;
    for (const mark of row.track) {
      assert.equal(mark.time,previous,piece+" discontinuity");
      assert.ok(mark.end>=mark.time && [mark.end, mark.focus, mark.bearing].every(Number.isFinite));
      previous = mark.end;
    }
    tracks.push(row);
  }
}
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.routeWebSocket(/.*/,()=>{});
  await page.goto(server);
  const source = "/@fs/"+root.replaceAll("\\","/").replace(/^\//,"").replace(/\/$/,"")+"/src/";
  const stats = await page.evaluate(async ({ path, solo, tracks, fixed })=>{
    const { perform } = await import(path+"sound/voices.ts");
    const { melody } = await import(path+"motion.ts");
    const { pieces } = await import(path+"contract.ts");
    if (solo!==null && !pieces.includes(solo)) throw Error("Unknown voice "+solo);
    const buffer = tracks.length ?
      await (await import(path+"../scripts/opening-sound.mjs")).openingSound(tracks,48000,fixed) :
      await perform(melody,pieces.map(piece=>solo===null || piece===solo ? 1 : 0));
    const { length, sampleRate, numberOfChannels } = buffer;
    const samples = new Int16Array(length*numberOfChannels);
    let peak = 0, clipped = 0, rms = 0;
    for (let ch=0; ch<numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i=0; i<length; i++) {
        const value = data[i];
        peak = Math.max(peak,Math.abs(value));
        rms += value*value;
        if (Math.abs(value)>1) clipped++;
        samples[i*numberOfChannels+ch] = Math.round(32767*Math.max(-1,Math.min(1,value)));
      }
    }
    window.pcm = new Uint8Array(samples.buffer);
    rms = Math.sqrt(rms/samples.length);
    return { length, sampleRate, numberOfChannels, peak, rms, clipped, bytes: samples.byteLength };
  },{ path:source,solo,tracks,fixed });
  console.log(stats);
  if (stats.clipped || !Number.isFinite(stats.peak) || !stats.rms) throw Error("Invalid recording");
  const { numberOfChannels: channels, sampleRate, bytes } = stats;
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36+bytes,4);
  header.write("WAVEfmt ",8);
  header.writeUInt32LE(16,16);
  header.writeUInt16LE(1,20);
  header.writeUInt16LE(channels,22);
  header.writeUInt32LE(sampleRate,24);
  header.writeUInt32LE(sampleRate*channels*2,28);
  header.writeUInt16LE(channels*2,32);
  header.writeUInt16LE(16,34);
  header.write("data",36);
  header.writeUInt32LE(bytes,40);
  const handle = await open(file,"w");
  try {
    await handle.writeFile(header);
    for (let start=0;start<bytes;start+=1048576) {
      const data = await page.evaluate(i=>{
        const bytes = window.pcm.subarray(i,i+1048576);
        let text = "";
        for (let j=0;j<bytes.length;j+=32768) text += String.fromCharCode(...bytes.subarray(j,j+32768));
        return btoa(text);
      },start);
      await handle.writeFile(Buffer.from(data,"base64"));
    }
  } finally { await handle.close(); }
} finally { await browser.close(); }

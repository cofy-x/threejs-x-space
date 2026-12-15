import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import "./register.mjs";

const { pieces } = await import("../src/contract.ts");
const { catalog } = await import("../src/catalog.ts");
const { melody, pitches, pitchNames, voiceLevel, cues, duration } = await import("../src/motion.ts");
const { contacts } = await import("../src/sound/events.ts");

export function score() {
  const voices = pieces.map(piece => ({
    piece, name: catalog[piece].title,
    continuous: piece==="turbofan" ? "air" : piece==="projector" ? "motor" : null,
    // The envelope is the composer's fader, measured before room and compression.
    envelope: Array.from({length:duration*20+1},(_,i)=>+voiceLevel(piece,i/20).toFixed(6)),
    strikes: [],
  }));
  contacts("finale",0,duration,melody,hit=>{
    if (!voiceLevel(hit.piece,hit.at)) return;
    const track = voices[pieces.indexOf(hit.piece)];
    const { piece, ...strike } = hit;
    if (piece==="hummingbird") strike.key = pitches[Number(hit.sample.slice(7))];
    track.strikes.push(strike);
  });
  for (const v of voices) v.strikes.sort((a,b)=>a.at-b.at);
  return {
    title:"OPUS — Mechanical Symphony", bpm:120, beatsPerBar:4, duration,
    units:"Seconds from the start of the score", envelopeInterval:.05,
    cylinder:{ secondsPerColumn:.25, pitches, pitchNames, columns:melody },
    cues:cues.map(({start,end,piece,shot})=>({start,end,piece,shot})),
    voices,
  };
}

// Type 0 Standard MIDI File. One mechanical revolution, including rests.
// 240 ticks is an eighth note. Chords have zero delta between contacts.
export function cylinder(pattern=melody) {
  const bytes = [];
  const word = n=>[n>>8,n&255];
  const long = n=>[...word(n>>>16),...word(n&65535)];
  const tag = text=>[...Buffer.from(text,"ascii")];
  function delta(ticks) {
    const data = [ticks&127];
    while ((ticks>>>=7)) data.unshift(128|(ticks&127));
    bytes.push(...data);
  }

  const title = tag("OPUS - Life");
  bytes.push(0,255,3,title.length,...title);
  bytes.push(0,255,81,3,7,161,32); // 500,000 microseconds per beat.
  bytes.push(0,255,88,4,4,2,24,8, 0,255,89,2,2,0); // 4/4 in D major.
  bytes.push(0,192,10); // General MIDI music box.
  let wait = 0;
  for (const mask of pattern) {
    if (!mask) {
      wait += 240;
      continue;
    }
    const chord = pitches.filter((_,i)=>mask & (1<<i));
    for (const key of chord) {
      delta(wait);
      bytes.push(144,key,96);
      wait = 0;
    }
    wait = 180;
    for (const key of chord) {
      delta(wait);
      bytes.push(128,key,0);
      wait = 0;
    }
    wait = 60;
  }
  delta(wait);
  bytes.push(255,47,0);
  return Buffer.from([...tag("MThd"),...long(6),...word(0),...word(1),...word(480),
    ...tag("MTrk"),...long(bytes.length),...bytes]);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2];
  if (!out) throw Error("Choose a folder for the score and MIDI pattern");
  await mkdir(out,{recursive:true});
  const data = score();
  await writeFile(resolve(out,"score.json"),JSON.stringify(data)+"\n");
  await writeFile(resolve(out,"OPUS-Cylinder.mid"),cylinder());
  console.log(data.cues.length,"camera cues",data.voices.map(v=>[v.piece,v.strikes.length]));
}

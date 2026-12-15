import { pieces } from "../src/contract";
import { clamp, melody } from "../src/motion";
import { orchestra } from "../src/sound/voices";

// A linear edit of six distinct rooms. Render each from rest so the previous
// room cannot ring through the next cut or alter its compressor envelope.
const trim = { turbofan:1.65, v12:1.04, tourbillon:3.05, projector:4.1, loom:1.1, hummingbird:.6 };

// At one eighth speed the projector has just three isolated gate strikes a
// second. Raise this room without changing the pitch or adding extra hits.
const fixedTrim = { ...trim, v12:1.09, tourbillon:3.28, projector:9.45 };

export async function openingSound(tracks, sampleRate = 48000, fixed = false) {
  const length = tracks.reduce((total,row)=>total+row.track.length/row.fps,0);
  const output = new AudioBuffer({ length:sampleRate*length, sampleRate, numberOfChannels:2 });
  let offset = 0;
  for (const { piece, fps, track } of tracks) {
    const seconds = track.length/fps;
    const context = new OfflineAudioContext(2,seconds*sampleRate,sampleRate);
    const sound = orchestra(context);
    const level = (fixed ? fixedTrim : trim)[piece];
    sound.gain.gain.value = level;
    sound.gain.gain.setValueAtTime(level,seconds-.34);
    sound.gain.gain.linearRampToValueAtTime(0,seconds);
    // A low background of ventilation under the motionless blade, and the
    // detent of the projector switch at the end of the lever's travel.
    if (!fixed && piece==="turbofan") sound.burst(piece,"breath",0,.09,.56);
    if (!fixed && piece==="projector") sound.burst(piece,"winding",seconds*.088,.24,.88);
    for (const [i,mark] of track.entries()) {
      const at = i/fps;
      const rate = (mark.end-mark.time)*fps;
      const roll = piece==="turbofan" || piece==="projector";
      const volume = roll && rate>0 ? .14+.86*Math.sqrt(clamp(rate)) : 1;
      sound.mix(piece,at,pieces.map(()=>volume),-1,clamp((9-mark.focus)/8),mark.bearing);
      // The ordinary contact generator uses a half-open mechanical interval.
      // Its inverse places each click inside this exposure in wall seconds.
      if (rate>0) sound.schedule(piece,mark.time,mark.end,at,rate,melody);
    }
    const room = await context.startRendering();
    for (let ch=0; ch<2; ch++) output.copyToChannel(room.getChannelData(ch),ch,offset);
    offset+=room.length;
  }
  return output;
}

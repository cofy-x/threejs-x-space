// Offline entry point for capture tools. Kept out of the live viewer.
import { crossed } from "../state/cues";
import { clamp01, machines, type Machine } from "../state/sequence";
import { drive } from "./drive";
import { strike } from "./events";
import { Mixer, Stage } from "./stage";

export interface SoundShot {
  machine: Machine;
  from?: number;
  to?: number;
  lead?: number;
  hold?: number;
  seconds?: number;
}

// Native buses may add samples in a different order on each render, changing
// the last bit of a WAV. A chain of two-input sums fixes the order for capture.
function orderedSum(ctx: OfflineAudioContext): Stage["send"] {
  const tails = new Map<AudioNode, GainNode>();
  return (source, bus) => {
    const tail = tails.get(bus) ?? bus;
    const next = ctx.createGain();
    source.connect(tail);
    next.connect(tail);
    tails.set(bus, next);
  };
}

export async function bounceSound(shots: readonly SoundShot[], volume = 0.65, sampleRate = 48000) {
  let duration = 0;
  const plan = shots.map(({ machine, from = 0, to = 1, lead = 0, hold = 0, seconds }) => {
    const start = duration;
    const realTime = Math.abs(to - from) * machines[machine].seconds;
    const run = seconds ?? realTime;
    if (
      ![from, to, run, lead, hold].every(Number.isFinite) ||
      from < 0 ||
      from > 1 ||
      to < 0 ||
      to > 1 ||
      run < 0 ||
      lead < 0 ||
      hold < 0 ||
      (!run && realTime)
    )
      throw new RangeError("Invalid sound shot");
    duration += lead + run + hold;
    const offset = Math.round(sampleRate * start);
    const frames = Math.round(sampleRate * duration) - offset;
    if (frames < 1) throw new RangeError("Each sound shot must span at least one sample");
    return { machine, from, to, offset, frames, run, lead, speed: realTime ? realTime / run : 1 };
  });
  if (!duration) throw new RangeError("At least one audible shot is required");
  // Bound the Web Audio graph to a single shot, even for a long video.
  // Cuts on absolute sample positions keep fractional frame rates in sync.
  const output = new AudioBuffer({
    length: Math.round(sampleRate * duration),
    sampleRate,
    numberOfChannels: 2,
  });
  for (const { machine, from, to, offset, frames, run, lead, speed } of plan) {
    const ctx = new OfflineAudioContext(2, frames, sampleRate);
    const stage = new Stage(new Mixer(ctx, clamp01(volume)), machine, 0, orderedSum(ctx));
    const steer = drive(stage, 0);
    steer(from, speed, 0);
    if (run > 0) {
      const steps = Math.ceil(run * 60);
      for (let i = 1; i <= steps; i++) {
        steer(from + ((to - from) * i) / steps, speed, lead + (run * i) / steps);
      }
      for (const cue of crossed(machine, from, to)) {
        strike(stage, cue, to < from, speed, lead + (run * (cue[0] - from)) / (to - from));
      }
    }
    const end = frames / sampleRate;
    stage.finish(end - Math.min(0.11, end * 0.25));
    stage.fade(end - Math.min(0.025, end * 0.4));
    const buffer = await ctx.startRendering();
    for (let side = 0; side < 2; side++) output.copyToChannel(buffer.getChannelData(side), side, offset);
  }
  return output;
}

export function waveFile(buffer: AudioBuffer) {
  const size = buffer.length * 4;
  const bytes = new DataView(new ArrayBuffer(44 + size));
  function label(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) bytes.setUint8(offset + i, text.charCodeAt(i));
  }
  label(0, "RIFF");
  bytes.setUint32(4, size + 36, true);
  label(8, "WAVEfmt ");
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 2, true);
  bytes.setUint32(24, buffer.sampleRate, true);
  bytes.setUint32(28, buffer.sampleRate * 4, true);
  bytes.setUint16(32, 4, true);
  bytes.setUint16(34, 16, true);
  label(36, "data");
  bytes.setUint32(40, size, true);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    for (let i = 0; i < buffer.length; i++) {
      const x = Math.max(-1, Math.min(1, data[i] ?? 0));
      bytes.setInt16(44 + 4 * i + 2 * side, Math.round(x * (x < 0 ? 32768 : 32767)), true);
    }
  }
  return new Blob([bytes], { type: "audio/wav" });
}

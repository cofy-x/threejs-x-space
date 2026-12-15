import type { Machine } from "../state/sequence";

export function random(seed: number) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

function ambience(context: BaseAudioContext, type: "hall" | "rain") {
  const rate = context.sampleRate;
  const hall = type === "hall";
  const buffer = context.createBuffer(2, Math.ceil(rate * (hall ? 2.24 : 5.73)), rate);
  const roll = random(hall ? 541 : 311);
  const trebleLoss = Math.exp(-5.3 / rate);
  const bassLoss = Math.exp(-2.9 / rate);
  const loss = Math.exp(-184 / rate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let high = 0,
      low = 0;
    let treble = 0.039 * Math.sqrt(48000 / rate),
      bass = treble;
    let gust = 0;
    for (let i = 0; i < data.length; i++) {
      high += 0.41 * (roll() * 2 - 1 - high);
      low += 0.049 * (high - low);
      if (hall) {
        // High frequencies die out faster along the roof and bay walls.
        const t = i / rate - 0.054;
        if (t > 0) data[i] = (high * treble + low * bass) * Math.min(1, t * 30);
        treble *= trebleLoss;
        bass *= bassLoss;
      } else {
        if (i % 128 === 0) gust = 0.76 + 0.14 * Math.cos((i * 8 * Math.PI) / data.length);
        data[i] = (high - low) * gust;
      }
    }
    if (hall) {
      for (const ms of [23, 41, 53, 68, 89, 124, 158, 193]) {
        const at = Math.floor(((ms + 6 * roll()) * rate) / 1000);
        data[at] = (roll() > 0.5 ? 1 : -1) * 0.36 * Math.exp(-ms / 117);
      }
    } else {
      // A damped sine per drop. The recurrence avoids evaluating sin and exp
      // for almost a million samples during the enable gesture.
      for (let i = 0; i < 278; i++) {
        const at = Math.floor(roll() * data.length);
        const pitch = ((1040 + 2900 * roll()) * 2 * Math.PI) / rate;
        const coefficient = 2 * loss * Math.cos(pitch);
        let previous = 0,
          value = 0.88 * roll() * Math.sin(pitch) * loss;
        for (let j = 1; j < 0.031 * rate; j++) {
          const k = (at + j) % data.length;
          data[k] = (data[k] ?? 0) + value;
          const next = coefficient * value - loss * loss * previous;
          previous = value;
          value = next;
        }
      }
    }
  }
  return buffer;
}

// The buffers are generated once after the audio gesture and reused across takes.
export class Mixer {
  readonly context: BaseAudioContext;
  readonly noise: AudioBuffer;
  readonly rain: AudioBuffer;
  readonly hall: AudioBuffer;
  readonly input: DynamicsCompressorNode;
  readonly volume: GainNode;

  constructor(context: BaseAudioContext, volume: number) {
    this.context = context;
    this.input = context.createDynamicsCompressor();
    this.input.threshold.value = -12;
    this.input.ratio.value = 5;
    this.input.knee.value = 10;
    this.input.attack.value = 0.003;
    this.input.release.value = 0.14;
    this.volume = context.createGain();
    this.volume.gain.value = volume;
    this.input.connect(this.volume).connect(context.destination);
    const roll = random(787);
    this.noise = context.createBuffer(1, Math.ceil(2.77 * context.sampleRate), context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = 2 * roll() - 1;
    this.rain = ambience(context, "rain");
    this.hall = ambience(context, "hall");
  }
}

// Each continuous take owns its room return. Cutting it also kills echoes of
// the previous machine, including events that were already in the audio queue.
export class Stage {
  readonly machine: Machine;
  readonly context: BaseAudioContext;
  readonly mix: Mixer;
  readonly input: GainNode;
  readonly bed: GainNode;
  readonly send: (source: AudioNode, bus: AudioNode) => void;
  private readonly gate: GainNode;
  private readonly start: number;
  private readonly sources = new Set<AudioScheduledSourceNode>();
  private readonly sustained: AudioScheduledSourceNode[] = [];
  private retired = false;

  constructor(mix: Mixer, machine: Machine, start: number, send?: Stage["send"]) {
    this.machine = machine;
    this.start = start;
    this.mix = mix;
    this.context = mix.context;
    this.send =
      send ??
      ((source, bus) => {
        source.connect(bus);
      });
    const ctx = this.context;
    this.input = ctx.createGain();
    this.gate = ctx.createGain();
    this.bed = ctx.createGain();
    this.bed.gain.setValueAtTime(0, start).linearRampToValueAtTime(1, start + 0.08);
    this.send(this.bed, this.input);
    const room = ctx.createConvolver();
    room.normalize = false;
    room.buffer = mix.hall;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    this.input.connect(room).connect(wet).connect(this.gate);
    this.input.connect(this.gate).connect(mix.input);
  }

  track(node: AudioScheduledSourceNode, sustained = false) {
    if (sustained) this.sustained.push(node);
    this.sources.add(node);
    node.onended = () => {
      this.sources.delete(node);
      if (this.retired && !this.sources.size) this.gate.disconnect();
    };
  }

  finish(at: number) {
    // A user can press play within one frame of the end, during the attack.
    if (at < this.start + 0.08) {
      const level = (at - this.start) / 0.08;
      this.bed.gain.cancelScheduledValues(at).setValueAtTime(level, at);
    }
    this.bed.gain.setTargetAtTime(0, at, 0.084);
    this.sustained.forEach((source) => {
      source.stop(at + 0.64);
    });
  }

  fade(at: number) {
    this.gate.gain.setValueAtTime(1, at).linearRampToValueAtTime(0, at + 0.01);
  }

  cut(at: number) {
    this.retired = true;
    if (this.context.state === "running" && this.sources.size) this.fade(at);
    else this.gate.disconnect();
    this.sources.forEach((source) => {
      source.stop(at + 0.01);
    });
  }
}

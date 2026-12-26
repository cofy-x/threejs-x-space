import type { BoatState } from "./boat";
import { bank, frontage } from "./layout";
import type { Walker } from "./walk";

interface Mix {
  volume: number;
  umbrella: boolean;
}
const rainUrl = new URL("./assets/rain.mp3", import.meta.url).href;
const oarUrl = new URL("./assets/oar.mp3", import.meta.url).href;

export async function createMix(ctx: BaseAudioContext) {
  const decode = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Missing canal audio");
    return ctx.decodeAudioData(await response.arrayBuffer());
  };
  const [rain, oar] = await Promise.all([decode(rainUrl), decode(oarUrl)]);
  const master = new GainNode(ctx, { gain: 0 });
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function loop(buffer: AudioBuffer, frequency: number, rate = 1, offset = 0) {
    const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
    const gain = new GainNode(ctx, { gain: 0 });
    source.connect(new BiquadFilterNode(ctx, { frequency, Q: 0.31 })).connect(gain);
    source.start(0, offset);
    return gain;
  }
  function spatial(radius: number) {
    const p = new PannerNode(ctx, { panningModel: "equalpower", refDistance: radius, rolloffFactor: 0.75 });
    p.connect(master);
    return p;
  }
  function echo(input: AudioNode, seconds: number[]) {
    const g = new GainNode(ctx, { gain: 0 });
    for (const delayTime of seconds) {
      input
        .connect(new DelayNode(ctx, { delayTime }))
        .connect(new BiquadFilterNode(ctx, { frequency: 2150 }))
        .connect(g);
    }
    g.connect(master);
    return g.gain;
  }
  const lane = loop(rain, 11100);
  const canopy = loop(rain, 4200, 0.78, 13.2);
  const water = loop(noise, 737, 0.89);
  const hiss = loop(noise, 3900, 0.93, 2.6);
  const wash = loop(noise, 1020, 1.03, 1.1);
  const air = loop(noise, 241, 0.57, 0.33);
  const food = spatial(1.65),
    channel = spatial(2.3),
    stern = spatial(3.3);
  lane.connect(master);
  canopy.connect(master);
  air.connect(master);
  hiss.connect(food);
  water.connect(channel);
  wash.connect(stern);
  const feet = new GainNode(ctx);
  feet.connect(master);
  const wall = echo(feet, [0.032, 0.068]);
  const arch = echo(stern, [0.051, 0.093, 0.148, 0.227]);
  const pivot = new BiquadFilterNode(ctx, { frequency: 8200, Q: 0.26 });
  pivot.connect(stern);
  const drops = spatial(2);
  const door = spatial(1.6);
  const eaves = spatial(1.9);
  const doorEcho = echo(door, [0.039, 0.076]);
  let nextDoor = 4,
    nextDrip = 0.53;
  const kitchenX = frontage(1, 15) - 0.31;
  let previous = 0,
    nextDrop = 0,
    nextClink = 0,
    nextBell = 24,
    lastStroke = -2,
    lastStep = 0;
  const rand = Math.random;
  return (w: Walker, b: BoatState, settings: Mix, t = ctx.currentTime) => {
    const set = (param: AudioParam, v: number, lag = 0.113) => param.setTargetAtTime(v, t, lag);
    const { x, z, yaw, pitch, height, distance } = w;
    const ear = ctx.listener;
    set(ear.positionX, x, 0.036);
    set(ear.positionY, height, 0.036);
    set(ear.positionZ, z, 0.036);
    set(ear.forwardX, -Math.sin(yaw) * Math.cos(pitch), 0.036);
    set(ear.forwardY, Math.sin(pitch), 0.036);
    set(ear.forwardZ, -Math.cos(yaw) * Math.cos(pitch), 0.036);
    function locate(p: PannerNode, a: number, h: number, c: number) {
      set(p.positionX, a);
      set(p.positionY, h);
      set(p.positionZ, c);
    }
    locate(stern, b.blade.x, 0.1, b.blade.z);
    locate(food, kitchenX, 2.13, 15.55);
    const side = x > 0 ? 1 : -1;
    locate(channel, bank(side, z) - 0.48 * side, 0.03, z + 0.52);
    const narrow = Math.min(1, Math.max(0, (x - 8.7) / 4));
    const shelter = narrow
      ? Math.min(1, Math.min(Math.abs(z - 29), Math.abs(z - 32)) * 1.45)
      : Math.max(0, 1.28 - Math.abs(frontage(side, z) - x));
    const tree = Math.max(
      0,
      ...[7.1, 18.76, 24.37, -6.55, -12.1, -21.3].map((v) => 1 - Math.abs(v - z) / 2.97),
    );
    const awning = Math.min(1, shelter + tree * 0.31);
    const hollow = Math.max(0, 1 - Math.abs(b.z) / 6);
    const open = 1 - narrow * 0.91;
    set(master.gain, settings.volume * 1.92, 0.05);
    set(doorEcho, 0.21 * narrow);
    locate(door, 22.42, 2.65, 33.17);
    locate(eaves, narrow ? x - 0.84 : frontage(side, z) - 0.78 * side, 3.78, narrow ? 31.53 : z - 1.26);
    set(lane.gain, 0.29 + 0.09 * narrow - 0.105 * awning, 0.42);
    set(canopy.gain, 0.17 + 0.092 * tree + (settings.umbrella ? 0.18 : 0) - 0.071 * awning, 0.42);
    set(air.gain, 0.077 + 0.02 * Math.sin(0.67 * t));
    set(hiss.gain, Math.max(0, 1 - Math.hypot(x - kitchenX, z - 15) / 9) * 0.055);
    set(water.gain, open * (0.091 + 0.012 * Math.sin(t * 1.62)));
    set(wash.gain, open * (0.088 + 0.195 * b.stroke + 0.063 * hollow));
    set(wall, 0.29 * narrow);
    set(arch, hollow * 0.32);
    set(pivot.frequency, 8000 - 5700 * hollow - 800 * awning);

    function cue(output: AudioNode, f: number, level: number, duration: number, delay = 0, tone = false) {
      const start = t + delay;
      const source = tone
        ? new OscillatorNode(ctx, { frequency: f })
        : new AudioBufferSourceNode(ctx, { buffer: noise, playbackRate: 0.89 + rand() * 0.25 });
      const filter = new BiquadFilterNode(ctx, { frequency: f, type: "lowpass", Q: 0.72 });
      const g = new GainNode(ctx, { gain: 0 });
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(level, start + (tone ? 0.003 : 0.013));
      g.gain.exponentialRampToValueAtTime(0.00001, start + duration);
      source.connect(filter).connect(g).connect(output);
      if (source instanceof AudioBufferSourceNode) source.start(start, rand() * 2.8);
      else source.start(start);
      source.stop(start + duration + 0.01);
    }
    if (distance < lastStep) lastStep = distance;
    const stairs = height > 2.73;
    if (distance - lastStep > (stairs ? 0.45 : 0.654)) {
      const pool = Math.sin(x * 4.8 + z * 3.1) > 0.32;
      cue(feet, (stairs ? 243 : 164) * (1 + rand() * 0.24), 0.35 + rand() * 0.094, 0.24);
      cue(feet, 960 + rand() * 520, 0.049, 0.22 + rand() * 0.09, 0.023);
      cue(feet, pool ? 5810 : 3600, pool ? 0.052 : 0.021, 0.27, 0.046);
      lastStep = distance;
    }
    if (t >= nextDrop) {
      const cover = settings.umbrella;
      locate(drops, x + (rand() - 0.5) * (cover ? 1 : 4), cover ? height + 0.52 : 1.01, z + rand() - 0.5);
      cue(drops, cover ? 830 : 2920, cover ? 0.12 : 0.056, 0.105);
      if (!cover) cue(drops, 1440 + rand() * 1720, 0.012, 0.067, 0.015, true);
      nextDrop = t + 0.058 + rand() * (cover ? 0.17 : 0.52) + 0.15 * awning;
    }
    if (t >= nextDrip) {
      cue(eaves, 3900 + rand() * 2100, 0.058, 0.076);
      cue(eaves, 690 + rand() * 1600, 0.017, 0.094, 0.01, true);
      nextDrip = t + 0.071 + rand() * 0.62;
    }
    if (t >= nextDoor && narrow > 0.61) {
      cue(door, 190, 0.27, 0.62, 0.08);
      cue(door, 152, 0.6, 0.35, 0.72);
      cue(door, 610, 0.24, 0.26, 0.76);
      cue(door, 243, 0.025, 0.51, 0.07, true);
      nextDoor = t + 25 + rand() * 32;
    }
    if (t >= nextClink && Math.hypot(x - kitchenX, z - 15) < 7.6) {
      for (const frequency of [1421, 2173, 3541]) cue(food, frequency, 0.024, 0.32, 0.08 + 0.02 * rand(), true);
      cue(food, 372, 0.43, 0.24);
      nextClink = t + 2.7 + rand() * 5.4;
    }
    if (t >= nextBell) {
      for (const f of [1773, 2498, 3160]) cue(food, f, 0.039, 1.37, rand() * 0.14, true);
      nextBell = t + 61 + rand() * 49;
    }
    if (previous < 0.61 && b.stroke >= 0.61 && t - lastStroke > 0.74 && Math.abs(b.z - z) < 66) {
      const source = new AudioBufferSourceNode(ctx, { buffer: oar, playbackRate: 0.88 + rand() * 0.2 });
      source.connect(new GainNode(ctx, { gain: open * 0.49 })).connect(pivot);
      const offset = rand() < 0.76 ? (rand() < 0.5 ? 0.045 : 1.885) : 3.8 + 1.935 * Math.floor(rand() * 3);
      source.start(t, offset, 1.31);
      // The wash starts below the pivot creak. Short resonances leave the
      // trailing edge of the blade at different times and depths.
      cue(pivot, 928, 0.34 * open, 0.92, 0.086);
      for (let j = 0; j < 11; j++) {
        const frequency = 440 + rand() * 810;
        const start = t + 0.14 + rand() * 0.52;
        const bubble = new OscillatorNode(ctx, { frequency });
        bubble.frequency.setValueAtTime(frequency, start);
        bubble.frequency.exponentialRampToValueAtTime(frequency * 1.3, start + 0.042);
        const amp = new GainNode(ctx, { gain: 0 });
        amp.gain.setValueAtTime(0, start);
        amp.gain.linearRampToValueAtTime(open * (0.002 + rand() * 0.007), start + 0.003);
        amp.gain.exponentialRampToValueAtTime(0.00001, start + 0.068);
        bubble.connect(amp).connect(pivot);
        bubble.start(start);
        bubble.stop(start + 0.076);
      }
      cue(pivot, 3370, 0.081 * open, 0.6, 0.2);
      lastStroke = t;
    }
    previous = b.stroke;
  };
}

export function soundscape() {
  let context: AudioContext | undefined;
  let mix: Awaited<ReturnType<typeof createMix>> | undefined;
  let enabled = false;
  let visible = true;
  return {
    async toggle() {
      if (enabled) {
        await context?.suspend();
        enabled = false;
        return false;
      }
      context ??= new AudioContext();
      await context.resume();
      mix ??= await createMix(context);
      if (!visible) await context.suspend();
      return (enabled = true);
    },
    update(w: Walker, b: BoatState, settings: Mix) {
      if (enabled && visible) mix?.(w, b, settings);
    },
    visible(value: boolean) {
      visible = value;
      if (enabled) void (value ? context?.resume() : context?.suspend());
    },
    dispose() {
      void context?.close();
    },
  };
}

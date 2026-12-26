import type { Walker } from "./walk";
import { voices } from "./voices";
import { wet } from "./ground";

interface Rider {
  x: number;
  z: number;
}
interface Mix {
  volume: number;
}

export async function createMix(ctx: BaseAudioContext) {
  const response = await fetch(new URL("./assets/cicadas.mp3", import.meta.url).href);
  if (!response.ok) throw new Error("Could not load cicadas");
  const cicadas = await ctx.decodeAudioData(await response.arrayBuffer());
  const master = new GainNode(ctx, { gain: 0 });
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const early = new GainNode(ctx, { gain: 0.08 });
  for (const delayTime of [0.042, 0.071, 0.138]) {
    early
      .connect(new DelayNode(ctx, { delayTime }))
      .connect(new BiquadFilterNode(ctx, { frequency: 2250 }))
      .connect(master);
  }

  const sources: { pan: PannerNode; wall: BiquadFilterNode }[] = [];
  function spatial(positionX: number, positionY: number, positionZ: number, refDistance = 1.6) {
    const pan = new PannerNode(ctx, { positionX, positionY, positionZ, refDistance, rolloffFactor: 0.95 });
    const wall = new BiquadFilterNode(ctx, { frequency: 10000, Q: 0.35 });
    pan.connect(wall).connect(master);
    wall.connect(early);
    sources.push({ pan, wall });
    return pan;
  }
  function loop(node: AudioNode, buffer: AudioBuffer, frequency: number, rate = 1, offset = 0) {
    const src = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
    const g = new GainNode(ctx, { gain: 0 });
    src
      .connect(new BiquadFilterNode(ctx, { frequency, Q: 0.4 }))
      .connect(g)
      .connect(node);
    src.start(0, offset);
    return g.gain;
  }
  const trees = [
    [-2.86, -15.8],
    [1, -34],
    [-3.9, -57],
    [4, -72],
    [-2.25, -78],
  ] as const;
  const insects = trees.map(([x, z], i) =>
    loop(spatial(x, 4.86, z, 5), cicadas, 10900, 0.868 + 0.047 * i, 4.13 * i),
  );
  const leaves = trees.map(([x, z], i) =>
    loop(spatial(x, 3.1, z, 4), noise, 2810, 0.86 + 0.058 * i, i * 0.67),
  );
  const traffic = loop(master, noise, 224, 0.76);
  const kitchen = spatial(-9, 1.42, -35, 2.5);
  const back = spatial(3.92, 1.56, -85, 2);
  const wash = loop(kitchen, noise, 6850, 1.2);
  const sizzle = loop(back, noise, 5090, 1.15, 0.24);
  const radio = spatial(-0.22, 1, -82.63);
  const staticLevel = loop(radio, noise, 2511, 0.82);
  const fan = spatial(-1.1, 1, -81.3);
  const motor = new OscillatorNode(ctx, { type: "triangle", frequency: 94 });
  const hum = new GainNode(ctx, { gain: 0 });
  motor.connect(hum).connect(fan);
  motor.start();
  const blades = loop(fan, noise, 857, 0.83);
  const sheet = spatial(-0.82, 1, -54, 2.4);
  const flutter = loop(sheet, noise, 832);
  const rider = spatial(-5, 1, -55, 2.6);
  const casement = spatial(5.84, 4.5, -55.35, 2.9);
  const tires = loop(rider, noise, 1125);
  const parked = spatial(1.96, 1, -8.5);
  const feet = new GainNode(ctx);
  feet.connect(early);
  feet.connect(master);
  const bird = spatial(-2.7, 6.1, -19, 6);
  let last = 0,
    lastRing = 0,
    lastClick = 0,
    event = -1,
    lastWheel = -5;
  let nextBird = 5.7,
    nextChop = 0,
    nextClink = 0,
    nextCall = 1,
    nextTick = 0;
  const random = Math.random;
  return (w: Walker, b: Rider, settings: Mix, gust: number, t = ctx.currentTime, resume = false) => {
    if (resume) {
      event = w.event;
      lastRing = w.bell;
      lastClick = w.switches;
      lastWheel = b.x;
      last = w.distance;
    }
    function set(param: AudioParam, value: number, lag = 0.08) {
      param.setTargetAtTime(value, t, lag);
    }
    function cue(
      at: AudioNode,
      hz: number,
      amp: number,
      duration: number,
      delay = 0,
      tone = false,
      bend = 1,
    ) {
      const start = t + delay;
      const src = tone
        ? new OscillatorNode(ctx, { frequency: hz })
        : new AudioBufferSourceNode(ctx, { buffer: noise });
      const gain = new GainNode(ctx, { gain: 0 });
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
      if (src instanceof OscillatorNode) {
        src.frequency.setValueAtTime(hz, start);
        src.frequency.exponentialRampToValueAtTime(hz * bend, start + duration);
        src.connect(gain);
        src.start(start);
      } else {
        src.connect(new BiquadFilterNode(ctx, { frequency: hz, type: "bandpass", Q: 1.24 })).connect(gain);
        src.start(start, random() * 2);
      }
      gain.connect(at);
      src.stop(start + duration + 0.01);
    }
    function ring(at: AudioNode) {
      for (const gap of [0, 0.155]) {
        cue(at, 1380, 0.25, 0.094, gap);
        for (const [f, a] of [
          [1583, 0.061],
          [1974, 0.056],
          [3018, 0.04],
          [4416, 0.026],
        ] as const)
          cue(at, f, a, 0.88, gap, true, 0.998);
      }
    }
    const { eyeX: x, eyeZ: z, yaw, pitch, height, distance } = w;
    set(master.gain, settings.volume, 0.052);
    const ear = ctx.listener;
    set(ear.positionX, x);
    set(ear.positionY, height);
    set(ear.positionZ, z);
    set(ear.forwardX, -Math.sin(yaw) * Math.cos(pitch));
    set(ear.forwardY, Math.sin(pitch));
    set(ear.forwardZ, -Math.cos(yaw) * Math.cos(pitch));
    const tunnel = z > -5 && z < 1;
    const side = x < -5.8 && z < -28.4 && z > -42.1;
    set(early.gain, tunnel ? 0.24 : side ? 0.157 : 0.054);
    set(rider.positionX, b.x);
    set(rider.positionZ, b.z);
    for (const { pan, wall } of sources) {
      const split = pan.positionX.value < -6 !== side;
      set(wall.frequency, split && z < -29 && z > -42 ? 1250 : tunnel ? 2980 : 11900);
    }
    set(traffic, 0.098);
    insects.forEach((a, i) => set(a, 0.68 + 0.17 * Math.sin(t * 0.63 + i * 1.87)));
    leaves.forEach((a, i) => set(a, 0.016 + 0.038 * gust + 0.005 * Math.sin(0.908 * t - i)));
    set(wash, 0.047 + 0.021 * Math.sin(t * 1.3));
    set(sizzle, 0.066);
    set(staticLevel, w.radio ? 0.034 : 0);
    set(hum.gain, w.fan * 0.021, 0.39);
    set(motor.frequency, 67 + w.fan * 26, 0.4);
    set(blades, w.fan * (0.088 + 0.021 * Math.sin(1.22 * t)));
    set(flutter, 0.025 + 0.32 * gust);
    if (w.bell !== lastRing && w.bell > 0) ring(parked);
    if (w.switches !== lastClick && w.switches > 0) cue(feet, 1730, 0.14, 0.128);
    lastRing = w.bell;
    lastClick = w.switches;
    if (distance - last > 0.684) {
      const water = wet(x, z);
      cue(feet, 143 + random() * 26, 0.52, 0.171);
      cue(feet, water ? 2612 : 882, 0.071, 0.142, 0.047);
      if (water) cue(feet, 4220, 0.043, 0.13, 0.082);
      last = distance;
    }
    if (last > distance) last = distance;
    if (t > nextChop) {
      for (let i = 0; i < 4; i++) {
        cue(kitchen, 361 + random() * 84, 0.43, 0.149, i * 0.213);
        cue(kitchen, 1661, 0.121, 0.092, i * 0.213);
      }
      nextChop = t + 1.67 + random() * 4.16;
    }
    if (t > nextClink) {
      for (const node of [kitchen, back]) {
        const delay = node === back ? 0.8 : 0;
        cue(node, 2561, 0.21, 0.253, delay);
        for (const freq of [1323, 2101, 3511]) cue(node, freq, 0.022, 0.451, 0.05 + delay, true);
      }
      nextClink = t + 3.9 + random() * 4;
    }
    if (t > nextBird) {
      cue(bird, 2300, 0.023, 0.264, 0, true, 1.21);
      cue(bird, 2850, 0.023, 0.24, 0.158, true, 0.81);
      nextBird = t + 12 + random() * 9;
    }
    if (t > nextCall && w.radio) {
      // A little detuned AM carrier and the changing narrow-band envelope of a talk station.
      for (let i = 0; i < 7; i++) {
        const hz = 105 + random() * 39;
        for (let j = 2; j < 9; j++) cue(radio, hz * j, 0.007 / j, 0.207, i * 0.15, true, 1.13);
        cue(radio, 680 + random() * 800, 0.036, 0.21, i * 0.15);
      }
      nextCall = t + 1.34 + random() * 2.12;
    }
    const e = w.event;
    const crossing = (a: number) => event < a && e >= a;
    if (crossing(5)) ring(rider);
    if (crossing(12.62)) cue(casement, 594, 0.53, 0.83);
    if (crossing(13.03)) cue(casement, 231, 0.6, 0.233);
    if (crossing(17.07)) {
      cue(rider, 236, 0.81, 0.37);
      cue(rider, 1109, 0.059, 0.219, 0.041, true);
    }
    if (crossing(21.7)) cue(casement, 204, 0.74, 0.71);
    const rolling = e > 4 && e < 16.11;
    set(tires, rolling ? 0.16 : 0);
    if (rolling && t > nextTick) {
      cue(rider, 3535, 0.062, 0.054);
      nextTick = t + 0.07 + random() * 0.044;
    }
    if (e > 3 && e < 22.4 && Math.abs(lastWheel - b.x) > 0.597) {
      cue(rider, 225, 0.51, 0.26);
      lastWheel = b.x;
    }
    event = e;
  };
}

export function soundscape() {
  let context: AudioContext | undefined;
  let mix: Awaited<ReturnType<typeof createMix>> | undefined;
  const speech = voices();
  let enabled = false;
  let visible = true;
  let resume = false;
  return {
    async toggle() {
      if (enabled) {
        speech.stop();
        await context?.suspend();
        enabled = false;
        return false;
      }
      speech.available();
      context ??= new AudioContext();
      await context.resume();
      mix ??= await createMix(context);
      if (!visible) await context.suspend();
      resume = true;
      return (enabled = true);
    },
    update(w: Walker, b: Rider, settings: Mix, gust: number) {
      speech.update(w, settings.volume, enabled && visible);
      if (enabled && visible) {
        mix?.(w, b, settings, gust, context?.currentTime, resume);
        resume = false;
      }
    },
    visible(value: boolean) {
      if (!value) speech.stop();
      visible = value;
      if (enabled) void (value ? context?.resume() : context?.suspend());
    },
    dispose() {
      speech.stop();
      void context?.close();
    },
  };
}

import { rng } from "./surfaces";
import { elevation, type Walker } from "./walk";

interface Rider {
  x: number;
  z: number;
}
const clips = [
  new URL("./assets/foley.mp3", import.meta.url).href,
  new URL("./assets/gate.mp3", import.meta.url).href,
  new URL("./assets/cat.mp3", import.meta.url).href,
];

export async function createMix(ctx: BaseAudioContext) {
  const random = rng(416);
  const buffers = await Promise.all(
    clips.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw Error("Missing winter recording");
      return ctx.decodeAudioData(await response.arrayBuffer());
    }),
  );
  const master = new GainNode(ctx, { gain: 0 });
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
  const reflections = new GainNode(ctx, { gain: 0.08 });
  for (const delayTime of [0.032, 0.073, 0.157])
    reflections
      .connect(new DelayNode(ctx, { delayTime }))
      .connect(new BiquadFilterNode(ctx, { frequency: 2150 }))
      .connect(master);
  const sources: { pan: PannerNode; wall: BiquadFilterNode; room: boolean; gain: GainNode }[] = [];
  function spatial(positionX: number, positionY: number, positionZ: number, refDistance = 1.28) {
    const pan = new PannerNode(ctx, { positionX, positionY, positionZ, refDistance, rolloffFactor: 1 });
    const wall = new BiquadFilterNode(ctx, { frequency: 10000, Q: 0.3 });
    const gain = new GainNode(ctx);
    pan.connect(wall).connect(gain).connect(master);
    gain.connect(reflections);
    sources.push({ pan, wall, gain, room: positionZ < -98 });
    return pan;
  }
  function loop(node: AudioNode, frequency: number, rate = 1) {
    const src = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true, playbackRate: rate });
    const g = new GainNode(ctx, { gain: 0 });
    src
      .connect(new BiquadFilterNode(ctx, { frequency, Q: 0.35 }))
      .connect(g)
      .connect(node);
    src.start(0, random() * 3);
    return g.gain;
  }
  const outside = loop(master, 420),
    wire = loop(master, 1355, 0.76);
  const shop = spatial(-1.65, 0.94, -63),
    stove = spatial(15.56, 0.74, -102.6);
  const boil = loop(stove, 3112),
    fire = loop(shop, 1882, 0.86);
  const gate = spatial(24, 1.32, -84),
    entrance = spatial(20, 1.52, -98);
  const bike = spatial(-0.8, 0.48, -25),
    tire = loop(bike, 1700),
    cat = spatial(20, 0.3, -93);
  const kitchen = spatial(18.1, 1.2, -101.3),
    radio = spatial(23.8, 1.16, -102.9);
  const hum = loop(radio, 2110),
    tv = spatial(20.1, 1.25, -103),
    clock = spatial(19.5, 2.2, -103.1);
  const foot = new StereoPannerNode(ctx);
  foot.connect(master);
  foot.connect(reflections);
  let step = 0,
    nextBird = 6,
    nextClink = 3,
    nextTV = 0,
    prev = -1,
    ring = false,
    meow = false,
    pet = 0;
  let lastGate = false,
    lastDoor = false,
    lastLift = false;
  return (w: Walker, b: Rider, volume: number, t = ctx.currentTime) => {
    function set(param: AudioParam, v: number, lag = 0.066) {
      param.setTargetAtTime(v, t, lag);
    }
    function play(index: number, at: AudioNode, gain: number, start: number, len: number, rate: number) {
      const src = new AudioBufferSourceNode(ctx, { buffer: buffers[index], playbackRate: rate });
      src.connect(new GainNode(ctx, { gain })).connect(at);
      src.start(t, start, len);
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
    function ringBell(at: AudioNode) {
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
    if (w.time < prev) {
      step = pet = 0;
      ring = meow = lastGate = lastDoor = lastLift = false;
      nextClink = 3;
      nextBird = 6;
      nextTV = 0;
    }
    const { time, x, z, yaw, pitch, height } = w;
    const listener = ctx.listener;
    set(master.gain, volume);
    set(listener.positionX, x);
    set(listener.positionY, height);
    set(listener.positionZ, z);
    set(listener.forwardX, Math.sin(yaw) * Math.cos(pitch));
    set(listener.forwardY, Math.sin(pitch));
    set(listener.forwardZ, -Math.cos(yaw) * Math.cos(pitch));
    set(reflections.gain, w.inside ? 0.12 : z < -84 ? 0.075 : 0.045);
    const open = w.door * (0.23 + 0.77 * w.curtain);
    const street = w.inside ? 0.065 + 0.21 * open : z < -84 ? 0.32 + 0.09 * w.gate : x > 4 ? 0.55 : 1;
    set(outside, (0.162 + 0.031 * Math.sin(0.85 * time)) * street);
    set(wire, (0.014 + 0.007 * Math.cos(0.71 * time)) * street);
    for (const { wall, room, gain } of sources) {
      const split = room !== w.inside;
      set(wall.frequency, split ? 610 + 8030 * open : 11900);
      set(gain.gain, split ? 0.23 + 0.77 * open : 1);
    }
    set(boil, 0.079 + 0.013 * Math.sin(time * 4));
    set(fire, 0.078);
    set(hum, w.radio ? 0.036 : 0);
    set(bike.positionX, b.x);
    set(bike.positionZ, b.z);
    set(cat.positionX, w.catX);
    set(cat.positionZ, w.catZ);
    set(tire, b.z < 6 ? 0.089 : 0);
    if (b.z < -24) ring = false;
    if (!ring && z - b.z < 4.46 && z - b.z > 0) {
      ring = true;
      ringBell(bike);
    }
    if (w.steps !== step) {
      step = w.steps;
      set(foot.pan, step % 2 ? 0.21 : -0.21, 0.01);
      const stone = elevation(x, z) > 0.05;
      const wet = Math.abs(x) > 1.15 && x < 2.2 && Math.abs((z % 12) + 4) < 1.3;
      const soft = !stone && !wet;
      const k = random();
      cue(foot, (w.inside ? 115 : stone ? 185 : soft ? 143 : 261) + k * 28, 0.46, 0.205);
      if (soft) {
        const compressed = Math.abs(x) < 0.51 || w.packed;
        const i = step % 4;
        play(0, foot, compressed ? 0.65 : 1.1, [0.36, 1.33, 2.48, 4.41][i] ?? 0.36, 0.54, 0.79 + k * 0.28);
        for (let j = 0; j < 4; j++)
          cue(foot, (compressed ? 1420 : 2340) * (0.65 + random()), 0.072, 0.128, 0.02 + j * 0.021);
      } else cue(foot, w.inside ? 664 : wet ? 2710 : 1522, 0.126, wet ? 0.19 : 0.12, 0.029);
    }
    if (w.openGate !== lastGate || w.openDoor !== lastDoor) {
      const heavy = w.openGate !== lastGate,
        pan = heavy ? gate : entrance;
      const opening = heavy ? w.openGate : w.openDoor;
      play(1, pan, heavy ? 3 : 1.41, 0.16, 2.25, heavy ? 0.87 : 1.31);
      cue(pan, 146, 0.6, 0.36, opening ? 0.017 : 0.67);
      cue(pan, 288, 0.036, 0.84, 0.21, true, opening ? 0.57 : 1.26);
      if (heavy) for (const hz of [1871, 2780, 3210]) cue(pan, hz, 0.023, 0.41, 0.09, true);
    }
    if (w.lift !== lastLift) cue(entrance, 896, 0.34, 0.78);
    lastGate = w.openGate;
    lastDoor = w.openDoor;
    lastLift = w.lift;
    if (!meow && Math.hypot(w.catX - x, w.catZ - z) < 1.58) {
      meow = true;
      play(2, cat, 1.04, 0.21, 1.1, 1);
    }
    if (w.pet !== pet) {
      pet = w.pet;
      for (let i = 0; i < 29; i++) cue(cat, 98, 0.15, 0.094, i * 0.045);
    }
    if (time > nextBird) {
      cue(shop, 2490, 0.028, 0.36, 0, true, 1.19);
      cue(shop, 2950, 0.024, 0.28, 0.21, true, 0.81);
      nextBird = time + 14 + random() * 13;
    }
    if (Math.floor(time) > Math.floor(prev)) cue(clock, Math.floor(time) % 2 ? 2530 : 1630, 0.077, 0.089);
    if (time > nextClink) {
      for (const hz of [1560, 2408, 4173]) cue(kitchen, hz, 0.021, 0.41, random() * 0.032, true);
      cue(kitchen, 1160, 0.18, 0.161, 0.27);
      nextClink = time + 2.8 + 4 * random();
    }
    if (time > nextTV) {
      for (let j = 0; j < 8; j++) {
        const freq = 122 + random() * 52;
        for (let i = 2; i < 6; i++)
          cue(w.radio ? radio : tv, freq * i, 0.016 / i, 0.25, j * 0.148, true, 1.09);
        cue(w.radio ? radio : tv, 1140 + random() * 520, 0.027, 0.21, j * 0.148);
      }
      nextTV = time + 1.5 + random() * 1.76;
    }
    prev = time;
  };
}

// Keep speech local to the device, as in the Shanghai lane. Do not submit
// dialogue or request a remote voice when no offline Mandarin voice exists.
export function soundscape() {
  let ctx: AudioContext | undefined, mix: Awaited<ReturnType<typeof createMix>> | undefined;
  let visible = true,
    active = false,
    speaking = false,
    greeted = false,
    called = false,
    last = -50,
    previous: Walker | undefined;
  const synth = window.speechSynthesis;
  function quiet() {
    if (speaking) synth?.cancel();
    speaking = false;
  }
  function speak(text: string, pitch: number, volume: number, role: number) {
    if (!synth || volume <= 0) return;
    const choices = synth.getVoices().filter((v) => v.localService && /^(zh-CN|zh_CN|cmn)/i.test(v.lang));
    const voice = choices[role % choices.length];
    if (!voice) return;
    quiet();
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.pitch = pitch;
    line.volume = Math.min(1, volume);
    line.rate = 0.93;
    line.onend = line.onerror = () => {
      speaking = false;
    };
    speaking = true;
    synth.speak(line);
  }
  return {
    async toggle() {
      if (active) {
        quiet();
        await ctx?.suspend();
        return (active = false);
      }
      synth?.getVoices();
      ctx ??= new AudioContext();
      await ctx.resume();
      mix ??= await createMix(ctx);
      if (!visible) await ctx.suspend();
      return (active = true);
    },
    update(w: Walker, b: Rider, volume: number) {
      if (w !== previous) {
        previous = w;
        quiet();
        called = greeted = false;
        last = -50;
      }
      if (!visible || !active) return;
      mix?.(w, b, volume);
      if (!volume) quiet();
      if (w.greeting >= 1.59 && w.greeting < 4.68 && !greeted) {
        greeted = true;
        speak(
          "回来啦？快进屋，饺子刚出锅儿！",
          0.94,
          (volume * 3.44) / Math.max(1, Math.hypot(w.x - 20, w.z + 98)),
          0,
        );
      }
      if (Math.hypot(w.x + 1.65, w.z + 63) < 8 && !called) {
        called = true;
        speak("烤白薯喽，热乎的！", 0.78, volume * 0.34, 1);
      }
      if (w.radio && w.inside && w.time - last > 29) {
        last = w.time;
        speak("北京地区，今天夜间阴有小雪，明天白天转晴。", 0.98, volume * 0.17, 2);
      }
    },
    visible(v: boolean) {
      visible = v;
      if (!v) quiet();
      if (active) void (v ? ctx?.resume() : ctx?.suspend());
    },
    dispose() {
      quiet();
      void ctx?.close();
    },
  };
}

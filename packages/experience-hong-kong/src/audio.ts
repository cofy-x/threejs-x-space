import type { Walker } from "./walk";
import { smooth } from "./walk";

const rainUrl = new URL("./assets/shower.mp3", import.meta.url).href;
interface Options {
  volume: number;
  radio: boolean;
  umbrella: boolean;
}
type Car = { x: number; s: number; speed: number } | undefined;

function voices() {
  const synth = window.speechSynthesis;
  let busy = false,
    radio = false;
  function stop() {
    if (busy) synth?.cancel();
    busy = false;
  }
  function say(text: string, volume: number, role: "cafe" | "radio" | "driver") {
    if (!synth || synth.speaking || volume === 0) return;
    const available = synth.getVoices().filter((v) => v.localService && /^(yue|zh[-_]HK)/i.test(v.lang));
    const voice = available[role === "driver" ? 0 : available.length - 1];
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice.lang;
    u.voice = voice;
    u.volume = volume;
    u.pitch = role === "driver" ? 0.86 : 1;
    u.rate = role === "radio" ? 0.93 : 1;
    busy = true;
    radio = role === "radio";
    u.onend = u.onerror = () => {
      busy = false;
    };
    synth.speak(u);
  }
  return {
    say,
    stop,
    check: (on: boolean) => {
      if (radio && !on) stop();
    },
  };
}

// OfflineAudioContext uses the same graph and cues for review renders.
export async function mixStreet(ctx: BaseAudioContext) {
  const rain = await ctx.decodeAudioData(await (await fetch(rainUrl)).arrayBuffer());
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const values = noise.getChannelData(0);
  for (let i = 0; i < values.length; i++) values[i] = Math.random() * 2 - 1;
  const master = new GainNode(ctx, { gain: 0 });
  const limiter = new DynamicsCompressorNode(ctx, {
    threshold: -9,
    knee: 8,
    ratio: 5,
    attack: 0.004,
    release: 0.14,
  });
  master.connect(limiter).connect(ctx.destination);
  const outside = new GainNode(ctx);
  const glass = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 15700, Q: 0.44 });
  outside.connect(glass).connect(master);
  const echo = new GainNode(ctx, { gain: 0.12 });
  for (const time of [0.046, 0.088]) {
    outside.connect(new DelayNode(ctx, { delayTime: time })).connect(echo);
  }
  echo.connect(glass);
  const drops = new AudioBufferSourceNode(ctx, { buffer: rain, loop: true });
  const weather = new GainNode(ctx, { gain: 0 });
  drops.connect(weather).connect(outside);
  drops.start();
  const speech = ctx instanceof AudioContext ? voices() : null;
  function loop(frequency: number, bus: AudioNode, osc = false) {
    const gain = new GainNode(ctx, { gain: 0 });
    const pan = new StereoPannerNode(ctx);
    const filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency, Q: 0.56 });
    const node = osc
      ? new OscillatorNode(ctx, { type: "triangle", frequency })
      : new AudioBufferSourceNode(ctx, {
          buffer: noise,
          loop: true,
          playbackRate: 0.77 + 0.3 * Math.random(),
        });
    node.connect(filter).connect(gain).connect(pan).connect(bus);
    node.start();
    return {
      gain: gain.gain,
      pan: pan.pan,
      pitch: node instanceof OscillatorNode ? node.frequency : filter.frequency,
    };
  }
  const traffic = loop(440, outside),
    tire = loop(4400, outside),
    fan = loop(88, outside, true);
  const motor = loop(84, master, true),
    road = loop(320, master),
    ac = loop(1080, master);
  const rail = loop(1700, outside),
    water = loop(1900, outside);
  let time = 0;
  function cue(bus: AudioNode, hz: number, gain: number, len: number, pan: number, delay = 0, tone = false) {
    const start = time + delay;
    const vol = new GainNode(ctx, { gain: 0 });
    vol.gain.setValueAtTime(0, start);
    vol.gain.linearRampToValueAtTime(gain, start + 0.009);
    vol.gain.exponentialRampToValueAtTime(0.00001, start + len);
    const node = tone
      ? new OscillatorNode(ctx, { frequency: hz })
      : new AudioBufferSourceNode(ctx, {
          buffer: noise,
          loop: true,
          playbackRate: 0.9 + 0.19 * Math.random(),
        });
    const filter = new BiquadFilterNode(ctx, { frequency: hz, type: tone ? "allpass" : "bandpass", Q: 0.68 });
    node.connect(filter).connect(vol).connect(new StereoPannerNode(ctx, { pan })).connect(bus);
    node.start(start);
    node.stop(start + len + 0.02);
  }
  let last = 0,
    door = 0,
    signal = -100,
    foot = 0,
    sweep = 0,
    nextDrop = 0,
    nextDish = 0,
    nextHorn = 8,
    lastCall = -40;
  let driver = false,
    arrived = false;
  function update(w: Walker, opt: Options, car: Car, now = ctx.currentTime) {
    time = now;
    const ease = (p: AudioParam, target: number, rate = 0.13) => p.setTargetAtTime(target, time, rate);
    if (last > w.time) {
      nextHorn = time + 8;
      nextDish = 0;
      driver = arrived = false;
      lastCall = -40;
      signal = -100;
      door = 0;
      speech?.stop();
    }
    last = w.time;
    const dx = w.cabX - w.x,
      ds = w.cabS - w.s;
    const cab = w.approach < 0 ? 0 : 1 / (1 + 0.09 * (dx * dx + ds * ds));
    const pan = (x: number, s: number) =>
      Math.max(
        -1,
        Math.min(
          1,
          ((x - w.x) * Math.cos(w.yaw) + (s - w.s) * Math.sin(w.yaw)) /
            Math.max(1, Math.hypot(x - w.x, s - w.s)),
        ),
      );
    const sealed = w.inside && w.door < 0.075;
    const lane = smooth(-6.6, -12.4, w.x);
    const quay = smooth(351, 412, w.s);
    const shop = Math.exp(-Math.hypot(w.x + 7.6, w.s - 1) * 0.29);
    const pass = car ? 1 / (1 + 0.032 * ((car.s - w.s) ** 2 + (car.x - w.x) ** 2)) : 0;
    const tram = w.signal >= 0 ? Math.exp(-(((w.signal - 5.2) / 3.1) ** 2)) : 0;
    const ding = pan((w.signal - 5.2) * 4.4, 370);
    ease(master.gain, opt.volume, 0.043);
    ease(weather.gain, (w.covered ? 2.1 : 4.8) * (1 - 0.31 * lane) * (1 + 0.064 * Math.sin(w.time * 1.17)));
    ease(glass.frequency, sealed ? 820 : 15800, 0.026);
    ease(outside.gain, sealed ? 0.41 : 1, 0.026);
    ease(echo.gain, (0.13 + 0.27 * lane) * (1 - quay));
    ease(traffic.gain, 0.12 + 0.034 * Math.sin(w.time * 0.36));
    ease(tire.gain, (0.31 * pass * (car?.speed ?? 0)) / 7);
    ease(tire.pan, car ? pan(car.x, car.s) : 0);
    ease(fan.gain, 0.017 * shop + 0.007 * lane);
    ease(fan.pan, pan(-8, 1));
    ease(motor.gain, 0.033 * cab);
    ease(motor.pan, pan(w.cabX, w.cabS) * 0.63);
    ease(motor.pitch, 42 + 4.2 * w.speed + Math.sin(w.time * 3));
    ease(road.gain, cab * (0.035 + 0.019 * w.speed));
    ease(ac.gain, w.inside ? 0.05 : 0);
    ease(rail.gain, 0.245 * tram);
    ease(rail.pan, ding);
    ease(water.gain, quay * (0.113 + 0.045 * Math.sin(time * 1.41)));
    if (w.time >= nextDrop) {
      const roof = w.covered || sealed;
      const near = sealed || (opt.umbrella && !w.inside);
      cue(
        near ? master : outside,
        (roof ? 790 : 2100) * (0.54 + Math.random()),
        (roof ? 0.065 : 0.039) * (near ? 1 : 0.48),
        0.05 + Math.random() * 0.066,
        Math.random() * 2 - 1,
      );
      nextDrop = w.time + 0.03 + Math.random() * 0.076;
    }
    if (w.distance > foot + 0.768) {
      cue(outside, 149, 0.39, 0.28, 0);
      cue(outside, 1980, 0.097, 0.17, 0.08, 0.036);
      foot = w.distance;
    } else if (w.distance < foot) foot = 0;
    if (w.time > nextDish && shop > 0.08) {
      for (const hz of [1142, 1669, 3810])
        cue(outside, hz, 0.033 * shop, 0.24, pan(-8, 1), Math.random() * 0.1, true);
      cue(outside, 5700, 0.116 * shop, 0.46, pan(-8, 1), 0.13);
      nextDish = w.time + 2 + Math.random() * 5;
    }
    if (time > nextHorn) {
      for (const hz of quay > 0.3 ? [104, 156] : [384, 488])
        cue(outside, hz, 0.023, quay > 0.3 ? 2 : 0.48, -0.53, 0, true);
      nextHorn = time + 16 + Math.random() * 19;
    }
    const blade = Math.floor(w.phase / Math.PI);
    if (cab > 0.19 && blade !== sweep) {
      cue(master, 510, 0.137 * cab, 0.42, blade % 2 ? -0.21 : 0.21);
      cue(master, 1330, 0.042 * cab, 0.51, 0, 0.033);
    }
    sweep = blade;
    if (door >= 0.075 && w.door < 0.075) {
      cue(master, 94, 0.93, 0.52, -0.5);
      cue(master, 339, 0.52, 0.26, -0.62, 0.021);
      cue(master, 2410, 0.18, 0.115, -0.56, 0.047);
    } else if (door < 0.075 && w.door >= 0.075) {
      cue(master, 1580, 0.17, 0.13, -0.7);
      cue(master, 318, 0.23, 0.34, -0.7, 0.09);
    }
    door = w.door;
    for (const at of [1.5, 2.04])
      if (signal < at && w.signal >= at) {
        for (const [hz, a] of [
          [968, 0.138],
          [1949, 0.069],
          [2611, 0.048],
          [3392, 0.036],
        ] as const) {
          cue(outside, hz, a, 1.9, ding, 0, true);
          // The narrow resonance of the bell carries through the side window.
          if (sealed) cue(master, hz, a * 0.23, 1.65, ding, 0.006, true);
        }
      }
    signal = w.signal;
    speech?.check(opt.radio && opt.volume > 0);
    if (w.mode === "ride" && !driver) {
      speech?.say("去碼頭，係咪呀？", 0.47 * opt.volume, "driver");
      driver = true;
    } else if (w.mode === "park" && !arrived) {
      speech?.say("到喇，落車小心呀。", 0.48 * opt.volume, "driver");
      arrived = true;
    } else if (w.mode === "ride" && opt.radio && w.elapsed > 4 && w.elapsed < 31 && w.time - lastCall > 17) {
      speech?.say(
        w.elapsed < 15
          ? "而家係夜晚十一點半。今晚港島同九龍，仍然有大雨。"
          : "路面濕滑，各位夜歸嘅朋友，記得小心揸車。",
        0.15 * opt.volume,
        "radio",
      );
      lastCall = w.time;
    } else if (shop > 0.36 && w.time - lastCall > 30) {
      speech?.say("唔該，一杯熱奶茶。", 0.29 * opt.volume, "cafe");
      lastCall = w.time;
    }
  }
  return { update, quiet: () => speech?.stop() };
}

export function soundscape() {
  let ctx: AudioContext | undefined;
  let mix: Awaited<ReturnType<typeof mixStreet>> | undefined;
  let active = false,
    visible = true,
    closed = false;
  function sync() {
    if (!ctx || closed) return;
    if (active && visible) void ctx.resume();
    else {
      mix?.quiet();
      void ctx.suspend();
    }
  }
  return {
    async toggle() {
      if (!ctx) ctx = new AudioContext();
      if (!mix) {
        await ctx.resume();
        mix = await mixStreet(ctx);
        if (closed) return false;
      }
      active = !active;
      sync();
      return active;
    },
    visible(value: boolean) {
      visible = value;
      sync();
    },
    update(w: Walker, opt: Options, car: Car) {
      if (active && visible) mix?.update(w, opt, car);
    },
    dispose() {
      closed = true;
      mix?.quiet();
      void ctx?.close();
    },
  };
}

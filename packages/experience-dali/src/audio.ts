import { Vector3, type PerspectiveCamera } from "three";
import { radius } from "./bike/frame.ts";
import { clamp, deck, ease, lane, pier, random, shore, wind } from "./world.ts";
import type { Bike } from "./bike.ts";
import { flightClock, roosts } from "./wildlife.ts";

const circumference = 2 * Math.PI * radius;

// Synthesise a fresh, repeatable soundscape for each ride. The mixer
// also works with an OfflineAudioContext for the review capture.
export function createMix(ctx: BaseAudioContext) {
  const rand = random(57001),
    master = new GainNode(ctx, { gain: 0 });
  const sr = ctx.sampleRate;
  master.connect(ctx.destination);
  const reverb = new GainNode(ctx, { gain: 0.13 });
  for (const delayTime of [0.035, 0.081, 0.137]) {
    reverb
      .connect(new DelayNode(ctx, { delayTime }))
      .connect(new BiquadFilterNode(ctx, { frequency: 2300, Q: 0.35 }))
      .connect(master);
  }
  function point(x: number, y: number, z: number, refDistance = 2) {
    const pan = new PannerNode(ctx, {
      positionX: x,
      positionY: y,
      positionZ: z,
      refDistance,
      rolloffFactor: 1.24,
      panningModel: "equalpower",
    });
    pan.connect(master);
    pan.connect(reverb);
    return pan;
  }
  const chime = point(-4.41, 15.78, 0),
    cloth = point(2.2, 14.5, -1, 3);
  const gate = point(0, 14, -8),
    yard = point(lane(51) - 3, 13, -51, 5);
  const canopy = point(lane(149) - 3, 17, -149, 6);
  const dock = point(pier - 4.8, 0.8, deck - 15.4, 5);
  const reeds = point(0, 1, -256, 5),
    shoreBreak = point(0, 0, -268, 7);
  const bell = point(0, 12, -150);
  const freewheel = point(0, 12, -149, 1.2);
  const waders = roosts.map((x) => ({
    elapsed: flightClock(x),
    played: false,
    source: point(x, 0.45, shore(x), 8),
  }));
  const birds = point(1, 16, -5, 4);
  const gust = new StereoPannerNode(ctx);
  gust.connect(master);
  const windward = point(0, 5, 0, 9);
  const near = new GainNode(ctx);
  near.connect(master);
  near.connect(reverb);

  const noise = ctx.createBuffer(1, sr * 9, sr),
    white = noise.getChannelData(0);
  for (let i = 0; i < white.length; i++) white[i] = rand() * 2 - 1;
  // Impact train for one wheel revolution, nominally at 5 m/s. Short
  // impulses excite fixed-frequency resonances after rate conversion.
  function train(free: boolean) {
    const buffer = ctx.createBuffer(1, Math.round((sr * circumference) / 5), sr);
    const samples = buffer.getChannelData(0),
      count = free ? 18 : 20;
    for (let i = 0; i < count; i++) {
      const start = Math.floor(((i + rand() * 0.035) * samples.length) / count);
      const amp = 0.61 + rand() * 0.39;
      for (let j = 0; j < 0.009 * sr; j++) {
        const t = j / sr;
        samples[start + j] = amp * (2 * rand() - 1) * Math.exp(-t * (free ? 1120 : 610));
      }
    }
    return buffer;
  }

  function bed(at: AudioNode, hz: number, q: number, buffer = noise, rate = 1) {
    const loop = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
    const level = new GainNode(ctx, { gain: 0 });
    const filter = new BiquadFilterNode(ctx, { frequency: hz, type: "bandpass", Q: q });
    loop.connect(filter).connect(level).connect(at);
    loop.start(0, buffer.duration * rand());
    return { gain: level.gain, hz: filter.frequency, rate: loop.playbackRate };
  }
  const air = bed(gust, 254, 0.55, noise, 0.951);
  const rush = bed(gust, 110, 0.7, noise, 0.712);
  const willow = bed(windward, 1380, 0.76, noise, 1.102);
  const square = bed(canopy, 926, 1.08, noise, 0.943);
  const flutter = bed(cloth, 365, 1.6, noise, 0.882);
  const swish = bed(reeds, 2980, 0.87, noise, 1.246);
  const wash = bed(shoreBreak, 594, 0.51, noise, 0.761);
  const foam = bed(shoreBreak, 3110, 0.91, noise, 1.024);
  const roll = bed(freewheel, 793, 0.96, noise, 0.803);
  const click = bed(freewheel, 3400, 2.1, train(true));
  const chain = bed(freewheel, 1670, 1.4, train(false));
  const pads = bed(freewheel, 1283, 3.1, noise, 0.911);
  const forward = new Vector3(),
    travel = new Vector3();
  let lastTime = -1,
    tread = 0,
    nextBird = 1,
    nextChime = 1.1,
    nextWood = 3,
    nextLife = 5;
  let lastSwell = 0,
    nextBump = 0,
    nextCloth = 0;
  let rings = 0,
    mounted = false,
    opening = false;
  return (
    camera: PerspectiveCamera,
    bike: Bike,
    walkingSpeed: number,
    localWind: number,
    volume: number,
    time: number,
    at = ctx.currentTime,
  ) => {
    function set(param: AudioParam, value: number, lag = 0.084) {
      param.setTargetAtTime(value, at, lag);
    }
    function place(node: PannerNode, x: number, y: number, z: number) {
      set(node.positionX, x, 0.036);
      set(node.positionY, y, 0.036);
      set(node.positionZ, z, 0.036);
    }
    function sound(node: AudioNode, hz: number, amp: number, duration: number, delay = 0, bend = 0) {
      const when = at + delay;
      const ampNode = new GainNode(ctx, { gain: 0 });
      ampNode.gain.setValueAtTime(0, when);
      ampNode.gain.linearRampToValueAtTime(amp, when + Math.min(duration * 0.13, 0.006));
      ampNode.gain.exponentialRampToValueAtTime(0.00001, when + duration);
      ampNode.connect(node);
      if (bend) {
        const sine = new OscillatorNode(ctx, { frequency: hz });
        sine.frequency.setValueAtTime(hz, when);
        sine.frequency.exponentialRampToValueAtTime(hz * bend, when + duration);
        sine.connect(ampNode);
        sine.start(when);
        sine.stop(when + duration + 0.01);
      } else {
        const src = new AudioBufferSourceNode(ctx, { buffer: noise });
        src.connect(new BiquadFilterNode(ctx, { frequency: hz, type: "bandpass", Q: 1.75 })).connect(ampNode);
        src.start(when, rand() * 6);
        src.stop(when + duration + 0.01);
      }
    }
    function ring(node: AudioNode, base: number, amp: number, delay = 0) {
      sound(node, base * 1.8, amp * 1.65, 0.086, delay);
      sound(node, base, amp, 1.75, delay, 1.0008);
      sound(node, base * 1.007, amp * 0.57, 1.43, delay, 1);
      sound(node, base * 1.795, amp * 0.57, 0.77, delay, 0.998);
      sound(node, base * 2.69, amp * 0.32, 0.33, delay, 1);
    }
    const dt = clamp(time - lastTime, 0, 0.28);
    const { x, y, z } = camera.position,
      ear = ctx.listener;
    const { speed, root, mount, roughness } = bike;
    const riding = mount > 0.88;
    camera.getWorldDirection(forward);
    set(ear.positionX, x, 0.036);
    set(ear.positionY, y, 0.036);
    set(ear.positionZ, z, 0.036);
    set(ear.forwardX, forward.x, 0.036);
    set(ear.forwardY, forward.y, 0.036);
    set(ear.forwardZ, forward.z, 0.036);
    set(master.gain, clamp(volume) * 1.3, 0.04);
    const distance = z - shore(x);
    const lake = ease(44, 9, distance);
    const village = 1 - ease(165, 230, -z);
    set(reverb.gain, 0.012 + village * 0.14, 0.32);
    const bx = root.position.x,
      by = root.position.y,
      bz = root.position.z;
    travel.set(0, 0, -1).applyQuaternion(root.quaternion);
    place(bell, bx + 0.4 * travel.x, by + 1.16, bz + 0.4 * travel.z);
    place(freewheel, bx - 0.45 * travel.x, by + radius, bz - 0.45 * travel.z);
    if (lastTime < 0) {
      mounted = riding;
      rings = bike.rings;
      opening = Math.hypot(x, z + 8) < 3.4;
    }
    if (rings !== bike.rings) {
      ring(bell, 1573, 0.059);
      ring(bell, 1570, 0.045, 0.186);
      rings = bike.rings;
    }
    if (mounted !== riding) {
      sound(freewheel, 487, 0.38, 0.16);
      sound(freewheel, 1750, 0.19, 0.14, 0.074);
      sound(freewheel, 1120, 0.015, 0.33, 0.084, 0.82);
      mounted = riding;
    }
    const airX = localWind * 4.8 * 0.23 - travel.x * speed;
    const airZ = localWind * 4.8 * 0.97 - travel.z * speed;
    const windspeed = clamp(Math.hypot(airX, airZ) / 10);
    set(gust.pan, clamp((airX * forward.z - airZ * forward.x) * 0.085, -0.67, 0.67));
    set(air.hz, 338 + 810 * windspeed);
    set(air.gain, 0.013 + 0.145 * windspeed);
    set(rush.gain, 0.023 + 0.265 * windspeed ** 1.4);
    const farWind = wind(x, y + 3, z - 8, time);
    place(windward, x - 2, y + 3, z - 8);
    set(willow.gain, 0.014 + 0.067 * farWind);
    set(square.gain, 0.027 + 0.082 * wind(lane(149), 17, -149, time));
    set(flutter.gain, 0.13 * wind(2, 14, -1, time));
    place(shoreBreak, x - 4, 0, shore(x - 4));
    place(reeds, x + 4, 1.5, shore(x + 4) + 1.2);
    set(swish.gain, lake * (0.017 + 0.077 * wind(x + 4, 2, shore(x + 4), time)));
    const phase = 3.17 * time + Math.sin(0.67 * time) + x * 0.067;
    const wave = 0.5 + 0.5 * Math.sin(phase);
    set(wash.gain, lake * (0.028 + wave * 0.079));
    set(foam.gain, lake * (0.01 + 0.034 * (0.5 + 0.5 * Math.sin(phase - 1.52))));
    if (lake > 0.25 && wave > 0.84 && lastSwell <= 0.84) {
      for (let i = 0; i < 5; i++) {
        sound(
          shoreBreak,
          410 + rand() * 576,
          0.01 + rand() * 0.027,
          0.063 + rand() * 0.21,
          rand() * 0.4,
          0.43 + rand() * 1.9,
        );
      }
    }
    lastSwell = wave;
    const spin = ease(0, 2.4, speed) * mount;
    set(roll.hz, 350 + roughness * 1054 + speed * 52);
    set(roll.gain, spin * (0.031 + 0.047 * roughness));
    set(click.rate, Math.max(0.02, speed / 5), 0.045);
    set(chain.rate, Math.max(0.02, speed / 5), 0.045);
    set(click.gain, bike.pedalling ? 0 : spin * 0.36, 0.026);
    set(chain.gain, bike.pedalling ? spin * (0.15 + 0.06 * Math.sin(bike.crank * 2)) : 0, 0.025);
    set(pads.gain, bike.brake * spin * 0.19, 0.037);
    set(pads.hz, 685 + speed * 195);
    if (spin > 0 && roughness > 0.42 && time > nextBump) {
      sound(freewheel, 227, spin * 0.21 * roughness, 0.13);
      sound(bell, 2556, spin * 0.039 * roughness, 0.081, 0.017);
      nextBump = time + (0.49 + rand() * 0.32) / speed;
    }
    if (!riding && walkingSpeed > 0.1) {
      tread += walkingSpeed * dt;
      if (tread > 0.74) {
        tread %= 0.74;
        sound(near, 142 + rand() * 57, 0.37, 0.208);
        sound(near, 843 + rand() * 613, 0.073, 0.164, 0.036);
      }
    }
    const door = Math.hypot(x, z + 8) < 3.4;
    if (opening !== door) {
      sound(gate, 243, 0.24, 0.34);
      sound(gate, 530, 0.021, 0.536, 0.025, door ? 1.32 : 0.77);
      sound(gate, 153, 0.36, 0.22, 0.461);
      opening = door;
    }
    if (time > nextChime && wind(-4.41, 15.49, 0, time) > 0.32) {
      for (const delay of [0, 0.19 + rand() * 0.15]) {
        ring(chime, rand() > 0.5 ? 1166 : 1380, 0.025, delay);
      }
      nextChime = time + 4 + rand() * 9;
    }
    if (time > nextCloth && wind(2, 14, -1, time) > 0.36) {
      sound(cloth, 330, 0.155, 0.346);
      sound(cloth, 780, 0.089, 0.187, 0.124);
      nextCloth = time + 1.1 + rand() * 2;
    }
    if (time > nextLife) {
      if (rand() < 0.27) ring(yard, 1660, 0.041);
      else {
        for (const delay of [0, 0.202, 0.49 + 0.35 * rand()]) {
          sound(yard, 654, 0.22, 0.166, delay);
          sound(yard, 2020, 0.017, 0.42, delay, 1.02);
        }
      }
      nextLife = time + 4 + 8 * rand();
    }
    if (time > nextBird) {
      place(birds, x + rand() * 12 - 6, y + 3, z - 6 - rand() * 4);
      const hz = lake > 0.45 ? 920 : 2070 + rand() * 550;
      sound(birds, hz, 0.032, 0.26, 0.05, 1.24);
      sound(birds, hz * 1.22, 0.043, 0.366, 0.189, 0.81);
      if (lake < 0.45) sound(birds, hz * 1.31, 0.021, 0.16, 0.36, 1.14);
      nextBird = time + 4.4 + rand() * 9.3;
    }
    for (const group of waders) {
      const dt = group.elapsed(time, camera.position);
      if (dt < 0) group.played = false;
      if (!group.played && dt >= 0 && dt < 0.7) {
        group.played = true;
        for (let i = 0; i < 7; i++) {
          const delay = i * 0.22 + rand() * 0.125;
          sound(group.source, 417, 0.31, 0.3, delay);
          sound(group.source, 1380, 0.18, 0.26, delay + 0.04);
        }
      }
    }
    if (time > nextWood) {
      sound(dock, 148, 0.028, 0.64, 0, 1.6);
      sound(dock, 280, 0.117, 0.53, 0.049);
      sound(dock, 422, 0.008, 0.28, 0.078, 0.68);
      nextWood = time + 2.6 + rand() * 7;
    }
    lastTime = time;
  };
}

export function soundscape() {
  let ctx: AudioContext | undefined, mix: ReturnType<typeof createMix> | undefined;
  let enabled = false,
    showing = true;
  return {
    async toggle() {
      if (enabled) {
        await ctx?.suspend();
        enabled = false;
      } else {
        ctx ??= new AudioContext();
        await ctx.resume();
        mix ??= createMix(ctx);
        if (!showing) await ctx.suspend();
        enabled = true;
      }
      return enabled;
    },
    visible(value: boolean) {
      showing = value;
      if (enabled) void (value ? ctx?.resume() : ctx?.suspend());
    },
    update(...args: Parameters<ReturnType<typeof createMix>>) {
      if (enabled && showing) mix?.(...args);
    },
    dispose() {
      enabled = false;
      void ctx?.close();
    },
  };
}

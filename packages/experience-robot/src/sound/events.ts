import type { Cue } from "../state/cues";
import { random, type Stage } from "./stage";

const instruments = {
  vortex: { tuning: 1.14, time: 0.81, decay: 0.94, gain: 1.06 },
  titan: { tuning: 0.66, time: 1.25, decay: 1.42, gain: 1.17 },
  seraph: { tuning: 1.46, time: 0.98, decay: 1.16, gain: 0.97 },
  onyx: { tuning: 1.26, time: 0.68, decay: 0.64, gain: 1.19 },
};

// One physical operation can excite several resonances, vent pressure and hit
// a stop. A cue's seed fixes the machining tolerances and noise offsets.
export function strike(stage: Stage, cue: Cue, reverse: boolean, speed: number, at: number) {
  const [t, sound, energy, vent, ...sockets] = cue;
  const { context, machine } = stage;
  const instrument = instruments[machine];
  const roll = random(5251 + Math.round(t * 100000));
  const scale = instrument.tuning * (0.92 + 0.16 * roll());
  const stretch = instrument.time * Math.pow(speed, -0.37);
  const drive = scale * Math.pow(speed, 0.18);
  const level = context.createGain();
  level.gain.value = energy * instrument.gain;
  const stereo = context.createStereoPanner();
  const socket = sockets.length === 1 ? sockets[0] : "";
  stereo.pan.value = socket ? (/^left|_\w?l$/.test(socket) ? -0.31 : 0.31) : (roll() - 0.5) * 0.38;
  stage.send(level.connect(stereo), stage.input);

  // A band-limited excitation and a freely ringing mode use the same contour.
  // Attack is a fraction of duration. Impacts keep their pitch in slow motion.
  function excite(
    delay: number,
    seconds: number,
    peak: number,
    a: number,
    b: number,
    attack: number,
    q?: number,
  ) {
    const start = at + delay * stretch;
    const end = start + seconds;
    const env = context.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(peak, start + attack * seconds);
    env.gain.exponentialRampToValueAtTime(peak * 0.001, end);
    stage.send(env, level);
    const shape = (frequency: AudioParam) => {
      frequency.setValueAtTime(Math.min(12500, a), start);
      frequency.exponentialRampToValueAtTime(Math.min(12500, b), start + seconds * 0.85);
    };
    if (q) {
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = q;
      shape(filter.frequency);
      const noise = context.createBufferSource();
      noise.buffer = stage.mix.noise;
      noise.loop = true;
      noise.connect(filter).connect(env);
      stage.track(noise);
      noise.start(start, roll() * stage.mix.noise.duration);
      noise.stop(end);
    } else {
      const source = context.createOscillator();
      shape(source.frequency);
      source.connect(env);
      stage.track(source);
      source.start(start);
      source.stop(end);
    }
  }

  function metal(delay: number, hz: number, gain: number) {
    const f = hz * scale;
    const ring = instrument.decay;
    excite(delay, 0.046 * ring, gain * 0.8, f * 15, f * 6, 0.024, 0.66);
    excite(delay, 0.17 * ring, gain * 0.34, f * 3.8, f, 0.019, 1.4);
    // Inharmonic partials of a struck plate, short at the high end.
    excite(delay, 0.41 * ring, gain * 0.14, f, f * 0.97, 0.006);
    excite(delay, 0.32 * ring, gain * 0.091, f * 2.312, f * 2.26, 0.005);
    excite(delay, 0.23 * ring, gain * 0.052, f * 5.17, f * 5.13, 0.005);
    excite(delay, 0.13 * ring, gain * 0.032, f * 8.41, f * 8.39, 0.005);
  }

  function motor(length: number, lo: number, hi: number, force: number) {
    const a = drive * (reverse ? hi : lo),
      b = drive * (reverse ? lo : hi);
    const duration = stretch * length;
    excite(0, duration, force * 0.31, a * 3, b * 3, 0.27, 2.2);
    excite(0, duration, force * 0.13, a * 9, b * 9, 0.32, 0.87);
    excite(0, duration, force * 0.051, a, b, 0.26);
    excite(0, duration, force * 0.027, a * 2.06, b * 2.06, 0.27);
    excite(0.02, duration, force * 0.012, a * 5.12, b * 5.12, 0.27);
  }

  function weight(force: number) {
    const f = machine === "titan" ? 47 : machine === "onyx" ? 98 : 71;
    const length = instrument.decay;
    excite(0, 0.152 * length, 0.39 * force, f * 2.4, f, 0.014);
    excite(0.011, 0.78 * length, 0.22 * force, f, f * 0.66, 0.028);
    excite(0.004, 0.32 * length, 0.94 * force, 358, 88, 0.026, 0.57);
  }

  switch (sound) {
    case "wake":
      metal(0, 465, 0.32);
      metal(0.058, 397, 0.25);
      motor(0.82, 76, 256, 1.19);
      excite(0.06, 0.74 * stretch, 0.185, reverse ? 82 : 43, reverse ? 43 : 82, 0.26);
      break;
    case "latch":
    case "seal": {
      const closes = (sound === "seal") !== reverse;
      metal(0, closes ? 331 : 173, 0.71);
      excite(0.01, 0.186 * stretch, 0.28, 1881, closes ? 696 : 3652, 0.22, 2);
      metal(closes ? 0.058 : 0.094, closes ? 143 : 357, closes ? 0.94 : 0.48);
      if (closes) weight(0.44);
      break;
    }
    case "slide":
      metal(0, 283, 0.43);
      motor(0.486, 163, 236, 0.66);
      excite(0, 0.56 * stretch, 0.57, reverse ? 3550 : 722, reverse ? 722 : 3550, 0.32, 1.7);
      excite(0, 0.51 * stretch, 0.19, 4190, 2030, 0.45, 0.75);
      metal(0.338, 153, 0.65);
      break;
    case "turn":
      motor(0.637, 84, 173, 1.64);
      excite(0.038, 0.66 * stretch, 0.54, 203 * scale, 491 * scale, 0.23, 0.87);
      metal(0.46, 104, 0.57);
      break;
    case "gear":
      motor(0.48, 202, 328, 0.81);
      for (let i = 0; i < 11; i++) {
        const phase = i / 10;
        const delay = 0.336 * phase * (reverse ? 0.66 + 0.34 * phase : 1.34 - 0.34 * phase);
        const pitch = (i % 3 === 0 ? 1985 : 1544) * scale;
        excite(delay, 0.032, 0.37 + roll() * 0.2, pitch, pitch * 0.53, 0.032, 2.47);
        excite(delay, 0.028, 0.081, pitch * 0.24, pitch * 0.22, 0.051);
      }
      break;
    case "hydraulic":
      metal(0, 184, 0.52);
      motor(0.749, 117, 161, 1.25);
      excite(0.049, 0.81 * stretch, 0.53, reverse ? 2515 : 576, reverse ? 576 : 2515, 0.31, 1.35);
      excite(0.024, 0.63 * stretch, 0.23, 4191, 2930, 0.22, 0.61);
      metal(0.514, 119, 0.78);
      break;
    case "impact":
    case "contact": {
      const paw = sound === "contact" && machine === "onyx";
      if (reverse) {
        excite(0, 0.21 * stretch, 0.56, 341, 1718, 0.4, 0.74);
        metal(0.041, 188, paw ? 0.34 : 0.71);
      } else {
        weight(paw ? 0.96 : 1);
        metal(0.007, 124, paw ? 0.23 : 0.93);
        metal(0.048, 264, paw ? 0.19 : 0.52);
        if (machine === "titan") metal(0.121, 88, 0.43);
      }
      break;
    }
    case "fan":
      motor(0.91, 68, 429, 1.22);
      excite(0, 1.02 * stretch, 0.53, reverse ? 1423 : 127, reverse ? 127 : 1423, 0.39, 0.51);
      break;
    case "iris":
      motor(0.29, 394, 611, 0.64);
      for (let i = 0; i < 4; i++) metal(0.046 * i, 610 + i * 93, 0.32);
      break;
  }

  switch (vent) {
    case "steam":
      excite(0.045, 0.78 * stretch, 0.34, 5342, 1926, 0.034, 0.68);
      break;
    case "wash":
      excite(0.01, 1.47 * stretch, 0.51, 314, 1441, 0.37, 0.52);
      break;
    case "spray":
      excite(0.009, 0.36 * stretch, 0.21, 2704, 1554, 0.096, 0.57);
      for (let i = 0; i < 8; i++) {
        const hz = 937 + 3485 * roll();
        excite(0.023 + 0.186 * roll(), 0.032, 0.138, hz, hz * 1.44, 0.073, 0.97);
      }
      break;
  }
}

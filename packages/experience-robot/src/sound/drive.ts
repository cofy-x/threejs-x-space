import type { Stage } from "./stage";
import { driveLoad, rotorSpeed } from "./timeline";

// A running bed is steered by the authoritative pose, including on a live
// direction change. None of these voices own an animation or a separate clock.
function voice(stage: Stage, start: number, offset = 0, pan = 0) {
  const ctx = stage.context;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const stereo = ctx.createStereoPanner();
  stereo.pan.value = pan;
  stage.send(gain.connect(stereo), stage.bed);
  let frequency: AudioParam;
  let bladePass: AudioParam | undefined;
  if (offset) {
    const air = ctx.createBufferSource();
    air.buffer = stage.mix.noise;
    air.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.61;
    air.connect(filter);
    if (stage.machine === "seraph") {
      const pulse = ctx.createGain();
      const wobble = ctx.createOscillator();
      const depth = ctx.createGain();
      depth.gain.value = 0.29;
      wobble.connect(depth).connect(pulse.gain);
      bladePass = wobble.frequency;
      stage.track(wobble, true);
      wobble.start(start);
      filter.connect(pulse).connect(gain);
    } else filter.connect(gain);
    frequency = filter.frequency;
    stage.track(air, true);
    air.start(start, offset);
  } else {
    const tone = ctx.createOscillator();
    tone.connect(gain);
    frequency = tone.frequency;
    stage.track(tone, true);
    tone.start(start);
  }
  return (at: number, hz: number, volume: number, bladeHz = 0) => {
    bladePass?.setTargetAtTime(bladeHz, at, 0.021);
    frequency.setTargetAtTime(hz, at, 0.021);
    gain.gain.setTargetAtTime(volume, at, 0.024);
  };
}

const motorHz = { vortex: 94, titan: 38, seraph: 66, onyx: 104 };

export function drive(stage: Stage, start: number) {
  const { context, machine } = stage;
  const rain = context.createBufferSource();
  const level = context.createGain();
  rain.buffer = stage.mix.rain;
  rain.loop = true;
  level.gain.value = 0.025;
  stage.send(rain.connect(level), stage.bed);
  stage.track(rain, true);
  rain.start(start);

  const hull = voice(stage, start);
  const shaft = voice(stage, start);
  const left = voice(stage, start, 0, -0.35);
  const right = voice(stage, start, 0, 0.35);
  const air = voice(stage, start, 1.74, -0.31);
  const grit = voice(stage, start, 0.43, 0.31);

  return (t: number, speed: number, at: number) => {
    const load = driveLoad({ machine, t });
    const pitch = Math.pow(speed, 0.18);
    const hz = motorHz[machine] * pitch * (0.78 + load * 0.6);
    const wobble = 1 + 0.011 * Math.sin(119 * t) + 0.008 * Math.cos(29 * t);
    hull(at, hz * 0.69, (machine === "titan" ? 0.088 : 0.027) * load + 0.006);
    // Each impeller has 17 blades. Both reach 41.7 turns per 10s of flight.
    const bladeHz = 17 * 4.17 * speed;
    shaft(
      at,
      machine === "seraph" ? bladeHz * load : hz * wobble,
      (machine === "titan" ? 0.071 : 0.022) * load,
    );

    switch (machine) {
      case "seraph": {
        const port = load,
          starboard = rotorSpeed(t - 0.01);
        left(at, pitch * (105 + 812 * port) * wobble, 0.009 * port);
        right(at, pitch * (108 + 826 * starboard), 0.008 * starboard);
        const wash = 0.87 + 0.14 * Math.cos((t - 0.132) * 9.6) + 0.062 * Math.cos(t * 56);
        air(at, 331 + port * 993, 0.204 * port * wash, bladeHz * port);
        grit(at, 84 + starboard * 363, 0.293 * starboard * wash, bladeHz * starboard);
        break;
      }
      case "titan":
        left(at, hz * 3.022, 0.026 * load);
        right(at, hz * 5.117 * wobble, 0.013 * load);
        air(at, hz * 5.6, 0.38 * load);
        grit(at, hz * 19.3, 0.105 * load);
        break;
      case "vortex":
        left(at, hz * 3.06, 0.012 * load);
        right(at, hz * 6.2 * wobble, 0.006 * load);
        air(at, hz * 4.2, 0.15 * load);
        grit(at, hz * 15, 0.067 * load);
        break;
      case "onyx":
        left(at, hz * 2.07, 0.014 * load);
        right(at, hz * 4.1 * wobble, 0.004 * load);
        air(at, hz * 2.09, 0.14 * load);
        grit(at, hz * 14.8, 0.064 * load);
        break;
    }
  };
}

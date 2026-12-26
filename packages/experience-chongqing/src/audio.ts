import type { Walker } from "./walk";

const ambience = new URL("./assets/alley.mp3", import.meta.url).href;

// Only constructed after an explicit request. The reflections are short
// and close on the lane, with almost no return from the open terrace.
export function soundscape() {
  const ctx = new AudioContext();
  const master = new GainNode(ctx, { gain: 0.68 });
  master.connect(ctx.destination);
  const close = new GainNode(ctx, { gain: 0.27 });
  close.connect(master);
  const echo = new GainNode(ctx, { gain: 0.23 });
  for (const delayTime of [0.045, 0.093]) {
    const delay = new DelayNode(ctx, { delayTime });
    echo
      .connect(delay)
      .connect(new BiquadFilterNode(ctx, { frequency: 1800 }))
      .connect(master);
  }
  const samples = ctx.createBuffer(1, 3 * ctx.sampleRate, ctx.sampleRate);
  const data = samples.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const breeze = new GainNode(ctx, { gain: 0.02 });
  const air = new AudioBufferSourceNode(ctx, { buffer: samples, loop: true });
  air
    .connect(new BiquadFilterNode(ctx, { frequency: 418, Q: 0.2 }))
    .connect(breeze)
    .connect(master);
  air.start();
  const hum = new GainNode(ctx, { gain: 0 });
  const fan = new OscillatorNode(ctx, { frequency: 92, type: "triangle" });
  fan.connect(hum).connect(master);
  fan.start();
  const directional = new StereoPannerNode(ctx);
  directional.connect(master);
  directional.connect(echo);
  const soft = (param: AudioParam, value: number) => param.setTargetAtTime(value, ctx.currentTime, 0.29);

  function cue(
    source: AudioScheduledSourceNode,
    output: AudioNode,
    start: number,
    level: number,
    attack: number,
    length: number,
    position: AudioNode = directional,
  ) {
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, start + length);
    output.connect(gain).connect(position);
    source.start(start);
    source.stop(start + length + 0.02);
  }
  function footstep() {
    const t = ctx.currentTime;
    for (const [f, g, offset] of [
      [184, 0.54, 0],
      [1690, 0.081, 0.035],
      [4800, 0.018, 0.018],
    ] as const) {
      const sample = new AudioBufferSourceNode(ctx, { buffer: samples, playbackRate: 0.8 + Math.random() * 0.39 });
      const filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: f, Q: 0.66 });
      sample.connect(filter);
      cue(sample, filter, t + offset, g, 0.015, 0.241, master);
    }
  }
  function horn() {
    const t = ctx.currentTime + 0.83;
    for (const [frequency, level] of [
      [98, 0.044],
      [147.1, 0.021],
      [196.4, 0.015],
      [243.7, 0.006],
    ] as const) {
      const tone = new OscillatorNode(ctx, { frequency });
      tone.frequency.linearRampToValueAtTime(frequency * 0.984, t + 4);
      cue(tone, tone, t, level, 0.66, 6.4, master);
    }
  }
  let lastFoot = 0,
    nextClink = 0,
    nextHorn = 0;
  let enabled = false;
  let loaded = false;
  return {
    async toggle() {
      if (enabled) {
        await ctx.suspend();
        return (enabled = false);
      }
      await ctx.resume();
      if (!loaded) {
        const response = await fetch(ambience);
        if (!response.ok) throw new Error("Missing ambience");
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        const loop = new AudioBufferSourceNode(ctx, { loop: true, buffer });
        loop.connect(close);
        loop.start();
        loaded = true;
      }
      return (enabled = true);
    },
    update(w: Walker) {
      if (!enabled) return;
      const { x, z, yaw, distance } = w;
      const time = ctx.currentTime;
      const open = Math.max(0, Math.min(1, (4 - z) / 6));
      soft(close.gain, 0.237 - 0.215 * open);
      soft(echo.gain, 0.18 * (1 - open));
      soft(breeze.gain, 0.047 + open * (0.256 + 0.047 * Math.sin(0.7 * time)));
      soft(hum.gain, 0.014 * (1 - open) * (0.55 + 0.41 * Math.cos(z * 1.2)));
      if (distance < lastFoot) lastFoot = distance;
      if (distance - lastFoot > 0.686) {
        footstep();
        lastFoot = distance;
      }
      const shop = Math.hypot(x + 1.72, z - 41.22);
      if (shop < 6 && nextClink < time) {
        soft(directional.pan, Math.cos(yaw) * 0.71);
        for (const frequency of [1290, 2420, 3520]) {
          const tone = new OscillatorNode(ctx, { frequency: frequency + Math.random() * 43 });
          cue(tone, tone, time + 0.12 + Math.random() * 0.04, 0.014 / (1 + 0.17 * shop * shop), 0.001, 0.24);
        }
        nextClink = time + 1.51 + Math.random() * 3;
      }
      if (z < -0.85 && time > nextHorn) {
        horn();
        nextHorn = time + 38 + Math.random() * 24;
      }
    },
    visible(on: boolean) {
      if (enabled) void (on ? ctx.resume() : ctx.suspend());
    },
    dispose: () => void ctx.close(),
  };
}

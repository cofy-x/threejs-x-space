import { start } from "../src/runtime.ts";
import { createMix } from "../src/audio.ts";
const noop = () => {};
window.walk = start(
  document.querySelector("canvas"),
  document.querySelector("div"),
  { active: noop, prompt: noop, ready: noop, walking: noop, error: console.error },
  (r) => {
    window.r = r;
    window.shot = (dt, setup, draw = true) => {
      r.advance(dt, setup, draw);
      return draw ? JSON.parse(r.canvas.dataset.stats) : { time: r.walker().time };
    };
  },
);
window.soundtrack = async (timeline, rate) => {
  const hz = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil((hz * timeline.length) / rate), hz);
  const mix = await createMix(ctx);
  walk.reset();
  walk.toggle();
  timeline.forEach((time, i) => {
    const prev = r.walker().time;
    r.advance(Math.max(0, time - prev), undefined, false);
    const w = r.walker(),
      t = i / rate;
    mix(
      w,
      { x: -0.82, z: Math.min(7, -29 + time * 2.56) },
      0.86 * Math.min(1, t * 2, (timeline.length - i) / rate),
      t,
    );
  });
  const result = await ctx.startRendering();
  const pcm = new Int16Array(result.length * 2);
  for (let c = 0; c < 2; c++) {
    const a = result.getChannelData(c);
    for (let i = 0; i < a.length; i++) pcm[2 * i + c] = 32767 * Math.max(-1, Math.min(1, a[i]));
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([pcm], { type: "application/octet-stream" }));
  link.download = "first-snow.s16le";
  link.click();
};

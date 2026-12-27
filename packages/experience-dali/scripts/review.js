import { start } from "../src/runtime.ts";
const noop = () => {};
const canvas = document.querySelector("canvas");
window.ride = start(
  canvas,
  document.querySelector("div"),
  { ready: noop, active: noop, status: noop, error: console.error },
  (review) => {
    window.r = review;
    window.shot = (dt = 0, setup, draw = true) => {
      if (setup) Object.assign(r.trip, setup);
      r.advance(dt, draw, !!setup);
      return JSON.parse(canvas.dataset.stats || "{}");
    };
  },
);

import { createMix } from "../src/audio.ts";
window.soundtrack = async (timeline, rate) => {
  const hz = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil((hz * timeline.length) / rate), hz);
  const mix = createMix(ctx);
  const { trip, bike, camera } = window.r;
  trip.time = 0;
  trip.place("court");
  trip.toggle();
  timeline.forEach((time, i) => {
    r.advance(Math.max(0, time - trip.time), false);
    if (i && time >= 87 && timeline[i - 1] < 87) bike.ring();
    mix(
      camera,
      bike,
      trip.speed,
      trip.wind,
      0.92 * Math.min(1, (i / rate) * 2, (timeline.length - i) / rate),
      time,
      i / rate,
    );
  });
  const buffer = await ctx.startRendering();
  const pcm = new Int16Array(buffer.length * 2);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) pcm[2 * i + c] = Math.min(1, Math.max(-1, data[i])) * 32767;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([pcm]));
  link.download = "wind.s16le";
  link.click();
};

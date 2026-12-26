import { gust } from "../src/wind/material.ts";
import { Walker } from "../src/walk.ts";
import { createMix } from "../src/audio.ts";
import { bikePosition } from "../src/life/return.ts";

// Reuse the browser mix, this time with the time base of a frame sequence.
const hz = 48000,
  rate = 24,
  seconds = 92;
const ctx = new OfflineAudioContext(2, hz * seconds, hz);
const mix = await createMix(ctx);
const w = new Walker([]);

const controls = { strafe: 0, advance: 0, pan: 0, tilt: 0, brisk: false };
w.toggleWalk();
for (let i = 0; i < rate * seconds; i++) {
  const t = i / rate;
  for (let j = 0; j < 2; j++) w.tick(0.5 / rate, controls, false);
  mix(
    w,
    { x: bikePosition(w.event), z: -55.04 },
    {
      volume: 0.74 * Math.min(t * 2, 1, (seconds - t) / 2),
    },
    gust(w.time, w.event),
    t,
  );
}
const result = await ctx.startRendering();
const pcm = new Int16Array(result.length * 2);
for (let c = 0; c < 2; c++) {
  const channel = result.getChannelData(c);
  for (let i = 0; i < result.length; i++) {
    pcm[2 * i + c] = 32767 * Math.min(1, Math.max(-1, channel[i]));
  }
}
const link = document.createElement("a");
link.href = URL.createObjectURL(new Blob([pcm], { type: "application/octet-stream" }));
link.download = "walk.s16le";
const button = document.querySelector("button");
button.disabled = false;
button.onclick = () => link.click();

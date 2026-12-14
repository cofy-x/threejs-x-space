import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./load-source.mjs";

const { captureSize, createRenderScale } = await loadSource("viewport");

test("a paused preview tracks display density at a fixed CSS size", () => {
  const scale = createRenderScale(false);
  for (const dpr of [1, 1.5, 2, 3, 1]) {
    assert.equal(scale(800, 480, dpr, false), Math.min(dpr, 2));
  }
  const phone = createRenderScale(true);
  assert.equal(phone(390, 844, 3, false), 1.8);
  assert.equal(phone(844, 390, 3, false), 1.8);
});

test("slow playback respects the pixel budget and pausing restores detail", () => {
  for (const mobile of [false, true]) {
    const scale = createRenderScale(mobile);
    const area = 2560 * 1440;
    const budget = mobile ? 1_100_000 : 3_200_000;
    const full = Math.sqrt(budget / area);
    const minimum = full * (mobile ? 0.62 : 0.66);
    const frame = (delta, moving = true) => scale(2560, 1440, 2, moving, delta);
    assert.equal(frame(0), full);
    for (let i = 0; i < 30; i++) frame(0.15);
    assert.equal(frame(0), minimum);
    assert.equal(frame(0.15, false), full);
    assert.equal(frame(0), minimum);
    for (let i = 0; i < 400; i++) frame(1 / 60);
    assert.equal(frame(0), full);
  }
});

test("4K captures use the current aspect ratio in either orientation", () => {
  assert.deepEqual(captureSize(800, 450), [3840, 2160]);
  assert.deepEqual(captureSize(300, 600), [1920, 3840]);
  assert.deepEqual(captureSize(390, 844), [1774, 3840]);
  assert.deepEqual(captureSize(844, 390), [3840, 1774]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { Budget, previewChanges, sameImage } from "../src/render/quality.ts";
import { Director } from "../src/state/director.ts";

function renderer(name = "Hardware", rgba16f = [4, 2], depth = [4, 2], rgba8 = [8, 4, 2]) {
  return {
    getContext: () => ({
      getExtension: () => name && { UNMASKED_RENDERER_WEBGL: 3 },
      getParameter: () => name,
      RGBA16F: 0,
      DEPTH_COMPONENT24: 1,
      RGBA8: 2,
      RENDERBUFFER: 3,
      SAMPLES: 4,
      getInternalformatParameter(target, format, kind) {
        assert.equal(target, 3);
        assert.equal(kind, 4);
        return new Int32Array([rgba16f, depth, rgba8][format]);
      },
    }),
  };
}

function setDpr(t, devicePixelRatio = 1) {
  globalThis.window = { devicePixelRatio };
  t.after(() => {
    delete globalThis.window;
  });
}

test("High resolution adaptation starts at the pixel cap and recovers when fast again", (t) => {
  setDpr(t, 2);
  const budget = new Budget(renderer(), true);
  const size = (active) => budget.resolution(3840, 2160, "High", active);
  const start = size(true);
  assert.ok(Math.abs(start.w * start.h - 3_300_000) < 3000);
  assert.equal(start.samples, 4);
  for (let i = 0; i < 40; i++) {
    for (const delta of [0, -1, NaN, Infinity, 4.3]) budget.observe(delta);
  }
  assert.deepEqual(size(true), start);
  for (let i = 0; i < 54; i++) budget.observe(0.4);
  const slow = size(true);
  assert.equal(slow.samples, 0);
  assert.equal(slow.tier, "Balanced");
  assert.ok(Math.abs(slow.w / start.w - 0.64) < 0.001);
  assert.deepEqual(size(false), start);
  for (let i = 0; i < 900; i++) budget.observe(0.015);
  assert.deepEqual(size(true), start);
});

test("Choose a supported common sample count without an implicit 2x to 4x upgrade", (t) => {
  setDpr(t, 3);
  const gl = renderer("Discrete", [4], [4, 2]);
  const hdr = new Budget(gl, true);
  assert.equal(hdr.resolution(1600, 950, "Balanced", true).samples, 0);
  assert.equal(hdr.resolution(1600, 950, "High", true).samples, 4);
  assert.equal(hdr.resolution(390, 844, "Balanced", false).samples, 4);
  assert.equal(hdr.resolution(390, 844, "Performance", false).samples, 0);
  const limited = new Budget(renderer(undefined, [2], [4]), true);
  assert.equal(limited.resolution(1600, 950, "High", false).samples, 0);
  const ldr = new Budget(gl, false);
  assert.equal(ldr.resolution(1600, 950, "Balanced", true).samples, 2);
  assert.equal(new Budget(renderer("", []), true).resolution(100, 100, "High", false).samples, 0);
});

test("Software preview bounds moving pixels and restores the still frame", (t) => {
  setDpr(t, 3);
  for (const name of ["ANGLE SwiftShader", "llvmpipe", "Software Rasterizer", "lavapipe"]) {
    const budget = new Budget(renderer(name), true);
    assert.equal(budget.software, true);
    for (const [quality, pixels] of [
      ["High", 525000],
      ["Balanced", 329000],
      ["Performance", 176000],
    ]) {
      const preview = budget.resolution(1440, 900, quality, true);
      assert.ok(Math.abs(preview.w * preview.h - pixels) < 1000);
      assert.equal(preview.samples, 0);
      assert.equal(preview.tier, "Performance");
      const still = budget.resolution(1440, 900, quality, false);
      assert.equal(still.tier, quality);
      assert.ok(still.w > preview.w);
    }
  }
});

test("Slider input requests motion detail and audio alone leaves an idle view alone", () => {
  const d = new Director(false, false);
  const start = d.current;
  assert.equal(sameImage(undefined, start), false);
  assert.equal(previewChanges(start, start), false);
  d.set({ volume: 0.34, sound: true, notice: "Muted" });
  assert.equal(sameImage(start, d.current), true);
  d.send({ type: "explode", amount: 0.28 });
  assert.equal(previewChanges(start, d.current), true);
  assert.equal(sameImage(start, d.current), false);
  const exploded = d.current;
  d.set({ drawer: "Photo", focal: 45 });
  assert.equal(previewChanges(exploded, d.current), false);
  for (const patch of [{ focus: 7 }, { aperture: 2 }, { focal: 80 }, { exposure: -1 }]) {
    const last = d.current;
    d.set(patch);
    assert.equal(previewChanges(last, d.current), true);
    assert.equal(sameImage(last, d.current), false);
  }
});

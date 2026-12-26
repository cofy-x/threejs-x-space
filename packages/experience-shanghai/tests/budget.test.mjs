import assert from "node:assert/strict";
import { test } from "node:test";
import { RenderBudget, viewport } from "../src/render/budget.ts";

test("sustained load trims shadows and a long recovery restores them", () => {
  const budget = new RenderBudget();
  const measure = (ms) => budget.measure(ms, 1280 * 720, budget.scale);
  measure(150);
  assert.ok(budget.scale < 0.75 && budget.scale > 0.4);
  assert.equal(budget.compact, false);
  for (let i = 0; i < 6; i++) measure(66);
  assert.equal(budget.compact, true);
  budget.reset();
  for (let i = 0; i < 179; i++) measure(16);
  assert.equal(budget.compact, true);
  measure(16);
  assert.equal(budget.compact, false);
});

test("portrait and desktop buffers retain their aspect ratio under the pixel cap", () => {
  for (const [w, h, touch, cap] of [
    [390, 844, true, 920000],
    [3840, 2160, false, 2073600],
  ]) {
    const v = viewport(w, h, 3, touch);
    assert.ok(v.width * v.height <= cap + w + h);
    assert.ok(Math.abs(v.width / v.height - v.aspect) < 0.001);
  }
});

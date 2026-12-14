import { strict as assert } from "node:assert";
import { test } from "node:test";
import { RenderBudget, viewport } from "../src/render/budget.ts";

test("a single late refresh does not cause a resolution change", () => {
  const budget = new RenderBudget();
  for (const cost of [16, 17, 52, 17, 16, 51, 17]) budget.measure(cost, 920_000, 1);
  assert.equal(budget.scale, 1);
});

test("heavy rendering reduces the walking resolution within bounds and recovers slowly", () => {
  const budget = new RenderBudget();
  const pixels = 1280 * 720;
  for (let i = 0; i < 3; i++) budget.measure(79, pixels, budget.scale);
  assert.ok(budget.scale < 1);
  budget.measure(700, pixels, budget.scale);
  const lowest = budget.scale;
  assert.ok(pixels * lowest ** 2 >= 161_999);
  for (let i = 0; i < 119; i++) budget.measure(16, pixels, budget.scale);
  assert.equal(budget.scale, lowest);
  budget.measure(16, pixels, budget.scale);
  assert.ok(budget.scale > lowest);
  budget.reset();
  assert.equal(budget.scale, 1);
});

test("viewport keeps portrait framing open and limits render target allocations", () => {
  const mobile = viewport(390, 844, 3, true);
  const desktop = viewport(3840, 2160, 2, false);
  assert.ok(mobile.fov > desktop.fov && mobile.fov <= 91);
  assert.ok(mobile.width * mobile.height < 922_000);
  assert.ok(desktop.width * desktop.height < 2_203_000);
  assert.equal(viewport(320, 568, 1, true).width, 320);
  assert.equal(viewport(5120, 1080, 1, false).fov, 60);
});

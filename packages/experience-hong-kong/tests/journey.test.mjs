import assert from "node:assert/strict";
import { test } from "node:test";
import { Walker, allowed } from "../src/walk.ts";
import { destination, pickup } from "../src/layout.ts";
import { RenderBudget, viewport } from "../src/budget.ts";

const still = { advance: 0, strafe: 0, tilt: 0, pan: 0, brisk: false };
function advance(w, seconds, axes = {}, reduced = false) {
  const count = Math.ceil(seconds * 60);
  for (let i = 0; i < count; i++) w.tick(seconds / count, { ...still, ...axes }, reduced);
}

test("The guide stays inside the alley and stops at the harbour until invited to leave", () => {
  const w = new Walker();
  w.toggleWalk();
  let alley = false,
    door = false,
    red = false,
    green = false;
  for (let i = 0; i < 130 * 60; i++) {
    const x = w.x,
      y = w.y,
      s = w.s;
    w.tick(1 / 60, still, false);
    if (w.mode === "walk") {
      assert.ok(allowed(w.x, w.s));
      alley ||= w.x < -13.5 && w.s > 30;
      door ||= w.prompt === "Get in the taxi";
    }
    assert.ok(Math.hypot(x - w.x, y - w.y, s - w.s) < 0.18, "step must not teleport");
    if (w.signal > 0 && w.signal < 13) {
      red = true;
      assert.equal(w.cabS, 354);
      assert.ok(w.speed < 0.02);
    }
    if (w.signal > 13.3) green ||= w.speed > 0;
  }
  assert.ok(alley && door && red && green);
  assert.equal(w.mode, "park");
  assert.equal(w.prompt, "Step outside");
  const distance = w.travel;
  advance(w, 36);
  assert.equal(w.door, 0);
  assert.equal(w.travel, distance);
  assert.equal(w.cabS, destination);
  w.interact();
  advance(w, 5);
  assert.equal(w.mode, "quay");
  assert.equal(w.seat, 0);
  assert.equal(w.direction, false);
  w.toggleWalk();
  advance(w, 16);
  assert.equal(w.s, 414);
  assert.ok(w.cabX > 35);
});

test("Self-guided pickup is optional and the parked car waits", () => {
  const w = new Walker();
  w.s = 74;
  advance(w, 32);
  assert.equal(w.mode, "walk");
  assert.equal(w.door, 1);
  assert.equal(w.cabS, pickup);
  assert.equal(w.prompt, "Get in the taxi");
  advance(w, 5, { advance: 1 });
  assert.equal(w.prompt, "");
  w.interact();
  assert.equal(w.mode, "walk");
  w.s = 73.2;
  w.interact();
  advance(w, 5);
  assert.equal(w.mode, "ride");
  assert.equal(w.door, 0);
  w.look(1.65, 0.06);
  const yaw = w.yaw;
  advance(w, 22);
  assert.equal(w.yaw, yaw);
  w.interact();
  assert.equal(w.mode, "ride");
});

test("Taxi shortcut waits at the correct stop and reduced motion suppresses sway", () => {
  const w = new Walker();
  w.rideOnly();
  advance(w, 8, {}, true);
  assert.ok(Math.abs(w.s - pickup) < 1.2);
  assert.equal(w.roll, 0);
  advance(w, 4, {}, true);
  assert.equal(w.mode, "enter");
  advance(w, 44, {}, true);
  assert.ok(w.signal > 3 && w.signal < 7);
  assert.equal(w.roll, 0);
});

test("Manual input takes over and the guide rejoins both alley turns", () => {
  for (const t of [13, 16, 23, 28]) {
    const w = new Walker();
    w.toggleWalk();
    advance(w, t);
    advance(w, 0.25, { strafe: 1 });
    assert.equal(w.direction, false);
    w.toggleWalk();
    advance(w, 55);
    assert.equal(w.mode, "ride");
  }
});

test("Desktop and mobile respect pixel budgets", () => {
  for (const [width, height, touch] of [
    [390, 844, true],
    [3840, 2160, false],
  ]) {
    const v = viewport(width, height, 3, touch);
    assert.ok(v.width * v.height < (touch ? 921000 : 2075000));
    assert.ok(Math.abs(v.width / v.height - v.aspect) < 0.001);
  }
});

test("Adaptive resolution returns to full size after sustained recovery", () => {
  const budget = new RenderBudget();
  const sample = (ms) => budget.measure(ms, 1920 * 1080, budget.scale);
  for (let i = 0; i < 12; i++) sample(140);
  assert.equal(budget.scale, 0.5);
  assert.ok(budget.compact);
  for (let i = 0; i < 600; i++) sample(16);
  assert.equal(budget.scale, 1);
  assert.equal(budget.compact, false);
});

test("A passenger can look over a shoulder without spinning through the seat", () => {
  const w = new Walker();
  w.rideOnly();
  advance(w, 30);
  assert.equal(w.mode, "ride");
  for (const side of [-1, 1]) {
    advance(w, 6, { pan: side, tilt: side });
    assert.ok(Math.abs(w.yaw - w.cabYaw) <= 2.12);
    assert.ok(-side * w.yaw > 1.6);
    assert.ok(Math.abs(w.pitch) <= 1.12);
  }
});

test("Resuming the guide avoids walls, benches and palm trunks", () => {
  for (const [x, s] of [
    [-6.42, 23.2],
    [-6.38, 31],
    [-41.9, 406.3],
    [9, 409],
    [-24.6, 409.3],
    [24, 412],
  ]) {
    const w = new Walker();
    const atPort = s > 406;
    w.x = x;
    w.s = s;
    w.mode = atPort ? "quay" : "walk";
    w.toggleWalk();
    for (let i = 0; i < 2400 && w.direction && w.seat === 0; i++) {
      w.tick(0.025, still, false);
      if (w.mode !== "enter") assert.ok(allowed(w.x, w.s));
    }
    if (atPort) assert.ok(Math.abs(w.s - 414) <= 0.003);
    else assert.equal(w.mode, "enter");
  }
});

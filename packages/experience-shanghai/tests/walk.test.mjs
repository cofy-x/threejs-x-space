import assert from "node:assert/strict";
import { test } from "node:test";
import { allowed, length, Walker } from "../src/walk.ts";

const axes = { advance: 0, strafe: 0, pan: 0, tilt: 0, brisk: false };
test("the complete walk passes the kitchen and waits at the sheet", () => {
  const w = new Walker([]);
  assert.ok(length > 80 && length < 120);
  w.toggleWalk();
  let kitchen = false,
    shadow = false;
  for (let i = 0; i < 6000; i++) {
    w.tick(1 / 60, axes, false);
    if (w.x < -6 && Math.abs(w.z + 35) < 0.3) kitchen = true;
    if (w.event > 10 && w.event < 11 && Math.abs(w.z + 50.23) < 0.1) shadow = true;
    assert.ok(allowed(w.x, -w.z, []));
  }
  assert.ok(kitchen && shadow);
  assert.equal(w.seated, true);
  assert.ok(w.height < 1.15);
});
test("a drag takes over immediately, walls and bicycles stop walking", () => {
  const w = new Walker([{ x: 0, z: -4, radius: 0.47 }]);
  w.toggleWalk();
  w.look(0.001, 0);
  assert.equal(w.direction, 0);
  for (let i = 0; i < 120; i++) w.tick(1 / 60, { ...axes, advance: 1 }, true);
  assert.ok(w.z > -3.4);
  assert.equal(w.roll, 0);
  assert.equal(allowed(-4, 34, []), false);
});

test("a bicycle cannot pin a stationary viewer", () => {
  const bike = { x: -2, z: -54.64, radius: 0.136 };
  const w = new Walker([bike]);
  w.x = 4.6;
  w.z = -54.64;
  bike.x = w.x;
  w.tick(1 / 60, axes, false);
  assert.ok(allowed(w.x, -w.z, [bike]));
});
test("nearby actions respond without leaving the lane", () => {
  const w = new Walker([]);
  w.x = 1;
  w.z = -8;
  w.interact();
  assert.equal(w.bell, 1);
  w.x = 0;
  w.z = -81;
  for (const n of [2, 0, 1]) {
    w.interact();
    assert.equal(w.fan, n);
  }
  w.z = -82.53;
  w.interact();
  assert.equal(w.radio, false);
  w.z = -83.28;
  w.interact();
  assert.equal(w.seated, true);
  w.interact();
  assert.equal(w.seated, false);
});
test("auto walk restarts from the chair after standing up", () => {
  const w = new Walker([]);
  w.toggleWalk();
  for (let i = 0; i < 2880; i++) w.tick(1 / 30, axes, false);
  assert.equal(w.prompt, "Stand up");
  w.interact();
  w.toggleWalk();
  w.tick(1 / 30, axes, false);
  assert.ok(w.z > -3 && w.z < -2);
});

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { lane, Walker } from "../src/walk.ts";

const rest = { strafe: 0, advance: 0, pan: 0, tilt: 0, brisk: false };

function travel(walker, seconds, keys = {}, reduced = false) {
  const input = { ...rest, ...keys };
  for (let step = 0; step < seconds * 60; step++) {
    walker.tick(1 / 60, input, reduced);
    assert.ok(Math.abs(walker.x - lane(walker.z)) < 1.531);
    assert.ok(walker.z <= 12 && walker.z >= -29);
  }
}

test("the lane has a continuous tangent at the bends beyond the walk", () => {
  for (const z of [-32, 12]) {
    const incoming = (lane(z) - lane(z - 0.001)) * 1000;
    const outgoing = (lane(z + 0.001) - lane(z)) * 1000;
    assert.ok(Math.abs(incoming - outgoing) < 0.0001);
  }
});

test("automatic travel stops, then starts a return walk facing back down the lane", () => {
  const walker = new Walker();
  walker.toggleWalk();
  travel(walker, 29);
  assert.equal(walker.direction, 0);
  assert.equal(walker.z, -29);
  assert.ok(Math.cos(walker.yaw) > 0.98);
  assert.ok(walker.pitch < 0);
  walker.toggleWalk();
  assert.ok(Math.cos(walker.yaw) < -0.98);
  travel(walker, 34);
  assert.equal(walker.direction, 0);
  assert.equal(walker.z, 12);
  walker.toggleWalk();
  assert.ok(Math.cos(walker.yaw) > 0.98);
  assert.equal(walker.direction, -1);
});

test("looking around preserves automatic movement and releases camera steering", () => {
  const walker = new Walker();
  walker.toggleWalk();
  travel(walker, 2);
  const z = walker.z;
  walker.look(1, -0.3);
  const { yaw, pitch } = walker;
  travel(walker, 3);
  assert.ok(walker.z < z - 3);
  assert.deepEqual([walker.yaw, walker.pitch], [yaw, pitch]);
  travel(walker, 1, { strafe: 1 });
  assert.equal(walker.direction, 0);
});

test("manual travel stays within the kerbs even during brisk diagonal movement", () => {
  const walker = new Walker();
  travel(walker, 22, { strafe: 1, advance: 1, brisk: true });
  assert.equal(walker.z, -29);
  assert.ok(walker.x > lane(walker.z) + 1.5);
  travel(walker, 27, { strafe: -1, advance: -1, brisk: true });
  assert.equal(walker.z, 12);
  assert.ok(walker.x < lane(walker.z) - 1.5);
});

test("diagonal input does not increase walking speed", () => {
  const straight = new Walker(),
    diagonal = new Walker();
  travel(straight, 1, { advance: 1 });
  travel(diagonal, 1, { advance: 1, strafe: 1 });
  assert.ok(Math.abs(straight.distance - diagonal.distance) < 1e-6);
  assert.ok(straight.distance > 1.3 && straight.distance < 1.43);
});

test("reduced motion removes gait without changing the physical route", () => {
  const steady = new Walker(),
    normal = new Walker();
  const heights = new Set();
  for (let i = 0; i < 270; ++i) {
    const input = { ...rest, advance: 1, pan: 0.04 };
    steady.tick(1 / 60, input, true);
    normal.tick(1 / 60, input, false);
    assert.deepEqual([steady.x, steady.z], [normal.x, normal.z]);
    assert.deepEqual([steady.height, Math.abs(steady.sway), Math.abs(steady.roll)], [1.57, 0, 0]);
    assert.ok(Math.abs(normal.height - 1.57) < 0.028);
    heights.add(normal.height);
  }
  assert.ok(heights.size > 100);
});

test("a pause settles and a focus loss clears velocity immediately", () => {
  const walker = new Walker();
  walker.toggleWalk();
  travel(walker, 2);
  walker.toggleWalk();
  travel(walker, 2);
  assert.equal(walker.direction, 0);
  assert.ok(Math.abs(walker.roll) < 0.0001);
  travel(walker, 1, { advance: 1 });
  const { x, z } = walker;
  walker.stop();
  travel(walker, 0.5);
  assert.deepEqual([walker.x, walker.z, walker.height, Math.abs(walker.roll)], [x, z, 1.57, 0]);
});

test("large look and frame deltas stay inside camera and motion limits", () => {
  const walker = new Walker();
  walker.look(20, -12);
  assert.ok(walker.pitch > 1 && walker.pitch < Math.PI / 2);
  walker.look(0, 90);
  assert.ok(walker.pitch < -1 && walker.pitch > -Math.PI / 2);
  walker.tick(30, { ...rest, advance: 1 }, false);
  assert.ok(walker.distance > 0 && walker.distance < 0.2);
});

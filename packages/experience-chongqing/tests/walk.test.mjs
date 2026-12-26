import { strict as assert } from "node:assert";
import { test } from "node:test";
import { flights, floorAt, rise, tread } from "../src/route.ts";
import { clear, routeLength, routePosition, Walker } from "../src/walk.ts";

const idle = { advance: 0, strafe: 0, pan: 0, tilt: 0, brisk: false };

// A sample of lamp bases and other furniture keeps these tests independent
// of WebGL, texture generation and the exact prop count in the scene.
const obstacles = [
  { x: -5.04, z: 44.75, radius: 0.104 },
  { x: -2.99, z: 35.76, radius: 0.104 },
  { x: 1.88, z: 29.32, radius: 0.104 },
  { x: -6.81, z: 4.29, radius: 0.104 },
  { x: -3.95, z: -2, radius: 0.28 },
];

function tick(walker, seconds, keys = {}, reduced = false, furniture = obstacles) {
  const input = { ...idle, ...keys };
  for (let i = 0; i < seconds * 60; i++) {
    walker.tick(1 / 60, input, reduced);
    assert.ok(clear(walker.x, walker.z, furniture));
  }
}

test("each flight descends one riser per tread and meets level paving at either end", () => {
  let height = floorAt(-4, 50);
  assert.ok(height >= 8 && height <= 15);
  for (const [top, count] of flights) {
    assert.ok(Math.abs(floorAt(0, top + 0.001) - height) < 1e-6);
    for (let i = 0; i < count; i++) {
      const z = top - (i + 0.5) * tread;
      assert.ok(Math.abs(floorAt(0, z, true) - (height - rise / 2)) < 1e-6);
      height -= rise;
      assert.ok(Math.abs(floorAt(0, z) - height) < 1e-6);
    }
    assert.ok(Math.abs(floorAt(0, top - count * tread, true) - height) < 1e-6);
  }
  assert.ok(Math.abs(height) < 1e-6);
  assert.equal(floorAt(0, -7), 0);
});

test("auto walk clears the turns, stops at the rail and can return up the stairs", () => {
  for (const fps of [20, 60]) {
    const w = new Walker(obstacles);
    for (const direction of [1, -1]) {
      const start = w.distance;
      w.toggleWalk();
      assert.equal(w.direction, direction);
      for (let frame = 0; frame < fps * 80 && w.direction; frame++) {
        const height = w.height;
        w.tick(1 / fps, idle, false);
        assert.ok(clear(w.x, w.z, obstacles));
        assert.ok(Math.abs(w.height - height) < 0.07);
        assert.ok(Math.abs(w.height - floorAt(w.x, w.z, true) - 1.62) < 0.11);
      }
      const target = routePosition(direction === 1 ? routeLength : 0);
      assert.equal(w.direction, 0);
      assert.ok(Math.hypot(w.x - target.x, w.z - target.z) < 0.07);
      assert.ok(Math.cos(w.yaw) * direction > 0.97);
      assert.ok(w.distance - start > 0.9 * routeLength);
      tick(w, 1);
      assert.ok(Math.abs(w.height - 1.62 - floorAt(w.x, w.z)) < 0.001);
    }
  }
});

test("manual walking follows the view, normalizes diagonals and supports brisk travel", () => {
  const w = new Walker(obstacles);
  const diagonal = new Walker(obstacles);
  const fast = new Walker(obstacles);
  w.yaw = diagonal.yaw = fast.yaw = 0;
  tick(w, 0.5, { advance: 1 });
  tick(diagonal, 0.5, { advance: 1, strafe: 1 });
  tick(fast, 0.5, { advance: 1, brisk: true });
  assert.ok(w.z < 49.5 && w.x === -4);
  assert.ok(diagonal.x > w.x && diagonal.z > w.z);
  assert.ok(Math.abs(w.distance - diagonal.distance) < 1e-6);
  assert.ok(fast.distance > 1.5 * w.distance);
  w.stop();
  w.look(Math.PI / 2, 0);
  const z = w.z;
  tick(w, 0.5, { advance: 1 });
  assert.ok(w.x > -3.5 && Math.abs(w.z - z) < 1e-6);
});

test("the walker stays outside walls, the railing and solid objects", () => {
  assert.equal(clear(-5.1, 49, obstacles), false);
  assert.equal(clear(0, -7.9, obstacles), false);
  assert.equal(clear(-3.95, -2, obstacles), false);
  const w = new Walker(obstacles);
  w.yaw = 0;
  tick(w, 3, { strafe: -1, brisk: true });
  assert.ok(w.x >= -4.89 && w.x < -4.8);
  tick(w, 4, { advance: 1, brisk: true });
  assert.ok(w.z < 44);

  const chair = { x: -4, z: 48, radius: 0.25 };
  const blocked = new Walker([chair]);
  blocked.yaw = 0;
  tick(blocked, 3, { advance: 1 }, false, [chair]);
  assert.ok(blocked.z >= chair.z + chair.radius && blocked.z < 48.6);
  tick(blocked, 1, { strafe: 1, advance: 1 }, false, [chair]);
  assert.ok(blocked.z < chair.z);
});

test("pausing halts travel and looking around releases steering until manual takeover", () => {
  const w = new Walker(obstacles);
  w.toggleWalk();
  tick(w, 3);
  w.toggleWalk();
  const { x, z } = w;
  tick(w, 1);
  assert.deepEqual([w.x, w.z, w.direction], [x, z, 0]);
  w.toggleWalk();
  tick(w, 0.25, { pan: -1, tilt: 1 });
  const { yaw, pitch } = w;
  tick(w, 1);
  assert.deepEqual([w.yaw, w.pitch], [yaw, pitch]);
  assert.ok(w.z < z - 1);
  tick(w, 0.1, { advance: -1 });
  assert.equal(w.direction, 0);
});

test("pausing the return walk preserves its uphill direction", () => {
  const w = new Walker(obstacles);
  Object.assign(w, routePosition(routeLength), { height: 1.62 });
  w.toggleWalk();
  tick(w, 3);
  w.toggleWalk();
  const z = w.z;
  assert.ok(z > -6 && z < 0);
  tick(w, 0.5);
  assert.equal(w.z, z);
  w.toggleWalk();
  assert.equal(w.direction, -1);
  tick(w, 1);
  assert.ok(w.z > z + 1);
});

test("reduced motion removes bob and roll while preserving descent", () => {
  const steady = new Walker(obstacles);
  const normal = new Walker(obstacles);
  tick(steady, 5, { advance: 1 }, true);
  tick(normal, 5, { advance: 1 });
  assert.deepEqual([steady.x, steady.z], [normal.x, normal.z]);
  assert.ok(steady.height < 11.1);
  assert.equal(Math.abs(steady.sway), 0);
  assert.equal(Math.abs(steady.roll), 0);
  assert.ok(Math.abs(normal.roll) > 0);
});

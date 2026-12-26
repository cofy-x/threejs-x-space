import { strict as assert } from "node:assert";
import test from "node:test";
import { bank, frontage } from "../src/layout.ts";
import { Walker, clear, ground, length, route, summit } from "../src/walk.ts";

const idle = { advance: 0, strafe: 0, pan: 0, tilt: 0, brisk: false };
const dt = 1 / 30;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Representative footprints from the well, tree trunks, stone guards
// and bridge ends. The complete list is generated with the browser scene.
const obstacles = [
  { x: frontage(-1, -24) + 0.71, z: -24, radius: 0.59 },
  { x: -6.496, z: -21.3, radius: 0.599 },
  { x: -6.225, z: -29.91, radius: 0.461 },
  { x: 6.52, z: 24.37, radius: 0.509 },
  { x: bank(1, 33.268) + 0.126, z: 33.268, radius: 0.13 },
];
for (const x of [-9.6, 9.6]) {
  for (const z of [-1.255, 1.255]) obstacles.push({ x, z, radius: 0.27 });
}

function tour(walker, direction, check = () => {}) {
  walker.toggleWalk();
  assert.equal(walker.direction, direction);
  const start = walker.time;
  while (walker.direction && walker.time - start < 175) {
    const { x, z } = walker;
    walker.tick(dt, idle, false);
    assert.ok(clear(walker.x, walker.z, obstacles));
    assert.ok(distance(walker, { x, z }) <= 1.3 * dt);
    check(walker);
  }
  assert.equal(walker.direction, 0);
  assert.ok(distance(walker, route(direction > 0 ? length : 0)) < 0.18);
  return walker.time - start;
}

test("the guided walk watches both sides of the crossing and returns from the low dock", () => {
  const w = new Walker(obstacles);
  assert.ok(length >= 80 && length <= 120);
  for (let d = 0; d < length; d += 0.025) {
    const p = route(d);
    assert.ok(clear(p.x, p.z, obstacles));
  }
  const crown = route(summit);
  assert.equal(ground(crown.x, crown.z), 3.88);
  let approach = 0;
  let departure = 0;
  const duration = tour(w, 1, ({ x, z, boatZ, height, yaw }) => {
    if (Math.abs(x) > 0.5 || height < 5.45) return;
    if (z < -0.4 && boatZ > -16 && boatZ < -1 && Math.cos(yaw) > 0.95) approach += dt;
    if (z > 0.4 && boatZ > 6 && boatZ < 16 && Math.cos(yaw) < -0.95) departure += dt;
  });
  assert.ok(approach > 10 && departure > 5);
  assert.ok(duration > 130 && duration < 133);
  assert.ok(w.height < 1.84);
  const back = tour(w, -1);
  assert.ok(back > 81 && back < 85);
  assert.ok(Math.abs(w.height - 2.62) < 0.02);
});

test("manual movement, turning and looking up release steering, including during a detour", () => {
  const w = new Walker(obstacles);
  w.toggleWalk();
  for (let i = 0; i < 20; i++) w.tick(dt, idle, false);
  w.tick(dt, { ...idle, strafe: 1 }, false);
  assert.equal(w.direction, 0);
  w.toggleWalk();
  w.tick(dt, { ...idle, pan: 1 }, false);
  assert.equal(w.direction, 0);
  w.x = 6;
  w.z = 2;
  w.toggleWalk();
  w.look(0, 0.2);
  assert.equal(w.direction, 0);
  w.stop();
  w.tick(dt, idle, true);
  assert.equal(w.x, 6);
  assert.equal(w.z, 2);
  assert.equal(Math.abs(w.roll), 0);
  assert.equal(Math.abs(w.sway), 0);
});

test("free movement respects the alley, parapet, canal edge, obstacles and both dock limits", () => {
  const w = new Walker(obstacles);
  for (let i = 0; i < 150; i++) w.tick(dt, { ...idle, strafe: 1, brisk: true }, true);
  assert.ok(w.z > 31.2 && w.z < 31.5);
  assert.ok(!clear(6, 1.25, obstacles));
  assert.ok(!clear(bank(1, 18), 18, obstacles));
  assert.ok(!clear(frontage(-1, -24) + 0.71, -24, obstacles));
  for (const [side, z] of [
    [-1, -16],
    [1, 34.5],
  ]) {
    w.x = bank(side, z) + side;
    w.z = z;
    w.yaw = (side * Math.PI) / 2;
    for (let i = 0; i < 120; i++) w.tick(dt, { ...idle, advance: 1 }, true);
    assert.ok(clear(w.x, z, obstacles));
    assert.ok(Math.abs(w.x - bank(side, z)) > 1.85);
    assert.ok(!clear(bank(side, z) - side * 2.1, z, obstacles));
    assert.ok(Math.abs(w.height - 1.78) < 0.01);
  }
});

test("Auto walk can rejoin around the abutments, past the well and from both docks", () => {
  for (const [x, z] of [
    [6, 2],
    [-6, 2],
    [4, 34.5],
    [-7, -34],
    [-9, -25],
  ]) {
    const w = new Walker(obstacles);
    assert.ok(clear(x, z, obstacles));
    w.x = x;
    w.z = z;
    tour(w, 1);
  }
  const w = new Walker(obstacles);
  Object.assign(w, route(length));
  tour(w, -1);
});

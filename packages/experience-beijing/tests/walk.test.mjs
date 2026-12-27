import { test } from "node:test";
import assert from "node:assert/strict";
import { Walker, distance, elevation } from "../src/walk.ts";

const world = {
  walls: [
    { x: 24, z: -87, width: 4, depth: 0.56 },
    { x: 18.1, z: -101.35, width: 1.47, depth: 0.91 },
  ],
  obstacles: [{ x: 17, z: -93, radius: 0.23 }],
};
const idle = { advance: 0, strafe: 0, pan: 0, tilt: 0, brisk: false };
function tick(w, n, keys = idle) {
  for (let i = 0; i < n; i++) w.tick(0.02, { ...idle, ...keys }, true);
}
function follow(w) {
  w.toggleWalk();
  for (let i = 0; w.direction && i < 7000; i++) tick(w, 1);
  assert.ok(!w.direction);
  assert.ok(w.nearGlass, `Guide ended at ${w.x}, ${w.z}`);
}
test("walk from the hutong without crossing the screen or a closed door", () => {
  const w = new Walker(world);
  assert.ok(distance > 100 && distance < 150);
  follow(w);
  assert.ok(w.time > 120 && w.time < 135);
  assert.ok(w.steps > 190);
  assert.ok(w.gate > 0.95 && w.door < 0.001);
  assert.ok(w.greeting > 7);
});
test("resume from either side of a closed door and from a long straight", () => {
  for (const [x, z] of [
    [24, -84.6],
    [17, -97.5],
    [20, -98.96],
    [0, -35],
    [18, -102.77],
    [22.85, -95.91],
  ]) {
    const w = new Walker(world);
    Object.assign(w, { x, z, greeting: z < -88 ? 12 : -1 });
    follow(w);
  }
});
test("doors, curtain and steps respond on both sides of the sill", () => {
  const w = new Walker(world);
  Object.assign(w, { x: 24, z: -82.5, yaw: 0 });
  tick(w, 85, { advance: 1 });
  assert.ok(w.z > -84);
  w.interact();
  tick(w, 84, { advance: 1 });
  assert.ok(w.z < -84);
  assert.ok(elevation(24, -84) > elevation(24, -84.4));
  Object.assign(w, { x: 20, z: -99.53, yaw: Math.PI, greeting: 10 });
  w.stop();
  tick(w, 1);
  assert.equal(w.prompt, "Open door");
  w.interact();
  tick(w, 90);
  assert.equal(w.prompt, "Lift curtain");
  w.interact();
  tick(w, 50);
  tick(w, 90, { advance: 1 });
  assert.ok(w.z > -98);
  w.interact();
  tick(w, 100);
  assert.ok(w.door < 0.001);
});
test("guide yields to the walker, steps stop and the eyes can lower", () => {
  const w = new Walker(world);
  w.toggleWalk();
  tick(w, 45);
  tick(w, 50, { strafe: 1 });
  assert.equal(w.direction, false);
  w.stop();
  const steps = w.steps;
  w.crouch = true;
  tick(w, 80);
  assert.equal(w.steps, steps);
  assert.ok(w.height < 1);
});

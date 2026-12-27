import { strict as assert } from "node:assert";
import test from "node:test";
import { Scene } from "three";
import { Bike } from "../src/bike.ts";
import { ratio } from "../src/bike/drivetrain.ts";
import { radius } from "../src/bike/frame.ts";

const tick = 0.01;

function run(bike, steps, { throttle = 0, brake = 0, steer = 0, grade = 0, wind = 0, road = 0.3 } = {}) {
  let distance = 0;
  for (let i = 0; i < steps; i++) {
    bike.step(tick, throttle, brake, steer, grade, wind, road);
    distance += bike.speed * tick;
  }
  return distance;
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `Expected ${expected}, got ${actual}`);
}

test("wheels follow travel while the crank disengages when coasting", () => {
  const bike = new Bike(new Scene());
  const driven = run(bike, 800, { throttle: 1 });
  assert.ok(bike.speed * 3.6 > 12 && bike.speed * 3.6 < 20);
  assert.ok(bike.pedalling);
  close(bike.crank, driven / (radius * ratio));
  const cadenceAngle = bike.crank,
    initial = bike.speed;
  const coasted = run(bike, 300);
  assert.ok(bike.speed < initial && bike.speed > 0);
  assert.equal(bike.pedalling, false);
  assert.equal(bike.crank, cadenceAngle);
  bike.pose(0, 0, 0, 0, 0, 1, 0, 11);
  for (const wheel of ["Front wheel", "Rear wheel"]) {
    close(bike.root.getObjectByName(wheel).rotation.z, -(driven + coasted) / radius);
  }
});

test("coasting responds to gradient, air velocity and rolling resistance", () => {
  const bike = new Bike(new Scene());
  function coast(options) {
    bike.reset();
    bike.speed = 4;
    run(bike, 200, options);
    return bike.speed;
  }
  const flat = coast({});
  assert.ok(coast({ grade: -0.1 }) > 4);
  assert.ok(coast({ grade: 0.1 }) < flat);
  assert.ok(coast({ wind: 3 }) < flat);
  assert.ok(coast({ wind: -3 }) > flat);
  assert.ok(coast({ road: 1 }) < flat);
});

test("the brake overrides pedalling, holds on a slope, and releases on restart", () => {
  const bike = new Bike(new Scene());
  bike.speed = 5;
  const stopped = run(bike, 200, { throttle: 1, brake: 1, grade: -0.08 });
  assert.ok(stopped > 2 && stopped < 4);
  assert.equal(bike.speed, 0);
  assert.equal(bike.crank, 0);
  assert.equal(run(bike, 100, { brake: 1, grade: -0.08 }), 0);
  assert.equal(run(bike, 100, { grade: 0.11 }), 0);
  assert.ok(run(bike, 100, { throttle: 1 }) > 0);
});

test("steering is symmetric, limits high-speed cornering and returns to neutral", () => {
  const bike = new Bike(new Scene());
  function turn(speed, steer) {
    bike.reset();
    bike.speed = speed;
    run(bike, 130, { steer });
    return { yaw: bike.yawRate, lean: bike.lean, angle: bike.steer };
  }
  const left = turn(2, -1),
    right = turn(2, 1),
    fast = turn(8, 1);
  assert.ok(right.yaw > 0 && right.lean > 0);
  close(right.yaw, -left.yaw);
  close(right.lean, -left.lean);
  assert.ok(fast.angle > 0 && fast.angle < right.angle);
  assert.ok(fast.lean < 0.4);
  run(bike, 200);
  assert.ok(Math.abs(bike.yawRate) < 0.0001 && Math.abs(bike.lean) < 0.001);
  bike.reset();
  assert.equal(bike.speed + bike.lean + bike.steer + bike.crank, 0);
});

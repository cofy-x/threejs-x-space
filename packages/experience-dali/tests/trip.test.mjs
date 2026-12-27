import assert from "node:assert/strict";
import test from "node:test";
import { Scene } from "three";
import { Bike } from "../src/bike.ts";
import { Trip, Collisions } from "../src/motion.ts";
import { deck, height, lane, onPier, pier, route, shore, wind } from "../src/world.ts";

function session() {
  const bike = new Bike(new Scene());
  const obstacles = new Collisions();
  const trip = new Trip(bike, obstacles);
  return { trip, bike, obstacles };
}

test("the guide walks, mounts, coasts, parks and reaches a seated view", () => {
  const { trip, bike } = session();
  trip.toggle();
  let fastest = 0,
    coasting = 0;
  for (let i = 0; i < 30000; i++) {
    trip.step(0.01);
    if (trip.riding && trip.mount === 1) {
      const p = route(trip.u);
      assert.ok(Math.hypot(p.x - trip.x, p.z - trip.z) < 1.6);
      fastest = Math.max(fastest, bike.speed);
      if (trip.u > 220 && trip.u < 270 && !bike.pedalling && bike.brake === 0) coasting++;
    }
  }
  assert.ok(fastest > 7 && fastest < 10);
  assert.ok(coasting > 300);
  assert.equal(trip.seated, true);
  assert.equal(trip.auto, false);
  assert.equal(trip.prompt, "Stand up");
  assert.ok(Math.abs(trip.bx - pier) < 1);
  assert.equal(onPier(trip.x, trip.z), true);
  assert.ok(trip.camera(false).y < 1.9);
  trip.interact();
  assert.equal(trip.prompt, "Sit by the lake");
});

test("manual takeover, braking, parking and re-mounting preserve position", () => {
  const { trip, bike } = session();
  trip.place("square");
  assert.equal(trip.prompt, "Ride bicycle");
  trip.interact();
  for (let i = 0; i < 180; i++) trip.step(0.01);
  trip.toggle();
  for (let i = 0; i < 370; i++) trip.step(0.01);
  assert.ok(bike.speed > 1);
  trip.look(-0.36, 0.05);
  assert.equal(trip.auto, false);
  assert.ok(trip.head < 0);
  for (let i = 0; i < 160; i++) trip.step(0.01, 0, 0, false, 1);
  assert.equal(bike.speed, 0);
  const { bx, bz } = trip;
  trip.interact();
  for (let i = 0; i < 130; i++) trip.step(0.01);
  assert.equal(trip.prompt, "Ride bicycle");
  assert.strictEqual(trip.bx, bx);
  assert.strictEqual(trip.bz, bz);
  trip.interact();
  for (let i = 0; i < 160; i++) trip.step(0.01);
  assert.equal(trip.x, bx);
  assert.equal(trip.z, bz);
});

test("rotated wall, water and deck all constrain movement", () => {
  const { obstacles } = session();
  obstacles.add(0, -3, 4, 0.2, Math.PI / 4);
  assert.equal(obstacles.clear(1, -4, 0.23), false);
  assert.equal(obstacles.clear(1, -2, 0.23), true);
  assert.equal(obstacles.clear(pier + 2, shore(pier + 2) - 0.01, 0.3), false);
  assert.equal(obstacles.clear(pier, deck - 10, 0.3), true);
  assert.equal(obstacles.clear(pier, deck - 13, 0.3), false);
});

test("wind advects along the lake breeze and the descent is continuous", () => {
  const t = 5.6;
  assert.ok(Math.abs(wind(30, 0, -354, t) - wind(31.196, 0, -348.956, t + 1)) < 0.13);
  for (let s = 0; s < 252; s += 0.25) {
    const y = height(lane(s), -s),
      next = height(lane(s + 0.25), -s - 0.25);
    assert.ok(Math.abs(y - next) < 0.051);
  }
  assert.equal(height(0, 4.8), 13);
  assert.ok(height(0, -221) > height(0, -232));
});

test("starting a new tour beyond the jetty returns to the courtyard", () => {
  const { trip } = session();
  trip.place("coast");
  const beyond = route(1082);
  trip.x = beyond.x;
  trip.z = beyond.z;
  trip.toggle();
  assert.equal(trip.riding, false);
  assert.equal(trip.auto, true);
  assert.equal(trip.z, 4.8);
});

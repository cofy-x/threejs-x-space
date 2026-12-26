import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { createWorld } from "../src/world.ts";
import { homecoming } from "../src/life/return.ts";
import { grip, radius } from "../src/life/bike.ts";
import { surfaces } from "../src/life/model.ts";

function rig() {
  const world = createWorld();
  const update = homecoming(world, surfaces());
  const lookup = (name) => {
    const object = world.scene.getObjectByName(name);
    assert.ok(object);
    return object;
  };
  const step = (seconds) => {
    update(seconds);
    world.scene.updateMatrixWorld(true);
  };
  return { step, lookup };
}

test("hands follow the actual grips and wheels roll the full distance to the doorway", () => {
  const { step, lookup } = rig();
  const bike = lookup("Homebound bicycle");
  const front = lookup("Front wheel");
  const rear = lookup("Rear wheel");
  const palm = new Vector3();
  const gripPosition = new Vector3();
  step(3);
  const origin = bike.position.x;
  const start = front.rotation.z;
  for (let frame = 181; frame <= 60 * 17; frame++) {
    step(frame / 60);
    for (const side of [-1, 1]) {
      lookup(side < 0 ? "Left hand" : "Right hand").getWorldPosition(palm);
      gripPosition.set(...grip(side)).applyMatrix4(bike.matrixWorld);
      assert.ok(palm.distanceTo(gripPosition) < 0.001);
    }
    for (const axle of [front, rear]) {
      const travel = (start - axle.rotation.z) * radius;
      assert.ok(Math.abs(travel - (bike.position.x - origin)) < 0.00001);
      assert.ok(Math.abs(axle.position.y - radius) < 0.00001);
    }
  }
});

test("one sole stays grounded through walking, the kickstand and the turn", () => {
  const { step, lookup } = rig();
  const left = lookup("Left shoe"),
    right = lookup("Right shoe");
  const previous = new Map();
  const p = new Vector3();
  let worstSlide = 0;
  for (let i = 60 * 3; i <= 60 * 22; i++) {
    step(i / 60);
    let contact = false;
    for (const shoe of [left, right]) {
      shoe.getWorldPosition(p);
      assert.ok(p.y >= 0.078);
      const planted = Math.abs(p.y - 0.079) < 1e-6;
      contact ||= planted;
      if (planted && previous.has(shoe)) worstSlide = Math.max(worstSlide, p.distanceTo(previous.get(shoe)));
      if (planted) previous.set(shoe, p.clone());
      else previous.delete(shoe);
    }
    assert.ok(contact, "No support at " + i / 60);
  }
  assert.ok(worstSlide < 0.003, "Maximum slide in one frame was " + worstSlide);
});

test("the rider looks up, parks and carries the case out of sight", () => {
  const { step, lookup } = rig();
  step(14.16);
  assert.ok(lookup("Head").rotation.z > 0.62);
  step(18.18);
  const bike = lookup("Homebound bicycle");
  const support = new Vector3(0, -0.296, -0.14).applyMatrix4(lookup("Kickstand").matrixWorld);
  assert.ok(Math.abs(support.y) < 0.005);
  const x = bike.position.x;
  step(21.66);
  assert.ok(lookup("Father").position.x > 6);
  assert.ok(lookup("Briefcase").position.x > 6);
  step(24);
  assert.equal(lookup("Father").visible, false);
  assert.equal(lookup("Briefcase").visible, false);
  assert.equal(bike.position.x, x);
  assert.ok(bike.visible);
  step(-1);
  assert.equal(bike.visible, false);
});

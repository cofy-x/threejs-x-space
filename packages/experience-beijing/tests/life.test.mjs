import assert from "node:assert/strict";
import test from "node:test";
import { createWorld } from "../src/world.ts";
import { life } from "../src/life.ts";
import { roadster, radius, tread } from "../src/life/bike.ts";
import { surfaces } from "../src/life/model.ts";
import { tabby } from "../src/life/tabby.ts";

test("wheels, cranks and shoe targets remain linked over a full revolution", () => {
  const bike = roadster(surfaces());
  for (let i = 0; i < 100; i++) {
    const d = i * 0.061;
    const phase = bike.drive(d);
    assert.ok(Math.abs(bike.wheel.rotation.z * radius + d) < 1e-9);
    assert.equal(bike.wheel.rotation.z, bike.rear.rotation.z);
    const left = tread(1, phase),
      right = tread(-1, phase);
    assert.ok(Math.abs(Math.hypot(left[0] - right[0], left[1] - right[1]) - 0.326) < 1e-9);
  }
});

test("the moving roadster leaves two continuous lines, including when passing a pedestrian", () => {
  const scene = life(createWorld());
  const marks = [];
  for (let i = 0; i < 800; i++)
    scene.update(i * 0.02, 0.02, -0.8, -8, -1, (kind, x, z, yaw) => {
      assert.equal(kind, "tire");
      marks.push({ x, z, yaw });
    });
  assert.ok(marks.length >= 4000);
  for (let i = 0; i < marks.length; i += 2) {
    const rear = marks[i],
      front = marks[i + 1];
    assert.ok(Math.abs(Math.hypot(front.x - rear.x, front.z - rear.z) - 1.1) < 1e-8);
    assert.ok(Math.abs(Math.atan2(front.x - rear.x, front.z - rear.z) - front.yaw) < 1e-8);
    if (i > 0)
      for (const j of [i, i + 1])
        assert.ok(Math.hypot(marks[j].x - marks[j - 2].x, marks[j].z - marks[j - 2].z) < 0.032);
  }
  assert.equal(scene.cyclist.visible, false);
  scene.reset();
  assert.equal(scene.cyclist.position.z, -29);
  assert.equal(scene.cyclist.visible, true);
});

test("starting the tour after a long wait brings another cyclist through the lane", () => {
  const scene = life(createWorld());
  for (let i = 0; i < 800; i++) scene.update(i * 0.02, 0.02, 0, 0, -1, () => {});
  assert.equal(scene.cyclist.visible, false);
  scene.update(16, 0.02, 0, 0, -1, () => {}, true);
  assert.equal(scene.cyclist.visible, true);
  assert.ok(scene.cyclist.position.z < -28);
});

test("cat leaves prints only on snow, with rear paws often landing in front tracks", () => {
  const w = createWorld();
  const cat = tabby(surfaces(), w.scene);
  const marks = [];
  const stamp = (kind, x, z, yaw) => {
    assert.equal(kind, "paw");
    assert.ok(z > -96.8);
    assert.ok(Number.isFinite(yaw));
    marks.push({ x, z });
  };
  for (const hz of [30, 50, 60]) {
    marks.length = 0;
    cat.reset();
    const start = cat.root.position.clone();
    for (let i = 0; i < hz * 16; i++) {
      cat.update(i / hz, 1 / hz, 20.15, -91.5, stamp);
      if (i === hz) assert.equal(marks.length, 0);
      if (i === hz * 6) {
        assert.ok(cat.root.position.z > -92.4);
        cat.pet();
      }
    }
    assert.ok(marks.length > 75 && marks.length < 90);
    const repeats = marks.filter(({ x, z }, i) =>
      marks.slice(0, i).some((p) => Math.hypot(x - p.x, z - p.z) < 0.009),
    );
    assert.ok(repeats.length > 27);
    assert.ok(cat.root.position.distanceTo(start) < 1e-6);
    const count = marks.length;
    for (let i = 0; i < hz * 2; i++) cat.update(16 + i / hz, 1 / hz, 20.2, -91.5, stamp);
    assert.equal(marks.length, count);
  }
});

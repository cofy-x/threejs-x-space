import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer";
import {
  initialClock, movement, reserveDuration, springPoint, turn, turnsToWind,
} from "../../src/pieces/tourbillon/movement.ts";
import calibre from "../../src/pieces/tourbillon/train.json" with { type: "json" };
import finishes from "../../src/pieces/tourbillon/finishes.json" with { type: "json" };

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${expected}, got ${actual}`);
}

test("Time · Every mesh pair rolls at equal pitch speed, also while scrubbing backwards", () => {
  for (const second of [-86400, -11.123, -.003, 0, .0025, .9, 3577.7, initialClock, 86399, 172800]) {
    const pose = movement(second, Math.sin(second) * 24);
    const localAngles = { ...pose, Fixed: -pose.Carriage };
    for (const [a, b, left, right] of Object.values(calibre.pairs))
      near(localAngles[a] * left + localAngles[b] * right, 0);
    near(pose.Crown * calibre.bevel[0] + pose.Winding * calibre.bevel[1], 0);
    near(pose.Cannon, pose.Centre);
  }
  near(movement(60, 0).Carriage, -turn);
  near(movement(480, 0).Third, turn);
  near(movement(3600, 0).Cannon, -turn);
  near(movement(43200, 0).Hour, -turn);
  near(movement(28800, 0).Drum, turn);
});

test("Time · Entry and exit banks alternate every eighth of a second", () => {
  const { toothCount, forkLimit, liftFraction, amplitude } = calibre.escapement;
  for (let i = -12; i < 20; i++) {
    const start = movement(i / 8, 0);
    const centre = movement((i + liftFraction / 2) / 8, 0);
    const end = movement((i + liftFraction) / 8, 0);
    const locked = movement((i + .99) / 8, 0);
    const swing = i % 2 ? -1 : 1;
    near(start.Fork, -swing * forkLimit);
    near(centre.Fork, 0);
    near(centre.Balance, 0);
    near(end.Fork, swing * forkLimit);
    near(end.Escape - start.Escape, -Math.PI / toothCount);
    near(end.Carriage, locked.Carriage);
    near(end.Escape, locked.Escape);
    near(movement((i + .5 + liftFraction / 2) / 8, 0).Balance, -swing * amplitude);
  }
});

test("Time · The arbor takes six turns in 27 crown turns and the pawl follows all 48 teeth", () => {
  near(reserveDuration, 48 * 3600);
  near(turnsToWind, 27);
  near(movement(0, turnsToWind).Ratchet, turn * 6);
  near(movement(reserveDuration, 0).Drum, turn * 6);
  const pitch = turnsToWind / (calibre.reserveTurns * calibre.pairs.click[3]);
  for (let i = 0; i <= 96; i++) {
    const turns = pitch * i / 96;
    const click = movement(0, turns).Click;
    near(movement(0, turns + pitch).Click, click);
    near(movement(0, turns - pitch).Leaf, click * .17);
    near(movement(0, turns).Drum, 0);
    assert.ok(click >= -.126 && click < .012);
  }
});

test("Time · At all amplitudes and charges the ribbons keep their anchors, length and turn clearance", () => {
  const swing = calibre.escapement.amplitude / turn;
  for (const [spring, low, high] of [
    [calibre.hairspring, -swing, swing], [calibre.mainspring, 0, calibre.reserveTurns],
  ]) {
    const lengths = [];
    for (let i = 0; i <= 16; i++) {
      const turns = spring.turns + low + i * (high - low) / 16;
      near(springPoint(spring, turns, 1).angle, spring.angle);
      near(springPoint(spring, turns, 1).radius, spring.outer);
      near(springPoint(spring, turns, 0).radius, spring.inner);
      near(springPoint(spring, turns, 0).angle, spring.angle + turn * turns);
      let length = 0;
      let prior;
      for (let j = 0; j <= 8192; j++) {
        const t = j / 8192;
        const { radius, angle } = springPoint(spring, turns, t);
        const x = radius * Math.cos(angle), y = radius * Math.sin(angle);
        if (prior) length += Math.hypot(x - prior.x, y - prior.y);
        prior = { x, y };
        if (t + 1 / turns <= 1)
          assert.ok(springPoint(spring, turns, t + 1 / turns).radius - radius > spring.gauge);
      }
      lengths.push(length);
    }
    assert.ok(Math.max(...lengths) / Math.min(...lengths) < 1.0002);
  }
});

test("Time · The shipping Meshopt export preserves all pivots, finishes and carriage coordinates", async () => {
  const bytes = await readFile(new URL("../../src/assets/tourbillon/time.glb", import.meta.url));
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "");
  for (const name of [...Object.keys(movement(0, 0)), "Fixed", "Reserve", "UpperCage", "RearCrystal", "Crystal"]) {
    const node = scene.getObjectByName(name);
    assert.ok(node, `Missing ${name}`);
    const [x, y] = calibre.axes[name] ?? [0, 0];
    near(node.position.x, x, 1e-6);
    near(node.position.y, y, 1e-6);
    near(node.position.z, 0);
    if (["Escape", "Fork", "Balance", "UpperCage"].includes(name)) assert.equal(node.parent.name, "Carriage");
  }
  const used = new Set();
  let triangles = 0;
  scene.traverse(node => {
    if (!node.isMesh) return;
    const { geometry, material } = node;
    const { position, normal, uv, color } = geometry.attributes;
    const spec = finishes[material.name];
    assert.ok(spec, material.name);
    used.add(material.name);
    if (spec.map) assert.equal(uv.count, position.count);
    if (material.name !== "Crystal") assert.equal(color.count, position.count);
    assert.equal(normal.count, position.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(geometry.index.array.every(i => i < position.count));
    triangles += geometry.index.count / 3;
  });
  assert.deepEqual(used, new Set(Object.keys(finishes)));
  assert.ok(triangles > 0 && triangles < 700000);
});

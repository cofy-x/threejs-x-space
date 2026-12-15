import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer";
import { createMovement } from "../../src/pieces/hummingbird/kinematics.ts";
import { pitches, melody } from "../../src/motion.ts";
import finishes from "../../src/pieces/hummingbird/finishes.json" with { type: "json" };

const path = name => new URL("../../src/assets/hummingbird/" + name, import.meta.url);
const near = (a, b) => assert.ok(Math.abs(a-b) < .000001, `Expected ${b}, got ${a}`);

test("Life · The compressed transfer retains the keyed axes and the baked metal finish", async () => {
  const raw = await readFile(path("life.glb"));
  const glb = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const { scene, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(glb, "");
  assert.equal(animations.length, 0);
  const pose = createMovement().sample(0, 0, pitches, melody);
  const dynamic = new Set(["Pins", "Coil"]);
  for (const { name, parent, position, quaternion, scale } of pose.values()) {
    const obj = scene.getObjectByName(name);
    if (dynamic.has(name)) {
      assert.equal(obj, undefined, name);
      continue;
    }
    assert.ok(obj, name);
    assert.equal(obj.parent, parent ? scene.getObjectByName(parent) : scene, name);
    near(obj.position.distanceTo(position), 0);
    near(obj.scale.distanceTo(scale), 0);
    near(Math.abs(obj.quaternion.dot(quaternion)), 1);
  }
  let count = 0;
  const roughness = new Set();
  const maps = new Set(["barbs"]);
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    const key = obj.material.name;
    const spec = finishes[key];
    assert.ok(spec, key);
    const g = obj.geometry;
    const pos = g.getAttribute("position");
    assert.ok(g.index && g.index.count % 3 === 0);
    count += g.index.count / 3;
    assert.ok(pos.array.every(Number.isFinite));
    assert.equal(pos.count, g.getAttribute("normal").count);
    if (spec.map) {
      maps.add(spec.map);
      assert.equal(pos.count, g.getAttribute("uv").count, key);
    }
    if (key !== "Crystal") assert.equal(pos.count, g.getAttribute("color").count, key);
    if (key === "Metalwork") {
      const contact = g.getAttribute("color");
      for (let i = 0; i < contact.count; i++) roughness.add(contact.getW(i));
    }
  });
  assert.ok(count > 0 && count < 700000);
  assert.ok(roughness.size >= 5 && Math.max(...roughness) < .9, "Metal finish was lost on export");
  for (const map of maps) {
    const bytes = await readFile(path(map+".webp"));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", map);
  }
});

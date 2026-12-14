import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { INITIAL, heightAt } from "../src/game.ts";
import { islands } from "../src/art/islands/terrain.ts";
import { createIslands } from "../src/art/islands.ts";
import { place } from "../src/art/layout.ts";
import { checkSightlines } from "./sightlines.mjs";

const bytes = readFileSync(new URL("../src/assets/islands.glb", import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  "",
);
const { root, update } = createIslands(scene, {
  get: () => new T.MeshStandardMaterial(),
  glow: () => new T.MeshStandardMaterial(),
});
const find = (name) => root.getObjectByName(name);

test("The garden fence stays below the satchel in follow and photo mode", () => {
  checkSightlines({ root, update }, { player: [7, 10] }, [.45, .785, 1.11]);
});

test("The mill, pump, orrery and keel drives retain their contact phases", () => {
  const camera = new T.PerspectiveCamera();
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " differs from " + b);
  const motor = find("Clockwork motor"),
    planets = find("Planetarium");
  const wheel = find("MillRotor"),
    gear = find("MillPinion"),
    drum = find("MillDrum");
  close(wheel.position.distanceTo(gear.position), 0.432 + 0.288);
  close(motor.position.distanceTo(planets.position), ((13 + 36) * 0.014) / 2);
  for (const time of [0.5, 1.43, 4.1, 21, 73]) {
    update({ time, dusk: 0.7, reduced: false, camera });
    assert.ok(wheel.rotation.z > 0 && motor.rotation.y > 0);
    close(wheel.rotation.z * 24, -gear.rotation.z * 16);
    close(gear.rotation.z * 0.176, drum.rotation.z * 0.295);
    close(motor.rotation.y * 13, -planets.rotation.y * 36);
    for (const { name } of islands) {
      const body = find(name);
      const pinion = body.getObjectByName("Outboard pinion"),
        ring = body.getObjectByName("Keel bearing");
      const delta = pinion.position.clone().sub(ring.position);
      const yaw = Math.atan2(delta.x, delta.z);
      const phase = 24 * (yaw - ring.rotation.y) + 8 * (yaw + Math.PI - pinion.rotation.y);
      close(Math.cos(phase), -1);
    }
    update({ time, dusk: 0.7, reduced: true, camera });
    close(wheel.rotation.z, 0);
    close(planets.rotation.y, 0);
  }
});

test("Each permanent cell and connecting stride has ground and room for Pip", () => {
  // Bin the actual baked triangles by horizontal unit square. Only check
  // permanent scenery. Soft leaves and the moving crossings have no role here.
  const bins = new Map();
  const key = (x, z) => Math.floor(x) + 64 * Math.floor(z);
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent || ["spray", "leaf", "herb", "needle"].includes(o.name)) return;
    const { attributes, index } = o.geometry;
    const vertices = Array.from({ length: attributes.position.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(o.matrixWorld),
    );
    const point = (i) => vertices[index ? index.getX(i) : i];
    for (let i = 0; i < (index?.count ?? vertices.length); i += 3) {
      const a = point(i),
        b = point(i + 1),
        c = point(i + 2);
      const tri = new T.Triangle(a, b, c);
      for (let x = Math.floor(Math.min(a.x, b.x, c.x)); x <= Math.max(a.x, b.x, c.x); x++) {
        for (let z = Math.floor(Math.min(a.z, b.z, c.z)); z <= Math.max(a.z, b.z, c.z); z++) {
          const tile = key(x, z);
          if (!bins.has(tile)) bins.set(tile, []);
          bins.get(tile).push(tri);
        }
      }
    }
  });

  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0)),
    hit = new T.Vector3();
  function sample(x, y, z) {
    ray.origin.set(x, y + 1.22, z);
    let level = -Infinity;
    for (const { a, b, c } of bins.get(key(x, z)) ?? []) {
      if (ray.intersectTriangle(a, b, c, false, hit)) level = Math.max(level, hit.y);
    }
    assert.ok(
      level >= y - 0.047 && level <= y + 0.065,
      `Unexpected surface at (${x}, ${z}) at height ${level}`,
    );
  }
  const fixed = (p) => p[1] !== 5 && heightAt(p, INITIAL) !== null;
  for (let v = 1; v <= 10; v++)
    for (let u = 0; u <= 15; u++) {
      if (!fixed([u, v])) continue;
      const [a, y, b] = place([u, v], false);
      for (const p of [
        [u, v],
        [u + 1, v],
        [u, v + 1],
      ]) {
        if (!fixed(p)) continue;
        const [c, , d] = place(p, false);
        const x = (a + c) * 0.5,
          z = (b + d) * 0.5;
        sample(x, y, z);
        for (let k = 0; k < 24; k++)
          sample(x + 0.375 * Math.cos((k * Math.PI) / 12), y, z + 0.375 * Math.sin((k * Math.PI) / 12));
      }
    }
});

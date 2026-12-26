import { strict as assert } from "node:assert";
import test from "node:test";
import * as T from "three";
import { buildBoat } from "../src/boat.ts";
import { center } from "../src/layout.ts";
import { channel } from "../src/water/channel.ts";

test("the scull, crew and hull clear both masonry intrados through a full crossing", (t) => {
  const scene = new T.Scene();
  const boat = buildBoat(scene);
  const p = new T.Vector3();
  const meshes = [];
  scene.traverse((node) => {
    if (node.isMesh) meshes.push(node);
  });
  let clearance = Infinity,
    maximum = 0,
    draft = 0;
  for (const arch of [0, -45]) {
    for (let i = 0; i <= 112; i++) {
      const z = arch - 6 + i * 0.125;
      const state = boat(55 + z / 1.18, z, 1.18);
      assert.ok(Math.abs(state.blade.y) < 0.00001);
      assert.ok(state.blade.z < z - 4);
      if (Math.abs(z - 2.4 - arch) < 1.85) assert.equal(state.stroke, 0);
      scene.updateMatrixWorld();
      for (const mesh of meshes) {
        const vertices = mesh.geometry.getAttribute("position");
        for (let j = 0; j < vertices.count; j++) {
          p.fromBufferAttribute(vertices, j).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(p.z - arch) > 1.44) continue;
          const r = (p.x - center(arch)) / 4.15;
          // Twelve millimeters conservatively accounts for the chord error
          // in the polygonal approximation of the smaller 22-block ring.
          const ceiling = 3.12 * Math.sqrt(1 - r * r) - 0.012;
          clearance = Math.min(clearance, ceiling - p.y);
          maximum = Math.max(maximum, p.y);
          draft = Math.min(draft, p.y);
        }
      }
    }
  }
  t.diagnostic(
    `Highest point ${maximum.toFixed(3)} m, lowest ${draft.toFixed(3)} m, minimum clearance ${clearance.toFixed(3)} m`,
  );
  assert.ok(clearance > 0.91);
  assert.ok(draft < -0.29 && draft > -0.63);
});

test("the wake stays where the bow passed and clears after a route reset", () => {
  const water = channel();
  const history = water.geometry.getAttribute("history");
  const p = water.geometry.getAttribute("position");
  const set = (time, z, x) =>
    water.advance(time, { x, z, yaw: 0, speed: 1, stroke: 1, blade: new T.Vector3(x, 0, z - 4) });
  set(0, -3, 1);
  set(1, -2, 1.4);
  let row = 0;
  while (row < p.count && p.getZ(row) < 0.25) row++;
  assert.equal(p.getZ(row), 0.25);
  const crossing = history.getY(row);
  assert.ok(crossing > 0.4 && crossing < 0.5);
  const origin = history.getX(row);
  set(3, 0, 2);
  set(6, 3, 1);
  assert.equal(history.getX(row), origin);
  assert.equal(history.getY(row), crossing);
  assert.equal(history.getZ(row), 1);
  assert.ok(water.eddies.some((e) => e.z > 0));
  set(0, -70, 1);
  assert.equal(history.getZ(row), 0);
  assert.ok(water.eddies.every((e) => e.z < 0));
});

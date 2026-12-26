import { strict as assert } from "node:assert";
import test from "node:test";
import { MeshStandardMaterial, Raycaster, Vector3 } from "three";
import { buildBanks } from "../src/banks.ts";
import { bank, center } from "../src/layout.ts";
import { ground } from "../src/walk.ts";
import { createWorld } from "../src/world.ts";

// Test the geometry produced by the browser builder without a canvas or
// image loader. Surface maps do not displace the structural vertices.
const world = createWorld();
const materials = Object.fromEntries(
  ["stone", "slate", "wood", "darkWood", "iron", "tile", "ashlar"].map((name) => [
    name,
    new MeshStandardMaterial({ name }),
  ]),
);
buildBanks(world, materials);
world.finish();
world.scene.updateMatrixWorld(true);

function masonryHeight(x, z, up = false) {
  const ray = new Raycaster(new Vector3(x, up ? 0 : 7, z), new Vector3(0, up ? 1 : -1, 0));
  const [hit] = ray.intersectObjects(world.scene.children);
  assert.ok(hit, `No surface at x=${x} z=${z}`);
  return hit.point.y;
}

function followsStone(x, z) {
  const y = masonryHeight(x, z);
  const expected = ground(x, z);
  assert.ok(Math.abs(y - expected) < 0.002, `x=${x} z=${z}: stone at ${y}, walker at ${expected}`);
}

test("the walking height matches the stone on both flights, the summit and both landings", () => {
  // Sample inside each tread, clear of the beveled joints near the middle.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) followsStone(side * (9.4 - (i + 0.5) * 0.43), 0.81);
    followsStone(side * 0.24, -0.72);
    const z = (side > 0 ? 34.5 : -16) + 0.78;
    for (let i = 0; i < 6; i++) followsStone(bank(side, z) - side * (i + 0.5) * 0.29, z);
    followsStone(bank(side, z) - side * 1.96, z);
    assert.ok(masonryHeight(bank(side, z) - side * 2.71, z) < 0);
  }
});

test("both arches respect the conservative clearance envelope in the boat test", () => {
  for (const z of [0, -45]) {
    for (const offset of [-1.7, -1.05, -0.41, 0.14, 0.84, 1.26, 1.67]) {
      const y = masonryHeight(center(z) + offset, z + 0.34, true);
      const expected = 3.12 * Math.sqrt(1 - (offset / 4.15) ** 2);
      assert.ok(y >= expected - 0.012 && y < expected + 0.025, `Unexpected arch height ${y}`);
    }
  }
});

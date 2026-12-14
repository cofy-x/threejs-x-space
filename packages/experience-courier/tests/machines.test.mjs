import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { INITIAL, heightAt } from "../src/game.ts";
import { FITTINGS, LEVEL, SPAN } from "../src/art/layout.ts";
import { createMachines } from "../src/art/machines.ts";
import { checkSightlines } from "./sightlines.mjs";

// Use the production meshes, pivots and animation code without a WebGL context.
const loader = new GLTFLoader();
loader.register(() => ({ name: "HeadlessMaps", loadTexture: async () => new T.Texture() }));
const bytes = readFileSync(new URL("../src/assets/ship.glb", import.meta.url));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
const machines = createMachines(scene, {
  get: () => new T.MeshStandardMaterial(),
  glow: (color, emissiveIntensity) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity }),
});
const find = (name) => machines.root.getObjectByName(name);
const close = (n, expected) => assert.ok(Math.abs(n - expected) < 1e-6, n + " differs from " + expected);
const camera = new T.PerspectiveCamera();
camera.position.set(6, 15, 4);

function pose(state, changes = {}) {
  const game = { ...INITIAL, phase: "playing", ...state };
  machines.update({
    game, time: 2, camera, motion: null, dt: 1 / 60, finale: -1, reduced: false,
    liftY: game.liftHigh ? LEVEL[2] : LEVEL[1], ...changes,
  });
  return game;
}

// At contact one tooth center meets a gap. Measure phase from the actual bearing centers.
function mesh(owner, n, m, spacing) {
  const wheel = find(owner).getObjectByName(n + "-tooth wheel");
  const pinion = find(owner).getObjectByName(m + "-tooth wheel");
  const d = pinion.parent.position.clone().sub(wheel.parent.position);
  close(d.length(), spacing);
  const angle = Math.atan2(n === 40 ? -d.z : d.y, d.x);
  const phase = (angle - wheel.rotation.z) * n + (angle + Math.PI - pinion.rotation.z) * m;
  close(Math.cos(phase), -1);
}

test("Both upper landing shots look over the lift wheels", () => {
  for (const player of [[8, 4], [10, 4]]) {
    for (const core of ["carried", "turntable"]) {
      checkSightlines(machines, { player, liftHigh: true, core, turn: 2 }, [.14, .45, .785, 1.11]);
    }
  }
});

test("The glass dome opens clear of the cargo before pickup", () => {
  const from = { core: "ground" }, to = { core: "carried" };
  const bell = find("Glass bell"), point = new T.Vector3();
  let minimum = Infinity;
  for (let i = 0; i <= 36; i++) {
    pose(from, { motion: { id: "pick", from, to, progress: i / 200 } });
    bell.updateWorldMatrix(true, true);
    bell.traverseVisible((obj) => {
      if (!obj.isMesh) return;
      const vertices = obj.geometry.getAttribute("position");
      for (let j = 0; j < vertices.count; j++) {
        point.fromBufferAttribute(vertices, j).applyMatrix4(obj.matrixWorld);
        minimum = Math.min(minimum, point.distanceTo(machines.cargo.position));
      }
    });
  }
  assert.ok(Number.isFinite(minimum) && minimum > 0.225);
  assert.equal(bell.visible, false);
});

test("The drawbridge pays out cable, rises on early removal and stays latched after locking", () => {
  const from = { core: "carried" }, to = { core: "bridge" };
  const deck = find("Hinged timber span"), winding = find("Winding drum");
  const raised = pose(from);
  const angle = deck.rotation.z;
  assert.equal(heightAt([5, 8], raised), null);
  let paid = 0;
  for (let i = 0; i <= 18; i++) {
    pose(from, { motion: { id: "insert-bridge", from, to, progress: i / 20 } });
    mesh("Postal drawbridge", 24, 12, 0.36);
    assert.ok(-winding.rotation.z >= paid);
    paid = -winding.rotation.z;
  }
  assert.ok(paid > Math.PI * 2);
  pose(to, { motion: { id: "take-bridge", from: to, to: from, progress: 1 } });
  close(deck.rotation.z, angle);
  const grip = new T.Vector3();
  for (const bridgeLocked of [false, true]) {
    const game = pose({ bridgeLocked, core: bridgeLocked ? "carried" : "bridge" });
    assert.equal(heightAt([5, 8], game), 0);
    close(SPAN * Math.tan(deck.rotation.z), LEVEL[1] - LEVEL[0]);
    machines.contact("lockBridge", grip);
    close(grip.x, FITTINGS.lockBridge[0] + (bridgeLocked ? -0.115 : 0.115));
  }
});

test("Lift deck, glass, ropes, gearing and counterweight travel together in both directions", () => {
  const seat = new T.Vector3();
  const ropes = find("Garden lift").children.filter((obj) => obj.name === "Wire rope");
  assert.equal(ropes.length, 4);
  let length;
  for (const liftY of [LEVEL[1], 1.1, 2.7, LEVEL[2], 3.1, LEVEL[1]]) {
    pose({ core: "lift" }, { liftY });
    machines.contact("lift", seat);
    close(seat.y, liftY + 0.61);
    close(machines.cargo.position.distanceTo(seat), 0);
    close(find("Travelling floor").position.y, liftY);
    close(find("Counterweight").position.y + liftY, LEVEL[1] + LEVEL[2] - 0.066);
    const sum = ropes.reduce((total, rope) => total + rope.scale.y, 0);
    length ??= sum;
    close(sum, length);
    mesh("Garden lift", 18, 9, 0.327);
  }
  pose({ core: "carried", liftHigh: true });
  close(find("Travelling floor").position.y, LEVEL[2]);
});

test("Only the traversable turnbridge points east, including repower and lock", () => {
  for (const turnLocked of [false, true]) {
    for (const core of ["turntable", "carried"]) {
      for (let turn = 0; turn < 4; turn++) {
        const game = pose({ turnLocked, core, turn });
        const aligned = find("Rotary bearing").rotation.y === 0;
        assert.equal(aligned, heightAt([11, 2], game) !== null);
        mesh("Indexing bridge", 40, 10, 0.99);
      }
    }
  }
});

test("Replay hides the mailship and beam and moving fittings use private copies", () => {
  const game = { phase: "won", core: "beacon" };
  const rotor = machines.ship.getObjectByName("PropellerPort");
  const source = scene.getObjectByName("PropellerPort");
  const pennant = machines.ship.getObjectByName("MailPennant").children[0].geometry;
  assert.notEqual(pennant, scene.getObjectByName("MailPennant").children[0].geometry);
  close(rotor.position.distanceTo(source.position), 0);
  pose(game, { finale: 11.09 });
  assert.equal(machines.ship.visible, true);
  assert.ok(find("Light through mist").visible);
  mesh("Cape of Last Light", 24, 12, 0.33);
  assert.notEqual(rotor.rotation.x, 0);
  close(source.rotation.x, 0);
  for (const time of [4, 38]) {
    pose(game, { finale: 18, time, reduced: true });
    close(rotor.rotation.x, 0);
    close(find("Armature").rotation.y, 0);
  }
  pose(game, { finale: 0 });
  assert.equal(machines.ship.visible, false);
  assert.equal(find("Light through mist").visible, false);
});

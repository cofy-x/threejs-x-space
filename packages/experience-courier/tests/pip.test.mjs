import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Group, Quaternion, Texture, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createPip } from "../src/art/pip.ts";

// Parse the shipped scene with Three. Only pixel decoding requires a browser.
const bytes = readFileSync(new URL("../src/assets/courier.glb", import.meta.url));
const loader = new GLTFLoader();
loader.register(() => ({ name: "HeadlessMaps", loadTexture: async () => new Texture() }));
const { scene } = await loader.parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "",
);

function actor() {
  const { root, update } = createPip(scene);
  const cargo = new Group();
  const cycle = {
    speed: 0, distance: 0, slope: 0, heading: 0, turn: 0, edge: false, contact: new Vector3(),
  };
  const frame = {
    game: { phase: "playing", core: "ground" }, reduced: false, time: 1, dt: 1 / 60, finale: -1,
  };
  function pose() {
    update(frame, cycle, cargo);
    root.updateMatrixWorld();
  }
  return { root, cargo, cycle, frame, pose, joint: (name) => root.getObjectByName(name) };
}

function minimum(mesh, distance) {
  const point = new Vector3();
  const positions = mesh.geometry.getAttribute("position");
  let value = Infinity;
  for (let i = 0; i < positions.count; ++i) {
    point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
    value = Math.min(value, distance(point));
  }
  return value;
}

test("Pip shares asset buffers but keeps poses and material changes local to one visit", () => {
  const { joint, frame, pose } = actor();
  const original = scene.getObjectByName("LightEyes");
  frame.finale = 12;
  pose();
  const eyes = joint("LightEyes");
  assert.equal(eyes.geometry, original.geometry);
  assert.notEqual(eyes.material, original.material);
  assert.equal(eyes.morphTargetInfluences[eyes.morphTargetDictionary.Joy], 1);
  assert.equal(original.morphTargetInfluences[0], 0);
  assert.equal(scene.getObjectByName("PalmR").parent.name, "ForeR");
  assert.ok(joint("PalmR").position.y > 0.9);
  frame.reduced = true;
  pose();
  assert.ok(joint("PalmR").position.y < 0.5);
});

test("One core passes continuously between the socket, hands and tray at different headings", () => {
  for (const [id, core, heading] of [
    ["pick", "ground", Math.PI - 0.05],
    ["take-lift", "lift", -Math.PI / 2],
    ["insert-turn", "carried", 0.68],
    ["deliver", "carried", 3 * Math.PI],
  ]) {
    const { root, joint, cargo, cycle, frame, pose } = actor();
    root.position.set(2.39, 2, -3);
    cycle.heading = heading;
    cycle.contact.set(0.56 * Math.sin(heading), 0.61, 0.56 * Math.cos(heading)).add(root.position);
    frame.game.core = core;
    const placing = core === "carried";
    const previous = new Vector3();
    const rotation = new Quaternion();
    for (let i = 0; i <= 100; ++i) {
      frame.motion = { id, progress: i / 100 };
      pose();
      const center = cargo.position;
      if (i > 0) {
        assert.ok(previous.distanceTo(center) < 0.1, id + " position jump");
        assert.ok(rotation.angleTo(cargo.quaternion) < 0.21, id + " rotation jump");
      }
      if (placing ? i >= 45 : i <= 18) assert.ok(center.distanceTo(cycle.contact) < 1e-6);
      if (placing ? i <= 2 : i >= 70) {
        const seat = joint("Tray").localToWorld(new Vector3(0, 0.273, 0));
        assert.ok(center.distanceTo(seat) < 1e-6);
      }
      const radius = (point) => point.distanceTo(center);
      if (i === (placing ? 45 : 18)) {
        for (const hand of ["FingersL", "FingersR"]) assert.ok(minimum(joint(hand), radius) < 0.24);
      }
      if (i % 5 === 0) {
        for (const part of ["Head", "Body", "ForeR", "FingersR", "Tray"]) {
          assert.ok(minimum(joint(part), radius) > 0.196, part + " crossed the glass on " + id);
        }
      }
      previous.copy(center);
      rotation.copy(cargo.quaternion);
    }
  }
});

test("A boot stays planted during loaded, unloaded and backward strides on inclines", () => {
  for (const [slope, backward, core] of [[0.116, false, "ground"], [-0.116, true, "carried"]]) {
    const { joint, frame, cycle, pose } = actor();
    Object.assign(cycle, { speed: 1, slope, backward });
    frame.game.core = core;
    const lifted = new Set();
    for (let i = 0; i <= 60; ++i) {
      cycle.distance = i / 60;
      pose();
      const heights = ["BootL", "BootR"].map((boot) => {
        const height = minimum(joint(boot), (point) => point.y - slope * point.z);
        if (height > 0.08) lifted.add(boot);
        return height;
      });
      assert.ok(Math.abs(Math.min(...heights)) < 1e-5);
    }
    assert.equal(lifted.size, 2);
  }
});

test("Gloves stay on the moving lock grip and follow the turntable button into its recess", () => {
  const { joint, cycle, frame, pose } = actor();
  const grip = cycle.contact;
  for (const [progress, angle] of [[0.25, -0.264], [0.47, 0], [0.69, 0.264]]) {
    frame.motion = { id: "lock-bridge", progress };
    grip.set(0, 0.255 + 0.44 * Math.cos(angle), 0.47 + 0.44 * Math.sin(angle));
    pose();
    for (const glove of ["PalmL", "FingersL", "PalmR", "FingersR"]) {
      const distance = minimum(joint(glove), ({ x, y, z }) => {
        const radius = Math.abs(x) > 0.125 ? 0.058 : 0.053;
        return Math.max(Math.abs(x) - 0.149, Math.hypot(y - grip.y, z - grip.z) - radius);
      });
      assert.ok(Math.abs(distance) < 0.002, glove);
    }
  }
  frame.game.core = "turntable";
  cycle.contact.set(0, 0.61, 0.56);
  for (const [progress, depth] of [[0.14, 0], [0.21, 0.04], [0.28, 0]]) {
    frame.motion = { id: "rotate", progress };
    pose();
    const face = cycle.contact.z - 0.2715 + depth;
    const gap = minimum(joint("FingersR"), ({ x, y, z }) =>
      Math.max(face - z, Math.hypot(x, y - 0.32) - 0.065),
    );
    assert.ok(Math.abs(gap) < 0.001);
  }
});

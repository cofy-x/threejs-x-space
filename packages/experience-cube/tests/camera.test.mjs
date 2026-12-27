import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MeshStandardMaterial, PerspectiveCamera, Sphere, Vector3 } from "three";
import { loadSource } from "./load-source.mjs";

const { createDirector, VIEWS } = await loadSource("camera");
const { createPose, duration } = await loadSource("timeline");
const { invertMoves, makeScramble } = await loadSource("cube-state");

const solution = invertMoves(makeScramble(14539));
const corners = [-0.387, 0.387];
const { createCharacter } = await loadSource("character");
const { createArmRig } = await loadSource("arm-rig");

// Use the actual pivots and morph keys. Only the material loader needs a
// stand-in because the Node test runner has no browser image decoder.
const glb = readFileSync(new URL("../src/assets/octo.glb", import.meta.url));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({
  name: "SkipImages",
  loadMaterial: async () => new MeshStandardMaterial(),
}));
const { scene } = await loader.parseAsync(
  glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength),
  "",
);

test("both pupils track a change of target independently of the head tilt", (t) => {
  const character = createCharacter(scene);
  t.after(character.dispose);
  const pose = createPose()(solution, 1.58, 1.58);
  const pupils = ["EyeLeft", "EyeRight"].map((name) => character.root.getObjectByName(name));
  const look = (x, y) => {
    pose.gaze.copy(pose.cubePosition).add(new Vector3(x, y, 0));
    character.update(pose);
    // Read the pivot in mantle space so a nod alone cannot pass the test.
    return pupils.map((eye) => new Vector3(0, 0, 1).applyQuaternion(eye.quaternion));
  };
  const lowLeft = look(-0.258, -0.258);
  const highRight = look(0.258, 0.258);
  for (const [i, start] of lowLeft.entries()) {
    assert.ok(highRight[i].x > start.x + 0.025);
    assert.ok(highRight[i].y > start.y + 0.025);
  }
});

test("the gaze follows the grip and lifts at the end, independently of seek order", (t) => {
  const character = createCharacter(scene);
  t.after(character.dispose);
  const sample = createPose();
  const skin = character.root.getObjectByName("OctoSkin");
  const eye = character.root.getObjectByName("EyeLeft");
  const at = (seconds) => {
    character.update(sample(solution, seconds, seconds));
    return eye.getWorldDirection(new Vector3());
  };
  const start = at(0);
  const turn = at(1.58);
  const finish = at(duration(solution.length));
  assert.ok(finish.y > start.y + 0.2);
  assert.ok(start.distanceTo(turn) > 0.03);
  assert.ok(at(1.58).distanceTo(turn) < 1e-7);
  for (let i = 0; i <= duration(solution.length) * 30; i++) {
    const direction = at(i / 30);
    assert.ok(Math.abs(direction.length() - 1) < 1e-6);
    assert.ok(skin.morphTargetInfluences.every((amount) => amount >= 0 && amount <= 1));
  }
});

test("the wrist arches clear the eyes on bottom turns and during the inspection", (t) => {
  const character = createCharacter(scene);
  t.after(character.dispose);
  const sample = createPose();
  const rig = createArmRig();
  const center = new Vector3();
  const corneas = ["EyeLeftCornea", "EyeRightCornea"].map((name) => {
    const eye = character.root.getObjectByName(name);
    eye.geometry.computeBoundingSphere();
    return eye;
  });
  for (const idle of [0, 1.6]) {
    for (let i = 0; i <= duration(solution.length) * 24; i++) {
      const seconds = i / 24;
      const pose = sample(solution, seconds, seconds + idle);
      character.update(pose);
      rig.update(pose);
      for (const eye of corneas) {
        eye.getWorldPosition(center);
        const radius = eye.geometry.boundingSphere.radius;
        for (const arm of rig.arms) {
          if (!arm.working) continue;
          for (const frame of arm.frames) {
            if (center.distanceToSquared(frame.center) < (radius + frame.radius) ** 2) {
              assert.fail(`arm ${arm.id} touches ${eye.name} at ${seconds}s`);
            }
          }
        }
      }
    }
  }
});

for (const view of VIEWS) {
  test(`${view} keeps both eyes and the moving puzzle in frame on phones and desktops`, (t) => {
    const camera = new PerspectiveCamera(30, 1, 0.055, 80);
    const director = createDirector(camera, new EventTarget(), [], () => {});
    t.after(director.dispose);
    const sample = createPose();
    director.setView(view);
    const character = createCharacter(scene);
    t.after(character.dispose);
    const eyes = ["EyeLeft", "EyeRight"].map((name) => character.root.getObjectByName(name));
    const center = new Vector3();
    const point = new Vector3();
    const check = () => {
      point.project(camera);
      assert.ok(Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98 && point.z < 1);
    };
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      director.resize(width, height);
      const until = duration(solution.length) * 10;
      for (let i = 0; i <= until; i++) {
        const pose = sample(solution, i / 10, i / 10);
        director.update(pose, 0.1, false);
        camera.updateMatrixWorld();
        character.update(pose);
        for (const eye of eyes) {
          eye.getWorldPosition(center);
          // Check the visible aperture, including the edge closest to the lens.
          for (const x of [-0.25, 0.25])
            for (const y of [-0.24, 0.24]) {
              point.set(x, y, 0.18).applyQuaternion(camera.quaternion).add(center);
              check();
            }
        }
        for (const x of corners)
          for (const y of corners)
            for (const z of corners) {
              point.set(x, y, z);
              if (pose.move && Math.sign(point[pose.move.axis]) === pose.move.layer) {
                point.applyQuaternion(pose.layerRotation);
              }
              point.applyQuaternion(pose.cubeRotation).add(pose.cubePosition);
              check();
            }
      }
    }
  });
}

test("free orbit clears the foreground and returns to the chosen camera on reset", (t) => {
  const camera = new PerspectiveCamera(30, 1, 0.055, 80);
  const rock = new Sphere(new Vector3(0, 0.65, 3.66), 0.72);
  let departures = 0;
  const director = createDirector(camera, new EventTarget(), [rock], () => ++departures);
  t.after(director.dispose);
  const pose = createPose()(solution, 0, 0);
  director.resize(1440, 900);
  director.update(pose, 0, true);
  const start = camera.position.clone();
  director.orbit(0.47, -2, 0.01);
  director.update(pose, 0.1, true);
  assert.ok(camera.position.distanceTo(rock.center) >= rock.radius + 0.16);
  assert.ok(camera.position.y > 1.4);
  director.orbit(100, -100, 100);
  director.update(pose, 0.1, true);
  assert.ok(camera.position.y >= 0.68 && camera.position.z > 2);
  assert.equal(departures, 1);
  director.setView("Habitat");
  director.update(pose, 0.1, true);
  assert.ok(camera.position.distanceTo(start) < 1e-8);
});

test("free orbit preserves the short-axis framing on phone rotation", (t) => {
  const camera = new PerspectiveCamera(30, 1, 0.055, 80);
  const director = createDirector(camera, new EventTarget(), [], () => {});
  t.after(director.dispose);
  const pose = createPose()(solution, 1.58, 1.58);
  function resize(w, h) {
    director.resize(w, h);
    director.update(pose, 0, true);
    return Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect);
  }
  const initial = resize(844, 390);
  director.orbit(0.33, 0.07, 0.89);
  director.update(pose, 0, true);
  const position = camera.position.clone();
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [430, 932],
    [932, 430],
  ]) {
    assert.ok(Math.abs(resize(w, h) - initial) < 1e-7);
    assert.ok(camera.position.distanceTo(position) < 1e-7);
  }
});

test("switching onto a moving Cinematic track settles before subsequent seeks", (t) => {
  const sample = createPose();
  const make = () => {
    const camera = new PerspectiveCamera();
    const director = createDirector(camera, new EventTarget(), [], () => {});
    t.after(director.dispose);
    director.resize(1600, 900);
    return { camera, director };
  };
  for (const fps of [15, 30, 60, 120]) {
    const reference = make();
    const switched = make();
    const dt = 1 / fps;
    reference.director.setView("Cinematic");
    switched.director.update(sample(solution, 2, 2), 0, false);
    switched.director.setView("Cinematic");
    for (let i = 0; i <= fps * 2; i++) {
      const time = 2 + i * dt;
      const pose = sample(solution, time, time);
      reference.director.update(pose, dt, false);
      switched.director.update(pose, dt, false);
      const gap = switched.camera.position.distanceTo(reference.camera.position);
      if (i === 0) assert.ok(gap > 0.1, "normal motion should ease between views");
      if (i >= fps) assert.ok(gap < 1e-7, `still chasing the dolly at ${fps} fps`);
    }
    for (const time of [33, 7.04, 52.85, 0]) {
      const pose = sample(solution, time, time);
      const lens = reference.director.update(pose, dt, false);
      const actual = switched.director.update(pose, dt, false);
      assert.ok(switched.camera.position.distanceTo(reference.camera.position) < 1e-7);
      assert.ok(switched.camera.quaternion.angleTo(reference.camera.quaternion) < 1e-7);
      assert.ok(Math.abs(lens.distance - actual.distance) < 1e-7);
    }
  }
});

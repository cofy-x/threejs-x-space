import assert from "node:assert/strict";
import test from "node:test";
import { Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { loadSource } from "./load-source.mjs";

const { createPose, MOVE_SECONDS, INSPECTION_SECONDS } = await loadSource("timeline");
const { createArmRig } = await loadSource("arm-rig");
const { createTentacles } = await loadSource("tentacles");
const faces = [..."LRDUBF"].map((notation, i) => ({
  axis: "xxyyzz"[i],
  layer: i % 2 ? 1 : -1,
  notation,
}));
const moves = faces.flatMap((face) => [-2, -1, 1, 2].map((turns) => ({ ...face, turns })));
const extent = (p) => Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));

function instrument(t, mobile = false) {
  const skin = new MeshStandardMaterial({ vertexColors: true });
  const model = createTentacles(skin, mobile);
  t.after(() => {
    let released = false;
    skin.addEventListener("dispose", () => {
      released = true;
    });
    model.dispose();
    assert.equal(released, false, "shared skin belongs to the mantle");
    skin.dispose();
  });
  return model;
}

// Inspect actual instance transforms, independently of the rig's declared grip.
// In the model the sealing lip is at Y = 1, with its normal along positive Y.
function contacts(root, pose) {
  const cube = new Matrix4()
    .makeRotationFromQuaternion(pose.cubeRotation)
    .setPosition(pose.cubePosition)
    .invert();
  const layer = new Matrix4().makeRotationFromQuaternion(pose.layerRotation).invert();
  const { axis, layer: sign } = pose.move;
  const seals = [];
  const local = new Matrix4(),
    point = new Vector3(),
    normal = new Vector3();
  for (const mesh of root.children.filter((item) => item.isInstancedMesh)) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, local);
      local.premultiply(cube);
      normal.set(0, 1, 0).transformDirection(local);
      point.set(0, 1, 0).applyMatrix4(local);
      const turning = point[axis] * sign > 0.129;
      if (turning) {
        normal.transformDirection(layer);
        point.applyMatrix4(layer);
        local.premultiply(layer);
      }
      if (extent(point) > 0.3875 || extent(normal) < 0.99999) continue;
      if (Math.abs(point.dot(normal) + 0.387) > 0.0005) continue;
      seals.push({ id: mesh.name + i, turning, transform: local.toArray() });
    }
  }
  return seals;
}

test("idle arms cradle the lower front tile and top while the resting arms hug the sand", (t) => {
  const model = instrument(t);
  const sample = createPose();
  const rig = createArmRig();
  for (const ambient of [0, 1.5, 3, 5, 7, 10]) {
    const pose = sample(moves, 0, ambient);
    model.update(pose);
    const inverse = pose.cubeRotation.clone().invert();
    const [front, top, left, right] = model.pads.map(({ center }) =>
      center.clone().sub(pose.cubePosition).applyQuaternion(inverse),
    );
    assert.equal(contacts(model.root, pose).length, 24, "all four pads sealed before reaching");
    assert.ok(front.z > 0.387 && front.y < -0.129);
    assert.ok(top.y > 0.387);
    assert.ok(left.y < -0.387 && right.y < -0.387);
    rig.update(pose);
    for (const arm of rig.arms.filter((arm) => !arm.working)) {
      // The planted portion faces the sand. Lifted tips stay below the cube midpoint.
      const exposed = arm.frames.slice(28);
      assert.ok(exposed.every(({ center, radius }) => center.y + radius < pose.cubePosition.y));
      assert.ok(exposed.some(({ center, radius, normal }) => center.y <= radius && normal.y < -0.8));
    }
  }
});

test("six sealed cups follow the driver while at least two other pads counter the torque", (t) => {
  const model = instrument(t);
  const sample = createPose();
  for (const move of moves) {
    let reference;
    for (const phase of [0.09, 0.16, 0.21, 0.33, 0.41, 0.53, 0.61, 0.73, 0.79, 0.85, 0.91]) {
      const pose = sample([move], MOVE_SECONDS * phase, phase * 2.6);
      model.update(pose);
      const seals = contacts(model.root, pose);
      assert.ok(seals.length >= 12, "at least two pads during a handoff");
      if (phase < 0.33 || phase > 0.73) continue;
      assert.equal(seals.filter((seal) => seal.turning).length, 6);
      assert.ok(seals.filter((seal) => !seal.turning).length >= 12);
      reference ??= seals;
      assert.equal(seals.length, reference.length);
      seals.forEach(({ id, transform }, i) => {
        const initial = reference[i];
        assert.equal(id, initial.id);
        assert.ok(
          transform.every((v, j) => Math.abs(v - initial.transform[j]) < 1e-6),
          `${id} slipped on ${move.notation} ${move.turns} at ${phase}`,
        );
      });
    }
  }
});

test("skin and cup rims clear the stationary block and swept layer corners", (t) => {
  const model = instrument(t);
  const sample = createPose();
  const point = new Vector3(),
    matrix = new Matrix4(),
    cube = new Matrix4();
  for (const move of moves) {
    for (const phase of [0.08, 0.2, 0.31, 0.44, 0.53, 0.62, 0.8, 0.93]) {
      const pose = sample([move], phase * MOVE_SECONDS, phase * 3.8);
      model.update(pose);
      cube.makeRotationFromQuaternion(pose.cubeRotation).setPosition(pose.cubePosition).invert();
      const layer = pose.layerRotation.clone().invert();
      for (const mesh of model.root.children) {
        const positions = mesh.geometry.attributes.position;
        // The soft lip is allowed 0.0002 of compression into the sticker.
        const limit = mesh.isInstancedMesh ? 0.38679 : 0.387;
        for (let instance = 0; instance < mesh.count; instance++) {
          if (mesh.isInstancedMesh) {
            mesh.getMatrixAt(instance, matrix);
            matrix.premultiply(cube);
            if (point.setFromMatrixPosition(matrix).lengthSq() > 1) continue;
          } else matrix.copy(cube);
          for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i).applyMatrix4(matrix);
            if (point[move.axis] * move.layer > 0.129) point.applyQuaternion(layer);
            if (!(extent(point) >= limit)) {
              assert.fail(`${mesh.name} intersects ${move.notation} ${move.turns} at ${phase}`);
            }
          }
        }
      }
    }
  }
});

function checkShaftClearance(solution, idle) {
  const sample = createPose();
  const { arms, update } = createArmRig();
  // The first 18 sections share the muscular collar. Sample the independent
  // shafts at regular intervals, including both sides of each handoff.
  const shafts = arms.map((arm) => arm.frames.filter((_, i) => i >= 18 && i % 3 === 0));
  for (let time = 0; time < solution.length * MOVE_SECONDS + INSPECTION_SECONDS; time += 0.05) {
    update(sample(solution, time, time + idle));
    for (const [i, shaft] of shafts.entries()) {
      for (let j = i + 1; j < shafts.length; j++) {
        for (const a of shaft) {
          for (const b of shafts[j]) {
            if (a.center.distanceToSquared(b.center) < (a.radius + b.radius) ** 2) {
              assert.fail(`arms ${i} and ${j} cross at ${time}s`);
            }
          }
        }
      }
    }
  }
}

test("the eight shafts stay separate beyond the web throughout the opening solve", async () => {
  const { invertMoves, makeScramble } = await loadSource("cube-state");
  checkShaftClearance(invertMoves(makeScramble(14539)), 0);
});

test("all turns clear the support arms on either side of the alternating cube tilt", () => {
  // Changing the starting move flips the tilt of each stroke. Starting the
  // solve after an idle interval also changes the water-driven tip motion.
  checkShaftClearance(moves, 4.2);
  checkShaftClearance([...moves.slice(1), moves[0]], 18.43);
});

test("transported frames and tissue volume remain continuous through every move and inspection", () => {
  const { arms, update } = createArmRig();
  const sample = createPose();
  assert.equal(arms.length, 8);
  const previous = arms.map(({ frames }) =>
    frames.map(() => ({ p: new Vector3(), n: new Vector3() })),
  );
  const rest = [];
  let step = 0;
  for (let index = 0; index <= moves.length; index++) {
    const duration = index < moves.length ? MOVE_SECONDS : INSPECTION_SECONDS;
    for (let frame = 0; frame < 120; frame++) {
      const seconds = index * MOVE_SECONDS + (duration * frame) / 120;
      update(sample(moves, seconds, 4.7 + seconds));
      for (const { frames, id } of arms) {
        let volume = 0;
        for (const [i, { center, normal, tangent, radius }] of frames.entries()) {
          const { p, n } = previous[id][i];
          if (step && !(center.distanceToSquared(p) < 0.0144 && normal.dot(n) > 0.88)) {
            assert.fail(`arm ${id}, ring ${i} jumped at ${seconds}s`);
          }
          if (!(Math.abs(normal.dot(tangent)) < 1e-6 && center.y >= 0)) {
            assert.fail(`invalid frame on arm ${id} at ${seconds}s`);
          }
          p.copy(center);
          n.copy(normal);
          const a = frames[i - 1];
          if (a) volume += center.distanceTo(a.center) * (radius ** 2 + a.radius ** 2);
        }
        rest[id] ??= volume;
        assert.ok(
          Math.abs(volume / rest[id] - 1) < 0.05,
          `volume change on arm ${id} at ${seconds}s`,
        );
      }
      step++;
    }
  }
});

test("seeking is history-independent and the mobile mesh retains the same contact transforms", (t) => {
  const desktop = instrument(t),
    mobile = instrument(t, true);
  const sample = createPose();
  const pose = () => sample(moves, 3.53 * MOVE_SECONDS, 14.1);
  const snapshot = () =>
    desktop.root.children.map((mesh) =>
      (mesh.instanceMatrix ?? mesh.geometry.attributes.position).array.slice(),
    );
  const triangles = (model) =>
    model.root.children.reduce(
      (sum, mesh) => sum + (mesh.count * mesh.geometry.index.count) / 3,
      0,
    );
  desktop.update(pose());
  const expected = snapshot();
  const pad = desktop.pads[0];
  desktop.update(sample([], INSPECTION_SECONDS * 0.47, 23));
  desktop.update(sample(moves, 0, 0));
  desktop.update(pose());
  mobile.update(pose());
  assert.deepEqual(snapshot(), expected);
  assert.equal(desktop.pads[0], pad);
  assert.ok(triangles(mobile) < triangles(desktop));
  assert.deepEqual(contacts(mobile.root, pose()), contacts(desktop.root, pose()));
});

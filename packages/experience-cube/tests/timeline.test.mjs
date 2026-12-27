import assert from "node:assert/strict";
import test from "node:test";
import { Matrix4, Quaternion, Vector3 } from "three";
import { loadSource } from "./load-source.mjs";

const { makeScramble, invertMoves, cubeAtMove } = await loadSource("cube-state");
const { createPose, cueAt, duration, MOVE_SECONDS } = await loadSource("timeline");
const { createPuzzle } = await loadSource("puzzle");

const scramble = makeScramble(14539);
const solution = invertMoves(scramble);

test("a glance precedes the lift, which starts before a turn and settles after the seal releases", () => {
  const sample = createPose();
  const pose = (phase) => sample(solution, phase * MOVE_SECONDS, 0);
  const rest = pose(0);
  const gaze = rest.gaze.clone();
  const height = rest.cubePosition.y;
  assert.ok(pose(0.12).gaze.distanceTo(gaze) > 0.1);
  assert.equal(pose(0.12).effort, 0);
  assert.ok(pose(0.3).cubePosition.y > height);
  assert.equal(pose(0.3).turn, 0);
  assert.ok(Math.abs(pose(0.53).turn - 0.5) < 1e-8);
  assert.equal(pose(0.53).completed, 0);
  assert.equal(pose(0.74).completed, 1);
  assert.ok(pose(0.74).effort > 0);
  assert.equal(pose(0.99).cubePosition.y, height);
});

test("the eye target stays on a moving tile throughout each turn", () => {
  const sample = createPose();
  for (let index = 0; index < solution.length; index++) {
    const target = (fraction) => {
      const pose = sample(solution, (index + fraction) * MOVE_SECONDS, 0);
      return pose.gaze.clone().sub(pose.cubePosition)
        .applyQuaternion(pose.cubeRotation.clone().invert())
        .applyQuaternion(pose.layerRotation.clone().invert());
    };
    const start = target(0.33);
    assert.ok(start.length() > 0.38);
    for (const phase of [0.4, 0.53, 0.68, 0.73]) {
      assert.ok(start.distanceTo(target(phase)) < 1e-7);
    }
  }
});

test("decimal seeks and the final inspection do not introduce a nineteenth turn", () => {
  const n = solution.length;
  for (let i = 0; i <= n; i++) {
    const now = Number((i * MOVE_SECONDS).toFixed(2));
    const cue = cueAt(now, n);
    assert.equal(cue.index, i);
    assert.equal(cue.completed, i);
    assert.ok(cue.fraction < 1e-8);
  }
  const sample = createPose();
  const start = n * MOVE_SECONDS;
  const upright = sample(solution, 0, 0).cubeRotation.clone();
  const midway = sample(solution, (start + duration(n)) / 2, 0);
  assert.equal(midway.move, undefined);
  assert.equal(midway.completed, n);
  assert.ok(midway.cubeRotation.angleTo(upright) > 0.4);
  const end = sample(solution, duration(n), 0);
  assert.equal(end.completed, n);
  assert.ok(end.cubeRotation.angleTo(upright) < 1e-6);
});

test("all 27 blocks and 54 labels agree with the exact snapshots on both sides of each cut", (t) => {
  const puzzle = createPuzzle();
  t.after(puzzle.dispose);
  const [blocks, labels, sand] = puzzle.root.children;
  const sample = createPose();
  const matrix = new Matrix4();
  const block = new Matrix4();
  const position = new Vector3();
  const normal = new Vector3();
  const rotation = new Quaternion();

  for (const seed of [14539, 415, 9]) {
    const start = makeScramble(seed);
    const turns = invertMoves(start);
    puzzle.setSequence(start, turns);
    for (let i = turns.length; i >= 0; --i) {
      const before = (i - 0.1) * MOVE_SECONDS;
      const exact = cubeAtMove(start, turns, i);
      for (const time of i ? [i * MOVE_SECONDS, before] : [0]) {
        puzzle.update(sample(turns, time, time));
        let sticker = 0;
        exact.forEach((piece, id) => {
          blocks.getMatrixAt(id, block);
          position.set(...piece.position).multiplyScalar(0.258);
          assert.ok(position.distanceTo(new Vector3().setFromMatrixPosition(block)) < 1e-6);
          rotation.set(...piece.orientation);
          assert.ok(new Quaternion().setFromRotationMatrix(block).angleTo(rotation) < 1e-6);
          piece.home.forEach((side, axis) => {
            if (!side) return;
            labels.getMatrixAt(sticker++, matrix);
            normal.set(0, 0, 0).setComponent(axis, side).applyQuaternion(rotation);
            assert.ok(normal.distanceTo(new Vector3().setFromMatrixColumn(matrix, 2)) < 1e-6);
            assert.ok(position.distanceTo(new Vector3().setFromMatrixPosition(matrix)) < 1e-6);
          });
        });
        assert.equal(sticker, labels.count);
        assert.ok(sand.count > 0);
      }
    }
  }
});

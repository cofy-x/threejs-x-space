import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./load-source.mjs";

const { createPlayback } = await loadSource("playback");
const { MOVE_SECONDS, INSPECTION_SECONDS } = await loadSource("timeline");
const { cubeAtMove, isSolved } = await loadSource("cube-state");

test("invalid time samples cannot poison the idle clock or an active solve", () => {
  const player = createPlayback(false);
  player.advance(2);
  for (const delta of [NaN, Infinity, -1]) player.advance(delta);
  assert.equal(player.ambient, 2);
  player.toggle();
  player.advance(1.5);
  for (const value of [NaN, Infinity, -Infinity]) {
    player.seek(value);
    player.advance(value);
  }
  player.advance(-1);
  assert.equal(player.playing, true);
  assert.equal(player.time, 1.5);
  assert.equal(player.ambient, 3.5);
  player.seek(-1);
  assert.equal(player.time, 0);
  player.seek(100);
  assert.equal(player.time, player.snapshot().total);
});

test("stepping respects both endpoints, including the final inspection", () => {
  const player = createPlayback(false);
  const { total, solution } = player.snapshot();
  const last = solution.length * MOVE_SECONDS;
  player.step(-1);
  assert.equal(player.time, 0);
  assert.equal(player.moving, true, "stepping back at the opening should leave the animal at rest");
  for (let i = 1; i <= solution.length; i++) {
    player.step(1);
    assert.equal(player.time, i * MOVE_SECONDS);
  }
  for (const seconds of [last, last + INSPECTION_SECONDS / 2, total]) {
    player.seek(seconds);
    player.step(1);
    assert.equal(player.time, seconds);
  }
  player.step(-1);
  assert.equal(player.time, last);
  for (let i = solution.length - 1; i >= 0; i--) {
    player.step(-1);
    assert.equal(player.time, i * MOVE_SECONDS);
  }
  player.seek(7.04);
  player.step(-1);
  assert.equal(player.time, 2 * MOVE_SECONDS);
  player.seek(22.4);
  player.step(-1);
  assert.equal(player.time, 7 * MOVE_SECONDS);
});

test("pause holds the same pose, while an explicit seek or replay resets idle drift", () => {
  const player = createPlayback(false);
  player.advance(9);
  assert.equal(player.time, 0);
  assert.equal(player.ambient, 9);
  player.toggle();
  player.speed = 0.25;
  player.advance(2);
  player.pause();
  player.advance(12);
  assert.equal(player.time, 0.5);
  assert.equal(player.ambient, 9.5);
  player.seek(0.5);
  assert.equal(player.ambient, 0.5);
  player.replay();
  assert.equal(player.ambient, 0);
  assert.equal(player.speed, 0.25);
  assert.equal(player.playing, true);
  const { total } = player.snapshot();
  player.advance(total * 4 + 1);
  assert.equal(player.time, total);
  assert.equal(player.playing, false);
  player.advance(1);
  assert.equal(player.ambient, total + 1);
  player.toggle();
  assert.equal(player.time, 0);
  assert.equal(player.ambient, 0);
  assert.equal(player.playing, true);
});

test("shuffle is repeatable, retains speed and leaves published snapshots intact", () => {
  const first = createPlayback(false);
  const second = createPlayback(false);
  const initial = first.snapshot();
  first.speed = 2;
  for (let i = 0; i < 5; i++) {
    first.toggle();
    first.advance(2);
    const previous = first.snapshot();
    assert.equal(previous.time, 4);
    first.shuffle();
    second.shuffle();
    const { time, playing, speed, scramble, solution } = first.snapshot();
    assert.equal(time, 0);
    assert.equal(playing, false);
    assert.equal(speed, 2);
    assert.equal(previous.playing, true);
    assert.notDeepEqual(scramble, previous.scramble);
    assert.deepEqual(scramble, second.moves.scramble);
    assert.ok(isSolved(cubeAtMove(scramble, solution, solution.length)));
  }
  assert.deepEqual(initial, createPlayback(false).snapshot());
});

test("reduced motion stops ambient drift without disabling requested turns", () => {
  const player = createPlayback(true);
  assert.equal(player.moving, false);
  player.advance(8);
  player.toggle();
  player.advance(1.55);
  assert.equal(player.moving, true);
  assert.equal(player.time, 1.55);
  assert.equal(player.ambient, 0);
  player.pause();
  player.reduced = false;
  assert.equal(player.ambient, player.time);
  assert.equal(player.moving, false);
});

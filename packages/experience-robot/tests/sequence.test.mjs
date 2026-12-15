import assert from "node:assert/strict";
import test from "node:test";
import {
  frameRate,
  hold,
  initialSequence,
  leadIn,
  machines,
  rack,
  speeds,
  stageAt,
  transport,
} from "../src/state/sequence.ts";

const tick = (state, dt) => transport(state, { type: "tick", dt });
const seek = (state, t) => transport(state, { type: "seek", t });
const step = (state, by) => transport(state, { type: "step", by });
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("Every speed uses the current machine's duration and reverses without jumping", () => {
  for (const machine of rack) {
    const ready = transport(initialSequence, { type: "load", machine });
    const backwards = transport(ready, { type: "reverse" });
    assert.deepEqual([backwards.t, backwards.direction, backwards.playing], [1, -1, true]);
    for (const speed of speeds) {
      const run = machines[machine].seconds / speed;
      const active = transport(transport(ready, { type: "play" }), { type: "speed", speed });
      const quarter = tick(active, run / 4);
      close(quarter.t, 0.25);
      const paused = transport(quarter, { type: "pause" });
      assert.equal(tick(paused, 100), paused);
      const reverse = transport(paused, { type: "reverse" });
      assert.equal(reverse.t, paused.t);
      close(tick(reverse, run / 8).t, 0.125);
      const start = tick(reverse, run);
      assert.equal(start.t, 0);
      assert.equal(start.playing, false);
      const end = tick(transport(start, { type: "play" }), run * 2);
      assert.equal(end.t, 1);
      assert.equal(end.playing, false);
      close(tick(transport(end, { type: "play" }), run / 4).t, 0.75);
    }
  }
});

test("Fixed-rate playback stops on the last frame without an extra tick", () => {
  function lastFrame(state, seconds) {
    const count = Math.ceil(seconds * frameRate);
    for (let frame = 1; frame < count; frame++) state = tick(state, 1 / frameRate);
    assert.equal(state.playing, true);
    return tick(state, 1 / frameRate);
  }
  for (const machine of rack) {
    for (const speed of speeds) {
      for (const direction of [1, -1]) {
        const t = direction === 1 ? 0 : 1;
        const start = { ...initialSequence, machine, speed, t, direction, playing: true };
        const end = lastFrame(start, machines[machine].seconds / speed);
        assert.deepEqual([end.t, end.playing], [1 - t, false], `${machine} × ${speed * direction}`);
      }
    }
  }
  const duration = rack.reduce((sum, id) => sum + leadIn + machines[id].seconds + hold, 0);
  const end = lastFrame(transport(initialSequence, { type: "showreel" }), duration);
  assert.deepEqual([end.t, end.playing, end.reel], [1, false, null]);
});

test("Seeking pauses on a stage boundary and stepping lands on exact authored frames", () => {
  for (const machine of rack) {
    const active = { ...initialSequence, machine, playing: true };
    const { seconds, stages } = machines[machine];
    for (const [t, label] of stages) {
      const sample = seek(active, t);
      assert.equal(sample.playing, false);
      assert.equal(stageAt(sample), label);
      if (t > 0) assert.notEqual(stageAt(seek(active, t - 1e-7)), label);
    }
    let state = seek(active, -3);
    const frames = seconds * frameRate;
    for (let index = 0; index <= frames; index++) {
      assert.equal(state.t, index / frames);
      state = step(state, 1);
    }
    assert.equal(state.t, 1);
    assert.equal(step(seek(active, 4), -1).t, (frames - 1) / frames);
    assert.equal(step(active, -1).t, 0);
    assert.equal(step(active, 1).playing, false);
    assert.equal(seek(active, NaN).t, 0);
    for (const dt of [-1, 0, NaN, Infinity]) assert.equal(tick(active, dt), active);
  }
});

test("Loop playback reflects surplus time through either endpoint and across multiple passes", () => {
  const looping = transport({ ...initialSequence, playing: true }, { type: "loop" });
  const duration = machines[looping.machine].seconds;
  const end = tick(looping, duration);
  assert.deepEqual([end.t, end.direction, end.playing], [1, -1, true]);
  assert.deepEqual(tick(end, duration), looping);
  const back = tick(looping, duration * 5.3);
  close(back.t, 0.7);
  assert.equal(back.direction, -1);
  const forward = tick(back, duration * 0.9);
  close(forward.t, 0.2);
  assert.equal(forward.direction, 1);
});

test("A selected assembly survives scrubbing and separation, switching clears it", () => {
  const active = { ...initialSequence, speed: 0.25, playing: true, loop: true };
  assert.equal(transport(active, { type: "follow", on: true }).follow, false);
  const selected = transport(active, { type: "select", name: "front_l" });
  const followed = transport(selected, { type: "follow", on: true });
  const separated = transport(tick(followed, 1), { type: "explode", amount: 2 });
  assert.equal(separated.playing, false);
  const moved = step(seek(separated, 0.62), -1);
  assert.deepEqual([moved.selection, moved.follow, moved.explode], ["front_l", true, 1]);
  assert.equal(transport(moved, { type: "select", name: null }).follow, false);
  const loaded = transport(moved, { type: "load", machine: "onyx" });
  assert.deepEqual(loaded, { ...initialSequence, machine: "onyx", speed: 0.25, loop: true });
});

test("The reel preserves lead-ins, holds and overflow across shots, then stops or hands off", () => {
  const reel = transport(
    { ...initialSequence, machine: "onyx", speed: 2, loop: true },
    { type: "showreel" },
  );
  let elapsed = 0;
  for (const machine of rack) {
    const { seconds } = machines[machine];
    const entry = tick(reel, elapsed + leadIn / 2);
    assert.deepEqual([entry.machine, entry.t, entry.speed], [machine, 0, 1]);
    const middle = tick(reel, elapsed + leadIn + seconds / 2);
    close(middle.t, 0.5);
    const free = transport(middle, { type: "takeover" });
    assert.deepEqual(free, { ...middle, reel: null });
    close(tick(free, seconds / 4).t, 0.75);
    assert.equal(transport(middle, { type: "pause" }).reel, null);
    assert.equal(seek(middle, 0.3).reel, null);
    const tail = tick(reel, elapsed + leadIn + seconds + hold / 2);
    assert.deepEqual([tail.machine, tail.t, tail.playing], [machine, 1, true]);
    elapsed += leadIn + seconds + hold;
  }
  const end = tick(reel, elapsed);
  assert.deepEqual([end.machine, end.t, end.playing, end.reel], [rack.at(-1), 1, false, null]);
});

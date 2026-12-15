import assert from "node:assert/strict";
import test from "node:test";
import { crossed, cues } from "../src/state/cues.ts";
import { initialSequence, rack, speeds, transport } from "../src/state/sequence.ts";
import { driveLoad, motion, rotorSpeed } from "../src/sound/timeline.ts";

function hits(previous, next) {
  return motion(previous, next, true).flatMap(([a, b]) => crossed(next.machine, a, b));
}

test("Irregular playback fires every cue exactly once in both directions at every speed", () => {
  for (const machine of rack) {
    for (const speed of speeds) {
      for (const direction of [-1, 1]) {
        let state = {
          ...initialSequence,
          machine,
          speed,
          direction,
          t: direction < 0 ? 1 : 0,
          playing: true,
        };
        const actual = [];
        let frame = 0;
        while (state.playing) {
          const dt = [1 / 60, 1 / 30, 0.024, 0.083][frame++ % 4];
          const next = transport(state, { type: "tick", dt });
          actual.push(...hits(state, next));
          state = next;
        }
        const expected = direction === 1 ? cues[machine] : cues[machine].toReversed();
        assert.deepEqual(actual, expected, [machine, speed, direction].join(" "));
      }
    }
  }
});

test("Manual commands invalidate history, repeated held samples are silent", () => {
  const previous = { ...initialSequence, t: 0.5, playing: true };
  assert.equal(motion(null, previous, true), null);
  for (const action of [
    { type: "seek", t: 0.965 },
    { type: "pause" },
    { type: "reverse" },
    { type: "step", by: 1 },
    { type: "load", machine: "onyx" },
    { type: "speed", speed: 2 },
    { type: "showreel" },
  ]) {
    const next = transport(previous, action);
    assert.equal(motion(previous, next, false), null);
  }
  assert.equal(motion(previous, { ...previous, machine: "titan" }, true), null);
  assert.deepEqual(hits(previous, previous), []);
  const landed = { ...previous, t: 0.674 };
  assert.equal(hits(previous, landed).at(-1)[0], 0.674);
  assert.deepEqual(hits(landed, { ...landed, t: 0.68 }), []);
});

test("A reflected tick visits the endpoint once and preserves the order on both legs", () => {
  const up = { ...initialSequence, playing: true, loop: true, t: 0.965 };
  const down = { ...up, t: 0.015, direction: -1 };
  const pass = (s, dt) => hits(s, transport(s, { type: "tick", dt })).map(([t]) => t);
  assert.deepEqual(pass(up, 0.83), [0.967, 0.989, 0.989, 0.967, 0.949]);
  assert.deepEqual(pass(down, 0.32), [0.008, 0.008]);
  const justEnabled = transport(up, { type: "tick", dt: 0.83 });
  assert.deepEqual(hits({ ...up, loop: false }, justEnabled), hits(up, justEnabled));
});

test("Drive loads vanish at rest and the two rotors obey the authored coast", () => {
  for (const machine of rack) {
    for (const t of [0, 1]) assert.equal(driveLoad({ machine, t }), 0);
    for (let i = 0; i <= 1000; i++) {
      const load = driveLoad({ machine, t: i / 1000 });
      assert.ok(load >= 0 && load <= 1);
    }
  }
  assert.equal(rotorSpeed(0.002), 0);
  assert.equal(rotorSpeed(0.117), 1);
  assert.equal(rotorSpeed(0.749), 1);
  assert.equal(rotorSpeed(0.987), 0);
  assert.ok(Math.abs(rotorSpeed(0.868) - 0.5) < 1e-10);
});

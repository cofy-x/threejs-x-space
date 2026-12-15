import assert from "node:assert/strict";
import test from "node:test";
import { Director } from "../src/state/director.ts";

function ready() {
  const director = new Director(false, false);
  director.set({ loading: false });
  return director;
}

test("A travel path survives seeks and reversal but never outlives its selection", () => {
  const d = ready();
  assert.equal(d.current.trace, false);
  d.send({ type: "select", name: "front_l" });
  d.set({ trace: true });
  d.send({ type: "seek", t: 0.68 });
  d.send({ type: "reverse" });
  d.send({ type: "select", name: "front_r" });
  assert.equal(d.current.trace, true);
  d.send({ type: "select", name: null });
  assert.equal(d.current.trace, false);
  d.send({ type: "select", name: "front_l" });
  d.set({ trace: true });
  d.send({ type: "load", machine: "titan" });
  assert.equal(d.current.trace, false);
});

test("Clearing or changing a followed part reframes the machine in the prior camera mode", () => {
  for (const mode of ["Cinematic", "Engineering", "Orbit"]) {
    for (const action of [
      { type: "follow", on: false },
      { type: "select", name: null },
      { type: "select", name: "door_l" },
    ]) {
      const d = ready();
      d.view(mode, { view: "Side" });
      d.send({ type: "select", name: "front_l" });
      d.send({ type: "follow", on: true });
      assert.equal(d.current.mode, "Orbit");
      d.send({ type: "seek", t: 1 });
      const { framing } = d.current;
      d.send(action);
      assert.equal(d.current.sequence.follow, false);
      assert.equal(d.current.sequence.t, 1);
      assert.equal(d.current.mode, mode);
      assert.equal(d.current.view, "Side");
      assert.equal(d.current.framing, framing + 1);
    }
  }
});

test("Exploding a close-up fits the assembly and preserves deliberate tracking", () => {
  const d = ready();
  d.view("Macro");
  d.send({ type: "explode", amount: 0.2 });
  assert.equal(d.current.mode, "Engineering");
  d.send({ type: "explode", amount: 0 });
  d.send({ type: "select", name: "door_l" });
  d.send({ type: "follow", on: true });
  d.send({ type: "explode", amount: 1 });
  assert.equal(d.current.sequence.follow, true);
  assert.equal(d.current.mode, "Orbit");
});

test("The explicit showreel exit parks the pose while a camera drag keeps the mechanism moving", () => {
  for (const type of ["pause", "takeover"]) {
    const d = ready();
    d.send({ type: "showreel" });
    d.send({ type: "tick", dt: 7 });
    const { sequence, framing } = d.current;
    d.send({ type });
    assert.equal(d.current.mode, "Orbit");
    assert.equal(d.current.sequence.reel, null);
    assert.equal(d.current.sequence.playing, type === "takeover");
    assert.equal(d.current.sequence.t, sequence.t);
    assert.equal(d.current.framing, framing + Number(type === "pause"));
  }
});

test("Graphics retry preserves the inspection, starts muted and isolates the lost renderer", () => {
  const d = ready();
  d.send({ type: "load", machine: "seraph" });
  d.set({ loading: false, parts: [{ name: "test" }], sound: true, finish: "Brushed titanium" });
  d.view("Engineering", { view: "Rear" });
  d.send({ type: "seek", t: 0.55 });
  d.send({ type: "explode", amount: 0.5 });
  d.send({ type: "select", name: "rotor_l" });
  d.send({ type: "follow", on: true });
  d.send({ type: "play" });
  d.contextLost();
  d.fail(new Error("Late shader error"));
  assert.match(d.current.error, /context was lost/);
  const restored = d.recover();
  assert.equal(restored.current.loading, true);
  assert.equal(restored.current.sound, false);
  assert.equal(restored.current.error, "");
  assert.equal(restored.current.sequence.playing, false);
  assert.equal(restored.current.finish, "Brushed titanium");
  assert.equal(restored.current.parts.length, 0);
  assert.deepEqual(restored.current.sequence, d.current.sequence);
  d.send({ type: "load", machine: "titan" });
  assert.equal(restored.current.sequence.machine, "seraph");
  restored.send({ type: "select", name: null });
  assert.equal(restored.current.mode, "Engineering");
  assert.equal(restored.current.view, "Rear");
});

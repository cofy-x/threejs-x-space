import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL, STAMPS, commands, findPath, heightAt, reducer } from "../src/game.ts";
import { atDestination, destination, fitting, goalPoint } from "../src/journey.ts";

// Histories with the same inventory, stamps, position and machinery have
// identical legal actions. Keep stamp membership, regardless of visit order.
function signature(s) {
  const stamps = s.stamps.reduce((bits, i) => bits | (1 << i), 0);
  return [s.phase, ...s.player, s.core, +s.bridgeLocked, +s.liftHigh, s.turn,
    +s.turnLocked, s.checkpoint, stamps].join("/");
}

test("Every playable position has a route to all three stamps and delivery without a reset", (t) => {
  const start = reducer(INITIAL, { type: "start" });
  const known = new Map([[signature(start), start]]);
  const previous = new Map([[signature(start), []]]);
  const complete = new Set();
  let playable = 0;

  for (const [id, s] of known) {
    if (s.phase === "won") {
      assert.equal(s.core, "beacon");
      assert.equal(s.checkpoint, 3);
      if (s.stamps.length === STAMPS.length) complete.add(id);
      continue;
    }
    playable++;
    assert.notEqual(heightAt(s.player, s), null, id);
    assert.equal(new Set(s.stamps).size, s.stamps.length);
    if (atDestination(s)) {
      assert.ok(commands(s).some(({ id }) => fitting[id] === destination(s)), id);
    } else {
      assert.ok(findPath(s.player, goalPoint(s), s).length, id);
    }
    const [x, z] = s.player;
    const actions = [[x-1,z], [x+1,z], [x,z-1], [x,z+1]].map(to => ({ type: "move", to }));
    actions.push(...commands(s).map(({id}) => ({ type: "interact", id })));
    for (const action of actions) {
      const next = reducer(s, action);
      const target = signature(next);
      if (target === id) continue;
      if (!known.has(target)) {
        known.set(target, next);
        previous.set(target, []);
      }
      previous.get(target).push(id);
    }
  }

  // Search backward from every all-stamp finish. This excludes checkpoint
  // returns, restarting and already completed deliveries with fewer stamps.
  for (const id of complete) {
    for (const from of previous.get(id)) complete.add(from);
  }
  for (const [id, s] of known) {
    if (s.phase === "playing") assert.ok(complete.has(id), id);
  }
  assert.ok(playable > 0);
  t.diagnostic(`Checked ${playable} playable states across all stamp combinations.`);
});

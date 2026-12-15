import assert from "node:assert/strict";
import test from "node:test";
import { reelQueue } from "../src/render/reel.ts";
import { initialSequence } from "../src/state/sequence.ts";

const shot = { ...initialSequence, playing: true, reel: 0 };
const signal = () => new AbortController().signal;

test("Only showreel playback prepares the next rig and the cut reuses it", async () => {
  const loads = [];
  const queue = reelQueue(async (id) => {
    loads.push(id);
    return { id };
  }, assert.fail);
  queue.cue(initialSequence);
  assert.deepEqual(loads, []);
  queue.cue(shot);
  queue.cue({ ...shot, reel: 8 });
  assert.deepEqual(loads, ["titan"]);
  assert.equal((await queue.take("titan", signal())).id, "titan");
  queue.cue({ ...shot, machine: "onyx" });
  assert.deepEqual(loads, ["titan"]);
  queue.clear();
});

test("Leaving the reel aborts an unused request and discards any late decode once", async () => {
  let request;
  const discarded = [];
  const queue = reelQueue(
    async (id, signal) => {
      request = signal;
      return { id };
    },
    (rig) => discarded.push(rig.id),
  );
  queue.cue(shot);
  queue.cue(initialSequence);
  queue.clear();
  assert.equal(request.aborted, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(discarded, ["titan"]);
});

test("An aborted switch cancels its in-flight showreel request without retrying", async () => {
  const controller = new AbortController();
  const loads = [];
  const queue = reelQueue(
    (id, signal) =>
      new Promise((_, reject) => {
        loads.push(id);
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
    assert.fail,
  );
  queue.cue(shot);
  const pending = queue.take("titan", controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.deepEqual(loads, ["titan"]);
});

test("A failed preload is retried on demand and a second failure reaches the caller", async () => {
  let attempts = 0;
  const queue = reelQueue(async () => {
    attempts++;
    throw new Error("offline");
  }, assert.fail);
  queue.cue(shot);
  await assert.rejects(queue.take("titan", signal()), /offline/);
  assert.equal(attempts, 2);
});

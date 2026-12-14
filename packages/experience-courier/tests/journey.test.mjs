import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL, STAMPS, commands, equal, heightAt, objective } from "../src/game.ts";
import { Journey, ENDING, atDestination, destination } from "../src/journey.ts";
import { place, deck, LEVEL } from "../src/art/layout.ts";

function begin() {
  const j = new Journey();
  j.start();
  return j;
}
function settle(j) {
  let frames = 0;
  while (j.busy || j.walking) {
    j.advance(1 / 60);
    assert.ok(++frames < 1200, "An action did not finish");
  }
  if (j.game.phase !== "won")
    assert.deepEqual(j.position, place(j.game.player, j.game.liftHigh));
}
function visit(j, p) {
  j.walkTo(p);
  settle(j);
  assert.deepEqual(j.game.player, p);
}
function use(j, id) {
  assert.ok(commands(j.game).some((c) => c.id === id), "Unavailable action " + id);
  j.interact(id);
  assert.ok(j.busy);
  settle(j);
}
function dock() {
  const j = begin();
  visit(j, STAMPS[0]);
  visit(j, [1,8]);
  use(j, "pick");
  visit(j, [4,7]);
  return j;
}
function garden() {
  const j = dock();
  use(j, "insert-bridge");
  visit(j, [6,7]);
  use(j, "lock-bridge");
  visit(j, [4,7]);
  use(j, "take-bridge");
  visit(j, STAMPS[1]);
  visit(j, [8,6]);
  return j;
}
function terrace() {
  const j = garden();
  use(j, "insert-lift");
  visit(j, [8,5]);
  use(j, "ride");
  use(j, "take-lift");
  visit(j, STAMPS[2]);
  visit(j, [10,3]);
  use(j, "insert-turn");
  return j;
}

test("Both machines keep their gaps impassable until the last animation frame", () => {
  for (const [j, action, gap, far] of [
    [dock(), "insert-bridge", [5,8], [6,8]],
    [terrace(), "rotate", [11,2], [12,2]],
  ]) {
    if (action === "rotate") use(j, "rotate");
    const before = j.game;
    j.interact(action);
    while (j.busy) {
      assert.equal(heightAt(gap, j.game), null);
      j.walkTo(far);
      j.move([1,0]);
      j.interact(action);
      j.interact("deliver");
      assert.deepEqual(j.game.player, before.player);
      assert.equal(j.game.core, before.core);
      j.advance(.07);
    }
    assert.notEqual(heightAt(gap, j.game), null);
    assert.equal(j.walking, false);
    visit(j, far);
  }
});

test("A live transfer pauses in place, and a return cancels only the unfinished work", () => {
  const j = dock();
  j.interact("insert-bridge");
  j.advance(.2);
  j.advance(.2);
  assert.ok(j.motion.progress > 0);
  const t = j.motion.progress;
  j.pause();
  const before = j.game;
  j.advance(64);
  j.interact("take-bridge");
  assert.equal(j.game, before);
  assert.equal(j.motion.progress, t);
  j.pause();
  settle(j);
  j.interact("take-bridge");
  j.advance(.18);
  j.recover();
  j.advance(5);
  assert.equal(j.game.core, "ground");
  assert.equal(j.game.recoveries, 1);
  assert.deepEqual(j.game.stamps, [0]);
  assert.equal(j.motion, null);
  assert.deepEqual(j.position, place(INITIAL.player,false));
});

test("Walking and cancelling a queued path cannot cause remote interactions", () => {
  const j = begin();
  j.walkTo([1,8]);
  j.interact("pick");
  j.pause();
  const position = j.position;
  j.advance(10);
  assert.equal(j.position, position);
  j.pause();
  settle(j);
  assert.equal(j.game.steps,1);
  assert.equal(j.game.core,"ground");
  assert.equal(j.read().target,null);
  j.walkTo([8,5]);
  assert.equal(j.walking,false);
  assert.ok(j.read().notice);
  for (const invalid of [[0,0],[2,0],[.5,0]]) {
    j.move(invalid);
    j.release();
    assert.equal(j.walking,false);
  }
  assert.equal(j.game.steps,1);
});

test("The lift requires boarding and carries Pip in both directions, even across a pause", () => {
  const j = garden();
  use(j,"insert-lift");
  j.interact("ride");
  assert.equal(j.busy,false);
  assert.equal(objective(j.game)[0],"Board the lift");
  visit(j,[8,5]);
  for (const ascending of [true, false, true]) {
    j.interact("ride");
    let last = j.liftY, paused = false;
    while(j.busy) {
      j.advance(.05);
      const y = j.liftY;
      assert.ok(ascending ? y >= last : y <= last);
      assert.equal(y, j.position[1]);
      if (y > .6 && y < 4 && !paused) {
        paused = true;
        j.pause();
        j.advance(28);
        assert.equal(j.liftY, y);
        j.pause();
        j.move([0,-1]);
        j.interact("take-lift");
        assert.equal(j.game.core,"lift");
      }
      last = y;
    }
    assert.ok(paused);
    assert.equal(j.game.liftHigh,ascending);
    use(j,"take-lift");
    assert.equal(j.liftY, ascending ? LEVEL[2] : LEVEL[1]);
    use(j,"insert-lift");
  }
  assert.equal(j.game.checkpoint,2);
});

test("On a long crossing each foot follows the landings and the sloped deck", () => {
  const j = dock();
  use(j,"insert-bridge");
  visit(j,[4,8]);
  j.walkTo([6,8]);
  const start = j.distance;
  while (j.walking) {
    j.advance(.016);
    assert.equal(j.position[1],deck(j.position[0],false));
  }
  assert.ok(Math.abs(j.distance - start - 6) < 1e-5);
});

test("Changing course mid-stride never pulls the courier backwards or adds distance", () => {
  const j = dock();
  use(j, "insert-bridge");
  visit(j, [4,8]);
  const start = j.distance;
  j.walkTo([5,8]);
  for (let frame = 0; frame < 800; frame++) {
    if (frame === 507) j.walkTo([6,8]);
    if (frame === 620) j.move([1,0]);
    if (frame === 714) j.release();
    const [x] = j.position;
    j.advance(.001);
    const progress = j.position[0] - x;
    assert.ok(progress >= 0 && progress < .008, "Discontinuity at frame " + frame);
  }
  settle(j);
  assert.deepEqual(j.game.player, [6,8]);
  assert.ok(Math.abs(j.distance - start - 6) < 1e-6);
});

test("A complete three-stamp delivery, film, successful replay and reset", () => {
  const j = terrace();
  use(j,"rotate");
  use(j,"rotate");
  assert.equal(destination(j.game),"lockTurn");
  visit(j,[12,3]);
  use(j,"lock-turn");
  visit(j,[10,3]);
  use(j,"take-turn");
  visit(j,[14,2]);
  use(j,"deliver");
  assert.equal(j.game.phase,"won");
  assert.deepEqual(j.game.stamps,[0,1,2]);
  const receipt = j.game;
  assert.equal(j.finale,0);
  j.skip();
  assert.equal(j.finale,ENDING);
  const sounds = [];
  j.cue = (name) => sounds.push(name);
  j.replay();
  assert.equal(j.finale,0);
  for(let i=0;i<201;i++) j.advance(.1);
  assert.deepEqual(sounds,["arrive","beacon","answer"]);
  assert.equal(j.game,receipt);
  assert.equal(j.read().filming,false);
  j.restart();
  assert.deepEqual(j.game,INITIAL);
  assert.ok(equal(j.game.player,INITIAL.player));
  assert.equal(j.finale,-1);
});

test("Boarding and an optional return journey never hide the guide to the next stop", () => {
  const j = garden();
  assert.ok(atDestination(j.game));
  use(j, "insert-lift");
  assert.equal(atDestination(j.game), false);
  visit(j, [8,5]);
  assert.ok(atDestination(j.game));
  use(j, "ride");
  use(j, "take-lift");
  for (let i = 0; i < 2; i++) {
    assert.equal(destination(j.game), "turntable");
    assert.equal(commands(j.game)[0].id, "insert-lift");
    assert.equal(atDestination(j.game), false);
    j.recover();
  }
  visit(j, [10,3]);
  assert.ok(atDestination(j.game));
  use(j, "insert-turn");
  use(j, "rotate");
  use(j, "rotate");
  assert.equal(atDestination(j.game), false);
});

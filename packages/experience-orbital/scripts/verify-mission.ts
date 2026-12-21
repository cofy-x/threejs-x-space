import assert from "node:assert/strict";
import { Vector3 } from "three";
import { duration, Mission, type Observation } from "../src/mission.ts";
import { BODIES, createFlight, GUIDED_PULL, LAUNCH_POWER, SIMULATION_STEP, stepFlight } from "../src/space-config.ts";

// Compare the full recorded data, including sets and vectors, across mode changes.
function record(m: Mission) {
  return structuredClone({ flight: m.flight, attempts: m.attempts, observations: m.observations });
}

function freeze(m: Mission, mode: "inspecting" | "photographing") {
  m[mode] = true;
  const state = structuredClone(m);
  m.pause();
  m.launch();
  m.retry();
  m.replayAttempt();
  m.seek(100);
  assert.equal(m.tick(10), undefined);
  assert.deepEqual(structuredClone(m), state, `${mode} must isolate both clocks and all flight data.`);
  m[mode] = false;
}

function attachRecord(event: Observation) {
  // Stand in for the renderer to test attachment retention. Pixel and
  // download checks run in the browser with a real WebGL context.
  event.photo = `test-image-${event.attempt}-${event.index}`;
  event.camera = { position: event.position.toArray(), quaternion: event.attitude.toArray(), fov: 34 };
}

function finish(m: Mission, fps = 60) {
  let ticks = 0;
  while (m.flight.phase === "flying" && ticks < 75 * fps) {
    ticks++;
    const event = m.tick(1 / fps);
    if (!event) continue;
    assert.equal(event, m.observations.at(-1));
    assert.equal(event, m.current?.events.at(-1));
    assert.equal(event.attempt, m.attempts.length - 1);
    assert.equal(event.index, m.index);
    assert.equal(event.time, m.flight.flightTime);
    assert.equal(event.score, m.flight.score);
    assert.deepEqual(event.position, m.flight.position);
    assert.deepEqual(event.velocity, m.flight.velocity);
    assert.notEqual(event.position, m.flight.position);
    assert.notEqual(event.velocity, m.flight.velocity);
    assert.deepEqual(event.attitude, m.frame?.attitude);
    const forward = new Vector3(0, 0, 1).applyQuaternion(event.attitude);
    assert.ok(forward.distanceTo(event.velocity.clone().normalize()) < 1e-9);
    attachRecord(event);
  }
  assert.notEqual(m.flight.phase, "flying");
  return ticks / fps;
}

const guided = new Mission();
guided.launch();
const seconds = finish(guided);
assert.ok(seconds >= 45 && seconds <= 75);
assert.equal(guided.complete, true);
assert.equal(guided.flight.score, 8400);
assert.equal(guided.attempts.length, 1);
const route = guided.current!;
assert.equal(duration(route), 9.625);
assert.equal(route.samples.length, 1156);
assert.equal(route.path.length, route.samples.length);
assert.deepEqual(guided.observations.map(o => [o.id, o.index, o.points]), [
  ["pelagos", 152, 900], ["nyx", 615, 1800], ["helios", 1155, 2700],
]);

const reference = createFlight();
reference.phase = "flying";
reference.position.add(GUIDED_PULL);
reference.velocity.copy(GUIDED_PULL).multiplyScalar(-LAUNCH_POWER);
route.samples.forEach((sample, i) => {
  if (i > 0) stepFlight(reference);
  assert.deepEqual(route.path[i], reference.position);
  assert.deepEqual(sample.position, reference.position);
  assert.deepEqual(sample.velocity, reference.velocity);
  assert.equal(sample.time, reference.flightTime);
  assert.equal(sample.score, reference.score);
});
for (const event of route.events) {
  const body = BODIES.find(b => b.id === event.id)!;
  const distances = route.path.map(p => p.distanceTo(body.position) - body.radius);
  assert.equal(event.closest, Math.min(...distances), "Closest approach must include samples after the shutter.");
}

const immutable = record(guided);
guided.tick(5);
assert.equal(guided.archive, false);
freeze(guided, "photographing");
guided.tick(6);
assert.equal(guided.ending, 11);
assert.equal(guided.archive, true);
guided.launch();
guided.retry();
guided.tick(30);
assert.equal(guided.ending, 11);
assert.deepEqual(record(guided), immutable, "The finale cannot score, record or integrate twice.");

for (const fps of [24, 30, 60, 120, 144]) {
  const mission = new Mission();
  mission.launch();
  for (let i = 0; i < 10 * fps; i++) {
    const event = mission.tick(1 / fps);
    if (event) attachRecord(event);
  }
  assert.equal(mission.observations.length, 1);
  mission.pause();
  assert.equal(mission.flight.phase, "paused");
  const paused = structuredClone(mission);
  mission.tick(5);
  assert.deepEqual(structuredClone(mission), paused);
  mission.pause();
  freeze(mission, "inspecting");
  freeze(mission, "photographing");
  finish(mission, fps);
  assert.deepEqual(record(mission), immutable, `Resume at ${fps} FPS must preserve every sample and attachment.`);
}

const skipped = new Mission();
skipped.launch();
skipped.skipping = true;
assert.equal(finish(skipped), 3 / 60, "Skip must stop once for every observation render.");
assert.deepEqual(record(skipped), immutable);

for (const [pull, phase, firstWorld] of [
  [new Vector3(1, 1, 1), "escaped", "nyx"],
  [new Vector3(1, 0.2, 0.5), "crashed", "helios"],
] as const) {
  const m = new Mission();
  m.launch(pull);
  finish(m);
  assert.equal(m.flight.phase, phase);
  assert.equal(m.observations.length, 1);
  const photo = structuredClone(m.observations[0]);
  const attempt = structuredClone(m.current);
  m.retry();
  assert.equal(m.flight.phase, "ready");
  assert.equal(m.flight.score, 900);
  assert.equal(m.flight.combo, 0);
  assert.equal(m.flight.flightTime, 0);
  assert.deepEqual([...m.flight.visitedBodies], [firstWorld]);
  const retryForecast = m.forecast();
  m.launch();
  finish(m);
  assert.deepEqual(retryForecast.flybys, m.current!.events.map(e => e.id));
  assert.deepEqual(retryForecast.points.at(-1), m.flight.position.toArray(), "Retry preview must end at the last missing world.");
  assert.equal(m.complete, true);
  assert.equal(m.flight.score, 6600, "Combo restarts while completed worlds retain credit.");
  assert.equal(m.attempts.length, 2);
  assert.deepEqual(structuredClone(m.attempts[0]), attempt);
  assert.deepEqual(structuredClone(m.observations[0]), photo);
  assert.deepEqual(m.observations.map(o => o.attempt), [0, 1, 1]);
  assert.deepEqual(m.observations.map(o => o.id), [firstWorld, "pelagos", firstWorld === "nyx" ? "helios" : "nyx"]);
  m.tick(11);
  const beforeReplay = record(m);
  m.replayAttempt();
  assert.equal(m.archive, false);
  m.tick(SIMULATION_STEP * 4);
  assert.equal(m.index, 4);
  m.pause();
  m.tick(2);
  assert.equal(m.index, 4);
  for (const event of m.observations) {
    m.replayAttempt(event.attempt, event.index, false);
    assert.deepEqual(m.frame?.position, event.position);
    assert.equal(m.frame?.time, event.time);
  }
  m.replayAttempt(0, 0);
  m.replay!.speed = .25;
  m.tick(4 * SIMULATION_STEP);
  assert.equal(m.index, 1);
  m.replay!.speed = 4;
  m.tick(SIMULATION_STEP);
  assert.equal(m.index, 5);
  freeze(m, "photographing");
  freeze(m, "inspecting");
  m.seek(-1);
  assert.equal(m.index, 0);
  m.seek(Infinity);
  assert.equal(m.frame, m.attempts[0]!.samples.at(-1));
  m.tick(SIMULATION_STEP);
  assert.equal(m.replay?.attempt, 1);
  assert.equal(m.index, 0, "Replay must start the second attempt at its own launch.");
  m.tick(20);
  assert.equal(m.replay?.playing, false);
  assert.equal(m.frame, m.current?.samples.at(-1));
  m.leaveReplay();
  assert.equal(m.archive, true);
  assert.equal(m.replay, null);
  assert.deepEqual(record(m), beforeReplay);
  m.reset();
  assert.deepEqual(m, new Mission());
}

console.log(`Mission verification passed. Guided playback ${seconds.toFixed(2)} s, ${route.samples.length} samples, 3 observation records.`);
console.log("Verified mode isolation, ending, skip, retry retention, replay across attempts and full reset.");

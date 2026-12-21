import { Matrix4, Quaternion, Vector3 } from "three";
import { BODIES, createFlight, GUIDED_PULL, LAUNCH_POINT, LAUNCH_POWER, predictOrbit, SIMULATION_STEP, stepFlight } from "./space-config.ts";
import type { OrbitFlight } from "./space-config.ts";

export type CameraMode = "System map" | "Chase" | "Cinematic" | "Observatory";
export type Subject = "pelagos" | "nyx" | "helios" | "astra";
export interface Sample {
  position: Vector3;
  velocity: Vector3;
  attitude: Quaternion;
  time: number;
  score: number;
}
export type Observation = Sample & {
  id: string;
  attempt: number;
  index: number;
  points: number;
  closest: number;
  photo?: string;
  camera?: { position: number[]; quaternion: number[]; fov: number };
};
export interface Attempt {
  samples: Sample[];
  path: Vector3[];
  guided: boolean;
  events: Observation[];
}
export interface Replay {
  attempt: number;
  cursor: number;
  playing: boolean;
  speed: number;
}
export const duration = (attempt: Attempt) => (attempt.samples.length - 1) * SIMULATION_STEP;

// Carry the previous local frame around the shortest change in heading.
// In particular there is no world-up singularity at either orbital pole.
function sample(flight: OrbitFlight, previous?: Sample): Sample {
  const { position, velocity, flightTime: time, score } = flight;
  const z = velocity.clone().normalize();
  const attitude = previous?.attitude.clone() ?? new Quaternion();
  if (z.lengthSq()) {
    if (previous) {
      const from = new Vector3(0, 0, 1).applyQuaternion(attitude);
      attitude.premultiply(new Quaternion().setFromUnitVectors(from, z)).normalize();
    } else {
      const x = new Vector3(0, 1, 0).cross(z);
      if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
      x.normalize();
      attitude.setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
    }
  }
  return { position: position.clone(), velocity: velocity.clone(), attitude, time, score };
}

function playbackRate(t: number) {
  const distance = Math.min(Math.abs(t - 1.32), Math.abs(t - 5.29), Math.abs(t - 9.62));
  return 0.095 + 0.124 * Math.min(1, distance / 0.72);
}

export class Mission {
  flight = createFlight();
  attempts: Attempt[] = [];
  observations: Observation[] = [];
  replay: Replay | null = null;
  ending = 0;
  archive = false;
  skipping = false;
  inspecting = false;
  photographing = false;
  private accumulator = 0;

  get current() {
    return this.attempts.at(-1);
  }
  get attempt() {
    return this.replay ? this.attempts[this.replay.attempt] : this.current;
  }
  get index() {
    return this.replay ? Math.round(this.replay.cursor) : (this.current?.samples.length ?? 1) - 1;
  }
  get lastIndex() {
    return (this.attempt?.samples.length ?? 1) - 1;
  }
  get frame() {
    return this.attempt?.samples[this.index];
  }
  get frozen() {
    return this.inspecting || this.photographing || this.archive;
  }
  get complete() {
    return this.flight.phase === "complete";
  }

  forecast(pull = GUIDED_PULL) {
    return predictOrbit(
      LAUNCH_POINT.clone().add(pull),
      pull.clone().multiplyScalar(-LAUNCH_POWER),
      this.flight.visitedBodies,
    );
  }

  launch(pull = GUIDED_PULL) {
    if (this.frozen || this.replay || !["ready", "aiming"].includes(this.flight.phase)) return;
    const f = this.flight;
    f.position.copy(createFlight().position).add(pull);
    f.velocity.copy(pull).multiplyScalar(-LAUNCH_POWER);
    f.phase = "flying";
    const first = sample(f);
    this.attempts.push({ guided: pull === GUIDED_PULL, samples: [first], path: [first.position], events: [] });
    this.accumulator = 0;
  }

  pause() {
    if (this.frozen) return;
    if (this.replay) {
      this.replay.playing = !this.replay.playing;
      if (this.replay.playing && this.index === this.lastIndex) this.replay.cursor = 0;
    } else if (this.flight.phase === "flying") this.flight.phase = "paused";
    else if (this.flight.phase === "paused") this.flight.phase = "flying";
  }

  retry() {
    if (this.replay || this.frozen || !["escaped", "crashed"].includes(this.flight.phase)) return;
    const { visitedBodies, score } = this.flight;
    this.flight = { ...createFlight(), visitedBodies, score };
    this.accumulator = 0;
  }

  reset() {
    Object.assign(this, new Mission());
  }

  replayAttempt(attempt = 0, index = 0, playing = true) {
    if (!this.attempts[attempt] || this.inspecting || this.photographing) return;
    this.archive = false;
    this.replay = { attempt, cursor: 0, speed: this.replay?.speed ?? 1, playing };
    this.seek(index);
  }

  seek(index: number) {
    if (this.replay && !this.photographing && !this.inspecting) {
      this.replay.cursor = Math.max(0, Math.min(index, this.lastIndex));
    }
  }

  leaveReplay() {
    this.replay = null;
    this.archive = this.complete;
  }

  // Stop on the exact scoring sample for the observation render. Residual
  // simulation time stays in the accumulator for the next display frame.
  tick(delta: number): Observation | undefined {
    if (this.frozen) return;
    if (this.replay) {
      const r = this.replay;
      if (r.playing) {
        this.seek(r.cursor + (delta * r.speed) / SIMULATION_STEP);
        if (r.cursor >= this.lastIndex) {
          if (this.attempts[r.attempt + 1]) this.replayAttempt(r.attempt + 1);
          else r.playing = false;
        }
      }
      return;
    }
    if (this.complete) {
      this.ending = Math.min(11, this.ending + delta);
      if (this.ending >= 11) this.archive = true;
      return;
    }
    const f = this.flight;
    const attempt = this.current;
    if (f.phase !== "flying" || !attempt) return;
    this.accumulator += delta * (attempt.guided ? playbackRate(f.flightTime) : 1);
    while ((this.skipping || this.accumulator >= SIMULATION_STEP) && f.phase === "flying") {
      if (!this.skipping) this.accumulator -= SIMULATION_STEP;
      const count = f.visitedBodies.size;
      stepFlight(f);
      const frame = sample(f, attempt.samples.at(-1));
      attempt.samples.push(frame);
      attempt.path.push(frame.position);
      let added: Observation | undefined;
      if (f.visitedBodies.size > count) {
        const id = Array.from(f.visitedBodies).at(-1);
        if (!id) throw new Error("Missing flyby target");
        added = {
          ...frame,
          id,
          attempt: this.attempts.length - 1,
          index: this.index,
          points: 900 * f.combo,
          closest: Infinity,
        };
        this.observations.push(added);
        attempt.events.push(added);
      }
      for (const event of attempt.events) {
        const body = BODIES.find((b) => b.id === event.id);
        if (!body) throw new Error("Unknown flyby target");
        event.closest = Math.min(event.closest, frame.position.distanceTo(body.position) - body.radius);
      }
      if (added) return added;
    }
  }
}

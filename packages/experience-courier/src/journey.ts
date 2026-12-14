import {
  INITIAL, STATIONS, canStep, commands, equal, findPath, heightAt, reducer,
  type Game, type Interaction, type Point,
} from "./game.ts";
import {
  DRAW_X, FITTINGS, LEVEL, SPAN, TURN_X, deck, place,
  type Fitting, type XYZ,
} from "./art/layout.ts";
import type { Motion } from "./art/types";

export const ENDING = 18;
const durations: Record<Interaction, number> = {
  pick: 1.98,
  "insert-bridge": 3.65,
  "take-bridge": 2.28,
  "lock-bridge": 1.42,
  "insert-lift": 2.24,
  "take-lift": 2.02,
  ride: 2.5,
  "insert-turn": 2.35,
  rotate: 1.78,
  "take-turn": 2.18,
  "lock-turn": 1.42,
  deliver: 2.42,
};
export const fitting: Record<Interaction, Fitting> = {
  pick: "parcel",
  "insert-bridge": "bridge",
  "take-bridge": "bridge",
  "lock-bridge": "lockBridge",
  "insert-lift": "lift",
  "take-lift": "lift",
  ride: "lift",
  "insert-turn": "turntable",
  rotate: "turntable",
  "take-turn": "turntable",
  "lock-turn": "lockTurn",
  deliver: "beacon",
};

export function destination(s: Game): Fitting {
  if (s.core === "ground") return "parcel";
  if (s.core === "bridge") return s.bridgeLocked ? "bridge" : "lockBridge";
  if (!s.bridgeLocked) return "bridge";
  if (!s.liftHigh || s.core === "lift") return "lift";
  if (s.core === "turntable")
    return s.turnLocked || s.turn !== 2 ? "turntable" : "lockTurn";
  return s.turnLocked ? "beacon" : "turntable";
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
function smooth(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}
function between(a: XYZ, b: XYZ, t: number): XYZ {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function distance(a: XYZ, b: XYZ) {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}
function turn(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
function heading(from: XYZ, to: XYZ) {
  return Math.atan2(to[0] - from[0], to[2] - from[2]);
}
function stride(t: number, start: boolean, stop: boolean) {
  // The integral of a short acceleration, cruise, and braking phase.
  const ramp = .22, left = start ? ramp : 0, right = stop ? ramp : 0;
  const cruise = 1 / (1 - .5 * (left + right));
  if (t < left) return .5 * cruise * t * t / left;
  if (t > 1 - right) return 1 - .5 * cruise * (1 - t) ** 2 / right;
  return (t - left * .5) * cruise;
}

interface Walk {
  to: Point;
  start: XYZ;
  finish: XYZ;
  seconds: number;
  length: number;
  yaw: number;
  depart: boolean;
  progress: number;
}
interface Use {
  motion: Motion;
  start: XYZ;
  stand: XYZ;
  look: number;
  yaw: number;
  approach: number;
  duration: number;
  retreat: number;
  elapsed: number;
}
export interface Summary {
  game: Game;
  walking: boolean;
  using: Interaction | null;
  filming: boolean;
  target: Point | null;
  notice: string;
}
export type Cue = Interaction | "stamp" | "step" | "answer" | "beacon" | "seat" | "latch" | "arrive";

// The reducer is the only authority on navigation, inventory and checkpoints.
// This clock stages an allowed action, animates it, then commits it exactly
// once. There is no timeout that can unlock a bridge while the page is idle.
export class Journey {
  private state: Game = INITIAL;
  private step: Walk | null = null;
  private use: Use | null = null;
  private queue: Point[] = [];
  private held: Point | null = null;
  private buffered: Point | null = null;
  private seconds = 0;
  private elapsed = 0;
  private remaining = 0;
  private notice = "";
  private target: Point | null = null;
  private readonly listeners = new Set<() => void>();
  private snapshot: Summary = {
    game: INITIAL, walking: false, using: null, filming: false, target: null, notice: "",
  };
  reduced = false;
  finale = -1;
  time = 0;
  position: XYZ = place(INITIAL.player, false);
  heading = -.34;
  turning = 0;
  distance = 0;
  speed = 0;
  slope = 0;
  cue: (sound: Cue) => void = () => undefined;

  get game() { return this.state; }
  get liftY() {
    const move = this.motion;
    const lower = LEVEL[1], upper = LEVEL[2];
    if (move?.id !== "ride") return this.display.liftHigh ? upper : lower;
    const fraction = smooth((move.progress - .08) / .83);
    return lerp(lower, upper, move.from.liftHigh ? 1 - fraction : fraction);
  }
  get walking() { return !!this.step; }
  get backward() { return !!this.use && this.use.elapsed > this.use.approach + this.use.duration; }
  get busy() { return !!this.use; }
  get active() { return this.state.phase === "playing"; }
  get motion() {
    const use = this.use;
    if (!use || use.elapsed < use.approach || use.elapsed > use.approach + use.duration) return null;
    return use.motion;
  }
  get display() {
    const use = this.use;
    return use && use.elapsed > use.approach + use.duration ? use.motion.to : this.state;
  }
  get edge() {
    const p = this.state.player;
    return !this.use && !this.step && !this.reduced && this.elapsed > 2 &&
      heightAt([p[0] + Math.round(Math.sin(this.heading)), p[1] + Math.round(Math.cos(this.heading))], this.state) === null;
  }
  get evening() {
    const s = this.state;
    if (s.phase === "won" || s.turnLocked || s.player[0] >= 12) return 1;
    if (s.checkpoint >= 2 || s.liftHigh) return .68;
    if (this.motion?.id === "ride" && !s.liftHigh) return lerp(.34, .68, this.motion.progress);
    return s.bridgeLocked ? .34 : 0;
  }
  subscribe = (callback: () => void) => {
    this.listeners.add(callback);
    return () => { this.listeners.delete(callback); };
  };
  read = () => this.snapshot;
  private report() {
    this.snapshot = {
      game: this.state, walking: !!this.step, using: this.use?.motion.id ?? null,
      filming: this.finale >= 0 && this.finale < ENDING, target: this.target, notice: this.notice,
    };
    this.listeners.forEach((notify) => notify());
  }
  hint(text: string) {
    this.notice = text;
    this.remaining = text ? 2.6 : 0;
    this.report();
  }
  start() {
    if (this.state.phase !== "ready") return;
    this.state = reducer(this.state, { type: "start" });
    this.elapsed = 0;
    this.report();
  }
  release() {
    this.held = null;
  }
  private stop() {
    this.release();
    this.buffered = this.target = null;
    this.queue = [];
  }
  pause() {
    if (!this.active && this.state.phase !== "paused") return;
    this.stop();
    this.state = reducer(this.state, { type: "pause" });
    this.report();
  }
  private restore() {
    this.stop();
    this.use = this.step = null;
    this.finale = -1;
    this.position = place(this.state.player, this.state.liftHigh);
    this.turning = this.distance = this.speed = this.slope = this.elapsed = 0;
    this.heading = -.34;
    this.hint("");
  }
  restart() {
    this.state = reducer(this.state, { type: "reset" });
    this.time = this.seconds = 0;
    this.restore();
  }
  recover() {
    if (this.state.phase === "paused") this.state = reducer(this.state, { type: "pause" });
    if (!this.active) return;
    this.state = reducer(this.state, { type: "recover" });
    this.restore();
    this.hint("Back at the checkpoint. Your cargo is safe.");
  }
  replay() {
    if (this.state.phase !== "won") return;
    this.finale = 0;
    this.cue("arrive");
    this.report();
  }
  skip() {
    if (this.state.phase !== "won") return;
    this.finale = ENDING;
    this.report();
  }
  move(direction: Point) {
    if (!this.active || this.use) return;
    this.stop();
    this.held = direction;
    this.buffered = direction;
    if (!this.step) this.next(true);
    this.report();
  }
  walkTo(point: Point) {
    if (!this.active || this.use) return;
    const start = this.step?.to ?? this.state.player;
    this.stop();
    if (equal(point, start)) {
      this.report();
      return;
    }
    const path = findPath(start, point, this.state);
    if (!path.length) {
      this.hint("No open path yet. Check the crossing.");
      return;
    }
    this.target = point;
    this.queue = path;
    if (!this.step) this.next(true);
    this.report();
  }
  private next(depart: boolean) {
    const current = this.state.player;
    const dir = this.buffered ?? this.held;
    this.buffered = null;
    const to: Point | undefined = dir ? [current[0] + dir[0], current[1] + dir[1]] : this.queue.shift();
    if (!to || !canStep(current, to, this.state)) {
      if (to) {
        this.heading += turn(this.heading, Math.atan2(to[0] - current[0], to[1] - current[1]));
        this.hint("The path ends here.");
      }
      this.stop();
      this.speed = 0;
      return;
    }
    const start = place(current, this.state.liftHigh);
    const finish = place(to, this.state.liftHigh);
    const length = distance(start, finish);
    const pace = this.state.core === "carried" ? 3.04 : 3.56;
    this.step = { to, start, finish, length, seconds: length / pace, yaw: this.heading, progress: 0, depart };
    this.elapsed = 0;
    if (this.notice === "The path ends here.") this.notice = "";
  }
  interact(id: Interaction) {
    if (!this.active || this.step || this.use || !commands(this.state).some((c) => c.id === id)) return;
    const from = this.state;
    const to = reducer(from, { type: "interact", id });
    const start = this.position;
    const housing = FITTINGS[fitting[id]];
    // Approach levers and lift controls from the work side, clear of the
    // winch and guide rails. The freestanding parcel opens on all sides.
    const pad = place(STATIONS[fitting[id]], from.liftHigh);
    const look = heading(id === "pick" ? start : pad, housing);
    const reach = id.startsWith("lock") ? .47 : .56;
    const stand: XYZ = id === "ride" ? start : [
      housing[0] - reach * Math.sin(look), start[1], housing[2] - reach * Math.cos(look),
    ];
    const walk = distance(start, stand);
    this.stop();
    this.use = {
      motion: { id, from, to, progress: 0 }, start, stand, look, yaw: this.heading,
      elapsed: 0, approach: Math.max(.21, walk / 2.78),
      duration: durations[id], retreat: id === "deliver" ? 0 : walk / 2.88,
    };
    this.elapsed = 0;
    this.hint("");
  }

  private travel(w: Walk, dt: number) {
    const last = w.progress;
    const t = w.progress = clamp(last + dt / w.seconds);
    const angle = turn(w.yaw, heading(w.start, w.finish));
    this.heading = w.yaw + angle * smooth(t * w.seconds / .156);
    this.turning = Math.sin(Math.PI * clamp(t * w.seconds / .156)) * angle / Math.PI;
    const braking = !this.queue.length && !this.held && !this.buffered;
    // A release or a new destination can change the braking curve halfway
    // across a deck. Only apply it to the distance still ahead of the boots.
    const previous = stride(last, w.depart, braking);
    const portion = (stride(t, w.depart, braking) - previous) / Math.max(1e-8, 1 - previous);
    const pos = between(this.position, w.finish, t === 1 ? 1 : clamp(portion));
    const crossed = w.start[1] !== w.finish[1];
    const upper = w.start[1] >= LEVEL[2];
    const left = upper ? TURN_X : DRAW_X;
    this.slope = crossed && pos[0] > left && pos[0] < left + SPAN ?
      .55 * Math.sign(w.finish[0] - w.start[0]) / SPAN : 0;
    const before = this.distance;
    this.distance += distance(this.position, pos);
    this.position = crossed ? [pos[0], deck(pos[0], upper), pos[2]] : pos;
    this.speed = (w.depart ? smooth(t / .19) : 1) * (braking ? smooth((1 - t) / .19) : 1);
    const footfall = this.state.core === "carried" ? .362 : .405;
    if (Math.floor(this.distance / footfall) > Math.floor(before / footfall)) this.cue("step");
    if (t < 1) return;
    const stamps = this.state.stamps.length;
    this.state = reducer(this.state, { type: "move", to: w.to });
    this.step = null;
    this.turning = 0;
    if (this.state.stamps.length > stamps) this.cue("stamp");
    this.next(false);
    this.report();
  }
  private operate(use: Use, dt: number) {
    const { motion, start, stand, duration, approach, retreat } = use;
    const before = use.elapsed;
    use.elapsed += dt;
    const walk = distance(start, stand);
    const approachT = clamp(use.elapsed / approach);
    const past = use.elapsed - approach - duration;
    const retreatT = retreat > 0 ? clamp(past / retreat) : 0;
    const pos = between(start, stand, smooth(approachT) - smooth(retreatT));
    this.distance += distance(this.position, pos);
    this.speed = Math.min(walk * 3, 1) * Math.abs(Math.sin(Math.PI * (approachT + retreatT)));
    this.heading = use.yaw + turn(use.yaw, use.look) * smooth(approachT * 1.33);
    this.turning = turn(use.yaw, use.look) * Math.sin(Math.PI * approachT) / Math.PI;
    const old = motion.progress;
    const t = motion.progress = clamp((use.elapsed - approach) / duration);
    if (before < approach && use.elapsed >= approach) this.cue(motion.id);
    const handoff = motion.id === "deliver" || motion.id.startsWith("insert");
    if (handoff && old < .45 && t >= .45) this.cue("seat");
    if (old < .88 && t >= .88 && (motion.id === "ride" || motion.id === "rotate" ||
      motion.id.startsWith("lock") || motion.id === "insert-bridge")) this.cue("latch");
    this.position = motion.id === "ride" ? [pos[0], this.liftY, pos[2]] : pos;
    if (past < retreat) return;
    this.state = { ...motion.to, seconds: this.state.seconds };
    this.position = motion.id === "deliver" ? stand : place(this.state.player, this.state.liftHigh);
    this.turning = this.speed = 0;
    this.use = null;
    if (this.state.phase === "won") {
      this.finale = this.reduced ? ENDING : 0;
      this.cue("arrive");
    }
    this.report();
  }
  advance(dt: number) {
    if (this.state.phase === "paused" || dt <= 0 || !Number.isFinite(dt)) return;
    const delta = Math.min(dt, .22);
    if (!this.reduced) this.time += delta;
    if (this.finale >= 0 && this.finale < ENDING) {
      const last = this.finale;
      this.finale = Math.min(ENDING, last + delta);
      if (last < 5 && this.finale >= 5) this.cue("beacon");
      if (last < 11 && this.finale >= 11) this.cue("answer");
      if (this.finale === ENDING) this.report();
    }
    if (!this.active) return;
    this.elapsed += delta;
    this.seconds += dt;
    if (this.seconds >= 1) {
      this.state = { ...this.state, seconds: this.state.seconds + Math.floor(this.seconds) };
      this.seconds %= 1;
      this.report();
    }
    if (this.remaining > 0 && (this.remaining -= delta) <= 0) this.hint("");
    if (this.step) this.travel(this.step, delta * (this.reduced ? 1.35 : 1));
    else if (this.use) this.operate(this.use, delta * (this.reduced ? 5 : 1));
  }
}

export function goalPoint(game: Game) {
  return STATIONS[destination(game)];
}

// A usable mechanism can lead backwards. Only hide the guide if the
// objective itself is within reach, including the lift's boarding rule.
export function atDestination(game: Game) {
  const goal = destination(game);
  if (equal(game.player, STATIONS[goal])) return true;
  if (goal === "lift" && game.core === "lift" && !game.liftHigh) return false;
  return commands(game).some(({id}) => fitting[id] === goal);
}

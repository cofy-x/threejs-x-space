import { destination, grade, level, pickup, step } from "./layout.ts";

interface Axes {
  strafe: number;
  advance: number;
  pan: number;
  tilt: number;
  brisk: boolean;
}
type Point = [number, number];
const route: Point[] = [
  [-5.85, 0],
  [-5.33, 5],
  [-5.25, 14],
  [-5.45, 21.42],
  [-6.2, 22],
  [-13.35, 22],
  [-14, 22.7],
  [-14, 41.3],
  [-13.3, 42],
  [-6.1, 42],
  [-5.4, 42.75],
  [-5.34, 55],
  [-5.2, 66],
  [-6.03, 75.05],
];
const quay: Point[] = [
  [-5.6, 394],
  [-5.7, 408],
  [-5.7, 414],
];
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const mix = (a: number, b: number, v: number) => a + (b - a) * v;
export function smooth(a: number, b: number, v: number) {
  const f = clamp((v - a) / (b - a));
  return f * f * (3 - 2 * f);
}
const angle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
export function allowed(x: number, s: number) {
  if (s > 406.25 && s < 415.15) {
    for (const pole of [-37, -24, -10, 9, 22, 33]) {
      if (Math.abs(s - 411) < 0.51 && x > pole - 1.48 && x < pole + 0.31) return false;
      if (Math.abs(s - 411.3) < 0.61 && Math.abs(x - pole - 2.3) < 1.24) return false;
    }
    for (const palm of [-36, -18, 12, 32]) if (Math.hypot(x - palm, s - 407) < 1.08) return false;
    return Math.abs(x) < 42;
  }
  if (s < -13 || s >= 415.15) return false;
  if (x >= -6.47 && x <= -4.83) return true;
  if (x < -14.8 || x >= -6.47) return false;
  return Math.abs(s - 22) < 0.81 || Math.abs(s - 42) < 0.81 || (x < -13.28 && s > 21.3 && s < 42.7);
}

// Check only when the visitor hands control back to the guide. A nearby
// segment can be on the far side of an alley wall or a promenade bench.
function clearPath(x: number, s: number, [endX, endS]: Point) {
  const steps = Math.ceil(Math.hypot(endX - x, endS - s) / 0.04);
  for (let i = 1; i <= steps; i++)
    if (!allowed(mix(x, endX, i / steps), mix(s, endS, i / steps))) return false;
  return true;
}

function toRail(x: number, s: number): Point[] {
  if (s <= 406.25) return quay;
  for (let offset = 0; offset <= 5; offset += 0.2) {
    for (const side of [-1, 1]) {
      const end: Point = [x + side * offset, 414];
      if (clearPath(x, s, end)) return [end];
      const turn: Point = [end[0], s];
      if (clearPath(x, s, turn) && clearPath(...turn, end)) return [turn, end];
    }
  }
  return [];
}

// A trapezoidal velocity profile, integrated exactly so stopping distance
// and the signal cue do not drift with the browser's frame rate.
function drive(t: number, length: number, total: number, ramp: number) {
  const v = length / (total - ramp);
  const h = clamp(t, 0, total);
  if (h < ramp) return (0.5 * v * h * h) / ramp;
  if (h > total - ramp) return length - (0.5 * v * (total - h) ** 2) / ramp;
  return v * (h - ramp * 0.5);
}
const stopTime = 37;
const green = stopTime + 13;
const arrival = green + 10;
export type Mode = "walk" | "enter" | "ride" | "park" | "leave" | "quay";
export class Walker {
  time = 0;
  x = -5.85;
  s = 0;
  y = 1.765;
  yaw = -0.21;
  pitch = 0.014;
  roll = 0;
  distance = 0;
  portrait = false;
  mode: Mode = "walk";
  direction = false;
  freeLook = false;
  elapsed = 0;
  approach = -1;
  cabS = 14;
  cabX = -1.9;
  cabYaw = 0;
  cabPitch = grade(0);
  speed = 0;
  travel = 0;
  steer = 0;
  brake = false;
  door = 0;
  dome = 0;
  seat = 0;
  phase = 0;
  signal = -100;
  private way = 1;
  private promenade = quay;
  private vx = 0;
  private vs = 0;
  private acceleration = 0;
  private from: Point = [0, 0];

  get inside() {
    return this.seat > 0.52;
  }
  get covered() {
    return this.x < -4.95 && this.x > -7 && this.s < 6 && this.s > -4;
  }
  get prompt() {
    if (this.mode === "park") return "Step outside";
    if (this.mode === "walk" && this.door > 0.98 && Math.hypot(this.x + 5.35, this.s - 73.2) < 3.2)
      return "Get in the taxi";
    return "";
  }
  stop() {
    this.vx = this.vs = 0;
  }
  look(dx: number, dy: number) {
    this.freeLook = true;
    if (this.mode === "ride" || this.mode === "park") {
      this.yaw = this.cabYaw + clamp(this.yaw - this.cabYaw - dx, -1.85, 2.12);
      this.pitch = clamp(this.pitch - dy, -1.12, 0.96);
    } else {
      this.yaw = angle(this.yaw - dx);
      this.pitch = clamp(this.pitch - dy, -1.35, 1.32);
    }
  }
  toggleWalk() {
    this.direction = !this.direction;
    this.freeLook = false;
    if (!this.direction || (this.mode !== "walk" && this.mode !== "quay")) return;
    if (this.mode === "quay") {
      this.promenade = toRail(this.x, this.s);
      this.way = this.promenade === quay ? (this.s < 394 ? 0 : 1) : 0;
      return;
    }
    let best = Infinity;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1],
        b = route[i];
      if (!a || !b) continue;
      const [ax, as] = a,
        [bx, bs] = b;
      const u = clamp(
        ((this.x - ax) * (bx - ax) + (this.s - as) * (bs - as)) / ((bx - ax) ** 2 + (bs - as) ** 2),
      );
      const d = Math.hypot(this.x - mix(ax, bx, u), this.s - mix(as, bs, u));
      if (d <= best && clearPath(this.x, this.s, b)) {
        this.way = i;
        best = d;
      }
    }
  }
  rideOnly() {
    this.s = 75.05;
    this.x = -6.03;
    this.y = level(this.s) + 1.765;
    this.approach = 0;
    this.direction = true;
    this.way = route.length;
    this.yaw = -2.95;
    this.pitch = -0.08;
  }
  interact() {
    if (!this.prompt) return;
    this.from = [this.x, this.s];
    this.mode = this.mode === "walk" ? "enter" : "leave";
    this.elapsed = 0;
    this.freeLook = false;
    this.stop();
  }
  private aim(yaw: number, pitch: number, dt: number, k = 2.8) {
    if (this.freeLook) return;
    const a = 1 - Math.exp(-dt * k);
    this.yaw = angle(this.yaw + angle(yaw - this.yaw) * a);
    this.pitch = mix(this.pitch, pitch, a);
  }
  private walk(dt: number, input: Axes, reduced: boolean) {
    const port = this.mode === "quay";
    const path = port ? this.promenade : route;
    const { strafe, advance } = input;
    if (advance || strafe) this.direction = false;
    if (this.direction) {
      const target = path[this.way];
      if (target) {
        const [x, s] = target;
        const d = Math.hypot(x - this.x, s - this.s);
        const speed = port ? 1.47 : 1.74;
        const move = Math.min(d, dt * speed);
        if (d > 0) {
          this.x += ((x - this.x) * move) / d;
          this.s += ((s - this.s) * move) / d;
          this.distance += move;
        }
        let ax = x,
          as = s,
          left = 2.65 - d;
        for (let i = this.way + 1; i < path.length && left > 0; i++) {
          const next = path[i];
          if (!next) break;
          const [nx, ns] = next;
          const dist = Math.hypot(nx - ax, ns - as);
          ax = mix(ax, nx, clamp(left / dist));
          as = mix(as, ns, clamp(left / dist));
          left -= dist;
        }
        const sidelong = this.x > -6 && !port;
        const turn = Math.atan2(this.x - ax, as - this.s);
        const gaze = sidelong ? -0.16 - 0.21 * Math.exp(-(((this.s - 9) / 5) ** 2)) : 0;
        if (!port && this.s > 69) {
          const a = smooth(69, 74, this.s);
          this.aim(mix(-0.16, -3, a), -0.085, dt, 2.2);
        } else this.aim(turn + gaze, sidelong && this.s < 18 ? 0.06 : -0.085, dt);
        if (d <= move + 0.003) this.way++;
      } else if (!port) {
        this.aim(Math.atan2(this.x - this.cabX, this.cabS - this.s), -0.228, dt, 3.5);
        if (this.approach > 10) this.interact();
      } else {
        this.direction = false;
        this.aim(0, 0, dt);
      }
    } else {
      const speed = (input.brisk ? 3.55 : 1.82) / Math.max(1, Math.hypot(strafe, advance));
      const a = 1 - Math.exp(-dt * 13),
        cs = Math.cos(this.yaw),
        sn = Math.sin(this.yaw);
      this.vx = mix(this.vx, speed * (cs * strafe - sn * advance), a);
      this.vs = mix(this.vs, speed * (cs * advance + sn * strafe), a);
      const x = this.x + this.vx * dt,
        s = this.s + this.vs * dt;
      if (allowed(x, this.s)) {
        this.distance += Math.abs(x - this.x);
        this.x = x;
      }
      if (allowed(this.x, s)) {
        this.distance += Math.abs(s - this.s);
        this.s = s;
      }
    }
    const cycle = this.distance * 4.35;
    const sway = reduced
      ? 0
      : Math.min(1, this.direction && path[this.way] ? 1 : Math.hypot(this.vx, this.vs));
    let raised = 1;
    for (const center of [105, 209, 295, 370, 401]) raised *= smooth(4.6, 5.4, Math.abs(this.s - center));
    this.y = level(this.s) + 1.625 + step * raised + sway * 0.021 * Math.sin(2 * cycle);
    this.roll = 0.005 * sway * Math.cos(cycle);
    if (!port && this.approach < 0 && this.s >= 69.5) this.approach = 0;
  }
  private vehicle(dt: number) {
    const was = this.cabS,
      wasX = this.cabX,
      speed = this.speed,
      oldYaw = this.cabYaw;
    if (this.mode === "walk") {
      if (this.approach < 0) return;
      this.approach += dt;
      const t = this.approach;
      this.cabS = 14 + drive(t, 60, 8.1, 2.7);
      this.cabX = -1.9 - 1.46 * smooth(55, 74, this.cabS);
      this.door = smooth(8.5, 9.42, t);
      this.dome = smooth(8.48, 8.7, t);
    } else if (this.mode === "ride") {
      const t = this.elapsed;
      this.cabS = pickup + drive(t, 354 - pickup, stopTime, 5) + drive(t - green, destination - 354, 10, 3.2);
      this.cabX = -3.36 + 1.46 * smooth(74, 93, this.cabS) - 1.46 * smooth(375, 394, this.cabS);
      this.signal = t >= stopTime - 3 && t < green + 5 ? t - stopTime : -100;
      this.dome = 1 - smooth(0, 1.4, t);
      if (t >= arrival) {
        this.mode = "park";
        this.elapsed = 0;
      }
    } else if (this.mode === "quay") {
      const d = drive(this.elapsed - 1.3, 85, 16, 4);
      const arc = Math.min(Math.PI / 2, d / 7);
      this.cabX = -3.36 + 7 * (1 - Math.cos(arc)) + Math.max(0, d - (7 * Math.PI) / 2);
      this.cabS = 394 + 7 * Math.sin(arc);
      this.cabYaw = -arc;
      this.dome = 1 - smooth(0, 0.6, this.elapsed);
    }
    if (dt <= 0) return;
    const ds = this.cabS - was;
    const dist = Math.hypot(ds, this.cabX - wasX);
    this.travel += dist;
    this.speed = dist / dt;
    if (this.mode !== "quay") {
      const lead = this.mode === "walk" ? 55 : this.cabS < 140 ? 74 : 375;
      const f = clamp((this.cabS - lead) / 19);
      this.cabYaw = (((lead === 74 ? -1 : 1) * 1.46) / 19) * 6 * f * (1 - f);
    }
    this.steer = mix(
      this.steer,
      clamp(((this.cabYaw - oldYaw) * 2.7) / (dist + 0.0001), -0.4, 0.4),
      1 - Math.exp(-dt * 8),
    );
    this.acceleration = mix(
      this.acceleration,
      clamp((this.speed - speed) / dt, -4, 4),
      1 - Math.exp(-dt * 6),
    );
    this.brake = this.acceleration < -0.35 || this.speed < 0.05;
    this.cabPitch =
      grade(0) * (1 - smooth(348.6, 351.4, this.cabS)) +
      0.004 * this.acceleration +
      Math.sin(this.travel * 2.1) * 0.0017 * clamp(this.speed / 4);
  }

  tick(dt: number, input: Axes, reduced: boolean) {
    this.time += dt;
    this.elapsed += dt;
    if (input.pan || input.tilt) this.look(input.pan * dt * 1.68, input.tilt * dt * 1.48);
    if (this.mode === "walk" || this.mode === "quay") this.walk(dt, input, reduced);
    this.vehicle(dt);
    // Gently bring the blades onto a clearing stroke just after the tram.
    const sync =
      this.signal > 0 && this.signal < 7 ? angle((this.signal - 7.2) * Math.PI * 1.18 - this.phase) : 0;
    this.phase += dt * (Math.PI * 1.18 + 0.65 * sync);
    const t = this.elapsed;
    if (this.mode === "enter" || this.mode === "leave") {
      const enter = this.mode === "enter";
      const start: Point = enter ? this.from : [-5.66, 394.25];
      const u = enter ? smooth(0, 3, t) : 1 - smooth(0.98, 3.85, t);
      this.seat = u;
      this.door = enter ? 1 - smooth(3.13, 3.92, t) : smooth(0.05, 0.93, t) * (1 - smooth(4.1, 4.8, t));
      const a = smooth(0, 0.3, u),
        b = smooth(0.3, 0.65, u),
        c = smooth(0.65, 1, u);
      this.x = mix(start[0], this.cabX - 2.13, a) + 1.25 * b + 0.66 * c;
      this.s = mix(start[1], this.cabS - 1.24, a) + 0.51 * b - 0.04 * c;
      this.y = level(this.s) + 1.765 - 0.13 * a - 0.54 * smooth(0.28, 0.59, u) + 0.125 * c;
      this.roll = reduced ? 0 : -0.044 * Math.sin(u * Math.PI);
      this.aim(mix(enter ? -1.27 : 1.62, -0.12, smooth(0.34, 0.98, u)), -0.22 + 0.14 * u, dt, 4);
      if (enter && t >= 4.35) {
        this.mode = "ride";
        this.elapsed = 0;
      }
      if (!enter && t >= 4.9) {
        this.mode = "quay";
        this.elapsed = 0;
        this.way = 0;
        this.direction = false;
      }
    } else if (this.mode === "ride" || this.mode === "park") {
      const parked = this.mode === "park";
      if (parked) this.dome = smooth(0, 0.8, t);
      const inertial = reduced ? 0 : this.acceleration * 0.009;
      this.x = this.cabX - 0.22 + Math.sin(this.cabYaw) * 0.77;
      this.s = this.cabS - 0.77 - inertial;
      this.y =
        level(this.cabS) +
        1.225 -
        0.77 * this.cabPitch +
        (reduced
          ? 0
          : 0.001 * Math.sin(this.time * 47) + 0.004 * clamp(this.speed / 5) * Math.sin(this.travel * 1.8));
      this.roll = reduced ? 0 : -this.steer * 0.08;
      const left = this.direction && !reduced && !parked ? smooth(7, 11, t) * (1 - smooth(13, 17, t)) : 0;
      const pan =
        this.signal > 0 && this.signal < 9 && !reduced ? 0.155 * Math.sin((5 - this.signal) * 0.6) : 0;
      this.aim(this.cabYaw - 0.126 + 1.53 * left + pan, this.cabPitch - 0.035 + inertial, dt, 1.85);
    }
  }
}

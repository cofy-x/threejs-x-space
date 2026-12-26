import { bank, frontage } from "./layout.ts";
import type { Obstacle } from "./world";

type Point = [number, number];
export interface Input {
  strafe: number;
  advance: number;
  pan: number;
  tilt: number;
  brisk: boolean;
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, t: number) => a + (b - a) * (1 - Math.exp(-t));
const angle = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
const westDock = bank(-1, -16);

function dock(x: number, z: number) {
  if (Math.abs(z + 16) <= 1.32) return x - bank(-1, z);
  if (Math.abs(z - 34.5) <= 1.32) return bank(1, z) - x;
  return -1;
}

export function ground(x: number, z: number) {
  if (Math.abs(z) < 1.08) return 1 + 0.16 * clamp(Math.ceil((9.4 - Math.abs(x)) / 0.43), 0, 18);
  const d = dock(x, z);
  return d > 0 && d < 2.4 ? 1 - 0.14 * clamp(Math.ceil(d / 0.29), 0, 6) : 1;
}

function inside(x: number, z: number) {
  if (Math.abs(z) <= 1.045 && Math.abs(x) < 10.84) return true;
  if (Math.abs(z) <= 1.55) return Math.abs(x) >= 9.97 && Math.abs(x) < 10.83;
  if (x > 15.03 && x < 30.37 && Math.abs(z - 32) < 0.965) return true;
  if (Math.abs(x - 16) < 0.96 && z >= 29 && z < 32) return true;
  if (x >= bank(1, z) && x <= 16.96 && Math.abs(z - 29) < 0.96) return true;
  if (Math.abs(z) < 5 && Math.abs(x) >= 4.68 && Math.abs(x) < 10.82) return true;
  if (z > 39.3 || z < -34.8) return false;
  if ((z < 0 && x < 0) || (z > 0 && x > 0)) {
    const side = x < 0 ? -1 : 1;
    const d = dock(x, z);
    if (d >= -0.09 && d < 2.23) return true;
    return side * (x - bank(side, z)) >= 0.04 && side * (frontage(side, z) - x) > 0.06;
  }
  return false;
}

export function clear(x: number, z: number, obstacles: Obstacle[], r = 0.216) {
  return (
    inside(x - r, z - r) &&
    inside(x - r, z + r) &&
    inside(x + r, z - r) &&
    inside(x + r, z + r) &&
    !obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.radius + r) ** 2)
  );
}

// Guide the eye separately from the feet. Stations are distances along
// this polyline, including the small switchback around the abutments.
const points: Point[] = [
  [28.22, 32],
  [16, 32],
  [16, 29],
  [bank(1, 29) + 1.16, 29],
];
const reveal = points.length - 1;
for (let z = 28; z >= 5; z--) points.push([bank(1, z) + 1.33, z]);
points.push([7.38, 4.21], [10.34, 2.64], [10.34, 0], [3.85, 0], [0, -0.79]);
const crest = points.length - 1;
points.push([-0.24, 0.73], [-3.7, 0], [-10.34, 0], [-10.34, -2.68], [-7.41, -4.22]);
for (let z = -5; z >= -16; z--) points.push([bank(-1, z) - 1.33, z]);
points.push([westDock + 1.93, -16]);
const segments = points.slice(1).map(([x, z], i) => {
  const [a, b] = points[i] as Point;
  const length = Math.hypot(x - a, z - b);
  return { x: a, z: b, length, dx: (x - a) / length, dz: (z - b) / length };
});
const station = (i: number) => segments.slice(0, i).reduce((s, k) => s + k.length, 0);
export const length = station(segments.length);
export const summit = station(crest);
const entry = station(reveal);

export function route(d: number) {
  for (const s of segments) {
    if (d <= s.length) return { x: s.x + s.dx * d, z: s.z + s.dz * d };
    d -= s.length;
  }
  return { x: westDock + 1.93, z: -16 };
}

function nearest(x: number, z: number) {
  let best = Infinity,
    along = 0,
    offset = 0;
  for (const s of segments) {
    const t = clamp((x - s.x) * s.dx + (z - s.z) * s.dz, 0, s.length);
    const dist = Math.hypot(x - s.x - s.dx * t, z - s.z - s.dz * t);
    if (dist < best) {
      best = dist;
      along = offset + t;
    }
    offset += s.length;
  }
  return along;
}

interface Waypoint {
  x: number;
  z: number;
}
interface Step extends Waypoint {
  previous?: Step;
}

// The nearest part of the route might be on the other side of the
// parapet. Search only on takeover, stepping through the same clear
// footprints as the walker, then trim turns with a direct sight line.
function rejoin(x: number, z: number, obstacles: Obstacle[]): Waypoint[] {
  function visible(a: Waypoint, b: Waypoint) {
    const steps = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.08);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!clear(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, obstacles, 0.25)) return false;
    }
    return true;
  }
  const here = { x, z };
  const projection = route(nearest(x, z));
  if (Math.hypot(projection.x - x, projection.z - z) < 0.24) return [];
  if (visible(here, projection)) return [projection];
  const queue: Step[] = [here];
  const visited = new Set([0]);
  const cell = 0.2;
  for (const p of queue) {
    const q = route(nearest(p.x, p.z));
    if (Math.hypot(p.x - q.x, p.z - q.z) < 0.23) {
      const path = [q];
      let end = q;
      for (let k: Step = p; k.previous; k = k.previous) {
        if (!visible(k.previous, end)) {
          path.push(k);
          end = k;
        }
      }
      return path;
    }
    for (const [dx, dz] of [
      [cell, 0],
      [-cell, 0],
      [0, cell],
      [0, -cell],
    ] as const) {
      const a = p.x + dx,
        b = p.z + dz;
      const key = Math.round((a - x) / cell) * 1024 + Math.round((b - z) / cell);
      if (visited.has(key)) continue;
      visited.add(key);
      if (clear(a, b, obstacles, 0.25)) queue.push({ x: a, z: b, previous: p });
    }
  }
  return [];
}

export class Walker {
  x = 28.22;
  z = 32;
  yaw = Math.PI / 2;
  pitch = -0.119;
  height = 2.62;
  roll = 0;
  sway = 0;
  distance = 0;
  direction = 0;
  portrait = false;
  time = 0;
  boatZ = -80;
  speed = 1.19;
  private started = false;
  private vx = 0;
  private vz = 0;
  private weight = 0;
  private floor = 1;
  private revealTime = 0;
  private crossed = false;
  private arrived = false;
  private approach: Waypoint[] = [];
  private reverse = false;
  private obstacles: Obstacle[];

  constructor(obstacles: Obstacle[] = []) {
    this.obstacles = obstacles;
  }

  stop() {
    this.direction = this.vx = this.vz = this.sway = this.roll = this.weight = 0;
  }

  look(horizontal: number, vertical: number) {
    if (horizontal || vertical) this.direction = 0;
    this.yaw -= horizontal;
    this.pitch = clamp(this.pitch - vertical, -1.42, 1.36);
  }

  toggleWalk() {
    if (this.direction) {
      this.stop();
      return;
    }
    const at = nearest(this.x, this.z);
    if (at > length - 0.45) this.reverse = true;
    if (at < 0.5) this.reverse = false;
    this.direction = this.reverse ? -1 : 1;
    this.approach = rejoin(this.x, this.z, this.obstacles);
    this.arrived = false;
  }

  private move(dx: number, dz: number) {
    for (const o of this.obstacles) {
      const x = this.x - o.x,
        z = this.z - o.z,
        r = Math.hypot(x, z);
      if (Math.hypot(x + dx, z + dz) >= o.radius + 0.22 || r < 0.001) continue;
      const dot = Math.min(0, (dx * x + dz * z) / (r * r));
      dx -= x * dot;
      dz -= z * dot;
    }
    const a = this.x,
      b = this.z;
    if (clear(a + dx, b, this.obstacles)) this.x += dx;
    if (clear(this.x, b + dz, this.obstacles)) this.z += dz;
    return Math.hypot(this.x - a, this.z - b);
  }

  tick(dt: number, input: Input, reduced: boolean) {
    dt = Math.min(0.05, dt);
    this.time += dt;
    const { x, z } = this;
    // Departure and recycling both happen behind a bend in the fog.
    if (z < 11 && !this.started) {
      this.started = true;
      this.boatZ = -62;
    }
    if (this.started) {
      this.speed = 1.19 + 0.028 * Math.sin(this.time * 4.528 - 0.9) + 0.052 * Math.sin(0.37 * this.time);
      this.boatZ += dt * this.speed;
      if (this.boatZ > 81) this.boatZ = -81;
    }
    this.look(input.pan * dt * 1.54, input.tilt * dt * 1.29);
    const { strafe, advance } = input;
    if (strafe || advance) this.direction = 0;
    const speed = (input.brisk ? 2.41 : 1.34) / Math.max(1, Math.hypot(strafe, advance));
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    let dx = (strafe * c - advance * s) * speed,
      dz = (-advance * c - strafe * s) * speed;
    const waypoint = this.approach.at(-1);
    if (this.direction && waypoint) {
      const gap = Math.hypot(waypoint.x - x, waypoint.z - z);
      if (gap < 0.085) this.approach.pop();
      const scale = Math.min(3.2, 1.29 / Math.max(0.01, gap));
      dx = (waypoint.x - x) * scale;
      dz = (waypoint.z - z) * scale;
      const turn = angle(Math.atan2(-dx, -dz) - this.yaw);
      this.yaw += clamp(turn * 2.1, -1.01, 1.01) * dt;
      this.pitch = smooth(this.pitch, -0.119, dt * 2.5);
    } else if (this.direction) {
      const d = nearest(x, z);
      const f = this.direction;
      const remaining = f > 0 ? length - d : d;
      const target = route(d + f * Math.min(remaining, 0.62));
      const gap = Math.hypot(target.x - x, target.z - z);
      const stairs = Math.abs(z) < 1.1 && Math.abs(x) < 9.68;
      let pace = Math.min(stairs ? 0.89 : 1.29, gap * 3.2);
      const look = route(d + f * Math.min(remaining, 2.42));
      let yaw = Math.atan2(x - look.x, z - look.z);
      let pitch = stairs ? (f * x > 0 ? 0.049 : -0.31) : -0.119;
      if (f > 0) {
        if (d < 10 && !reduced) yaw += 0.13 * Math.sin(0.53 * d);
        if (d > entry - 2 && d < entry + 2.2) {
          yaw = 1.45;
          pitch = -0.174;
          if (d > entry - 0.36 && this.revealTime < 2.55) {
            this.revealTime += dt;
            pace = 0;
          }
        } else if (z < 28 && z > 18 && !reduced) yaw += 0.67 * Math.sin((z - 18) * 0.314);
        if (z > 12 && z < 19 && !reduced) {
          yaw -= 0.92 * Math.sin((z - 12) * 0.45);
          pitch = -0.21;
          pace *= 0.76;
        }
        if (z < 10 && z > 5 && !reduced) yaw = 0.48;
        if (d > summit - 4.55 && d < summit + 5.85) {
          const b = this.boatZ;
          if (d > summit - 0.29 && !this.crossed) {
            if (b > 16) this.crossed = true;
            else if (b < 0.08 || d > summit + 1.27) pace = 0;
          }
          const follow = clamp((b + 0.74) / 5.11, 0, 1);
          yaw = Math.PI * follow * follow * (3 - 2 * follow);
          pitch = -0.126 - 0.84 * Math.exp(-Math.abs(b + 1) * 0.105);
          if (this.crossed) {
            yaw = Math.PI;
            pitch = -0.24;
          }
        }
        if (d > length - 3.6) {
          yaw = -Math.PI + 0.267;
          pitch = -0.043;
          pace *= 0.64;
        }
      }
      if (remaining < 0.12 && gap < 0.18) {
        pace = 0;
        this.arrived = true;
        if (f < 0) {
          this.revealTime = 0;
          this.crossed = false;
        }
        if (f < 0 || Math.abs(angle(yaw - this.yaw)) < 0.05) this.direction = 0;
      }
      if (this.arrived && f < 0) yaw = this.yaw;
      const change = angle(yaw - this.yaw);
      this.yaw += clamp(change * 2.1, -1.01, 1.01) * dt;
      this.pitch = smooth(this.pitch, pitch, dt * 2.5);
      dx = (pace * (target.x - x)) / Math.max(0.01, gap);
      dz = (pace * (target.z - z)) / Math.max(0.01, gap);
    }
    this.vx = smooth(this.vx, dx, dt * 9);
    this.vz = smooth(this.vz, dz, dt * 9);
    const step = this.move(dt * this.vx, dt * this.vz);
    this.distance += step;
    this.weight = smooth(this.weight, reduced ? 0 : Math.min(1, step / Math.max(0.001, dt)), dt * 10);
    const phase = this.distance * 4.75;
    this.sway = Math.sin(phase) * this.weight;
    this.roll = this.sway * 0.002;
    this.floor = smooth(this.floor, ground(this.x, this.z), dt * 10);
    this.height = 1.62 + this.floor + Math.sin(phase * 2) * this.weight * 0.012;
  }
}

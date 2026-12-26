import { floorAt, paving } from "./route.ts";
import type { Obstacle } from "./world";

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));
const approach = (x: number, target: number, t: number) => x + (target - x) * (1 - Math.exp(-t));
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface Input {
  strafe: number;
  advance: number;
  pan: number;
  tilt: number;
  brisk: boolean;
}

const waypoints = [
  [-4, 50],
  [-4, 33],
  [3, 33],
  [3, 18],
  [-6, 18],
  [-6, 2.5],
  [0, 2.5],
  [0, -7.19],
] as const;
const segments = waypoints.slice(1).map(([x, z], i) => {
  const [a, b] = waypoints[i] ?? waypoints[0];
  const length = Math.hypot(x - a, z - b);
  return { x: a, z: b, dx: (x - a) / length, dz: (z - b) / length, length };
});
export const routeLength = segments.reduce((n, s) => n + s.length, 0);
export function routePosition(distance: number) {
  for (const s of segments) {
    if (distance <= s.length) return { x: s.x + s.dx * distance, z: s.z + s.dz * distance };
    distance -= s.length;
  }
  return { x: 0, z: -7.19 - distance };
}
function nearest(x: number, z: number) {
  let best = Infinity,
    along = 0,
    offset = 0;
  for (const s of segments) {
    const t = clamp((x - s.x) * s.dx + (z - s.z) * s.dz, 0, s.length);
    const d = Math.hypot(s.x + s.dx * t - x, s.z + s.dz * t - z);
    if (d < best) {
      best = d;
      along = offset + t;
    }
    offset += s.length;
  }
  return along;
}

const inside = (x: number, z: number) => paving.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
export function clear(x: number, z: number, obstacles: Obstacle[]) {
  const r = 0.34;
  return (
    inside(x - r, z - r) &&
    inside(x - r, z + r) &&
    inside(x + r, z - r) &&
    inside(x + r, z + r) &&
    !obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.radius + 0.238) ** 2)
  );
}

export class Walker {
  x = -4;
  z = 50;
  yaw = -0.035;
  pitch = -0.181;
  height = 1.62 + floorAt(this.x, this.z);
  roll = 0;
  sway = 0;
  distance = 0;
  direction = 0;
  private obstacles: Obstacle[];
  private vx = 0;
  private vz = 0;
  private weight = 0;
  private follow = false;
  portrait = false;
  private resumeDirection = 0;

  constructor(obstacles: Obstacle[] = []) {
    this.obstacles = obstacles;
  }

  look(horizontal: number, vertical: number) {
    if (horizontal || vertical) this.follow = false;
    this.yaw -= horizontal;
    this.pitch = clamp(this.pitch - vertical, -1.38, 1.38);
  }

  toggleWalk() {
    if (this.direction) {
      this.resumeDirection = this.direction;
      this.stop();
    } else {
      this.direction = this.resumeDirection || (this.z < -6.4 ? -1 : 1);
      this.resumeDirection = 0;
      this.follow = true;
    }
  }

  stop() {
    this.direction = this.vx = this.vz = 0;
    this.weight = this.roll = this.sway = 0;
  }

  private move(dx: number, dz: number) {
    // Slide along walls. Resolve circular obstacles along the tangent so
    // that brushing a stool or basin does not wedge the walker in place.
    for (const o of this.obstacles) {
      const x = this.x - o.x,
        z = this.z - o.z;
      const r = Math.hypot(x, z);
      if (Math.hypot(x + dx, z + dz) >= o.radius + 0.239 || r < 0.0001) continue;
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
    dt = clamp(dt, 0, 0.05);
    this.look(input.pan * dt * 1.66, input.tilt * dt * 1.29);
    const { strafe, advance } = input;
    if (strafe || advance) this.direction = this.resumeDirection = 0;
    const speed = (input.brisk ? 2.46 : 1.42) / Math.max(1, Math.hypot(strafe, advance));
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    let dx = (strafe * c - advance * s) * speed;
    let dz = (-advance * c - strafe * s) * speed;
    if (this.direction) {
      const d = nearest(this.x, this.z);
      const remaining = this.direction > 0 ? routeLength - d : d;
      const lead = this.z < 4 && this.z > 0 ? 0.91 : 1.28;
      const next = routePosition(d + this.direction * Math.min(lead, remaining));
      const dist = Math.hypot(next.x - this.x, next.z - this.z);
      const pace = Math.min(dist * 1.85, this.z < 4 && this.z > -0.95 ? 0.94 : 1.34);
      dx = ((next.x - this.x) * pace) / Math.max(0.001, dist);
      dz = ((next.z - this.z) * pace) / Math.max(0.001, dist);
      if (this.follow) {
        const target = routePosition(d + this.direction * (lead + 0.91));
        const glance = reduced ? 0 : -0.52 * Math.exp(-(((d - 7.7) / 1.94) ** 2)) + 0.045 * Math.sin(0.56 * d);
        const frameBridge = this.portrait && this.direction > 0 ? clamp(-this.z / 4, 0, 1) * 0.186 : 0;
        const yaw = Math.atan2(this.x - target.x, this.z - target.z) + glance - frameBridge;
        const slope = (floorAt(target.x, target.z, true) - floorAt(this.x, this.z, true)) / 2.3;
        const pitch = this.z < 0 && this.direction > 0 ? -0.125 : -0.112 + slope * 0.51;
        this.yaw += approach(0, shortest(yaw - this.yaw), dt * 4.65);
        this.pitch = approach(this.pitch, pitch, dt * 2.7);
      }
      if (dist < 0.048 && remaining < 0.05) this.direction = 0;
    }
    this.vx = approach(this.vx, dx, dt * 11);
    this.vz = approach(this.vz, dz, dt * 11);
    const travel = this.move(this.vx * dt, this.vz * dt);
    this.distance += travel;
    this.weight = reduced ? 0 : approach(this.weight, Math.min(1, travel / Math.max(0.001, dt * 1.3)), dt * 10);
    const phase = (this.distance * Math.PI) / 0.703;
    this.sway = Math.sin(phase) * this.weight;
    const y = floorAt(this.x, this.z, true) * 0.78 + floorAt(this.x, this.z) * 0.22;
    this.height = approach(this.height, 1.62 + y + this.weight * 0.024 * Math.sin(phase * 2), dt * 17);
    this.roll = this.sway * 0.0058;
  }
}

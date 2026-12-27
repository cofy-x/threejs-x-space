import type { World } from "./world.ts";

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const approach = (n: number, target: number, k: number, dt: number) =>
  n + (target - n) * (1 - Math.exp(-dt * k));
const { abs, atan2, hypot, sin, cos, PI } = Math;

// x,z, look at x,y,z, speed in m/s, optional dwell in seconds.
type Stop = [number, number, number, number, number, number, number?];
export const route: Stop[] = [
  [0.2, -2.3, 0.6, 1.54, -8, 1.08],
  [0.26, -8.7, -0.53, 1.59, -14, 1.37],
  [0.1, -18, 0.5, 1.61, -27, 1.44],
  [-0.17, -28, -1.65, 1.72, -34, 1.55],
  [0.31, -43, 1.63, 1.46, -50, 1.56],
  [-0.07, -56, -0.62, 1.7, -63, 1.58],
  [-0.59, -61.3, -1.65, 1.29, -63, 1.31, 3.1],
  [0.33, -61.65, 4, 1.9, -64, 1.08],
  [4, -62, 9, 1.42, -62, 1.32],
  [16, -62, 24, 1.68, -62, 1.52],
  [22.7, -62, 24.26, 1.34, -63, 1.29],
  [24, -62.6, 24, 1.8, -68, 1.11],
  [24, -70, 23.81, 1.32, -76, 1.4],
  [24, -78.89, 24, 1.84, -84, 1.35],
  [24, -81.5, 24, 1.55, -84, 1.15, 2.55],
  [24, -85.63, 23.55, 1.52, -87, 0.86, 0.43],
  [21.06, -85.86, 19.4, 1.53, -87.4, 0.97],
  [20.83, -88.58, 18.56, 2.33, -95.1, 0.93, 2.8],
  [20.13, -91.53, 20.83, 0.56, -93.72, 0.94, 3.6],
  [19.92, -94.96, 20.06, 1.62, -98, 1.01, 6.9],
  [20.03, -97.43, 20.54, 1.67, -100.7, 0.89],
  [20.11, -99.6, 18.21, 1.34, -101.57, 0.79, 1.3],
  [19.37, -100.7, 18.08, 1.01, -101.35, 0.69, 2.28],
  [19.46, -99.86, 17.08, 1.72, -98, 0.67],
  [17.93, -98.96, 17.92, 1.97, -97.1, 0.79, 1.14],
];
export const distance = route.reduce(
  (s, p, i) => s + hypot(p[0] - (route[i - 1]?.[0] ?? 0), p[1] - (route[i - 1]?.[1] ?? 0)),
  0,
);

export function elevation(x: number, z: number) {
  if (z < -96.8) return 0.25;
  if (z < -96.45 && abs(x - 20) < 1.38) return 0.13;
  if (abs(x - 24) < 1.2 && z < -83.48 && z > -84.62) return abs(z + 84) < 0.12 ? 0.18 : 0.1;
  return 0.022;
}
const areas: [number, number, number, number][] = [
  [-2.07, 2.07, -69, 5],
  [2, 24.97, -63.02, -60.98],
  [23.05, 24.95, -81, -61.05],
  [21.68, 26.3, -83.57, -80.36],
  [23.31, 24.69, -85.9, -83.5],
  [19.97, 25.91, -87.19, -84.51],
  [19.97, 21.7, -89, -85.25],
  [15.09, 24.94, -97.61, -88.14],
  [19.61, 20.39, -98.51, -96.5],
  [15.08, 24.92, -103.55, -98.41],
];
function nearLeaf(x: number, z: number, hx: number, hz: number, angle: number, width: number) {
  const along = clamp((x - hx) * cos(angle) - (z - hz) * sin(angle), 0, width);
  return hypot(x - hx - along * cos(angle), z - hz + along * sin(angle)) < 0.228;
}
function gateHit(x: number, z: number, g: number) {
  return nearLeaf(x, z, 23, -84, 1.52 * g, 1) || nearLeaf(x, z, 25, -84, PI - 1.52 * g, 1);
}
function doorHit(x: number, z: number, d: number, c: number) {
  return (
    nearLeaf(x, z, 19.32, -98, 1.57 * d, 1.36) || (abs(z + 97.86) < 0.217 && x < 20.8 - 1.28 * c && x > 19.22)
  );
}
interface Input {
  strafe: number;
  advance: number;
  tilt: number;
  pan: number;
  brisk: boolean;
}
export type Place = "start" | "court" | "home";
export class Walker {
  x = 0;
  z = 0;
  yaw = 0.025;
  pitch = 0.037;
  height = 1.635;
  roll = 0;
  sway = 0;
  portrait = false;
  direction = false;
  crouch = false;
  seated = false;
  radio = false;
  time = 0;
  distance = 0;
  greeting = -1;
  gate = 0;
  door = 0;
  curtain = 0;
  openGate = false;
  openDoor = false;
  lift = false;
  prompt = "";
  pet = 0;
  catX = 22;
  catZ = -97;
  packed = false;
  steps = 0;
  stepX = 0;
  stepZ = 0;
  stepYaw = 0;
  private gait = 0;
  private vx = 0;
  private vz = 0;
  private gateRate = 0;
  private doorRate = 0;
  private stage = 0;
  private dwell = -1;
  private world: World;
  private detour: [number, number][] = [];
  private stalled = 0;
  constructor(world: World) {
    this.world = world;
  }
  get inside() {
    return this.z < -98;
  }
  get seat() {
    return hypot(this.x - 21.6, this.z + 101.5) < 1.39;
  }
  get nearGlass() {
    return this.inside && this.z > -100.05 && abs(this.x - 20) > 1.08 && abs(this.x - 20) < 4.25;
  }
  place(where: Place) {
    if (where === "start") return;
    this.x = 20.83;
    this.z = -88.72;
    this.yaw = -0.32;
    this.pitch = 0.117;
    this.gate = 1;
    this.openGate = true;
    this.stage = 17;
    if (where === "home") {
      this.x = 17.93;
      this.z = -99.13;
      this.yaw = -PI;
      this.pitch = 0.065;
      this.height = 1.87;
      this.greeting = 10;
      this.stage = 24;
    }
  }
  stop() {
    this.direction = false;
    this.vx = this.vz = 0;
  }
  look(dx: number, dy: number) {
    this.direction = false;
    this.yaw += dx;
    this.pitch = clamp(this.pitch - dy, -1.47, 1.4);
  }
  toggleWalk() {
    if (this.direction) {
      this.stop();
      return;
    }
    this.crouch = this.seated = false;
    this.direction = true;
    if (this.stage >= route.length) this.stage = route.length - 1;
    this.detour = [];
    this.stalled = 0;
    const stop = route[this.stage];
    if (stop && hypot(this.x - stop[0], this.z - stop[1]) < 0.15) return;
    // Project onto the nearest segment on this side of each solid door.
    // Resuming after a detour must not send the walker through a wall.
    const lo = this.inside ? 21 : this.z < -88 ? 17 : this.z < -84 ? 15 : 0;
    const hi = this.inside ? 24 : this.z < -88 ? 20 : this.z < -84 ? 17 : 14;
    let best = Infinity;
    for (let i = lo; i <= hi; i++) {
      const a = route[i - 1],
        b = route[i];
      if (!b) continue;
      const x = a?.[0] ?? 0,
        z = a?.[1] ?? 0;
      const dx = b[0] - x,
        dz = b[1] - z;
      const u = clamp(((this.x - x) * dx + (this.z - z) * dz) / (dx * dx + dz * dz), 0, 1);
      const d = hypot(this.x - x - u * dx, this.z - z - u * dz);
      if (d < best) {
        best = d;
        this.stage = i;
      }
    }
    if (this.z > -98 && this.z < -94.64 && abs(this.x - 20) > 0.51) this.stage = 19;
    if (this.inside && this.z > -99.42 && abs(this.x - 20) < 0.71) this.stage = 21;
    if (this.z < -84 && this.z > -85.43) this.stage = 15;
    this.dwell = -1;
  }
  interact() {
    if (!this.prompt || this.prompt.startsWith("Step") || this.prompt.startsWith("Drag")) return;
    this.stop();
    if (this.seated) this.seated = false;
    else if (this.prompt.includes("gate")) this.openGate = !this.openGate;
    else if (this.prompt.includes("curtain")) this.lift = !this.lift;
    else if (this.prompt.includes("door")) {
      this.openDoor = !this.openDoor;
      if (!this.openDoor) this.lift = false;
    } else if (this.prompt.includes("cat")) this.pet++;
    else if (this.prompt.includes("radio")) this.radio = !this.radio;
    else if (this.prompt.startsWith("Sit")) {
      this.seated = true;
      this.crouch = false;
      this.x = 21.6;
      this.z = -101.5;
      this.yaw = atan2(-4, -8);
      this.pitch = 0.045;
    }
  }
  private allowed(x: number, z: number) {
    if (!areas.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) return false;
    if (gateHit(x, z, this.gate) || doorHit(x, z, this.door, this.curtain)) return false;
    if (this.greeting >= 0 && this.greeting < 5.62 && hypot(x - 20.07, z + 98.23) < 0.59) return false;
    for (const b of this.world.obstacles)
      if ((x - b.x) ** 2 + (z - b.z) ** 2 < (b.radius + 0.174) ** 2) return false;
    for (const b of this.world.walls)
      if (abs(x - b.x) < b.width * 0.5 + 0.174 && abs(z - b.z) < b.depth * 0.5 + 0.174) return false;
    return true;
  }
  // A small local grid is needed only when a manual detour leaves a
  // post, table or dogleg across the shortest line back to the path.
  private recover(goalX: number, goalZ: number) {
    const spacing = 0.17,
      stride = 256;
    const queue = [0],
      parent = new Map<number, number>([[0, 0]]);
    const point = (node: number): [number, number] => {
      const j = Math.round(node / stride);
      return [this.x + (node - stride * j) * spacing, this.z + j * spacing];
    };
    for (let i = 0; i < queue.length && i < 6100; i++) {
      const id = queue[i] ?? 0;
      const [x, z] = point(id);
      if (hypot(x - goalX, z - goalZ) < 0.19) {
        for (let k = id; k !== 0; k = parent.get(k) ?? 0) this.detour.push(point(k));
        return;
      }
      for (const step of [-stride, 1, -1, stride]) {
        const next = id + step;
        if (parent.has(next)) continue;
        const [nx, nz] = point(next);
        if (abs(nx - this.x) > 19 || abs(nz - this.z) > 19 || !this.allowed(nx, nz)) continue;
        parent.set(next, id);
        queue.push(next);
      }
    }
    this.stop();
  }
  private guide(dt: number) {
    const target = route[this.stage];
    if (!target) {
      this.stop();
      return;
    }
    const [x, z, tx, ty, tz, speed, pause] = target;
    const via = this.detour.at(-1);
    const dx = (via?.[0] ?? x) - this.x,
      dz = (via?.[1] ?? z) - this.z,
      d = hypot(dx, dz);
    let goal = atan2(tx - this.x, this.z - tz);
    let tilt = atan2(ty - this.height, hypot(tx - this.x, tz - this.z));
    if (this.stage === 18 && d < 1.93) {
      goal = atan2(this.catX - this.x, this.z - this.catZ);
      tilt = atan2(0.32 - this.height, hypot(this.catX - this.x, this.catZ - this.z));
    }
    const delta = atan2(sin(goal - this.yaw), cos(goal - this.yaw));
    this.yaw += clamp(delta * 2.35, -1.32, 1.32) * dt;
    this.pitch = approach(this.pitch, tilt, 2.56, dt);
    const velocity = Math.min(speed, d / Math.max(0.03, dt));
    this.vx = (dx * velocity) / Math.max(0.001, d);
    this.vz = (dz * velocity) / Math.max(0.001, d);
    if (this.stage === 22 && this.z < -99.56) {
      this.openDoor = false;
      this.lift = false;
    }
    if (this.stage === 15 && this.z > -84) {
      this.openGate = true;
      if (this.gate < 0.79) this.vx = this.vz = 0;
    }
    if (this.stage >= 20 && this.stage <= 21 && this.z > -98) {
      this.openDoor = true;
      this.lift = true;
    }
    if (d > 0.055) return;
    this.vx = this.vz = 0;
    if (via) {
      this.detour.pop();
      return;
    }
    if (this.dwell < 0) this.dwell = pause ?? 0;
    this.dwell -= dt;
    if (this.stage === 14 && this.dwell < 1.99) this.openGate = true;
    if (this.dwell <= 0) {
      this.stage++;
      this.dwell = -1;
      if (this.stage >= route.length) this.stop();
    }
  }
  tick(dt: number, input: Input, reduced: boolean) {
    this.time += dt;
    if (this.greeting < 0 && hypot(this.x - 20, this.z + 98) < 3.35 && this.z > -98) {
      this.greeting = 0;
      this.openDoor = true;
    }
    if (this.greeting >= 0) {
      if (this.greeting < 0.55 && this.greeting + dt >= 0.55) this.lift = true;
      this.greeting += dt;
    }
    this.gateRate += ((+this.openGate - this.gate) * 22 - 8.5 * this.gateRate) * dt;
    this.doorRate += ((+this.openDoor - this.door) * 36 - 10 * this.doorRate) * dt;
    const g = clamp(this.gate + this.gateRate * dt, 0, 1);
    const d = clamp(this.door + this.doorRate * dt, 0, 1);
    const c = approach(this.curtain, +this.lift, 4.35, dt);
    const gateBlocked = gateHit(this.x, this.z, g);
    const doorBlocked = doorHit(this.x, this.z, d, c);
    if (!gateBlocked) this.gate = g;
    else this.gateRate = 0;
    if (!doorBlocked) {
      this.door = d;
      this.curtain = c;
    } else this.doorRate = 0;
    if (input.advance || input.strafe || input.tilt || input.pan) {
      this.look(input.pan * dt * 1.51, input.tilt * dt * 1.22);
      if (input.advance || input.strafe) this.seated = false;
    }
    if (this.direction) this.guide(dt);
    else {
      const speed =
        (this.crouch ? 0.72 : input.brisk ? 2.52 : 1.41) / Math.max(1, hypot(input.advance, input.strafe));
      this.vx = approach(
        this.vx,
        speed * (sin(this.yaw) * input.advance + cos(this.yaw) * input.strafe),
        10,
        dt,
      );
      this.vz = approach(
        this.vz,
        speed * (-cos(this.yaw) * input.advance + sin(this.yaw) * input.strafe),
        10,
        dt,
      );
    }
    const px = this.x,
      pz = this.z;
    if (!this.seated) {
      const a = px + this.vx * dt,
        b = pz + this.vz * dt;
      if (this.allowed(a, pz)) this.x = a;
      if (this.allowed(this.x, b)) this.z = b;
    }
    const moved = hypot(this.x - px, this.z - pz);
    this.distance += moved;
    this.gait += moved;
    if (this.direction && hypot(this.vx, this.vz) > 0.01 && moved < 0.025 * dt) {
      this.stalled += dt;
      const target = route[this.stage];
      if (this.stalled > 0.78 && target) {
        this.stalled = 0;
        this.detour = [];
        this.recover(target[0], target[1]);
      }
    } else this.stalled = 0;
    const stride = this.crouch ? 0.41 : input.brisk ? 0.78 : 0.615;
    if (this.gait >= stride && moved > 0.0001) {
      this.gait -= stride;
      this.steps++;
      const facing = this.direction ? atan2(this.vx, -this.vz) : this.yaw;
      const foot = this.steps % 2 ? 1 : -1;
      this.stepX = this.x + 0.092 * foot * cos(facing);
      this.stepZ = this.z + 0.092 * foot * sin(facing);
      this.stepYaw = PI - facing + 0.062 * foot;
    }
    this.sway = approach(this.sway, reduced ? 0 : Math.min(1, moved / (dt + 0.0001)), 9, dt);
    const beat = PI * (this.steps + this.gait / stride);
    this.roll = this.sway * 0.004 * sin(beat);
    const targetHeight = elevation(this.x, this.z) + (this.seated ? 1.075 : this.crouch ? 0.826 : 1.616);
    this.height = approach(this.height, targetHeight + this.sway * 0.028 * sin(beat * 2), 10, dt);
    const doorway = hypot(this.x - 20, this.z + 98) < 1.96;
    const greeting = this.greeting >= 0 && this.greeting < 5.93;
    this.prompt = this.direction
      ? ""
      : this.seated
        ? "Stand up"
        : gateBlocked || doorBlocked
          ? "Step clear of the swing"
          : hypot(this.x - 24, this.z + 84) < 2.67
            ? this.openGate
              ? "Close gate"
              : "Push gate"
            : doorway && !greeting
              ? !this.openDoor
                ? "Open door"
                : !this.lift
                  ? "Lift curtain"
                  : "Close door"
              : hypot(this.x - 23.8, this.z + 102.9) < 1.55
                ? this.radio
                  ? "Switch radio off"
                  : "Switch radio on"
                : this.seat
                  ? "Sit by the window"
                  : hypot(this.x - this.catX, this.z - this.catZ) < 1.47
                    ? "Pet the cat"
                    : this.nearGlass
                      ? "Drag to wipe glass"
                      : "";
  }
}

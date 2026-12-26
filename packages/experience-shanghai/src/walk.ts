import { lanes } from "./layout.ts";
import type { Obstacle } from "./world";

interface Axes {
  strafe: number;
  advance: number;
  pan: number;
  tilt: number;
  brisk: boolean;
}
type Node = [number, number];
const route: Node[] = [
  [0, 2.4],
  [-0.24, 7],
  [-0.28, 12],
  [0.52, 17],
  [0.32, 24],
  [-0.14, 26.83],
  [-1.54, 27.43],
  [-5.92, 27.52],
  [-6.94, 28.18],
  [-7, 32.66],
  [-6.82, 35.75],
  [-6.97, 41.92],
  [-6.39, 43.43],
  [-4.85, 43.85],
  [-1.22, 44.05],
  [-0.32, 45.44],
  [-0.24, 48.24],
  [-0.38, 50.23],
  [1.85, 51.2],
  [2.52, 52.38],
  [2.68, 55.45],
  [1.03, 58.84],
  [0.45, 65.29],
  [0.12, 71.7],
  [1.05, 76.86],
  [0.71, 81.18],
  [0.62, 83.63],
  [0.15, 83.94],
];
const stopAt = 17;
function point(i: number): Node {
  const p = route[i];
  if (!p) throw new RangeError("Invalid waypoint");
  return p;
}
export const length = route
  .slice(1)
  .reduce((a, [x, s], i) => a + Math.hypot(x - point(i)[0], s - point(i)[1]), 0);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const angle = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const fade = (s: number, d: number, r: number) => Math.exp(-(((s - d) / r) ** 2));

export function allowed(x: number, s: number, obstacles: Obstacle[]) {
  if (x > -3.13 && x < 1.54 && s > 51.77 && s < 54.29) return false;
  for (const dz of [-0.22, 0, 0.22]) {
    if (!lanes.some(([a, b, l, r]) => s + dz >= a && s + dz <= b && x >= l + 0.255 && x <= r - 0.255))
      return false;
  }
  return !obstacles.some(
    (o) => Math.abs(s + o.z) < o.radius + 0.19 && (x - o.x) ** 2 + (s + o.z) ** 2 < (o.radius + 0.19) ** 2,
  );
}

// A short grid search also handles a restart on the far side of a wall.
// Prefer the nearest reachable point on the guided walk ahead of the player.
function rejoin(x: number, s: number, obstacles: Obstacle[]) {
  const step = 0.185;
  const queue: [number, number, number][] = [[x, s, -1]];
  const seen = new Set<number>();
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i] as [number, number, number];
    for (let j = route.length - 1; j >= 0; j--) {
      const [tx, ts] = point(j);
      if (Math.hypot(u - tx, v - ts) > 0.23 || !allowed((u + tx) / 2, (v + ts) / 2, obstacles)) continue;
      const path: Node[] = [];
      for (let k = i; k > 0;) {
        const parent = queue[k];
        if (!parent) break;
        path.push([parent[0], parent[1]]);
        k = parent[2];
      }
      return { path, index: j };
    }
    for (const [a, b] of [
      [u, v + step],
      [u + step, v],
      [u - step, v],
      [u, v - step],
    ] as const) {
      const key = Math.round(a / step) + Math.round(b / step) * 256;
      if (!seen.has(key) && allowed(a, b, obstacles) && allowed((a + u) / 2, (b + v) / 2, obstacles)) {
        queue.push([a, b, i]);
        seen.add(key);
      }
    }
  }
  return { path: [], index: 0 };
}

export class Walker {
  x = 0;
  z = -2.4;
  height = 1.62;
  yaw = 0;
  pitch = 0.013;
  roll = 0;
  sway = 0;
  distance = 0;
  time = 0;
  event = -1;
  direction = 0;
  portrait = false;
  seated = false;
  fan = 1;
  radio = true;
  bell = 0;
  press = 0;
  switches = 0;
  private dx = 0;
  private ds = 0;
  private chair = 0;
  private index = 0;
  private stalled = 0;
  private path: Node[] = [];
  private obstacles: Obstacle[];
  constructor(obstacles: Obstacle[]) {
    this.obstacles = obstacles;
  }
  look(dx: number, dy: number) {
    this.stop();
    this.yaw -= dx;
    this.pitch = clamp(this.pitch - dy, -1.44, 1.49);
  }
  stop() {
    this.direction = 0;
    this.ds = this.dx = 0;
  }
  toggleWalk() {
    if (this.direction) {
      this.stop();
      return;
    }
    if (this.seated || this.z < -83.45) {
      this.seated = false;
      this.chair = 0;
      this.height = 1.62;
      this.x = 0;
      this.z = -2.4;
      this.yaw = 0;
      this.event = -1;
    }
    const { path, index } = rejoin(this.x, -this.z, this.obstacles);
    this.index = index;
    this.path = path;
    this.direction = 1;
  }
  get prompt() {
    if (this.seated) return "Stand up";
    const near = (x: number, s: number, r: number) => Math.hypot(x - this.x, s + this.z) < r;
    if (near(1.96, 8.5, 1.86)) return "Ring bell";
    if (near(-0.92, 83.18, 1.53) && -this.z > 82.73) return "Sit down";
    if (near(-1.1, 81.3, -this.z < 81.88 ? 1.93 : 1.53))
      return ["Start fan", "Fan on high", "Stop fan"][this.fan] ?? "";
    if (near(-0.2, 82.6, 1.45)) return this.radio ? "Turn radio off" : "Turn radio on";
    return "";
  }
  interact() {
    const action = this.prompt;
    if (!action) return;
    this.stop();
    if (action === "Stand up" || action === "Sit down") {
      this.seated = !this.seated;
      if (this.seated) this.yaw = Math.PI + 0.1;
    } else if (action === "Ring bell") {
      this.bell++;
      this.press = this.time;
    } else {
      if (action.includes("radio")) this.radio = !this.radio;
      else this.fan = (this.fan + 1) % 3;
      this.switches++;
    }
  }
  tick(dt: number, input: Axes, reduced: boolean) {
    this.time += dt;
    // A wheel may roll into a stationary viewer. Project the viewer back
    // out on the nearest free side so both movement axes stay usable.
    if (!allowed(this.x, -this.z, this.obstacles)) {
      let clear = false;
      for (let r = 0.045; r < 0.86 && !clear; r += 0.045) {
        for (let j = 0; j < 16; j++) {
          const u = this.x + r * Math.sin((j * Math.PI) / 8),
            v = -this.z + r * Math.cos((j * Math.PI) / 8);
          if (allowed(u, v, this.obstacles)) {
            this.x = u;
            this.z = -v;
            clear = true;
            break;
          }
        }
      }
    }
    const s = -this.z;
    if (this.event < 0 && s >= 47.95 && s < 58) this.event = 0;
    else if (this.event >= 0) this.event += dt;
    if (this.event > 24 && (s < 40 || s > 69)) this.event = -1;
    const { advance, strafe, pan, tilt, brisk } = input;
    if (pan || tilt) this.look(pan * 1.51 * dt, tilt * 1.1 * dt);
    if (advance || strafe) {
      this.direction = 0;
      this.seated = false;
    }
    const gain = (brisk ? 2.76 : 1.49) / Math.max(1, Math.hypot(advance, strafe));
    let vx = (strafe * Math.cos(this.yaw) - advance * Math.sin(this.yaw)) * gain;
    let vs = (advance * Math.cos(this.yaw) + strafe * Math.sin(this.yaw)) * gain;
    if (this.direction) {
      let [a, b] = this.path.at(-1) ?? point(this.index);
      let range = Math.hypot(a - this.x, b - s);
      const hold = !this.path.length && this.index === stopAt && this.event < 21.65;
      if (range < (this.path.length ? 0.065 : 0.39) && !hold) {
        if (this.path.length) this.path.pop();
        else if (this.index === route.length - 1) {
          this.stop();
          this.seated = true;
        } else this.index++;
        [a, b] = this.path.at(-1) ?? point(this.index);
        range = Math.hypot(a - this.x, b - s);
      }
      const speed = Math.min(
        this.path.length ? range * 6 : hold ? range * 1.5 : 1.48,
        1.51 - 0.54 * fade(s, 34.7, 1.81) - 0.62 * fade(s, 82.4, 1.88),
      );
      vx = ((a - this.x) * speed) / Math.max(0.1, range);
      vs = ((b - s) * speed) / Math.max(0.1, range);
      let yaw = Math.atan2(this.x - a, b - s),
        pitch = 0.021;
      if (!this.path.length) {
        const [nx, ns] = point(Math.min(route.length - 1, this.index + 1));
        if (this.index !== stopAt && range < 2.54)
          yaw += angle(yaw, Math.atan2(this.x - nx, ns - s)) * (1 - range / 2.54);
        if (!reduced) {
          yaw -= 0.48 * fade(s, 7.62, 1.79);
          yaw += 1.36 * fade(s, 34.85, 1.93);
          pitch +=
            0.344 * fade(s, 12.68, 2.71) -
            0.27 * fade(s, 7.7, 1.87) -
            0.21 * fade(s, 34.9, 1.86) -
            0.33 * fade(s, 81.18, 1.95);
          yaw += 0.73 * fade(s, 81.58, 1.55);
        }
        if (hold) {
          // Follow the first swell of the sheets before turning to the approaching shadow.
          const cover = clamp((this.event - 1.7) / 1.85, 0, 1) * clamp((8.2 - this.event) / 2.05, 0, 1);
          const tx =
            clamp(this.event - 10.38, -0.91, 3.21) +
            clamp(this.event - 14.8, 0, 2.33) * 0.83 +
            (this.portrait ? 0.36 : 1.04) * cover * cover * (3 - 2 * cover);
          yaw = Math.atan2(this.x - tx, 54.41 - s);
          pitch = -0.093 + 0.292 * fade(this.event, 13.7, 1.07);
        }
        if (s > 81.55) yaw += angle(yaw, Math.PI + 0.18) * clamp((s - 81.55) / 1.81, 0, 1);
      }
      this.yaw += angle(this.yaw, yaw) * (1 - Math.exp(-3.8 * dt));
      this.pitch = mix(this.pitch, pitch, 1 - Math.exp(-3.4 * dt));
    }
    const k = 1 - Math.exp(-dt * 10);
    this.dx = mix(this.dx, vx, k);
    this.ds = mix(this.ds, vs, k);
    const a = this.x + this.dx * dt,
      b = s + this.ds * dt;
    const old = this.x;
    if (allowed(a, s, this.obstacles)) this.x = a;
    if (allowed(this.x, b, this.obstacles)) this.z = -b;
    const delta = Math.hypot(this.x - old, this.z + s);
    if (this.direction && delta < 0.04 * dt && Math.hypot(vx, vs) > 0.18) {
      this.stalled += dt;
      if (this.stalled > 0.46) {
        const join = rejoin(this.x, -this.z, this.obstacles);
        this.path = join.path;
        this.index = join.index;
        this.stalled = 0;
        this.dx = this.ds = 0;
      }
    } else this.stalled = 0;
    this.distance += delta;
    const moving = reduced ? 0 : Math.min(1, delta / Math.max(0.001, dt * 1.17));
    this.sway = mix(this.sway, moving * Math.sin(this.distance * 4.48), k);
    this.chair = mix(this.chair, +this.seated, 1 - Math.exp(-dt * 3.55));
    const step = Math.abs(s - 4.78) < 0.17 ? 0.035 : 0;
    this.height = mix(
      this.height,
      1.62 - 0.51 * this.chair + moving * 0.017 * Math.sin(this.distance * 8.96) + step,
      k,
    );
    this.roll = 0.0036 * this.sway;
  }
  get eyeX() {
    return mix(this.x, -0.92, this.chair);
  }
  get eyeZ() {
    return mix(this.z, -83.14, this.chair);
  }
}

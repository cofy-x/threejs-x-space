import {
  clamp,
  coast,
  deck,
  ease,
  end,
  footing,
  height,
  lane,
  mooring,
  offset,
  onPier,
  pier,
  roughness,
  route,
  shore,
  tangent,
  wind,
} from "./world.ts";
import type { Bike } from "./bike.ts";

const { cos, sin, hypot, atan2, abs } = Math;
const wrap = (a: number) => atan2(sin(a), cos(a));
const follow = (a: number, b: number, rate: number, dt: number) => a + (b - a) * -Math.expm1(-rate * dt);
const start = 150;
export type Place = "court" | "square" | "coast" | "jetty";
export interface Solid {
  x: number;
  z: number;
  w: number;
  d: number;
  c: number;
  s: number;
}

export class Collisions {
  solids: Solid[] = [];
  private readonly cells = new Map<number, Solid[]>();
  add = (x: number, z: number, w: number, d: number, yaw = 0) => {
    const b = { x, z, w: w * 0.5, d: d * 0.5, c: cos(yaw), s: sin(yaw) };
    const r = hypot(w, d) / 2 + 1;
    this.solids.push(b);
    for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) {
      for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) {
        const key = i * 512 + j;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key)?.push(b);
      }
    }
  };
  nearby(x: number, z: number): readonly Solid[] | undefined {
    return this.cells.get(Math.floor(x / 8) * 512 + Math.floor(z / 8));
  }
  clear(x: number, z: number, r: number) {
    if (z > 5.6 || x > 948 || x < -16) return false;
    if (z > -220 && Math.abs(x - lane(-z)) > (z > -8 || (z < -138 && z > -161) ? 6.7 : 5.5)) return false;
    if (z <= -220 && ((z > coast(x) + 17 && x > 10) || (z < shore(x) + r * 4 && !onPier(x, z)))) return false;
    const cell = this.nearby(x, z);
    if (cell)
      for (const b of cell) {
        const u = x - b.x,
          v = z - b.z;
        const dx = Math.max(0, abs(u * b.c - v * b.s) - b.w);
        const dz = Math.max(0, abs(v * b.c + u * b.s) - b.d);
        if (dx * dx + dz * dz < r * r) return false;
      }
    return true;
  }
}

export class Trip {
  x = 0;
  z = 4.8;
  yaw = 0;
  pitch = 0.045;
  head = 0;
  roll = 0;
  bx = lane(start) + 1.12;
  bz = -start;
  bearing = 0;
  time = 0;
  u = -4.8;
  speed = 0;
  walked = 0;
  ridden = 0;
  grade = 0;
  bob = 0;
  auto = false;
  riding = false;
  seated = false;
  mount = 0;
  sit = 0;
  private mountingTime = 0;
  private parkedAngle = 0;
  private glance = 0;
  private parking = false;
  private stage: "lane" | "shore" | "onfoot" = "lane";
  private bike: Bike;
  private map: Collisions;
  private brakeLock = true;
  constructor(bike: Bike, map: Collisions) {
    this.bike = bike;
    this.map = map;
    this.bearing = tangent(start + 1.5);
  }

  place(place: Place, u?: number) {
    const { bike, map, time } = this;
    Object.assign(this, new Trip(bike, map));
    this.time = time;
    bike.speed = 0;
    bike.reset();
    this.u = u ?? { court: -4.8, square: 147.4, coast: offset + 52, jetty: mooring }[place];
    const p = route(this.u);
    this.x = p.x;
    this.z = p.z;
    this.yaw = tangent(this.u);
    if (place === "square") {
      this.pitch = -0.29;
      this.yaw = atan2(this.bx - this.x, this.z - this.bz);
    }
    if (place === "coast" || place === "jetty") {
      this.stage = "shore";
      this.bx = this.x;
      this.bz = this.z;
      this.bearing = this.yaw;
      this.pitch = -0.16;
      if (place === "coast") {
        this.riding = true;
        this.mount = 1;
        this.brakeLock = false;
        this.speed = bike.speed = 4.35;
      } else {
        this.seated = true;
        this.sit = 1;
        this.x = pier - 0.52;
        this.z = deck - 9.35;
        this.yaw = -0.46;
        this.pitch = -0.04;
      }
    }
  }
  get atSeat() {
    return onPier(this.x, this.z) && this.z < deck - 8.5;
  }
  get nearBike() {
    return hypot(this.x - this.bx, this.z - this.bz) < 3.25;
  }
  get prompt() {
    if (this.auto) return "";
    if (this.seated) return "Stand up";
    if (this.riding) return this.speed < 0.45 && this.mount === 1 ? "Dismount" : "";
    if (this.mount === 0 && this.nearBike) return "Ride bicycle";
    return this.atSeat ? "Sit by the lake" : "";
  }
  toggle() {
    if (this.auto) {
      this.auto = false;
      return;
    }
    this.parking = false;
    // A nearby manual detour can rejoin the route without a camera cut.
    let dist = Infinity;
    for (let n = -4.8; n < end; n += 0.4) {
      const p = route(n);
      const d = hypot(this.x - p.x, this.z - p.z);
      if (d < dist) {
        this.u = n;
        dist = d;
      }
    }
    if (
      this.seated ||
      this.u > mooring + 1 ||
      dist > 4 ||
      (!this.riding && (this.u > 151 || this.bz !== -start))
    )
      this.place("court");
    this.auto = true;
    this.stage = this.riding ? "shore" : "lane";
  }
  private mountBike() {
    this.riding = true;
    this.brakeLock = true;
    this.parkedAngle = this.yaw;
    this.head = 0;
    this.mountingTime = 0;
    this.stage = "shore";
  }
  private dismount() {
    this.riding = false;
    this.bike.speed = 0;
    this.speed = 0;
    this.yaw += this.head;
    this.head = 0;
    const a = this.bearing;
    for (const offset of [-Math.PI / 2, Math.PI / 2, -2.34, 2.34, Math.PI, 0]) {
      const distance = Math.abs(offset) === Math.PI / 2 ? 0.73 : 1.22;
      const x = this.bx + distance * sin(a + offset),
        z = this.bz - distance * cos(a + offset);
      if (this.map.clear(x, z, 0.22)) {
        this.x = x;
        this.z = z;
        break;
      }
    }
  }
  interact() {
    this.auto = false;
    if (this.seated) this.seated = false;
    else if (this.riding) {
      if (this.speed < 0.45 && this.mount === 1) this.dismount();
    } else if (this.mount === 0 && this.nearBike) this.mountBike();
    else if (this.atSeat) this.seated = true;
  }
  look(dx: number, dy: number) {
    this.auto = false;
    if (this.riding) {
      this.head = clamp(this.head + dx, -2.1, 2.1);
      this.glance = this.time + 2.65;
    } else this.yaw += dx;
    this.pitch = clamp(this.pitch + dy, -1.47, 1.42);
  }
  get wind() {
    return wind(this.x, height(this.x, this.z) + 1.45, this.z, this.time);
  }
  private turn(yaw: number, pitch: number, dt: number) {
    this.yaw += wrap(yaw - this.yaw) * -Math.expm1(-4.8 * dt);
    this.pitch = follow(this.pitch, pitch, 3, dt);
  }
  private stride(dx: number, dz: number, dt: number) {
    const { map, x, z } = this;
    if (map.clear(x + dx, z, 0.24)) this.x += dx;
    if (map.clear(this.x, z + dz, 0.24)) this.z += dz;
    const d = hypot(x - this.x, z - this.z);
    this.walked += d;
    this.speed = d / dt;
  }
  private walk(dt: number, f: number, r: number, fast: boolean) {
    if (!this.auto) {
      const v = (dt * (fast ? 3.65 : 1.82)) / Math.max(1, hypot(f, r));
      this.stride(
        v * (sin(this.yaw) * f + cos(this.yaw) * r),
        v * (-cos(this.yaw) * f + sin(this.yaw) * r),
        dt,
      );
    } else if (this.stage === "onfoot") {
      const dx = pier - 0.52 - this.x,
        dz = deck - 9.35 - this.z,
        d = hypot(dx, dz);
      if (d < 0.1) {
        this.seated = true;
        this.speed = 0;
        this.auto = false;
        return;
      }
      const speed = 1.63 * dt;
      this.stride((dx / d) * speed, (dz / d) * speed, dt);
      this.turn(atan2(dx, -dz) - 0.39 * ease(6, 0, d), -0.17 + 0.14 * ease(4, 0, d), dt);
    } else {
      if (this.nearBike && this.u > 148.95) {
        this.mountBike();
        return;
      }
      const next = route(this.u + 0.4);
      const view = route(this.u + 3.7);
      const dx = next.x - this.x,
        dz = next.z - this.z,
        d = Math.max(0.001, hypot(dx, dz));
      const speed = (1.42 + 0.56 * ease(3, 18, this.u) - 0.6 * ease(144, 150, this.u)) * dt;
      this.stride((dx / d) * speed, (dz / d) * speed, dt);
      this.u = -this.z;
      const a = ease(144, 149, this.u);
      const yaw = atan2(view.x - this.x, this.z - view.z);
      const door = 1 - ease(-4, 3, this.u);
      this.turn(
        yaw +
          wrap(atan2(this.bx - this.x, this.z - this.bz) - yaw) * a +
          0.08 * sin(this.u * 0.28) -
          0.2 * door,
        -0.039 - 0.26 * a + 0.036 * sin(this.u * 0.26) + 0.095 * door,
        dt,
      );
    }
  }
  private ride(dt: number, throttle: number, brake: number, steer: number) {
    const b = this.bike;
    if (this.mount < 1) {
      this.mountingTime += dt;
      this.mount = clamp(this.mountingTime / 1.58);
      const u = ease(0, 1, this.mount);
      this.yaw = this.parkedAngle + wrap(this.bearing - this.parkedAngle) * u;
      this.pitch = follow(this.pitch, -0.185 - 0.22 * sin(Math.PI * u), 4, dt);
      this.speed = 0;
      if (this.mount === 1) {
        this.x = this.bx;
        this.z = this.bz;
      }
      return;
    }
    const { x, z, bearing: a, u } = this;
    const vx = sin(a),
      vz = -cos(a);
    const slope = height(x + vx * 0.5, z + vz * 0.5) - height(x - vx * 0.5, z - vz * 0.5);
    this.grade = follow(this.grade, slope, 6, dt);
    if (this.auto) {
      const look = route(u + Math.min(6, 1.75 + b.speed * 0.43));
      const yaw = atan2(look.x - x, z - look.z);
      steer = clamp(wrap(yaw - a) * 2.7, -1, 1);
      const coastDown = u > 189 && u < 271;
      const target = u < 187 ? 3.95 : 5.23 + 0.37 * sin(u * 0.052);
      const remaining = mooring - u;
      if (remaining < 9) this.parking = true;
      if (this.parking && b.speed < 0.14) {
        this.dismount();
        this.stage = "onfoot";
        this.parking = false;
        return;
      }
      throttle =
        coastDown || this.parking || (sin(u * 0.11) < -0.77 && b.speed > 4.6)
          ? 0
          : clamp((target - b.speed) * 1.8);
      brake = this.parking
        ? clamp((b.speed - Math.sqrt(Math.max(0, remaining) * 2.1)) * 1.8 + 0.25)
        : clamp((b.speed - (coastDown ? (u > 219 ? 8.3 : 6.15) : target + 0.72)) * 0.58);
    }
    if (throttle > 0.02 || this.auto) this.brakeLock = false;
    if (brake > 0.1 && b.speed < 0.18) this.brakeLock = true;
    b.step(
      dt,
      throttle,
      this.brakeLock ? 1 : brake,
      steer,
      this.grade,
      -this.wind * 4.8 * (0.23 * vx + 0.97 * vz),
      roughness(x, z),
    );
    const yaw = a + (b.yawRate + (!this.auto ? steer * 1.3 * (1 - ease(0.08, 0.56, b.speed)) : 0)) * dt;
    const dx = sin(yaw) * b.speed * dt,
      dz = -cos(yaw) * b.speed * dt;
    const front = this.map.clear(x + dx + 0.56 * sin(yaw), z + dz - 0.56 * cos(yaw), 0.29);
    if (front && this.map.clear(x + dx, z + dz, 0.32)) {
      this.ridden += b.speed * dt;
      this.bx = this.x = x + dx;
      this.bz = this.z = z + dz;
    } else {
      b.speed = 0;
      this.brakeLock = true;
    }
    this.yaw = this.bearing = yaw;
    this.speed = b.speed;
    if (this.auto) {
      this.u = z > -227 ? -this.z : x < 31 ? 227 + 31 * atan2(-this.z - 227, 31 - this.x) : offset + this.x;
      const reveal = ease(217, 245, u) * (1 - ease(252, 295, u));
      const glance = ease(280, 340, u) * (0.32 + 0.32 * sin(u * 0.046));
      this.head = follow(this.head, -1.06 * reveal - glance, 1.2, dt);
      this.pitch = follow(this.pitch, -0.178 + 0.118 * reveal + 0.098 * glance, 1.2, dt);
    } else if (this.glance < this.time && b.speed > 1) {
      this.head = follow(this.head, 0, 1.7, dt);
      this.pitch = follow(this.pitch, -0.185, 1.5, dt);
    }
  }
  step(dt: number, forward = 0, side = 0, fast = false, brake = 0) {
    this.time += dt;
    if (forward || side || brake) this.auto = false;
    if (this.riding) this.ride(dt, Math.max(0, forward), Math.max(-forward, brake), side);
    else {
      this.mount = Math.max(0, this.mount - dt / 1.12);
      if (!this.seated && !this.mount) this.walk(dt, forward, side, fast);
      else this.speed = 0;
    }
    this.sit = clamp(this.sit + (this.seated ? 1 : -1) * dt);
    this.bob = follow(this.bob, this.speed, 8, dt);
  }
  camera(reduced: boolean) {
    const b = this.bike,
      m = ease(0, 1, this.mount),
      j = reduced ? 0 : 1;
    const sway = 0.008 * sin(b.crank) * j + 1.43 * sin(b.lean);
    const distance =
      0.23 - b.brake * 0.052 * j - 0.245 * ease(0.42, 1.16, -this.pitch) + 1.48 * sin(Math.atan(this.grade));
    const x = this.x + (this.bx - this.x - sin(this.bearing) * distance + cos(this.bearing) * sway) * m;
    const z = this.z + (this.bz - this.z + cos(this.bearing) * distance + sin(this.bearing) * sway) * m;
    const shake =
      (0.004 * sin(b.crank * 2) + 0.004 * sin(this.ridden * 8) * roughness(x, z)) * clamp(this.bob * 0.4);
    const walk = 0.018 * sin(8.1 * this.walked) * clamp(this.bob);
    const y =
      footing(this.x, this.z) * (1 - m) +
      footing(this.bx, this.bz) * m +
      1.61 +
      0.07 * m -
      ease(0, 1, this.sit) * 0.69 +
      0.069 * sin(Math.PI * m) +
      j * (shake * m + walk * (1 - m));
    const pitch = this.pitch + m * this.grade * 0.47;
    return { x, y, z, yaw: this.yaw + this.head, pitch, roll: -b.lean * m * 0.14 * j };
  }
}

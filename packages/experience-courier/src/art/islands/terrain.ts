import { LEVEL, PITCH, TOWER, X, Z, type XYZ } from "../layout.ts";
import { INITIAL, heightAt, type Point } from "../../game.ts";
import { type Batch, BRASS, IRON, O, PATINA, Random, TAU, type XZ } from "./workshop.ts";

export interface Island {
  name: string;
  center: XZ;
  grid: Point;
  floor: number;
  depth: number;
  verge: number;
  stones: number[];
  outline: XZ[];
}

// The roads occupy the cells in game.ts. These hand-drawn silhouettes extend
// around those routes to make room for the gardens and building foundations.
// Vertices along the four bridge abutments and two lift landings stay plumb.
export const islands: Island[] = [
  {
    name: "Sky Post Office",
    center: [0, 0],
    grid: [2, 8],
    floor: LEVEL[0],
    depth: 5.45,
    verge: 0x899440,
    stones: [0xc5a081, 0xc5ad90, 0xcba982, 0xcbb499, 0xb9987a, 0xd4b590],
    outline: [
      [-4.82, -3.43],
      [-4.56, -4.91],
      [-3.91, -5.41],
      [-3.21, -6.34],
      [-2.35, -6.43],
      [-1.81, -6.83],
      [-0.17, -6.83],
      [0.73, -6.26],
      [0.99, -5.34],
      [2.2, -4.77],
      [2.61, -4.12],
      [3.17, -3.39],
      [3.34, -2.53],
      [3.125, -1.69],
      [3.125, 1.15],
      [3.62, 1.91],
      [3.92, 2.738],
      [3.811, 3.616],
      [3.15, 3.943],
      [2.61, 3.485],
      [1.85, 3.36],
      [0.63, 3.64],
      [-0.37, 3.48],
      [-1.58, 3.55],
      [-2.13, 3.19],
      [-3.05, 2.27],
      [-3.97, 1.93],
      [-4.33, 0.83],
      [-4.09, 0.2],
      [-4.63, -0.58],
      [-4.31, -1.36],
      [-4.79, -2.17],
    ],
  },
  {
    name: "Wind Garden",
    center: [11, 0],
    grid: [8, 8],
    floor: LEVEL[1],
    depth: 4.9,
    verge: 0x7f9941,
    stones: [0xb9ac85, 0xd4be8e, 0xa6997e, 0xb2aa8b, 0xc2b092, 0xd8b18a],
    outline: [
      [7.875, -1.75],
      [7.23, -2.41],
      [6.89, -3.66],
      [7.57, -4.68],
      [8.77, -4.94],
      [9.42, -4.53],
      [9.59, -3.48],
      [9.71, -3.125],
      [12.32, -3.125],
      [12.85, -3.82],
      [14.14, -4.26],
      [15.32, -3.95],
      [16.42, -2.54],
      [16.17, -1.51],
      [16.8, -0.53],
      [16.63, 1.07],
      [15.86, 1.7],
      [15.76, 2.65],
      [14.6, 3.3],
      [13.4, 3.24],
      [12.88, 3.84],
      [11.95, 4.02],
      [11.31, 3.79],
      [10.37, 3.87],
      [9, 3.47],
      [8.44, 2.87],
      [7.79, 2.68],
      [7.34, 1.87],
      [7.875, 1.07],
    ],
  },
  {
    name: "Clockwork Observatory",
    center: [11, -8.375],
    grid: [8, 2.5],
    floor: LEVEL[2],
    depth: 6.57,
    verge: 0x778452,
    stones: [0x848792, 0x817c76, 0x677c88, 0xa3998a, 0x788187, 0x978e86],
    outline: [
      [7.22, -10.12],
      [7.4, -11.23],
      [8.47, -12.08],
      [8.76, -13.38],
      [9.93, -14.13],
      [10.97, -14.06],
      [12.36, -13.69],
      [12.99, -12.86],
      [13.02, -11.72],
      [13.81, -11.25],
      [14.125, -10.13],
      [14.125, -7.33],
      [14.02, -5.92],
      [13.34, -5.61],
      [12.24, -5.875],
      [9.61, -5.875],
      [9.02, -5.39],
      [7.64, -5.72],
      [7.27, -6.53],
      [6.73, -7.05],
      [6.56, -8.22],
      [7.08, -9.06],
    ],
  },
  {
    name: "Lighthouse",
    center: [21.375, -8.375],
    grid: [13.5, 2.5],
    floor: TOWER[1],
    depth: 5.97,
    verge: 0x859851,
    stones: [0xceb498, 0xb29986, 0xae9f93, 0xc6b4a7, 0xd1b58c, 0x9d9787],
    outline: [
      [18.875, -10.08],
      [18.89, -10.7],
      [19.56, -11.35],
      [20.53, -11.42],
      [21.21, -12.27],
      [22.49, -12.56],
      [23.83, -12.24],
      [24.55, -11.3],
      [24.18, -9.87],
      [24.75, -8.95],
      [24.69, -7.72],
      [25, -7.08],
      [24.58, -6.13],
      [23.58, -5.45],
      [22.28, -5.64],
      [21.68, -5.32],
      [20.84, -5.77],
      [19.38, -5.64],
      [18.88, -6.22],
      [18.875, -7.34],
    ],
  },
];

export function inside(outline: XZ[], x: number, z: number) {
  let odd = false;
  let previous = outline.at(-1);
  if (!previous) return false;
  for (const point of outline) {
    const [ax, az] = previous,
      [bx, bz] = point;
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) odd = !odd;
    previous = point;
  }
  return odd;
}

// Signed distance to the border of the courtyard in the set's local XZ plane.
export function road(island: Island, x: number, z: number) {
  const [cx, cz] = island.center;
  const u = Math.round((x - cx) / PITCH + island.grid[0]);
  const v = Math.round((z - cz) / PITCH + island.grid[1]);
  const dx = Math.abs(x - X(u)),
    dz = Math.abs(z - Z(v));
  if (u === 5 || u === 11 || v === 5 || heightAt([u, v], INITIAL) === null) return 1;
  if (Math.abs(x - cx) > 3.125 || Math.abs(z - cz) > 3.125) return 1;
  return Math.max(dx, dz) - PITCH * 0.5;
}

function abutment(id: number, x: number, z: number) {
  return (
    ((id === 0 ? x > 2.7 : id === 1 && x < 8.2) && z > -1.75 && z < 1.18) ||
    ((id === 2 ? x > 13.77 : id === 3 && x < 19.21) && z > -10.18 && z < -7.31) ||
    (x > 9.59 && x < 12.36 && ((id === 1 && z < -2.69) || (id === 2 && z > -6.28)))
  );
}

export function vergeOpen(id: number, x: number, z: number) {
  if (abutment(id, x, z)) return false;
  if (id === 0) return !(z < -3.3 && x < 0.62) && !(z > 3.03 && x < 0.2 && x > -1.71);
  if (id === 1) return !(z > 3.23 && x > 10.72 && x < 11.75);
  if (id === 2) return x < 13.8;
  return x > 19.08 && Math.hypot(x - TOWER[0], z - TOWER[2]) > 1.45;
}

/** Fractured strata taper towards an ironwork keel. Each band shares the
 * previous band's full profile, including the recess below the grass roots. */
export function geology(id: number, island: Island, g: Batch, r: Random) {
  const { outline, depth, verge } = island;
  const [cx, cz] = island.center;
  const ox = cx + ([0, 0.73, -0.42, 0.36][id] ?? 0),
    oz = cz + ([-0.93, 0.15, -0.98, -0.33][id] ?? 0);
  const rim: XZ[] = [];
  let previous = outline.at(-1) ?? [0, 0];
  for (const point of outline) {
    const [ax, az] = previous,
      [bx, bz] = point;
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.51);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const x = ax + (bx - ax) * t,
        z = az + (bz - az) * t;
      const spread = j === 0 || abutment(id, x, z) ? 0 : r.between(-0.098, 0.098);
      rim.push([x + spread, z + spread * 0.69]);
    }
    previous = point;
  }
  const top: XYZ[] = rim.map(([x, z]) => [x, r.between(-0.042, -0.026), z]);
  const strata = [
    [1.006, 0.029, 0.009, 0.006],
    [0.968, 0.065, 0.014, 0.021],
    [0.993, 0.101, 0.026, 0.02],
    [0.908, 0.21, 0.064, 0.052],
    [0.796, 0.259, 0.067, 0.033],
    [0.756, 0.351, 0.098, 0.085],
    [0.586, 0.492, 0.088, 0.061],
    [0.474, 0.562, 0.085, 0.072],
    [0.377, 0.722, 0.132, 0.118],
    [0.212, 0.818, 0.065, 0.08],
    [0.115, 0.98, 0.093, 0.063],
  ];
  let ring = top;
  const faults = rim.map(() => r.between(-1, 1));
  const rock =
    id === 2
      ? [0x595b67, 0x65636c, 0x8b7364, 0x566573]
      : [0x75665d, 0x655c61, 0x7c746b, 0x626163, 0x665859, 0x8e7667];
  strata.forEach(([scale = 1, drop = 0, stretch = 0, split = 0], k) => {
    const next: XYZ[] = rim.map(([x, z], i) => {
      const v = r.between(-0.42, 0.42) + (faults[i] ?? 0);
      const limit = k < 8 ? 1.1 : (k === 8 ? 1.694 : k === 9 ? 1.176 : 0.534) / Math.hypot(x - ox, z - oz);
      const radius = Math.min(scale + stretch * v, limit);
      const y = -depth * (drop + split * (r.between(-0.58, 0.58) + 0.47 * v));
      return [ox + (x - ox) * radius, y, oz + (z - oz) * radius];
    });
    ring.forEach((point, i) => {
      const j = (i + 1) % rim.length,
        right = ring[j],
        low = next[i],
        other = next[j];
      if (!right || !low || !other) return;
      const shade = r.between(0.72, 1.12);
      const dark = k % 3 === 1 ? 0.62 : 0.89;
      const color = k === 0 ? verge : k === 1 ? 0x67503a : r.pick(rock);
      const kind = k === 0 ? "grass" : "rock";
      g.face(kind, color, [point, right, other], [shade, shade, shade * dark]);
      g.face(kind, color, [point, other, low], [shade, shade * dark, shade * dark]);
    });
    ring = next;
  });
  const cap: XYZ = [ox, -depth * 0.981, oz];
  top.forEach((point, i) => {
    const j = (i + 1) % top.length;
    const right = top[j],
      bottom = ring[i],
      left = ring[j];
    if (!right || !bottom || !left) return;
    // A convex fan over the top is clipped to a star-shaped perimeter.
    g.face("grass", verge, [[cx, -0.033, cz], right, point], [0.6, 0.97, 1]);
    g.face("rock", 0x615357, [cap, bottom, left]);
    if (r.next() > 0.48 && !abutment(id, point[0], point[2])) {
      const [x, y, z] = point;
      const s = r.between(0.19, 0.42);
      g.pebble(
        "rock",
        r.pick(rock),
        [x, y - s * 1.01, z],
        [s, s * 0.84, s * 0.97],
        [r.next(), 0.24, r.next()],
      );
    }
  });
  return { rim, ox, oz };
}

/** Clip a stone's footprint against its neighbours' perpendicular bisectors.
 * A second inset polygon catches light along its uneven bevel. */
function pavingCell(x: number, z: number, seeds: XZ[]) {
  const half = 0.53;
  let shape: XZ[] = [
    [x - half, z - half],
    [x + half, z - half],
    [x + half, z + half],
    [x - half, z + half],
  ];
  for (const [u, v] of seeds) {
    const dx = u - x,
      dz = v - z,
      d2 = dx * dx + dz * dz;
    if (d2 < 1e-6 || d2 > 1.24) continue;
    const next: XZ[] = [];
    let last = shape.at(-1);
    if (!last) break;
    let a = (last[0] - x) * dx + (last[1] - z) * dz - 0.5 * d2;
    for (const point of shape) {
      const b = (point[0] - x) * dx + (point[1] - z) * dz - 0.5 * d2;
      if (a <= 0 !== b <= 0) {
        const t = a / (a - b);
        next.push([last[0] + t * (point[0] - last[0]), last[1] + t * (point[1] - last[1])]);
      }
      if (b <= 0) next.push(point);
      last = point;
      a = b;
    }
    shape = next;
  }
  return shape;
}

// Foot traffic cuts across the logical cells. Narrow branches meet the stamp
// stations while broad, well-worn aprons surround the busiest doorways.
function footpath(id: number, dx: number, dz: number) {
  if (id === 0) {
    return Math.min(
      Math.hypot(dx * 0.884, dz) - 1.719,
      Math.abs(dx + 0.437 - 0.285 * dz) - 0.79,
      Math.abs(dz - 0.292 * Math.cos(dx * 1.102)) - 0.836,
      Math.hypot(dx + 1.791, dz + 1.781) - 1.116,
      Math.hypot(dx - 2.383, dz + 1.33) - 0.732,
    );
  }
  if (id === 1) {
    return Math.min(
      Math.abs(dz - 0.207 * Math.cos(dx * 1.146)) - 0.672,
      Math.abs(dx + 0.294 * Math.sin(dz * 1.017)) - (dz < 0 ? 0.82 : 0.463),
      Math.hypot(dx * 0.731, dz) - 0.973,
      Math.abs(dx + 2.332 + dz * 0.181) + Math.max(0, dz * 1.616) - 0.52,
      Math.abs(dx - 2.423 + dz * 0.092) + Math.max(0, -dz * 1.441) - 0.491,
      Math.hypot(dx - 2.432, dz - 2.333) - 0.637,
    );
  }
  if (id === 2) return Math.min(Math.hypot(dx, dz) - 1.928, Math.abs(dx) - 0.637, Math.abs(dz + 0.3) - 0.878);
  return Math.min(Math.abs(dz + 0.71) - 0.82, Math.abs(dx - 0.55) - 0.631, Math.hypot(dx, dz) - 1.263);
}

export const beds: XZ[] = [
  [9.133, -1.834],
  [9.226, 1.767],
  [12.88, -1.927],
  [12.952, 1.897],
];

// Leave the centers of the four neighbouring stepping stones clear.
function wildBed(x: number, z: number) {
  return beds.some(([u, v]) => Math.hypot((u - x) * 0.83, v - z) < 0.387);
}

function moss(g: Batch, r: Random, x: number, z: number, height: number) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996,
      u = x + Math.cos(a) * 0.042,
      v = z + Math.sin(a) * 0.036;
    const tip: XYZ = [u + 0.035 * Math.sin(a), r.between(0.36, 1.16) * height, v + 0.049 * Math.cos(a)];
    g.face(
      "herb",
      r.pick([0x93a642, 0x697c34, 0x4d7038]),
      [[u - 0.013, -0.029, v - 0.005], [u + 0.013, -0.029, v + 0.005], tip],
      [0.181, 0.243, 1.279],
      [0, 0, 0.023],
    );
  }
}

function litter(g: Batch, r: Random, x: number, z: number, y: number) {
  const angle = r.next() * TAU;
  const dx = Math.cos(angle) * 0.043,
    dz = Math.sin(angle) * 0.043;
  const start: XYZ = [x - dx, y, z - dz],
    fold: XYZ = [x, y + 0.009, z],
    tip: XYZ = [x + dx, y, z + dz];
  const color = r.pick([0xbf7c24, 0x9c752f, 0xd59b33, 0x9a953e, 0xb0481f]);
  for (const side of [-1, 1]) {
    const point: XYZ = [x - side * dz * 0.61, y + 0.004, z + side * dx * 0.617];
    g.face("herb", color, [start, point, fold], [0.351, 1.062, 0.593]);
    g.face("herb", color, [fold, point, tip], [0.593, 1.062, 0.943]);
  }
}

export function paving(id: number, island: Island, g: Batch, close: Batch, r: Random) {
  const green = new Random(1424 + id * 103);
  const [cx, cz] = island.center;
  const seeds: XZ[] = [];
  const width = [0.496, 0.589, 0.63, 0.508][id] ?? 0.52;
  const height = [0.326, 0.471, 0.416, 0.39][id] ?? 0.39;
  for (let v = -11; v <= 11; v++) {
    for (let u = -9; u <= 9; u++) {
      seeds.push([
        cx + (u + (v % 2) * 0.45) * width + r.between(-0.139, 0.139),
        cz + v * height + r.between(-0.101, 0.101),
      ]);
    }
  }
  const kind = id === 2 ? "slate" : "stone";
  for (const [x, z] of seeds) {
    if (road(island, x, z) > 0 || !inside(island.outline, x, z)) continue;
    const dx = x - cx,
      dz = z - cz;
    const edge = Math.max(Math.abs(dx) - (id === 3 ? 1.88 : 2.5), Math.abs(dz) - (id < 2 ? 2.5 : 1.88));
    const track = footpath(id, dx, dz);
    const shoulder = Math.max(0, Math.min(1, (track + 0.25) * 1.61));
    if (id === 1 && wildBed(x, z)) continue;
    if (edge > 0.428 && r.next() < 0.489 + shoulder * 0.425 && !abutment(id, x, z)) continue;
    if (id === 3 && x < 21.643 && z > -9.667 && z < -8.363) continue;
    if (id === 2 && Math.hypot(x - 11, z + 8.247) < 0.699) continue;
    const poly = pavingCell(x, z, seeds);
    if (poly.length < 3) continue;
    const color = r.pick(island.stones);
    const y = r.between(-0.009, 0.002);
    const wear = id === 1 ? r.between(0.28, 0.491) : r.between(0.061, 0.193);
    const gap = (edge > 0.29 ? r.between(0.82, 0.95) : r.between(0.944, 0.997)) - shoulder * wear;
    const inset = gap - 0.091;
    const corners: XYZ[] = [],
      base: XYZ[] = [];
    for (const [px, pz] of poly) {
      corners.push([x + (px - x) * inset, y, z + (pz - z) * inset]);
      base.push([x + (px - x) * gap, -0.047, z + (pz - z) * gap]);
    }
    if (!base.every(([x, , z]) => inside(island.outline, x, z))) continue;
    const light = (edge > 0.15 ? r.between(0.74, 0.918) : r.between(0.903, 1.093)) * (1 - shoulder * 0.226);
    for (let i = 0; i < corners.length; i++) {
      const j = (i + 1) % corners.length;
      const a = corners[i],
        b = corners[j],
        c = base[j],
        d = base[i];
      if (a && b && c && d) g.face(kind, color, [a, b, c, d], [light, light, 0.27, 0.29]);
    }
    g.face(kind, color, corners.reverse(), light);
    const point = base[0];
    if (point && green.next() < 0.07 + shoulder * 0.454) {
      moss(close, green, point[0], point[2], green.between(0.035, 0.084) * (1 + shoulder * 0.524));
    }
    if (green.next() < 0.061 + shoulder * 0.17) {
      const count = 1 + Math.floor(green.next() * 3);
      for (let i = 0; i < count; i++) {
        litter(close, green, x + green.between(-0.123, 0.13), z + green.between(-0.102, 0.091), y + 0.005);
      }
    }
  }
  // The thinnest remnants of rain sit just above the surrounding stone.
  for (let i = 0; i < 9; i++) {
    const x = cx + r.between(-1.66, 1.66),
      z = cz + r.between(-1.58, 1.58);
    if (
      footpath(id, x - cx, z - cz) > -0.34 ||
      (id === 3 && z < -8) ||
      (id === 2 && Math.hypot(x - 11, z + 8.247) < 1.33)
    )
      continue;
    const w = r.between(0.18, 0.478),
      h = w * r.between(0.29, 0.609);
    const y = 0.003 + i * 0.00018;
    const edge: XYZ[] = [];
    for (let k = 0; k <= 18; k++) {
      const angle = (k * TAU) / 18;
      const d =
        0.968 + 0.13 * Math.sin(3 * angle + i) + 0.09 * Math.sin(5 * angle - i) + 0.061 * Math.cos(7 * angle);
      edge.push([x + Math.cos(angle) * w * d, y, z + Math.sin(angle) * h * d]);
    }
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j],
        b = edge[j - 1];
      if (a && b) {
        g.face("wet", 0x617a8b, [[x, y, z], a, b], 1, 0, [
          [0, 0],
          [1, 0],
          [1, 0],
        ]);
      }
    }
  }
}

/** The central pendulum is held by six load-bearing ribs. Its stepped bearing
 * surrounds the exposed end of the iron keel and carries a rotating hoop. */
export function suspension(
  id: number,
  g: Batch,
  rotor: Batch,
  pinion: Batch,
  island: Island,
  ox: number,
  oz: number,
  r: Random,
) {
  const depth = island.depth,
    y = -depth * 0.732;
  const radius = 1.96 + id * 0.047;
  g.hoop("iron", IRON, [ox, y, oz], radius, 0.091, 36);
  g.hoop("brass", BRASS, [ox, y - 0.43, oz], radius - 0.11, 0.058, 36);
  g.cylinder("iron", IRON, [ox, -depth * 0.93, oz], 0.926, 0.352, 24, 1.106);
  g.cylinder("lamp", 0xff9232, [ox, -depth * 0.996, oz], 0.56, 0.482, 20, 0.872);
  g.cylinder("brass", BRASS, [ox, -depth * 1.04, oz], 0.408, 0.212, 20, 0.714);
  g.cylinder("iron", IRON, [ox, -depth * 1.091, oz], 0.064, 0.337, 10, 0.367);
  rotor.hoop("copper", PATINA, [0, -0.216, 0], radius + 0.032, 0.083, 40);
  for (let k = 0; k < 24; k++) {
    const angle = (TAU * k) / 24;
    const x = Math.sin(angle),
      z = Math.cos(angle);
    rotor.box(
      "brass",
      BRASS,
      [x * (radius + 0.108), -0.213, z * (radius + 0.108)],
      [0.217, 0.174, 0.181],
      [0, angle, 0],
    );
    if (k % 4) continue;
    const lower: XYZ = [ox + radius * x, y + 0.075, oz + radius * z];
    const shoulder: XYZ = [ox + x * 3.026, y * 0.56, oz + z * 2.996];
    g.beam("iron", IRON, lower, shoulder, 0.154, 0.146);
    g.beam(
      "iron",
      IRON,
      [ox + x * 1.81, y - 0.391, oz + z * 1.81],
      [ox + x * 0.806, -depth * 0.963, oz + z * 0.806],
      0.127,
      0.131,
    );
    g.cylinder("brass", BRASS, lower, 0.174, 0.149, 8, 0.116);
    const [sx, sy, sz] = shoulder;
    const rail: XYZ = [sx + x * 0.312, sy + 0.45, sz + z * 0.293];
    g.tube(
      "copper",
      k % 8 ? PATINA : 0xbc7143,
      [
        lower,
        [sx, sy, sz],
        rail,
        [rail[0] - x * 0.31, sy + 0.82, rail[2] - z * 0.31],
        [ox + x * 1.96, sy + 0.96, oz + z * 1.96],
      ],
      0.093,
      9,
      7,
    );
    if (k % 8 === 0) {
      const height = r.between(1.06, 2.32);
      g.rod("iron", IRON, rail, [rail[0], rail[1] - height, rail[2]], 0.025);
      g.cylinder("iron", IRON, [rail[0], rail[1] - height, rail[2]], 0.101, 0.354, 10, 0.198);
      g.cylinder("brass", BRASS, [rail[0], rail[1] - height + 0.123, rail[2]], 0.188, 0.078, 10);
    }
  }
  const axle = keelDrive(id, g, pinion, radius, ox, y, oz);
  return { y, axle };
}

/** An outboard drive, on the same pitch circle as the 24 brass
 * teeth on the floating bearing. The axle is carried by a triangular strut. */
function keelDrive(
  id: number,
  g: Batch,
  gear: Batch,
  radius: number,
  ox: number,
  y: number,
  oz: number,
): XYZ {
  const a = (-TAU * 4) / 24;
  const pitch = radius + 0.108,
    arm = (pitch * 8) / 24,
    axle = pitch + arm;
  const c = Math.cos(a),
    s = Math.sin(a);
  const origin: XYZ = [ox + s * axle, y - 0.213, oz + c * axle];
  const source: XYZ = [ox + s * (radius - 0.06), y + 0.12, oz + c * (radius - 0.06)];
  const shoulder: XYZ = [ox + s * 2.956, y + 1.436, oz + c * 2.956];
  const top: XYZ = [origin[0], y + 0.621, origin[2]];
  const bottom: XYZ = [origin[0], y - 0.534, origin[2]];
  g.beam("iron", IRON, source, top, 0.166, 0.129);
  g.rod("iron", IRON, shoulder, bottom, 0.096, 9);
  g.beam("iron", IRON, shoulder, source, 0.096, 0.109);
  g.cylinder("brass", BRASS, top, 0.156, 0.237, 10);
  g.cylinder("brass", BRASS, bottom, 0.162, 0.199, 8, 0.196);
  g.cylinder("lamp", 0xfba441, [origin[0], y - 0.674, origin[2]], 0.103, 0.11, 9, 0.126);
  // One metal batch for the moving assembly. Brass inserts pick out
  // the tooth tips against the dark, oxidised rim.
  gear.hoop("brass", 0x467978, O, arm - 0.151, 0.092, 22);
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8;
    const z = Math.cos(t),
      x = Math.sin(t);
    const at: XYZ = [x * (arm - 0.033), 0, z * (arm - 0.033)];
    gear.box("brass", BRASS, at, [0.192, 0.163, 0.247], [0, t, 0]);
    if (i % 2 === 0) gear.beam("brass", 0x905535, O, at, 0.094, 0.131);
  }
  gear.cylinder("brass", id % 2 ? 0xb86c34 : 0xc6924b, O, 0.204, 0.358, 12, 0.193);
  return origin;
}

export function driftstone(id: number, g: Batch, r: Random) {
  const spot: XYZ =
    id === 0
      ? [-5.239, -1.685, 0.468]
      : id === 1
        ? [9.846, -2.185, 5.412]
        : id === 2
          ? [5.913, -2.829, -9.227]
          : [24.411, -1.821, -4.114];
  g.pebble("rock", 0x615955, [0.01, -0.126, 0.016], [0.382, 0.618, 0.411], [0.46, 0.63, 0.359]);
  g.pebble("rock", 0x847360, [-0.217, 0.037, -0.109], [0.298, 0.281, 0.256], [0.214, 0.6, 0.327]);
  g.pebble("rock", 0x88705b, [0.648, -0.444, 0.348], [0.131, 0.215, 0.141], [0.021, 0.298, 0.711]);
  g.pebble("rock", 0xa7956c, [0.773, -0.953, 0.485], [0.066, 0.087, 0.082], [0.276, 0.476, 0.626]);
  g.pebble("rock", 0x6e863e, [-0.04, 0.279, -0.012], [0.328, 0.19, 0.312]);
  for (let i = 0; i < 13; i++) {
    const t = i * 2.399;
    const x = 0.146 * Math.sin(t),
      z = 0.141 * Math.cos(t);
    const tip: XYZ = [x * 1.991, r.between(0.51, 0.646), z * 1.913];
    g.face("rock", 0x91a849, [[x - 0.051, 0.373, z], [x + 0.051, 0.373, z], tip]);
    g.face("rock", 0x788638, [[x + 0.051, 0.373, z], [x - 0.051, 0.373, z], tip]);
  }
  return spot;
}

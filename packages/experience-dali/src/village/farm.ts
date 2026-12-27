import type { Mason, Point } from "./build.ts";
import { house, wall } from "./houses.ts";
import { random } from "../world.ts";

// A few stalks caught in the wall joints break up the line of the foundation.
export function growth(m: Mason, u: number, y: number, z: number, width: number, size: number) {
  const rand = random(Math.floor(u * 3264 + z * 875 + width * 681));
  for (let i = 0; i < 16; i++) {
    const x = u + (rand() - 0.5) * width;
    const a = rand() * 6.28;
    const h = size * (0.26 + rand() * 0.93);
    const c = rand() > 0.7 ? 0x9b9c3f : rand() > 0.38 ? 0x63753e : 0x4e6026;
    m.plane(x, y + h * 0.42, z + rand() * 0.064, h * 0.67, h, c, -0.23, a, 0.7 * rand() - 0.34, 7);
    if (i % 2 === 0) m.plane(x - 0.028, y + h * 0.22, z + 0.097, h * 0.57, h * 0.7, 0x6b8029, -0.86, a + 1.57, 0.44, 4);
  }
}

function roses(m: Mason, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 27; i++) {
    const a = i * 2.4,
      t = r * Math.sqrt(i / 27);
    const u = x + t * Math.sin(a),
      v = y + t * Math.cos(a) * 0.74;
    m.plane(u, v, z + 0.062 * Math.sin(i), r * 0.96, r, i % 3 ? 0x657735 : 0x758844, -0.44, i * 0.183, 0.76, 7);
    if (i % 3 === 0) m.plane(u, v + 0.069, z + 0.11, r * 0.54, r * 0.48, 0xff6289, -0.3, a, a, 5);
  }
}

function dryingRail(m: Mason, x: number, y: number, z: number) {
  for (const side of [-1, 1]) m.rod([x + side * 1.858, y - 0.23, 0], [x + side * 1.858, y, z], 0.027, 0x695231);
  m.rod([x - 1.982, y, z], [x + 2.04, y, z], 0.021, 0xc59650);
  for (const [u, w, h, color] of [
    [-1.334, 0.78, 1.428, 0xbcc9c6],
    [-0.418, 0.931, 1.34, 0x384f75],
    [0.524, 0.703, 1.42, 0xd6b595],
    [1.294, 0.667, 0.85, 0xd9e0d3],
  ] as const) {
    // Corrugated cotton and a folded lower hem.
    const count = 9;
    for (let i = 0; i < count; i++) {
      const d = (i + 0.5) / count - 0.5;
      const pitch = 0.08 + 0.104 * Math.sin(u * 3);
      const height = h + 0.017 * Math.cos(i + u);
      const theta = 0.147 * Math.sin(i * 1.84);
      const depth = z + 0.022 * Math.sin(i * 1.86) + height * 0.5 * Math.sin(pitch);
      m.plane(x + u + d * w, y - height * 0.49, depth, w / count + 0.01, height, color, -pitch, theta, 0, 1);
      m.plane(
        x + u + d * w,
        y - height * 0.887,
        depth + height * 0.4 * Math.sin(pitch) + 0.017,
        w / count + 0.01,
        0.046,
        color === 0x384f75 ? 0xc9d2d4 : 0x657386,
        -pitch,
        theta,
        0,
        1,
      );
    }
  }
}

function corn(m: Mason, x: number, y: number, z: number) {
  m.rod([x - 0.75, y, 0], [x - 0.75, y, z], 0.03, 0x7f4f2f);
  m.rod([x + 0.75, y, 0], [x + 0.75, y, z], 0.03, 0x7f4f2f);
  m.rod([x - 0.86, y, z], [x + 0.86, y, z], 0.041, 0x956638);
  for (let i = 0; i < 13; i++) {
    const u = x + (i - 6) * 0.118;
    const length = 0.112 + 0.213 * m.random();
    m.rod([u, y, z], [u, y - length, z + 0.081], 0.014, 0xbd9e5f);
    m.rod(
      [u, y - length, z + 0.081],
      [u + 0.042, y - length - 0.254, z + 0.088],
      0.052,
      i % 3 ? 0xe9a439 : 0xde882a,
      0.031,
    );
  }
}

function clamber(m: Mason, x: number, z: number, h: number) {
  let old: Point = [x, 0, z];
  for (let i = 0; i < 11; i++) {
    const t = (i + 1) / 11;
    const u = x + 0.96 * t * t + 0.1 * Math.cos(i * 2);
    const y = h * (1 - (1 - t) ** 2);
    m.rod(old, [u, y, z], 0.037, 0x674529, 0.031);
    old = [u, y, z];
    if (i > 1) roses(m, u, y, z, 0.28 + 0.28 * t);
  }
}

export function farm(m: Mason, x: number, h: number) {
  // The first group follows the rotation of the shore. One walled yard
  // breaks up the roofline, with a low threshing shed next to it.
  if (x === 376 || x === 644) {
    wall(m, 7.968, 2.51, 1.27);
    m.box(-1.483, 1.13, 0.277, 1.839, 2.341, 0.21, 0x60422e, 1);
    m.box(-1.483, 2.317, 0.335, 2.119, 0.177, 0.35, 0x563e29, 1);
    for (let j = 0; j < 2; j++) m.box(-1.483, 0.66 + j * 0.91, 0.397, 1.829, 0.129, 0.075, 0x513728, 1);
    clamber(m, 0.716, 0.43, 2.93);
    m.box(0.879, 1.876, -2.319, 5.924, 5.341, 3.43, 0xecdcb8, 0);
    m.box(0.879, 4.59, -2.318, 6.22, 0.246, 4.285, 0x636267);
    m.box(0.98, 3.61, -0.564, 1.458, 0.976, 0.114, 0x343633);
    for (let j = 0; j < 6; j++) m.box(0.342 + j * 0.25, 3.61, -0.495, 0.048, 0.98, 0.058, 0x805a45, 1);
    m.rod([2.45, 4.65, -1.41], [2.45, 5.74, -1.41], 0.146, 0x554942);
    m.rod([2.45, 5.74, -1.41], [2.45, 5.85, -1.41], 0.231, 0x2b3436);
  } else if (x === 359 || x === 633) {
    house(m, 7.41, h + 0.137, true, false, 1.2, 2);
    dryingRail(m, 0.27, h - 0.63, 1.148);
    corn(m, -2.23, 2.435, 0.76);
  } else if (x === 367 || x === 624) {
    house(m, 7.83, 3.382, false, false, 1.13, 1);
    m.box(1.46, 2.559, 0.528, 4.929, 0.113, 1.278, 0x545957, 2, 0.137);
    for (let j = 0; j < 7; j++) m.box(j * 0.77 - 0.856, 2.482, 0.623, 0.091, 0.121, 1.277, 0x725638, 1, 0.137);
    clamber(m, 2.882, 0.67, 2.592);
    corn(m, -2.235, 2.776, 0.548);
  } else {
    house(m, 7.871, h - 0.366, true, true, 1.21, 0);
    for (const u of [-2.472, 0.72, 2.23]) {
      m.rod([u, h - 0.62, 0.74], [u, h - 1.864, 0.74], 0.007, 0x3c3932);
      m.rod([u, h - 2.126, 0.74], [u, h - 1.887, 0.74], 0.149, 0xaa6137, 0.238);
      roses(m, u, h - 1.789, 0.74, 0.323);
    }
  }
  for (let j = 0; j < 11; j++) growth(m, -3.72 + j * 0.737, 0.06, 0.63, 0.72, 0.26 + m.random() * 0.53);
}

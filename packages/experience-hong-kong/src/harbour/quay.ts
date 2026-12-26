import * as T from "three";
import { level, step, type Source } from "../layout";
import { Batch, light, random, type Surfaces } from "./geometry";
import type { Label } from "./labels";

const dark = 0x16292b,
  post = 0x305250,
  metal = 0x82857c,
  stone = 0x777466,
  timber = 0x754527;

function terminal(b: Batch, l: Batch, x: number, z: number, w: number, d: number) {
  b.box(x, 0.26, z, w + 0.72, 0.52, d + 0.7, stone);
  b.box(x, 2.32, z, w - 1.3, 3.98, d - 1.37, dark);
  b.box(x, 4.2, z, w + 1.33, 0.32, d + 1.16, 0x8e9b87);
  b.box(x, 4.46, z, w + 1.38, 0.36, d + 1.17, post);
  b.box(x, 4.81, z, w, 0.47, d, 0x355654);
  b.box(x, 5.33, z, w * 0.57, 0.65, d * 0.96, metal);
  for (const side of [-1, 1]) {
    for (let a = 0; a < 8; a++) {
      const dx = x + w * (a / 8 - 0.44);
      b.box(dx, 2.19, z + side * d * 0.49, 0.146, 4.23, 0.19, post);
      l.box(
        dx,
        2.11,
        z + side * (d * 0.5 - 0.64),
        w * 0.117,
        1.53,
        0.15,
        light(a % 5 === 0 ? 0x577674 : 0xd9ffcf, 0.46),
      );
      for (let i = 0; i < 4; i++)
        b.box(dx, 2.39 + i * 0.15, z + side * (d * 0.5 - 0.51), w * 0.123, 0.046, 0.057, dark);
    }
    for (let a = 0; a < 7; a++) {
      const dz = z + d * (a / 7 - 0.42);
      b.box(x + side * w * 0.49, 2.19, dz, 0.19, 4.23, 0.176, stone);
      l.box(
        x + side * (w * 0.5 - 0.64),
        2.12,
        dz,
        0.13,
        1.5,
        d * 0.132,
        light(a === 5 ? 0x547672 : 0xffcb91, 0.47),
      );
      b.box(x + side * (w * 0.5 - 0.49), 2.12, dz, 0.05, 1.55, 0.075, post);
      b.box(x + side * (w * 0.5 - 0.47), 2.43, dz, 0.062, 0.05, d * 0.135, post);
      b.rod([x + side * w * 0.5, 3.26, dz], [x + side * (w * 0.5 + 0.57), 4.09, dz], 0.071, post, 0.071);
    }
  }
}

function bench(b: Batch, x: number, z: number) {
  for (const dx of [-0.78, 0.78]) {
    b.box(x + dx, 0.223, z, 0.11, 0.449, 0.54, dark);
    b.box(x + dx, 0.556, z + 0.249, 0.086, 0.71, 0.073, dark, 0.143);
    b.box(x + dx, 0.59, z, 0.077, 0.05, 0.52, post);
    b.box(x + dx, 0.337, z - 0.22, 0.052, 0.521, 0.056, post);
  }
  for (let i = 0; i < 5; i++) {
    b.box(x, 0.434, z - 0.19 + i * 0.089, 1.973, 0.056, 0.081, timber);
    b.box(x, 0.521 + 0.089 * i, z + 0.203 + i * 0.012, 1.972, 0.075, 0.058, timber, 0.143);
  }
}

function lamps(b: Batch, l: Batch, x: number, z: number, source: Source) {
  const y = level(412) + step;
  b.rod([x, 0, z], [x, 4.12, z], 0.086, post);
  b.rod([x, 0.03, z], [x, 0.58, z], 0.18, post);
  b.rod([x, 3.34, z], [x, 3.51, z], 0.155, metal);
  for (const side of [-1, 1]) {
    const dx = x + side * 0.54;
    b.rod([x, 3.59, z], [dx, 3.95, z], 0.062, post);
    b.rod([dx, 3.87, z], [dx, 4.08, z], 0.106, post);
    l.ball(dx, 4.17, z, 0.346, 0.523, 0.351, light(0xffd29b, 4.6));
    b.rod([dx, 4.33, z], [dx, 4.387, z], 0.348, dark);
    b.ball(dx, 4.378, z, 0.334, 0.168, 0.339, metal);
  }
  source(x, y + 3.99, z, 0xffbe7a, 39);
}

function palms(b: Batch, x: number, z: number, h: number) {
  const rand = random(Math.floor((x + 70) * 2.9));
  b.rod([x, 0, z], [x, 0.71, z], 1.66, stone);
  b.rod([x, 0.72, z], [x, 0.75, z], 1.51, dark);
  b.rod([x, 0.71, z], [x + 0.25, h, z], 0.243, 0x674935);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.41;
    const len = 1.72 + rand() * 1.53,
      pitch = 0.74 + rand() * 1.6;
    const pt = (t: number): [number, number, number] => [
      x + 0.25 + Math.cos(a) * len * t,
      h + pitch * t - 2 * t * t,
      z + Math.sin(a) * len * t,
    ];
    const c = rand() < 0.37 ? 0x2b4a32 : 0x173224;
    for (let j = 0; j < 6; j++) {
      const w = 1 - Math.abs(j - 2) / 3;
      b.rod(pt(j / 6), pt((j + 1) / 6), w * 0.497, c, 0.091);
    }
  }
}

export function createQuay(scene: T.Scene, mat: Surfaces, label: Label, source: Source) {
  const p = new T.Group(),
    b = new Batch(),
    l = new Batch();
  p.position.y = level(416) + step;
  scene.add(p);
  // Low rail and pier lamps leave the central sightline clear from a seated eye.
  b.box(0, -1.2, -415.92, 216, 2.39, 0.34, stone);
  for (let i = -40; i <= 40; i++) {
    const x = i * 2.47;
    b.box(x, 0.51, -415.59, 0.083, 1.02, 0.085, post);
    b.box(x, 0.068, -415.59, 0.18, 0.122, 0.168, metal);
    b.box(x, 0.968, -415.59, 0.135, 0.079, 0.117, metal);
  }
  for (const h of [0.32, 0.62, 0.97])
    b.rod([-99, h, -415.59], [99, h, -415.59], h > 0.9 ? 0.065 : 0.043, metal);
  for (const x of [-51, -37, -24, -10, 9, 22, 33, 47]) {
    bench(b, x + 2.3, -411.3);
    lamps(b, l, x, -411, source);
    b.rod([x - 1.08, 0, -411], [x - 1.08, 0.88, -411], 0.43, 0x255648);
    b.rod([x - 1.08, 0.84, -411], [x - 1.08, 0.91, -411], 0.468, dark);
  }
  for (const x of [-36, -18, 12, 32]) palms(b, x, -407, 6 + Math.sin(x) * 0.69);

  for (const side of [-1, 1]) {
    const x = side * 16.3;
    terminal(b, l, x, -385.7, 13.67, 13.94);
    label(p, "route", x, -0.06 + 3.53, -378.161, 3.42, 0.78, 0.91);
    source(x - side * 7.23, p.position.y + 3.13, -385.63, 0xe4f6cd, 27);
    lamps(b, l, side * 7.42, -394.35, source);
    lamps(b, l, side * 7.17, -376.7, source);
    for (let i = 0; i < 9; i++) {
      const dx = side * (28 + i * 8.6),
        h = 8 + Math.abs(Math.sin(i + side)) * 20;
      b.box(dx, h * 0.5, -386, 8.4, h, 15, 0x4e5455);
      for (let j = 1; j < h / 3; j++)
        l.box(dx, 3 * j, -378.4, 6.5, 1.11, 0.24, light(j % 3 === 0 ? 0xffc888 : 0x8faebe, 0.21));
    }
    for (let i = 0; i < 5; i++) {
      const x = side * (14 + i * 17);
      b.box(x, 4.32, -355, 14.6, 8.64, 13.2, 0x505d5e);
      b.box(x, 6.14, -361.69, 14.8, 0.27, 1.49, 0x335044);
      l.box(x, 5.61, -361.64, 11.8, 0.32, 0.082, light(0xffe7af, 0.63));
      l.box(x, 3.49, -361.67, 11.8, 1.92, 0.092, light(0xa7d6ca, 0.16));
      for (let j = 0; j < 6; j++) b.box(x - 6.25 + j * 2.5, 3.05, -361.97, 0.267, 6.1, 0.47, metal);
    }
  }

  const pier = -38;
  b.box(pier, -0.64, -435, 15, 1.45, 43, stone);
  terminal(b, l, pier, -435, 12, 34);
  for (let i = 0; i < 7; i++)
    for (const side of [-1, 1]) {
      const dx = pier + 7.42 * side,
        z = -417 - 6.52 * i;
      b.rod([dx, -4, z], [dx, 1.63, z], 0.59, dark);
      b.rod([dx, 1.29, z], [dx, 1.64, z], 0.61, 0xbdba9e);
      if (i % 2 === 0) l.box(dx, 1.81, z, 0.195, 0.27, 0.19, light(0xf99854, 3));
    }
  b.mesh(p, mat.wet);
  l.mesh(p, mat.lamp);
  return p;
}

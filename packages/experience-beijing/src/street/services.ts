import * as T from "three";
import type { Point, World } from "../world";
import { cable } from "./roofs";
import { frontage, noise } from "./frame";

const pi = Math.PI;
export function services(w: World) {
  const pole = w.mat("stone", 0x908c84);
  const clamp = w.mat("metal", 0x62574b);
  const enamel = w.mat("paint", 0x494e44);
  const source = new T.MeshBasicMaterial({ color: new T.Color(9, 4.21, 1.03) });
  const rng = noise(129);
  const junctions: Point[] = [];
  function post(x: number, z: number, angle: number, h: number, lamp: boolean, speaker = false) {
    const { at, rod, box } = frontage(w, x, z, angle);
    w.block(x, z, 0.14);
    rod([0, -0.03, 0], [0, h, 0], 0.125, pole, 0.085);
    rod([0, h, 0], [0, h + 0.029, 0], 0.087, 0xe2e6ec, 0.08);
    for (const y of [0.29, 1.56, 3.78, 3.97, h - 0.95, h - 0.28]) {
      const r = 0.129 - (0.04 * y) / h;
      rod([0, y, 0], [0, y + 0.043, 0], r + 0.004, clamp);
      box(0, y + 0.02, -r, 0.047, 0.05, 0.07, 0x392e2b);
    }
    let line = 0;
    for (const y of [h - 0.32, h - 1.02]) {
      box(0, y, 0.095, 0.073, 0.085, 1.28, clamp);
      box(0, y + 0.052, 0.095, 0.071, 0.018, 1.28, 0xbac7d4);
      rod([0, y - 0.28, 0], [0, y, 0.62], 0.017, clamp);
      for (const k of [-1, 0, 1]) {
        const d = 0.148 + k * 0.52;
        rod([0, y, d], [0, y + 0.2, d], 0.019, 0x4a4440);
        rod([0, y + 0.07, d], [0, y + 0.13, d], 0.053, 0xb9b3a8, 0.036);
        rod([0, y + 0.13, d], [0, y + 0.187, d], 0.05, 0x706b66, 0.034);
        if (k !== 0 || y > h - 0.35) {
          const prev = junctions[line];
          const anchor = at(0, y + 0.15, d);
          if (prev) cable(w, prev, anchor, 0.32 + rng() * 0.47, 0.012, k === 1 && y > h - 0.35);
          junctions[line++] = anchor;
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const shift = j === 1 ? 1 : -1;
      const side = j === 0 ? -1 : 1;
      cable(
        w,
        at(0, h - 1.8 - j * 0.14, 0),
        at(shift * (2 + rng() * 3), 2.86 + rng() * 0.6, side * (j === 0 ? 0.85 : 4.6)),
        0.3 + rng() * 0.5,
        j === 0 ? 0.015 : 0.008,
      );
    }
    box(0, 2.27, 0.135, 0.245, 0.382, 0.122, enamel);
    box(0, 2.27, 0.2, 0.206, 0.328, 0.021, 0x696858);
    box(0, 2.35, 0.214, 0.129, 0.098, 0.016, 0x24262a);
    box(0, 2.482, 0.14, 0.283, 0.04, 0.167, 0x43433e, 0.16);
    box(0, 2.505, 0.14, 0.284, 0.02, 0.168, 0xd9e1e7, 0.16);
    for (const d of [-0.055, 0.052]) {
      rod([d, 2.4, 0.123], [d, 3.95, 0.105], 0.009, 0x232222);
      rod([d, 2.13, 0.123], [d, 0.05, 0.124], 0.012, 0x48484b);
    }
    if (speaker) {
      rod([0, h - 1.62, 0.03], [0.13, h - 1.61, 0.28], 0.067, 0x756359, 0.086);
      rod([0.13, h - 1.61, 0.28], [0.27, h - 1.72, 0.62], 0.057, 0x77736e, 0.218);
      rod([0.27, h - 1.72, 0.62], [0.275, h - 1.72, 0.632], 0.194, 0x272829);
      rod([0.275, h - 1.72, 0.632], [0.28, h - 1.72, 0.66], 0.067, 0x777066, 0.051);
    }
    if (lamp) {
      const y = 3.97 + rng() * 0.26;
      const reach = x > 9 ? 0.86 : speaker ? 1.794 : 1.12;
      rod([0, 3.78, 0.05], [0, y + 0.14, reach * 0.68], 0.031, clamp);
      rod([0, y + 0.14, reach * 0.68], [0, y + 0.17, reach], 0.031, clamp);
      rod([0, 4.04, 0.05], [0, y + 0.14, reach * 0.68], 0.018, clamp);
      rod([0, y + 0.17, reach], [0, y + 0.04, reach], 0.039, 0x4e4740);
      rod([0, y - 0.04, reach], [0, y + 0.085, reach], 0.234, enamel, 0.068);
      rod([0, y - 0.023, reach], [0, y + 0.103, reach], 0.222, 0xe8eced, 0.068);
      rod([0, y - 0.058, reach], [0, y - 0.034, reach], 0.239, 0x36322e);
      rod([0, y - 0.068, reach], [0, y - 0.058, reach], 0.213, source);
      w.ball(at(0, y - 0.083, reach), [0.141, 0.161, 0.141], source);
      w.glow(at(0, y - 0.14, reach), 0xffa043, 3.68, 0.52);
      w.glow(at(0, y - 0.106, reach), 0xffb955, 1.32, 1.12);
      w.glow(at(0, y - 0.25, reach), 0xffb865, 6.29, 0.12);
      w.lights.push({ position: at(0, y - 0.19, reach), color: 0xffb05a, intensity: 11.9, radius: 7.3 });
    }
  }
  post(-1.94, 4, pi / 2, 6.81, false);
  post(-1.96, -7.83, pi / 2, 6.86, true, true);
  post(-1.96, -20.1, pi / 2, 6.36, false);
  post(-1.95, -32.5, pi / 2, 6.54, true);
  post(-1.98, -47.65, pi / 2, 6.7, true, true);
  post(-1.95, -58.12, pi / 2, 6.54, true);
  post(4.71, -60.98, pi, 6.62, false);
  post(15.62, -60.96, pi, 6.35, true);
  post(24.91, -61.12, -pi / 2, 6.33, false);
  post(24.94, -73.2, -pi / 2, 6.12, true);
  post(26.28, -82.73, -pi / 2, 6.61, false);
  cable(w, [26.28, 5.72, -82.73], [17, 4.02, -86], 0.93, 0.012);
  cable(w, [26.28, 5.65, -82.73], [27.82, 3.9, -85.12], 0.47, 0.011);
}

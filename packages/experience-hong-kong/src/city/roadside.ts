import { type Street, Face, iron, steel, brass, half } from "./frame";
import { level, step } from "../layout";

function railing(w: Street, side: number, s: number, n: number) {
  const x = side * 4.609;
  for (const y of [0.289, 0.981]) w.rod([x, level(s) + y, -s], [x, level(s + n) + y, -s - n], 0.026, steel);
  for (let i = 0; i <= n * 4; i++) {
    const at = s + i * 0.25;
    const end = i % 4 === 0;
    w.rod([x, level(at) + (end ? step : 0.29), -at], [x, level(at) + 0.982, -at], end ? 0.024 : 0.013, steel);
    if (end) w.form(w.cube, [x, level(at) + 0.225, -at], [0.095, 0.155, 0.095], iron);
  }
}

function newsstand(w: Street) {
  const f = new Face(w, -7, 48, half);
  f.box(0, 0.502, 0.218, 1.662, 0.871, 0.444, 0x2d4b41);
  for (let k = 0; k < 3; k++) {
    const y = 0.634 + k * 0.223;
    const d = 0.473 - k * 0.066;
    f.box(0, y, d, 1.711, 0.071, 0.346, 0x79432a);
    for (let j = -3; j <= 3; j++) {
      f.box(j * 0.228, y + 0.118, d, 0.213, 0.211, 0.177, 0x9a9076);
      f.label(j * 0.228, y + 0.156, d + 0.092, 0.208, 0.256, j % 2 ? 36 : 41 + Math.abs(j - k), 0.633);
    }
    f.rod([-0.85, y + 0.094, d + 0.112], [0.85, y + 0.094, d + 0.112], 0.013, brass);
  }
  f.box(0, 1.997, 0.342, 1.92, 0.102, 0.817, 0x81503a, w.paint, 0, 0.14);
  f.rod([-0.774, 1.861, 0.539], [0.774, 1.861, 0.539], 0.019, 0xffd587, 2.18);
  f.light(0, 1.71, 0.651, 0xffc977, 3.5);
  for (const a of [-1, 1]) f.box(0.841 * a, 1.098, 0.255, 0.039, 1.801, 0.046, steel);
}

function hydrant(w: Street, x: number, s: number) {
  const f = new Face(w, x, s, 0);
  const red = 0x9d2715;
  f.rod([0, 0, 0], [0, 0.534, 0], 0.107, red);
  f.rod([0, 0, 0], [0, 0.105, 0], 0.137, iron);
  f.rod([0, 0.492, 0], [0, 0.533, 0], 0.153, red);
  f.oval(0, 0.551, 0, 0.246, 0.146, 0.247, red);
  f.box(0, 0.637, 0, 0.07, 0.061, 0.071, steel);
  for (const a of [-1, 1]) {
    f.rod([0, 0.371, 0], [0, 0.371, a * 0.195], 0.065, red);
    f.rod([0, 0.371, a * 0.173], [0, 0.371, a * 0.206], 0.082, brass);
    f.box(0, 0.371, a * 0.218, 0.051, 0.05, 0.047, steel);
  }
}

function corner(w: Street, s: number, side: number) {
  const x = side * 11.52;
  const h = level(s) + step;
  // The shop floor is level across a lot, so the side entrance climbs back to its sill.
  const f = new Face(w, x, s + 0.063, Math.PI, h);
  f.box(0, 1.397, -0.29, 8.988, 4.856, 0.51, 0x716d5d, w.stone);
  f.box(0, 2.082, 0.021, 2.568, 2.877, 0.148, iron);
  f.box(0, 2.079, 0.138, 2.402, 2.624, 0.133, 0x433829, w.roller);
  for (let j = 0; j < 5; j++)
    f.box(0, 0.39 - j * 0.078, 0.269 + 0.303 * j, 2.812, 0.777 - j * 0.155, 0.305, 0x64635c, w.stone);
  for (const a of [-1, 1]) {
    f.rod([a * 1.389, 1.745, 0.214], [a * 1.389, 1.057, 1.534], 0.032, steel);
    f.rod([a * 1.389, 0.064, 1.534], [a * 1.389, 1.057, 1.534], 0.029, steel);
  }
  f.light(0, 2.722, 1.412, 0xffb46e, 14.3);
  f.box(0, 3.53, 0.24, 1.38, 0.089, 0.131, 0xffdcb4, w.lit, 0, 0, 0, 1.87);
  for (let y = 5; y < 16; y += 3.23)
    for (const u of [-2.46, 0.23, 2.66]) {
      f.box(u, y, 0.042, 1.624, 1.443, 0.096, steel);
      f.box(u, y, 0.102, 1.521, 1.309, 0.065, 0x152021);
      f.box(u, y, 0.151, 0.067, 1.306, 0.074, steel);
    }
}

export function roadside(w: Street) {
  w.reach = 46;
  newsstand(w);
  for (const s of [16, 62, 127, 238, 311]) hydrant(w, -4.61, s);
  for (const s of [11, 27, 81, 142, 247, 326]) hydrant(w, 4.61, s);
  for (const s of [22, 47, 162, 201, 269, 341]) railing(w, 1, s, s === 201 ? 3 : 6);
  for (const s of [34, 92, 118, 228, 275, 331]) railing(w, -1, s, 5);
  for (const s of [100, 204, 290]) for (const side of [-1, 1]) corner(w, s, side);
  const taxi = new Face(w, -4.676, 77.28, 0);
  taxi.rod([0, 0, 0], [0, 2.575, 0], 0.034, steel);
  taxi.box(0, 2.207, 0, 0.58, 0.721, 0.061, iron);
  taxi.label(0, 2.207, 0.036, 0.56, 0.7, 35, 1.268);
  taxi.label(0, 2.207, -0.036, 0.56, 0.7, 35, 0.86, Math.PI);
  w.reach = 170;
}

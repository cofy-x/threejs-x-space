import { services } from "./homes/services";
import { Frame, palettes, type Advance } from "./homes/frame";
import { gallery, gate, meter, movingWindow, pipe, roof, windowBay } from "./homes/front";
import { kitchen, landing, pendant } from "./homes/life";
import type { Paint, World } from "./world";

type Lot = [
  x: number,
  from: number,
  to: number,
  eaves: number,
  depth: number,
  finish: "red" | "grey" | "plaster",
  doors: number[],
  balcony?: number,
];

// S runs forward down the street. Each row spans several households.
// The narrow middle row gives the service alley its opposite frontage.
const left: Lot[] = [
  [-3, -7, -1, 6.39, 5, "plaster", [-5.17]],
  [-2.45, 5, 15, 6.99, 5.72, "red", [6.74, 10.89], 13],
  [-5, 15, 18, 5.86, 5.12, "grey", []],
  [-1.95, 18, 26, 9.16, 6.13, "grey", [20.53, 24.14]],
  [-8, 26, 32.31, 6.62, 5.16, "red", [30.41]],
  [-8, 32.31, 37.69, 6.32, 6.46, "plaster", [35]],
  [-8, 37.69, 46, 6.72, 5.78, "grey", [39.55, 44.4]],
  [-1.8, 29, 42, 6.46, 4.25, "red", [31.36, 35.58, 40.07]],
  [-3.6, 46, 49, 5.89, 4.64, "plaster", []],
  [-6, 49, 61, 6.75, 5.44, "grey", [51.284, 55.35, 59.04]],
  [-1.7, 61, 75, 6.9, 5.92, "red", [62.76, 68.32, 73.241]],
  [-4, 75, 79, 5.93, 4.27, "plaster", [77.54]],
  [-1.6, 79, 92, 6.47, 5.35, "grey", [80.633, 86.761, 90.52], 89],
  [-1.6, 92, 99, 6.901, 5.89, "red", [97.06]],
];

const right: Lot[] = [
  [3, -7, -1, 7.19, 5.3, "red", [-3.02]],
  [2.45, 5, 15, 6.56, 5.65, "grey", [7.15, 12.24]],
  [4.5, 15, 18, 8.87, 4.21, "red", []],
  [2.6, 18, 29, 6.49, 5.55, "plaster", [19.66, 24.73], 24],
  [3, 29, 42, 6.914, 5.17, "red", [31.291, 36.15, 40.161], 38],
  [4, 42, 49, 6.37, 5.42, "grey", [43.728]],
  [6, 49, 61, 7.15, 5.23, "red", [50.86, 55.35, 58.998]],
  [4.8, 61, 75, 6.48, 6.07, "plaster", [65.81, 70.23]],
  [7, 75, 79, 9.26, 5.12, "grey", [76.632]],
  [3.3, 79, 88.36, 6.56, 5.21, "red", [80.79, 85]],
  [3.3, 88.36, 99, 6.2, 5.46, "plaster", [90.041, 96.107]],
];

function opening(f: Frame, w: number, h: number, d: number, mat: Paint, side: number, front: number) {
  const half = w / 2;
  const x = front;
  for (const s of [-1, 1]) {
    const b = half - 1 - s * x;
    f.box(s * (half - b / 2), h * 0.5, -0.14, b, h, 0.28, mat);
    f.box(s * (half - b / 2), 0.168, 0.009, b, 0.35, 0.049, f.m.stone);
    f.box(s * (half - 0.14), h * 0.5, -d / 2, 0.28, h, d - 0.01, mat);
  }
  f.box(x, (h + 2.34) / 2, -0.14, 2, h - 2.34, 0.28, mat);
  f.box(0, 0.008, -d / 2, w, 0.017, d, f.m.stone);
  f.box(0, h * 0.5, -d + 0.13, w, h, 0.26, mat);
  f.box(0, 3.191, -(d + side) / 2, w, 0.126, d - side, f.m.dark);
}

function bay(f: Frame, width: number, mid: number, side: number, n: number, y: number, omit: number) {
  const count = Math.max(1, Math.round(width / 2.942));
  const spacing = width / count;
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) * 0.5) * spacing;
    if (Math.abs(u - omit) < 2.047) continue;
    windowBay(f.face(u), y, n + Math.round(mid + u * side), Math.min(1.684, spacing * 0.52));
  }
}

function estate(f: Frame, lot: Lot, n: number) {
  const [x, from, to, h, d, finish, doors, balcony] = lot;
  const w = to - from;
  const side = -Math.sign(x),
    mid = (from + to) * 0.5;
  const front = (s: number) => (s - mid) * side;
  const mat = f.m[finish];
  const court = doors.includes(35);
  const open = doors.find((s) => s === 35 || s === 55.35 || s === 85);
  const setback = court ? 1.857 : 0;
  const trim = f.m.stone;
  const tall = h > 8;
  let upper = f;
  if (open !== undefined) {
    opening(f, w, court ? 3.245 : h, d, mat, setback, front(open));
    const room = f.face(front(open));
    if (court) {
      upper = f.face(0, -setback);
      upper.box(0, 3.245 + (h - 3.245) / 2, -(d - setback) / 2, w, h - 3.245, d - setback, mat);
      f.box(0, 3.244, 0.034, w, 0.098, 0.401, 0x524c40);
      for (let i = -13; i <= 13; i++)
        f.rod([i * 0.194, 3.38, -0.113], [i * 0.194, 3.278, 0.218], 0.049, 0x574f44);
    }
    if (open === 55.35) landing(room, x < 0);
    else kitchen(room, court);
  } else {
    f.box(0, h / 2, -d / 2, w, h, d, mat);
    f.box(0, 0.148, 0.004, w, 0.31, 0.057, trim);
  }
  const omit = open === 55.35 && x > 0 ? front(open) : 100;
  if (omit < 90) movingWindow(f.face(omit));
  const sorted = doors.map(front).sort((a, b) => a - b);
  let start = -w / 2 + 0.16;
  for (let j = 0; j <= sorted.length; j++) {
    const u = sorted[j];
    const end =
      u === undefined
        ? w / 2 - 0.16
        : u - (open !== undefined && Math.abs(u - front(open)) < 0.01 ? 1.466 : 1.205);
    const gap = end - start;
    if (gap > 1.44) {
      const count = Math.max(1, Math.round(gap / 2.59));
      for (let i = 0; i < count; i++) {
        const center = start + ((i + 0.5) * gap) / count;
        const t = f.face(center);
        const width = Math.min((gap / count) * 0.726, 1.693);
        windowBay(t, 1.674, n + j + i, width);
        if ((n + j + i) % 3 === 1) {
          t.box(0, 2.821, 0.331, width + 0.436, 0.043, 0.787, 0x676b61, 0, 0.26);
          for (let k = -6; k <= 6; k++)
            t.box((k * (width + 0.386)) / 12, 2.85, 0.328, 0.026, 0.013, 0.782, 0x858073, 0, 0.26);
          for (const s of [-1, 1])
            t.rod([s * width * 0.42, 2.283, 0.075], [s * width * 0.42, 2.684, 0.659], 0.018, 0x5b4a36);
        }
      }
    } else if (gap > 0.523 && j > 0 && u !== undefined) meter(f.face((start + end) / 2), n + j);
    if (u === undefined) break;
    const isOpen = open !== undefined && Math.abs(u - front(open)) < 0.01;
    gate(f.face(u), n + 2 * j, isOpen, isOpen && open !== 55.35);
    start = u + (isOpen ? 1.471 : 1.22);
  }
  bay(upper, w, mid, side, n, 4.878, omit);
  if (tall) bay(upper, w, mid, side, n + 4, 7.732, 99);
  if (balcony) gallery(upper.face(front(balcony)), 3.395, 3.029, true);
  else if (n % 5 === 2 && w > 6 && !open) gallery(upper.face(-w * 0.2), 3.295, 3.546, false);
  for (const y of tall ? [3.322, 6.321, h - 0.347] : [3.337, h - 0.341]) {
    upper.box(0, y, 0.007, w, 0.133, 0.172, n % 3 === 0 ? f.m.red : trim);
    upper.box(0, y + 0.091, 0.022, w, 0.055, 0.227, trim);
  }
  if (w > 4)
    for (const s of [-1, 1]) {
      const u = s * (w / 2 - 0.109);
      upper.box(u, (3.43 + h) / 2, 0.037, 0.187, h - 3.43, 0.134, mat);
      upper.box(u, 3.594, 0.093, 0.223, 0.126, 0.146, trim);
    }
  roof(upper, w, h, d - setback, mat, n);
  pipe(f.face(w * 0.5 - 0.256), court ? 3.196 : h - 0.174, n);
  if (w > 7 && (sorted[0] ?? 0) + w * 0.5 > 1.781) meter(f.face(-w * 0.5 + 0.272), n);

  const line = 3.71 + (n % 3) * 0.041;
  for (let i = 0; i < 3; i++) {
    const a = line + i * 0.063;
    f.wire(
      [-0.5 * w, a, 0.238],
      [w * 0.5, a + 0.038, 0.238],
      w * (0.021 + 0.005 * i),
      i === 0 ? 0.014 : 0.009,
    );
  }
  for (let i = -1; i < 2; i++) {
    const u = 0.483 * w * i;
    f.box(u, line, 0.114, 0.034, 0.261, 0.273, 0x443a32);
    for (let j = 0; j < 3; j++) f.post(u, line + j * 0.063 - 0.019, 0.222, 0.033, 0.041, 0xc2b59c);
  }
  // A narrow second frontage wraps around the 4.25 m block.
  if (x === -1.8) {
    const back = f.face(0, -d, Math.PI);
    for (const u of [-4.871, 2.372]) gate(back.face(u), u < 0 ? 53 : 55);
    for (const u of [-2.251, 0.119, 4.956]) windowBay(back.face(u), 1.681, 16 + Math.round(u));
    bay(back, w, mid, -1, n + 5, 4.787, 99);
    pipe(back.face(-3.482), h - 0.174, n);
    meter(back.face(3.811), n);
    back.box(0, 0.156, 0.004, w, 0.318, 0.054, trim);
  }
}

function gable(f: Frame, h: number, w: number, n: number) {
  f.box(0, 0.156, 0.032, w, 0.318, 0.074, f.m.stone);
  f.box(0, 3.327, 0.022, w, 0.156, 0.131, f.m.stone);
  if (w > 2.9) windowBay(f.face(0.137), 4.82, n);
  if (w > 3.7) {
    windowBay(f.face(-0.358), 1.71, n + 1);
    meter(f.face(1.19), n);
  } else {
    f.box(0, 1.64, 0.078, 0.916, 0.814, 0.153, f.m.timber);
    f.box(0.039, 1.648, 0.161, 0.485, 0.623, 0.026, f.m.notice);
  }
  pipe(f.face(-w * 0.5 + 0.185), h - 0.15, n);
  for (let i = -1; i <= 1; i++) f.box(i * 0.269, h - 0.849, 0.016, 0.15, 0.396, 0.066, 0x302e2a);
}

function passage(root: Frame) {
  const { stone, red, plaster, timber, dark } = root.m;
  for (const s of [-1, 1]) {
    const f = root.face(s * 1.82, -2, -s * Math.PI * 0.5);
    f.box(0, 3.168, -2.862, 6, 6.36, 5.724, s < 0 ? red : plaster);
    f.box(0, 0.243, 0.021, 6, 0.496, 0.052, stone);
    f.box(0, 2.883, 0.047, 6, 0.189, 0.106, dark);
    f.box(0, 2.629, 0.067, 6, 0.054, 0.083, 0x655a4b);
    for (const u of [-2.756, -0.657, 2.666]) {
      f.box(u, 1.471, 0.043, 0.198, 2.95, 0.139, stone);
      f.box(u, 0.194, 0.059, 0.284, 0.415, 0.197, stone);
    }
    f.wire([-3, 2.534, 0.146], [3, 2.63, 0.128], 0.161, 0.012);
    f.wire([-3, 2.471, 0.139], [3, 2.579, 0.139], 0.331, 0.008);
    if (s > 0) {
      meter(f.face(1.12), 1);
      f.box(-1.968, 1.631, 0.047, 1.195, 0.987, 0.086, timber);
      f.box(-1.968, 1.631, 0.091, 1.08, 0.873, 0.019, 0x605d44);
      f.box(-2.173, 1.641, 0.111, 0.586, 0.767, 0.023, f.m.notice, 0, 0, 0.022);
      f.box(-1.636, 1.62, 0.113, 0.363, 0.566, 0.026, 0xad8e65, 0, 0, -0.054);
      f.box(-1.636, 1.62, 0.136, 0.344, 0.116, 0.027, f.m.advice, 0, 0, -0.054);
      f.box(-0.113, 2.219, 0.062, 0.774, 0.242, 0.05, f.m.lane);
    } else {
      for (let j = 0; j < 6; j++) {
        const x = 1.982 - (j % 3) * 0.339,
          y = 1.941 - Math.floor(j / 3) * 0.319;
        const c = j % 3 === 0 ? 0x58604f : j % 2 ? 0x785543 : 0x5d5144;
        f.box(x, y, 0.097, 0.318, 0.297, 0.178, c);
        f.box(x, y + 0.066, 0.191, 0.221, 0.034, 0.022, 0x241d17);
        f.box(x, y + 0.091, 0.192, 0.248, 0.041, 0.072, c, 0, 0.469);
        f.box(x, y - 0.041, 0.189, 0.106, 0.045, 0.018, 0xb39b71);
        f.ball(x + 0.112, y - 0.077, 0.196, 0.027, 0.027, 0.026, 0x4e493b);
      }
    }
    pipe(f.face(s > 0 ? -1.22 : 2.414), 3.093, 3);
  }
  root.box(0, 4.692, -2, 3.64, 3.471, 6, red);
  root.box(0, 2.945, -2, 3.641, 0.07, 6, plaster);
  for (let j = 0; j < 6; j++) root.box(0, 2.841, 0.581 - j * 1.056, 3.661, 0.174, 0.188, dark);
  root.rod([1.255, 2.617, 0.973], [1.255, 2.617, -5], 0.037, 0x764e33);
  for (let i = 0; i < 5; i++)
    root.wire([-0.644, 2.796, 0.581 - i * 1.056], [-0.644, 2.796, -0.475 - i * 1.056], 0.112);
  pendant(root, 0, 2.654, -2, 2.931, 0.129);
  for (const s of [-1, 1]) {
    const f = root.face(0, -2 + s * 3, s === 1 ? 0 : Math.PI);
    f.box(0, 3.017, 0.067, 4.149, 0.315, 0.233, stone);
    f.box(0, 3.231, 0.071, 4.577, 0.131, 0.288, stone);
    for (const u of [-1, 1]) {
      windowBay(f.face(1.193 * u), 4.914, 3);
      f.box(u * 1.947, 1.425, 0.03, 0.304, 2.85, 0.297, stone);
      f.box(u * 1.947, 2.739, 0.049, 0.384, 0.168, 0.368, stone);
    }
    f.box(-2.196, 1.944, 0.074, 0.562, 0.176, 0.093, f.m.lane);
    f.box(0, 6.11, 0.051, 14.561, 0.112, 0.179, stone);
  }
  roof(root.face(0, 1), 14.932, 6.437, 6, red, 6);
}

export async function buildHomes(w: World) {
  const tick: Advance[] = [];
  const root = new Frame(w, await palettes(), tick, 0, 0);
  passage(root);
  services(root);
  for (const lots of [left, right]) {
    let house = lots === left ? 1 : 2;
    for (const lot of lots) {
      const [x, from, to] = lot;
      const f = root.face(x, -(to + from) / 2, (-Math.sign(x) * Math.PI) / 2);
      estate(f, lot, house);
      house += 2 * Math.max(1, lot[6].length);
    }
  }
  for (const [x, s, h, width] of [
    [-3.475, 18, 6.761, 3.05],
    [-3.925, 29, 6.445, 4.25],
    [-5.8, 46, 5.898, 4.4],
    [-3.85, 61, 6.87, 4.3],
    [-2.8, 79, 6.45, 2.4],
    [3.545, 18, 6.473, 1.9],
    [5.152, 79, 6.54, 3.696],
  ] as const)
    gable(root.face(x, -s), h, width, Math.round(s));
  gable(root.face(-3.925, -42, Math.PI), 6.441, 4.25, 7);
  gable(root.face(-3.896, -26, Math.PI), 8.886, 3.772, 8);

  for (const end of [-7, 99]) {
    const f = root.face(end < 0 ? 0 : 1, -end, end < 0 ? Math.PI : 0);
    f.box(0, 3.277, -2.741, 15, 6.567, 5.482, root.m.red);
    gate(f, end < 0 ? 49 : 48);
    for (const u of [-2.411, 0, 2.411]) windowBay(f.face(u), 4.8, end < 0 ? 4 : 6);
    f.box(0, 3.331, 0.027, 15, 0.134, 0.152, root.m.stone);
    roof(f, 15, 6.567, 5.482, root.m.red, 4);
  }
  for (const [s, x, r, y, ds] of [
    [6.17, -2.45, 2.45, 4.151, -0.538],
    [12.184, -2.45, 2.45, 6.337, 1.22],
    [21.961, -1.95, 2.6, 4.061, 0.965],
    [28.93, -5.9, 2.6, 4.844, -1.382],
    [33.933, -1.8, 3, 4.138, -0.267],
    [38.715, -1.8, 3, 5.168, 1.815],
    [44.731, -8, 4, 5.333, -1.011],
    [51.348, -6, 6, 5.12, 1.514],
    [71.773, -1.7, 4.8, 5.854, -0.37],
    [80.617, -1.6, 3.3, 5.268, 1.861],
    [91.556, -1.6, 3.3, 4.021, -0.649],
  ] as const) {
    for (let i = 0; i < 3; i++)
      root.wire(
        [x, y + i * 0.097, -s],
        [r, y + i * 0.107 - 0.177, -s - ds],
        (r - x) * (0.059 + 0.014 * i),
        i === 2 ? 0.018 : 0.009,
      );
  }
  return (time: number, event: number) => {
    for (const update of tick) update(time, event);
  };
}

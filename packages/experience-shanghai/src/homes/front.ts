import * as T from "three";
import type { Frame } from "./frame";
import type { Paint } from "../world";

export function gate(f: Frame, n: number, open = false, folded = false) {
  const { stone, dark, brass, iron, address } = f.m;
  const r = open ? 1 : 0.73;
  // Granite reveal, plinth, projecting water table, lintel and brick pediment.
  for (const s of [-1, 1]) {
    const x = s * (r + 0.103);
    f.box(x, 1.23, 0.014, 0.206, 2.46, 0.34, stone);
    f.box(x, 0.19, 0.03, 0.267, 0.38, 0.38, stone);
    f.box(x, 2.31, 0.03, 0.263, 0.149, 0.392, stone);
    f.box(x - s * 0.055, 1.33, 0.187, 0.024, 1.77, 0.023, stone);
    f.box(x, 2.226, 0.025, 0.244, 0.045, 0.372, 0x857e6c);
  }
  f.box(0, 2.452, 0.031, r * 2 + 0.48, 0.16, 0.37, stone);
  f.box(0, 2.58, 0.031, r * 2 + 0.57, 0.103, 0.42, stone);
  f.box(0, 2.657, 0.039, r * 2 + 0.61, 0.054, 0.458, 0x655f52);
  if (n % 3 === 1) {
    const radius = r + 0.308;
    for (let j = 0; j < 16; j++) {
      const a = ((j + 0.5) * Math.PI) / 16;
      const chunk = (Math.hypot(radius * Math.sin(a), 0.47 * Math.cos(a)) * Math.PI) / 16;
      f.box(
        radius * Math.cos(a),
        2.675 + 0.47 * Math.sin(a),
        0.067,
        chunk + 0.012,
        0.089,
        0.278,
        stone,
        0,
        0,
        -Math.atan2(0.47 * Math.cos(a), radius * Math.sin(a)),
      );
    }
  } else if (n % 3 === 2) {
    for (const s of [-1, 1]) {
      const dx = r + 0.32;
      f.box(
        s * dx * 0.5,
        2.905,
        0.053,
        Math.hypot(dx, 0.451),
        0.117,
        0.262,
        stone,
        0,
        0,
        -s * Math.atan(0.451 / dx),
      );
      f.box(
        s * dx * 0.5,
        2.857,
        0.055,
        Math.hypot(dx, 0.451),
        0.054,
        0.295,
        0x776e60,
        0,
        0,
        -s * Math.atan(0.451 / dx),
      );
    }
  } else {
    f.box(0, 2.786, 0.005, r * 2 + 0.19, 0.226, 0.26, stone);
    f.box(0, 2.943, 0.067, r * 2 + 0.302, 0.099, 0.28, stone);
    for (const s of [-1, 1]) f.box(s * (r + 0.05), 2.785, 0.109, 0.16, 0.226, 0.18, 0x80745c);
  }
  f.box(0, 2.81, 0.131, 0.142, 0.263, 0.134, stone, 0, 0, Math.PI / 4);
  f.ball(0, 2.81, 0.218, 0.105, 0.105, 0.064, 0x9b9079);
  f.box(0, open ? 0.016 : 0.07, 0.012, r * 2, 0.032 + (open ? 0 : 0.108), 0.421, stone);
  if (!open) {
    f.box(0, 0.039, 0.234, r * 2 + 0.34, 0.078, 0.239, stone);
    f.box(0, 1.262, 0.011, r * 2, 2.245, 0.025, 0x181211);
  }
  for (const s of [-1, 1]) {
    const leaf = folded
      ? f.face(1.48 * s, -0.347, -s * Math.PI)
      : open
        ? f.face(s * r, -r / 2 - 0.24, (-s * Math.PI) / 2)
        : f.face((s * r) / 2, 0.021);
    leaf.box(0, 1.222, 0, r - 0.015, open ? 2.375 : 2.221, 0.07, dark);
    for (let j = -2; j <= 2; j++) leaf.box(j * r * 0.195, 1.22, 0.041, r * 0.192, 2.116, 0.022, dark);
    for (const y of [0.37, 2.085]) {
      leaf.box(0, y, 0.063, r - 0.015, 0.071, 0.038, dark);
      leaf.box(s * (r * 0.5 - 0.13), y, 0.091, 0.295, 0.054, 0.021, 0x39372f);
      for (const d of [0.045, 0.15, 0.231]) leaf.ball(s * (r * 0.5 - d), y, 0.104, 0.023, 0.023, 0.014, iron);
    }
    const u = -s * (r / 2 - 0.167);
    leaf.box(u, 1.312, 0.074, 0.102, 0.102, 0.027, brass, 0, 0, Math.PI / 4);
    leaf.ball(u, 1.312, 0.105, 0.067, 0.062, 0.068, brass);
    leaf.ring(u, 1.245, 0.129, 0.069, 0.011, brass);
    leaf.box(-s * (r / 2 - 0.078), 1.017, 0.08, 0.064, 0.109, 0.037, 0x403b32);
    if (!open) {
      leaf.rod([-s * r * 0.5, 1.03, 0.109], [u, 1.03, 0.109], 0.017, iron);
      if (s > 0) {
        leaf.ring(0.035 - r * 0.5, 1.026, 0.129, 0.026, 0.007, iron);
        leaf.box(0.035 - r * 0.5, 0.98, 0.136, 0.059, 0.053, 0.034, brass);
      }
    }
  }
  f.box(r + 0.104, 1.939, 0.197, 0.222, 0.142, 0.025, 0x5d6056);
  f.box(r + 0.104, 1.939, 0.212, 0.219, 0.139, 0.005, address(n));
}

export function movingWindow(f: Frame) {
  const y = 5.08;
  const { stone, timber } = f.m;
  f.box(0, y, -0.061, 2.12, 1.792, 0.148, 0x211b17);
  f.box(0, y - 0.923, 0.035, 2.33, 0.157, 0.356, stone);
  f.box(0, y + 0.96, 0.03, 2.31, 0.189, 0.284, stone);
  for (const s of [-1, 1]) {
    f.box(s * 1.04, y, 0.01, 0.083, 1.81, 0.169, timber);
    const group = f.group(s, y, 0.094);
    function piece(x: number, dy: number, w: number, h: number, d: number, mat: T.Material) {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      mesh.userData.dynamic = true;
      mesh.position.set(-s * x, dy, 0);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    for (const x of [0.033, 0.494, 0.955]) piece(x, 0, 0.066, 1.69, 0.075, timber);
    for (const j of [-1.5, -0.5, 0.5, 1.5]) piece(0.494, j * 0.54, 0.99, 0.069, 0.075, timber);
    piece(0.494, 0, 0.93, 1.621, 0.025, f.m.glass);
    f.tick.push((_, event) => {
      group.rotation.y = s * 1.31 * T.MathUtils.smoothstep(event - 0.047 * s, 12.3, 13.3);
    });
  }
  for (const s of [-1, 1]) {
    f.box(1.14 * s, y, 0.044, 0.121, 1.824, 0.179, stone);
    for (const dy of [-0.667, 0.667]) f.post(1.02 * s, y + dy, 0.146, 0.021, 0.127, 0x6b6353);
  }
  f.box(0, 6.211, 0.276, 2.457, 0.054, 0.696, 0x7e7560, 0, 0.179);
  for (let i = -9; i <= 9; i++) f.box(0.131 * i, 6.24, 0.276, 0.044, 0.024, 0.703, 0x655b48, 0, 0.179);
  // Inside the frame, lace curtain pulled across just one side.
  for (let j = 0; j < 14; j++)
    f.box(0.47 + j * 0.038, 5.08, 0.041, 0.041, 1.69, 0.03, j % 2 ? 0xaca491 : 0xc9bda3);
}

export function windowBay(f: Frame, y: number, style: number, width = 1.43) {
  const { stone, jade, timber, dark, glass, warm } = f.m;
  const frame = style % 3 === 0 ? jade : style % 3 === 1 ? timber : dark;
  const lit = style % 7 === 1 || style % 11 === 6;
  const h = style % 4 === 2 ? 1.46 : 1.617;
  const r = width / 2;
  const sill = y - h * 0.5;
  const upper = sill > 3;
  f.box(0, y, 0.013, width, h, 0.022, lit ? warm : glass);
  f.box(0, y + h / 2 + 0.108, 0.027, width + 0.37, 0.186, 0.164, stone);
  f.box(0, sill - 0.067, 0.061, width + 0.324, 0.134, 0.316, stone);
  f.box(0, sill - 0.151, 0.055, width + 0.138, 0.036, 0.185, 0x685f56);
  for (const side of [-1, 1]) {
    f.box(side * (r + 0.059), y, 0.025, 0.119, h, 0.107, style % 2 ? stone : 0x90543f);
    f.box(side * (r - 0.062), y, 0.082, 0.046, h, 0.124, frame);
  }
  for (const i of [-1, 0, 1]) f.box(0.45 * i * r, y, 0.071, i === 0 ? 0.066 : 0.027, h, 0.08, frame);
  for (const i of [-2, -1, 0, 1, 2]) {
    const bar = Math.abs(i) === 2 || i === 1;
    f.box(0, y + 0.244 * h * i, 0.079, width - 0.109, bar ? 0.055 : 0.024, bar ? 0.092 : 0.062, frame);
  }
  if (upper && (style % 5 === 0 || style % 5 === 3)) {
    for (const s of [-1, 1]) {
      const panel = f.face(s * (r + 0.105), 0.125, -s * (0.16 + 0.21 * (style % 3)));
      const shade = style % 5 === 3 ? jade : timber;
      for (const x of [0.051, 0.507]) panel.box(s * x, y, 0, 0.072, h, 0.044, shade);
      for (let k = 0; k < 18; k++)
        panel.box(s * 0.277, y + ((k + 0.5) / 18 - 0.5) * h, 0.004, 0.394, h / 18, 0.041, shade, 0, -0.45);
      for (const dy of [-0.48, 0, 0.48]) panel.box(s * 0.277, y + h * dy, 0.029, 0.489, 0.065, 0.056, shade);
    }
  } else if (!upper && style % 3 !== 0) {
    const metal = style % 2 ? 0x544c3f : 0x39544a;
    for (let i = -5; i <= 5; i++)
      f.rod([0.18 * r * i, sill, 0.197], [0.18 * r * i, sill + h, 0.197], 0.009, metal);
    for (const level of [-0.426, 0.033, 0.42]) {
      const dy = y + h * level;
      f.box(0, dy, 0.182, width + 0.127, 0.025, 0.023, metal);
      for (const side of [-1, 1]) f.box(side * (r + 0.036), dy, 0.128, 0.024, 0.032, 0.141, metal);
    }
  }
}

export function gallery(f: Frame, y: number, w: number, enclosed: boolean) {
  const { jade, timber, dark } = f.m;
  const paint = enclosed ? jade : timber;
  f.box(0, y, 0.306, w, 0.127, 0.663, dark);
  f.box(0, y + 0.077, 0.606, w, 0.088, 0.089, paint);
  for (const x of [-0.453, 0.453]) {
    f.rod([x * w, y - 0.67, 0.008], [x * w, y, 0.577], 0.043, dark);
    f.box(x * w, y + 1.195, 0.572, 0.095, 2.365, 0.111, paint);
    if (enclosed) f.box(x * w, y + 1.316, 0.305, 0.06, 2.242, 0.491, paint);
  }
  if (enclosed) {
    f.box(0, y + 0.563, 0.6, w, 0.847, 0.055, paint);
    f.box(0, y + 1.67, 0.592, w, 1.341, 0.045, f.m.glass);
    for (let i = -4; i <= 4; i++) f.box(w * 0.112 * i, y + 1.68, 0.617, 0.046, 1.36, 0.082, paint);
    f.box(0, y + 1.992, 0.631, w, 0.038, 0.099, paint);
  } else {
    for (let j = 1; j < 16; j++)
      f.box((j / 16 - 0.5) * w * 0.901, y + 0.55, 0.59, 0.047, 0.973, 0.045, paint);
  }
  f.box(0, y + 1.046, 0.6, w, 0.085, 0.142, paint);
  f.box(0, y + 2.38, 0.354, w + 0.232, 0.063, 0.843, 0x62594b, 0, 0.175);
  for (let j = -8; j <= 8; j++)
    f.box(w * 0.063 * j, y + 2.416, 0.354, 0.029, 0.028, 0.843, 0x766b5a, 0, 0.175);
}

export function pipe(f: Frame, h: number, n: number) {
  const c = n % 2 ? 0x696153 : 0x595549;
  f.post(0, 0.204, 0.119, 0.054, h - 0.372, c);
  f.rod([0, 0.216, 0.119], [0, 0.059, 0.253], 0.054, c);
  f.rod([0, h - 0.18, 0.119], [0, h - 0.055, 0.37], 0.054, c);
  for (let y = 0.49; y < h; y += 1.85) {
    f.post(0, y - 0.1, 0.119, 0.068, 0.114, c);
    f.post(0, y, 0.119, 0.074, 0.027, 0x4a4236);
    f.box(0, y - 0.18, 0.072, 0.031, 0.038, 0.195, 0x484137);
  }
}

export function meter(f: Frame, n: number) {
  const metal = n % 2 ? 0x4e584e : 0x7b7460;
  f.box(0, 1.674, 0.079, 0.325, 0.475, 0.165, metal);
  f.box(0, 1.93, 0.096, 0.372, 0.025, 0.243, metal, 0, 0.137);
  f.box(0, 1.67, 0.169, 0.305, 0.427, 0.021, 0x574d3e);
  f.box(0, 1.67, 0.181, 0.274, 0.406, 0.014, metal);
  f.box(0, 1.749, 0.197, 0.161, 0.118, 0.021, 0x232927);
  f.box(0, 1.746, 0.21, 0.108, 0.048, 0.008, 0xc3b9a0);
  f.ball(0.101, 1.591, 0.21, 0.029, 0.029, 0.027, 0x433329);
  for (const x of [-0.13, 0.135]) f.wire([x, 1.464, 0.115], [x * 0.46, 1.484, 0.079], 0.096, 0.012);
  f.post(0.08, 1.46, 0.03, 0.018, 2.396, 0x4a3b31);
  f.post(-0.08, 1.46, 0.03, 0.012, 2.47, 0x4a3b31);
}

export function aerial(f: Frame, y: number) {
  f.post(0, y, 0, 0.022, 2.527, 0x615747);
  f.rod([-0.49, y + 2.395, 0.04], [0.69, y + 2.395, 0.04], 0.018, 0x716958);
  for (let j = -2; j <= 4; j++) {
    const r = 0.297 - 0.03 * j;
    f.rod([0.15 * j, y + 2.412, -r], [0.15 * j, y + 2.412, r], 0.011, 0x918878);
  }
  f.wire([0, y + 2.343, 0], [0, y - 0.01, 0.231], 0.411, 0.008);
}

export function roof(f: Frame, w: number, h: number, d: number, material: Paint, n: number) {
  const rise = 0.219 * d;
  const a = Math.atan((2 * rise) / d);
  const len = Math.hypot(d / 2, rise);
  const apron = 0.408;
  // Both roof slopes carry ceramic courses. Model the exposed rolled tile
  // edges on the lane side, and close each gable with stepped brickwork.
  for (const s of [-1, 1]) {
    f.box(
      0,
      h + rise * 0.5 - 0.069,
      d * (s * 0.25 - 0.5) + s * apron * 0.42,
      w + 0.127,
      0.114,
      len + apron,
      0x4b4940,
      0,
      s * a,
    );
    for (let j = 0; j < 12; j++) {
      const q = (j + 0.53) / 12;
      f.box(
        0,
        h + rise + 0.048 - q * (rise + 0.162),
        -d * 0.5 + s * q * (d * 0.5 + 0.369),
        w + 0.158,
        0.051,
        (len + apron) / 11,
        j % 2 === 0 ? 0x514e45 : 0x4a4740,
        0,
        s * a + 0.04 * s,
      );
    }
    if (s === 1)
      for (let x = -w / 2 + 0.032; x < w / 2; x += 0.192) {
        f.rod([x, h + rise + 0.092, -d * 0.5], [x, h - 0.076, 0.371], 0.047, 0x5e5a51);
      }
    for (let j = 0; j < 10; j++) {
      const width = d * (1 - (j + 0.5) / 10);
      f.box(s * (w / 2 - 0.1), h + ((j + 0.5) * rise) / 10, -d / 2, 0.2, rise / 10 + 0.004, width, material);
    }
    f.box(s * (w / 2 - 0.114), h + rise * 0.5 + 0.119, -d * 0.249, 0.311, 0.121, len + 0.304, 0x6a6658, 0, a);
    f.box(
      s * (w / 2 - 0.114),
      h + rise * 0.5 + 0.119,
      -d * 0.751,
      0.311,
      0.121,
      len + 0.304,
      0x6a6658,
      0,
      -a,
    );
  }
  f.box(0, h + rise + 0.158, -d / 2, w + 0.33, 0.241, 0.229, 0x56524a);
  f.box(0, h - 0.167, 0.224, w, 0.106, 0.436, 0x483c30);
  f.rod([-w / 2, h - 0.23, 0.405], [w / 2, h - 0.23, 0.405], 0.074, 0x604d3c);
  for (let x = -w / 2 + 0.22; x < w / 2; x += 0.43) f.box(x, h - 0.267, 0.166, 0.064, 0.112, 0.381, 0x534438);
  const chimney = w * 0.31 * (n % 2 ? 1 : -1);
  f.box(chimney, h + rise * 0.791, -d * 0.36, 0.477, 1.733, 0.42, material);
  f.box(chimney, h + rise * 0.791 + 0.873, -d * 0.36, 0.551, 0.109, 0.481, f.m.stone);
  f.post(chimney, h + rise * 0.791 + 0.927, -d * 0.36, 0.119, 0.336, 0x605649);
  if (n % 3 !== 0) aerial(f.face(-chimney, -d * 0.46), h + rise - 0.306);
}

import { display } from "./displays";
import { type Face, brass, steel, iron, half, type Point } from "./frame";

const neon = [
  0xff4332, 0x54ffa0, 0xff3721, 0xffd690, 0xff702c, 0x5fbbff, 0x58e79b, 0xff6077, 0xff4a34, 0x42beff,
  0xffb949, 0xc5f7ff, 0x55caff, 0x6cee82, 0xff6947, 0xff5c31,
];
const paint = [0xd4be91, 0x938c7b, 0x939a85, 0xbb806c, 0xe3cfad, 0x839e92, 0x979f9c, 0xadb5a2];
const windows = [0xffca85, 0xffdea7, 0xc6e9dc, 0xa4ced7, 0xff9352];

// The bending radius of a sign tube limits the accuracy of the motifs.
function emblem(f: Face, u: number, y: number, d: number, index: number, scale: number) {
  const gas = neon[index] ?? 0xffc171;
  const line = (points: [number, number][], color: number) => {
    let last: Point | undefined;
    for (const [a, b] of points) {
      const p: Point = [u, y + b * scale, d + a * scale];
      if (last) f.rod(last, p, 0.017 * scale, color, 3.3);
      last = p;
    }
  };
  const arc = (x: number, z: number, r: number, start: number, length: number, n: number) => {
    const pts: [number, number][] = [];
    for (let j = 0; j <= n; j++) {
      const a = start + (length * j) / n;
      pts.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
    return pts;
  };
  const trim = index === 1 ? 0xff4937 : index === 2 ? 0x40bfff : 0xffdf84;
  line(arc(0, 0, 0.46, 0, 4 * half, 24), trim);
  if (index === 1) {
    line(
      [
        [-0.31, 0.095],
        [-0.095, 0.095],
        [-0.095, 0.31],
        [0.095, 0.31],
        [0.095, 0.095],
        [0.31, 0.095],
        [0.31, -0.095],
        [0.095, -0.095],
        [0.095, -0.31],
        [-0.095, -0.31],
        [-0.095, -0.095],
        [-0.31, -0.095],
        [-0.31, 0.095],
      ],
      gas,
    );
  } else if (index === 9) {
    line(arc(0, 0, 0.154, 0, 4 * half, 14), 0xff5762);
    for (const j of [0, 1])
      for (const r of [0.273, 0.349]) line(arc(0, 0, r, j * Math.PI + 0.13, 1.28, 6), gas);
    line(
      [
        [-0.41, 0.31],
        [-0.28, 0.16],
        [-0.226, -0.045],
      ],
      trim,
    );
  } else if (index === 2) {
    for (const h of [-0.13, 0, 0.13])
      line(
        [
          [-0.31, h],
          [-0.13, h + 0.06],
          [0.11, h - 0.06],
          [0.31, h],
        ],
        gas,
      );
  } else {
    line([...arc(0, 0.04, 0.29, Math.PI, Math.PI, 14), [-0.29, 0.04]], gas);
    for (const z of [-0.13, 0, 0.13])
      line(
        [
          [z, 0.12],
          [z - 0.03, 0.19],
          [z + 0.03, 0.25],
          [z, 0.31],
        ],
        trim,
      );
  }
}

// A small hand-bent English strip hangs from the guesthouse blade.
function hotel(f: Face, u: number, y: number, d: number, span: number) {
  const { w } = f;
  const strokes = [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.6, 0],
      [0.6, 1],
    ],
    [
      [0, 0.5],
      [0.6, 0.5],
    ],
    [
      [1, 0.18],
      [1, 0.82],
      [1.13, 1],
      [1.47, 1],
      [1.6, 0.82],
      [1.6, 0.18],
      [1.47, 0],
      [1.13, 0],
      [1, 0.18],
    ],
    [
      [2, 1],
      [2.6, 1],
    ],
    [
      [2.3, 1],
      [2.3, 0],
    ],
    [
      [3.6, 1],
      [3, 1],
      [3, 0],
      [3.6, 0],
    ],
    [
      [3, 0.5],
      [3.45, 0.5],
    ],
    [
      [4, 1],
      [4, 0],
      [4.6, 0],
    ],
  ] as const;
  const scale = span * 0.205;
  f.box(u, y, d, 0.158, scale * 1.56, span * 1.18, 0x131e22);
  for (const side of [-1, 1]) {
    f.box(u, y + scale * 0.98, d + side * 0.39 * span, 0.136, scale * 0.61, 0.048, steel);
    const x = u + side * 0.115;
    const point = (a: number, b: number): Point => [x, y + (b - 0.5) * scale, d - side * (a - 2.3) * scale];
    for (const stroke of strokes) {
      let last: Point | undefined;
      for (const [a, b] of stroke) {
        const next = point(a, b);
        if (last) f.rod(last, next, 0.019, 0x6ee3ff, 3.6);
        last = next;
      }
    }
    f.rod(point(-0.47, -0.21), point(5.07, -0.21), 0.013, 0xff4832, 2.95);
    f.rod(point(-0.47, 1.21), point(5.07, 1.21), 0.013, 0xff4832, 2.95);
  }
  f.light(u, y, d, 0x53bfff, 9);
  w.cable(f.pos(u, y, d - 0.49 * span), f.pos(u, y + 0.53, d - 0.4 * span), 0.29, 0.015);
}

// A blade is cantilevered on two triangulated brackets. Its artwork reads both ways.
export function blade(f: Face, u: number, index: number, vertical: boolean, bottom: number, span: number) {
  const { w } = f;
  const color = neon[index] ?? 0xffdbb2;
  const h = vertical ? span : span * 0.238,
    width = vertical ? span * 0.217 : span;
  const d = vertical ? 2.55 + w.random() * 1.18 : 0.91 + width / 2;
  const y = bottom + h * 0.5;
  f.box(u, y, d, 0.212, h + 0.084, width + 0.077, iron);
  const gain = vertical ? 3.65 : [4, 6, 7, 11, 13].includes(index) ? 0.92 : 3;
  for (const side of [-1, 1])
    f.label(u + 0.11 * side, y, d, width, h, index + (vertical ? 0 : 16), gain, side * half);
  f.light(u, y - 0.17 * h, d, color, vertical ? 48 : 64);
  w.reach = 72;
  for (const edge of [-1, 1]) {
    const v = y + (h / 2 + 0.045) * edge;
    f.box(u, v, d, 0.258, 0.043, width + 0.142, steel);
    f.box(u, y, d + edge * (width / 2 + 0.05), 0.251, h + 0.15, 0.046, brass);
    f.box(u, v, d * 0.51, 0.133, 0.128, d * 1.02, steel);
    f.rod([u, v + 0.75, 0.01], [u, v, d], 0.031, steel);
    f.rod([u, v, 0], [u, v, d], 0.042, iron);
    // Ballast, wall anchor and ceramic standoffs for the tube perimeter.
    f.box(u, v + 0.18, 0.52, 0.261, 0.458, 0.23, iron);
    f.box(u, v + 0.18, 0.65, 0.196, 0.357, 0.045, 0x776851);
    for (const k of [-0.425, 0, 0.425]) {
      f.box(u, v, d + k * width, 0.298, 0.071, 0.052, 0xc7b699);
      f.box(u, y + k * h, d + edge * (width * 0.5 + 0.026), 0.294, 0.044, 0.068, 0xb7ad98);
    }
    for (const face of [-1, 1]) {
      const x = u + 0.136 * face;
      const corner = vertical ? 0.14 : 0.1;
      f.rod([x, v, d - width / 2 + corner], [x, v, d + width / 2 - corner], 0.012, color, 2.3);
      const z = d + edge * (width / 2 + 0.026);
      f.rod([x, bottom + corner, z], [x, bottom + h - corner, z], 0.012, vertical ? color : 0xffbc72, 2.3);
      if (!vertical && index % 3 === 0)
        for (let j = 0; j < 24; j++) {
          f.box(
            u + 0.14 * face,
            v,
            d + width * (j / 24 - 0.46),
            0.054,
            0.06,
            0.06,
            0xffd06e,
            w.lit,
            0,
            0,
            0,
            2.05,
          );
        }
    }
  }
  if (vertical && index === 2) hotel(f, u, bottom - 0.26 * width, d, width);
  if (!vertical && (index < 4 || index === 8 || index === 9)) {
    const z = d + width * 0.5 + 0.59 * h;
    for (const k of [-1, 1])
      f.rod([u, y + k * 0.36 * h, z - 0.56 * h], [u, y + k * 0.29 * h, z + 0.27 * h], 0.021, steel);
    f.light(u, y, z, color, 8);
    f.box(u, y, z - 0.22, 0.048, 0.043, h * 0.85, steel);
    emblem(f, u - f.side * 0.054, y, z, index, h);
  }
  w.cable(f.pos(u - 0.1, y, 0.02), f.pos(u - 0.1, bottom + 0.2, d - 0.35 * width), 0.4, 0.018);
  w.reach = 170;
}

export function compressor(f: Face, u: number, y: number, d: number, close: boolean) {
  f.box(u, y, d + 0.196, 0.77, 0.47, 0.4, 0xb5b4a5);
  f.box(u - 0.124, y, d + 0.399, 0.445, 0.409, 0.024, steel);
  f.box(u + 0.243, y - 0.06, d + 0.396, 0.19, 0.25, 0.04, 0x827666);
  if (!close) return;
  f.oval(u - 0.126, y, d + 0.413, 0.393, 0.393, 0.04, 0x181d19);
  f.oval(u - 0.126, y, d + 0.44, 0.098, 0.098, 0.026, 0x6e756b);
  for (let j = -5; j <= 5; j++) f.box(u - 0.126, y + j * 0.035, d + 0.446, 0.427, 0.014, 0.011, 0x9d9f9a);
  for (const a of [-1, 1]) {
    const x = u + 0.271 * a;
    f.box(x, y - 0.27, d + 0.211, 0.05, 0.05, 0.456, iron);
    f.rod([x, y - 0.267, d + 0.426], [x, y - 0.677, d], 0.017, 0x694633);
  }
  f.box(u + 0.24, y + 0.12, d + 0.403, 0.193, 0.055, 0.016, 0x143459);
}

export function tower(f: Face, width: number, depth: number, index: number) {
  const { w } = f;
  const floors = 5 + Math.floor(w.random() * 8);
  const rise = 2.78 + w.random() * 0.39;
  const top = 4 + floors * rise;
  const skin = paint[(index * 7 + floors) % paint.length] ?? 0xbabcb3;
  const finish = index % 3 === 1 ? w.tile : w.stone;
  const lip = 0.08 + w.random() * 0.48;
  f.box(0, 4 + (floors * rise) / 2, -depth / 2 + lip / 2, width, floors * rise, depth + lip, skin, finish);
  f.box(0, top + 0.15, -depth / 2 + lip / 2, width + 0.13, 0.32, depth + lip + 0.21, 0x656663);
  f.box(0, top + 1, -depth / 2, width * 0.4, 2.6, 3, 0x716f66);
  f.box(0.35 * width, top + 2, -1, 0.07, 4.2, 0.07, steel);
  for (let j = 0; j < 4; j++) f.box(0.35 * width, top + 3.3 + j * 0.19, -1, 0.77, 0.032, 0.032, steel);
  const bays = Math.max(2, Math.floor(width / (index % 2 ? 2.24 : 2.81)));
  const spacing = (width - 0.55) / bays;
  const col = spacing * (index % 2 ? 0.79 : 0.73);
  const band = index % 4 === 2 || index % 4 === 0;
  const border = index % 3 === 1 ? 0x3c5750 : 0x5b4b3e;
  for (let floor = 0; floor < floors; floor++) {
    const v = 4 + rise * floor;
    const balcony = (floor + index) % 4 === 0 && floor < 5;
    const gallery = band || balcony;
    if (gallery) f.box(0, v + 0.14, lip + 0.236, width, 0.209, balcony ? 1.56 : 0.73, 0x766d5c);
    if (band) f.box(0, v + 0.622, lip + 0.036, width, 0.249, 0.113, border);
    for (let j = 0; j < bays; j++) {
      const u = (j - (bays - 1) / 2) * spacing;
      const y = v + 1.57,
        d = lip + (band ? 0.179 : 0.035);
      const on = w.random() < 0.25;
      const hue = windows[Math.floor(w.random() * windows.length)] ?? 0xffdda7;
      const frameless = index % 5 === 0;
      const h = frameless ? 1.879 : 1.512;
      f.box(u, y, d, col + 0.149, h + 0.153, 0.178, border);
      f.box(
        u,
        y,
        d + 0.095,
        col,
        h,
        0.041,
        on ? hue : 0x17232a,
        on ? w.lit : w.paint,
        0,
        0,
        0,
        on ? 0.285 + w.random() * 0.54 : 1,
      );
      w.reach = 65;
      f.box(u, y, d + 0.137, 0.058, h, 0.038, steel);
      f.box(u, y + 0.39, d + 0.138, col, 0.054, 0.046, steel);
      if (on && w.random() < 0.54) f.box(u - 0.32 * col, y, d + 0.125, col * 0.31, h, 0.018, 0x986655);
      if (balcony) {
        f.box(u, v + 0.71, lip + 0.96, spacing, 0.893, 0.117, skin, w.stone);
        f.box(u, v + 1.18, lip + 0.96, spacing, 0.076, 0.158, border);
      }
      if (w.random() < 0.43) compressor(f, u + col * 0.23, v + 0.523, d + 0.089, floor < 2);
      w.reach = 31;
      if (floor < 3) {
        if (!balcony && w.random() < 0.42) {
          for (let m = -4; m <= 4; m++)
            f.box(u + (col * m) / 9, y - 0.174, d + 0.205, 0.02, 1.224, 0.027, iron);
          for (const yy of [-0.68, 0.16]) f.box(u, y + yy, d + 0.201, col + 0.094, 0.023, 0.032, iron);
        }
        if (w.random() < 0.22) {
          for (const a of [-1, 1])
            f.rod([u + a * 0.569, y + 0.401, d], [u + a * 0.569, y + 0.401, d + 1.23], 0.027, brass);
          f.rod([u - 0.693, y + 0.404, d + 1.138], [u + 0.693, y + 0.404, d + 1.138], 0.026, brass);
          for (const a of [-1, 1])
            f.box(u + a * 0.25, y - 0.015, d + 1.137, 0.435, 0.852, 0.036, a < 0 ? 0x8b7155 : 0x4b6971);
        }
      }
      w.reach = 170;
    }
  }
  for (const edge of [-1, 1]) {
    const u = edge * (width / 2 - 0.13);
    const z = lip + 0.135;
    f.box(u, top / 2 + 1.9, z - 0.18, 0.228, top - 3.8, 0.356, skin, finish);
    w.reach = 65;
    f.rod([u, 0, z], [u, top, z], 0.076, edge < 0 ? 0x806951 : 0x596561);
    if (edge < 0) f.rod([u + 0.183, 0, z], [u + 0.183, top, z], 0.044, steel);
    for (let n = 0; n < 6; n++) f.box(u, 1.42 + rise * n, z, 0.209, 0.051, 0.185, iron);
    w.reach = 170;
  }
  if (index % 3 === 0) {
    for (const offset of [0, 0.124, 0.17]) {
      const v = 10.26 + 3 * w.random() + offset;
      w.cable(
        f.pos(0.45 * width, v, lip),
        f.pos(0.45 * width + 1.586, v - 0.48, 14),
        1.35 + w.random() * 0.83,
        0.02,
      );
    }
  }
}

export function canopy(f: Face, width: number, extension: number, awning: number) {
  const { w } = f;
  f.box(0, 3.04, extension / 2, width, 0.095, extension + 0.073, awning, w.metalRoof, 0, 0.088);
  f.box(0, 2.883, extension, width, 0.19, 0.091, awning);
  w.reach = 35;
  if (extension > 2)
    for (let j = 0; j <= 16; j++)
      f.box(width * (j / 16 - 0.5), 2.994, extension * 0.5, 0.042, 0.123, extension, iron, w.paint, 0, 0.088);
  for (let j = -1; j <= 1; j++) {
    const u = j * (width * 0.5 - 0.137);
    f.box(u, 2.866, extension / 2, 0.064, 0.067, extension, steel, w.paint, 0, 0.07);
    f.rod([u, 3.54, 0.018], [u, 2.952, extension - 0.048], 0.027, iron);
  }
  w.reach = 170;
}

export function shop(f: Face, width: number, id: number, closed: boolean) {
  const { w } = f;
  const edge = width / 2;
  const shade = neon[id] ?? 0xffd880;
  const tint = id === 1 || id === 6 || id === 5 ? 0xd2ffef : 0xffbc73;
  const metal = id === 9 ? 0x313f43 : id % 2 ? 0x4a605b : 0x877862;
  f.box(0, 1.57, -3.21, width, 4.1, 3.01, 0x645b54, w.tile);
  f.box(0, -0.17, -0.82, width, 0.389, 1.72, 0x938779, w.stone);
  f.box(0, 3.72, -0.96, width, 0.79, 2.18, 0x6f6959);
  for (const s of [-1, 1]) {
    f.box(s * (edge - 0.148), 1.674, -0.738, 0.286, 4.36, 1.926, metal, w.tile);
    f.box(s * (edge - 0.432), 1.407, -0.878, 0.076, 3.25, 1.777, steel);
  }
  f.box(0, 3.354, 0.152, width - 0.17, 0.962, 0.308, iron);
  f.label(
    0,
    3.354,
    0.313,
    width - 0.36,
    0.852,
    id + 16,
    closed ? 0.255 : [4, 6, 7, 11, 13].includes(id) ? 0.76 : 1.78,
  );
  if (closed) {
    f.box(0, 1.413, 0.027, width - 0.54, 3.29, 0.088, 0x596363, w.roller);
    w.reach = 46;
    for (const u of [-0.454, 0.45]) f.box(u * width, 1.44, 0.103, 0.066, 3.2, 0.075, brass);
    f.box(0.37, 0.317, 0.111, 0.204, 0.068, 0.066, iron);
    f.box(0, 1.44, 0.115, 0.19, 3.35, 0.071, brass);
    f.label(0.52, 1.434, 0.129, 0.61, 0.744, 36, 0.33);
    w.reach = 170;
    return;
  }
  f.light(0, 2.29, 0.588, tint, 20);
  f.light(edge * 0.52, 3.42, 0.55, shade, 13);
  f.box(0, 1.414, -1.613, width - 0.435, 2.92, 0.016, tint, w.lit, 0, 0, 0, id === 9 ? 0.124 : 0.367);
  f.box(0, 2.876, -0.813, width, 0.19, 1.984, 0xe1d4bd);
  const frontage = width - 0.621;
  const panes = Math.round(frontage / 1.44);
  const pitch = frontage / panes;
  const entrance = id === 2 || id === 15 ? Math.floor(panes / 2) : id % 2 ? 0 : panes - 1;
  const door = (entrance + 0.5) * pitch - frontage * 0.5;
  for (const [start, end] of [
    [0, entrance],
    [entrance + 1, panes],
  ] as const) {
    if (start >= end) continue;
    const span = (end - start) * pitch;
    const center = (start + end - panes) * 0.5 * pitch;
    f.box(center, 0.411, -0.239, span, 1.14, 0.461, metal, w.tile);
    f.box(center, 0.954, 0.006, span, 0.079, 0.126, brass);
  }
  for (const y of [2.37, 2.772]) f.box(0, y, 0.006, frontage, 0.079, 0.126, brass);
  w.reach = 42;
  f.box(door, 1.188, -0.067, pitch - 0.04, 2.298, 0.012, 0x29515c, w.glass);
  f.box(door, 0.086, 0.018, pitch, 0.114, 0.21, steel);
  f.box(door, 0.22, -0.06, pitch, 0.21, 0.063, metal);
  f.box(door, 2.292, -0.06, pitch, 0.079, 0.063, metal);
  f.box(door, 0.868, -0.055, pitch, 0.056, 0.059, brass);
  for (const k of [-1, 1]) {
    const x = door + k * (pitch * 0.5 - 0.11);
    f.box(x, 1.175, -0.053, 0.064, 2.317, 0.058, metal);
    f.box(door + 0.5 * pitch - 0.075, 1.167 + k * 0.85, 0.008, 0.054, 0.162, 0.062, brass);
  }
  const handle = door - pitch * 0.5 + 0.155;
  f.rod([handle, 0.934, 0.091], [handle, 1.35, 0.091], 0.021, brass);
  for (const y of [0.962, 1.318]) f.rod([handle, y, -0.055], [handle, y, 0.092], 0.016, brass);
  f.label(door, 1.568, -0.036, 0.377, 0.23, 54, 0.69);
  if (id !== 3 && id !== 8) f.box(0, 1.68, -0.104, frontage, 1.409, 0.009, 0x325263, w.glass);
  w.reach = 170;
  for (let j = 0; j <= panes; j++)
    f.box((width - 0.621) * (j / panes - 0.5), 1.41, 0.028, 0.084, 3.16, 0.113, steel);
  if (id % 3 !== 1 && id !== 9)
    canopy(f, width - 0.04, 1.19 + w.random() * 0.6, id % 2 ? 0x6b271d : 0x23584d);
  w.reach = 42;
  display(f, width, id);
  for (const u of [-0.31 * width, 0.27 * width]) {
    f.box(u, 2.731, -0.48, 1.867, 0.077, 0.172, steel);
    for (const end of [-0.89, 0.89]) f.box(u + end, 2.668, -0.48, 0.068, 0.12, 0.108, 0xe2ded1);
    f.rod([u - 0.88, 2.661, -0.48], [u + 0.88, 2.661, -0.48], 0.049, tint, 2.4);
  }
  if (id === 1 || id === 13 || id === 7) {
    f.box(-edge * 0.586, 2.486, 0.154, edge * 0.676, 0.787, 0.056, metal);
    f.box(-edge * 0.586, 2.481, 0.197, edge * 0.671, 0.79, 0.041, 0x596363, w.roller);
  }
  w.reach = 170;
}

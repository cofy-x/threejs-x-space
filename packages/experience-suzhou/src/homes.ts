import { frontage, type Side } from "./layout";
import type { World } from "./world";
import type { Surfaces } from "./surfaces";
import { Frame, inks, type Inks } from "./homes/frame";
import { blind, drain, gate, light, meter, pot, sashes, wire } from "./homes/frontage";
import { Roofs } from "./homes/roof";
import { breakfast, bicycle, court } from "./homes/life";

type House = "gallery" | "shed" | "gable" | "lantern" | "shop" | "house" | "yard" | "blank";
type Lot = [start: number, end: number, type: House, h: number, depth: number];

const east: Lot[] = [
  [-41, -33, "house", 5.57, 5.3],
  [-33, -27, "gable", 3.88, 6.27],
  [-27, -19, "shed", 3.21, 5],
  [-19, -12, "gallery", 5.73, 5.6],
  [-12, -5, "lantern", 4.08, 6.3],
  [-5, 5, "yard", 3.37, 4.1],
  [5, 12, "gable", 4.14, 5.88],
  [12, 18, "shop", 5.79, 5.73],
  [18, 23, "blank", 3.43, 5.3],
  [23, 28, "house", 5.14, 6.11],
  [30, 35, "shed", 3.81, 5.77],
  [35, 40, "house", 5.42, 6],
  [40, 46, "gable", 3.21, 5.8],
];
const west: Lot[] = [
  [-41, -36, "lantern", 5.1, 4.84],
  [-36, -29, "gable", 3.41, 6.07],
  [-29, -21, "yard", 3.2, 4.5],
  [-21, -16, "house", 5.61, 5.9],
  [-16, -10, "shed", 3.63, 4.71],
  [-10, -5, "blank", 4.93, 5.13],
  [-5, 5, "house", 5.48, 5],
  [5, 10, "gable", 3.51, 6.8],
  [10, 18, "gallery", 5.39, 5.76],
  [18, 24, "blank", 3.63, 4.63],
  [24, 32, "lantern", 5.94, 6.27],
  [32, 37, "gable", 3.97, 5.98],
  [37, 45, "shed", 3.61, 5.85],
];

function foot(f: Frame, width: number, h: number, depth: number, brick = false) {
  f.box(0, h / 2, -depth / 2, width, h, depth, brick ? f.s.brick : f.s.stucco);
  f.box(0, 0.13, -depth / 2, width + 0.011, 0.63, depth + 0.028, f.s.brick);
  f.box(0, 0.012, -depth / 2, width + 0.022, 0.351, depth + 0.052, f.s.ashlar);
}

function balcony(f: Frame, b: number, top: number) {
  const { wood, darkWood, stone } = f.s;
  f.box(0, 2.72, 0.42, b, 0.149, 1.13, darkWood);
  f.box(0, 2.844, 0.63, b, 0.083, 0.749, wood);
  for (const y of [3, 3.46, 3.55]) f.box(0, y, 0.921, b, 0.059, 0.085, darkWood);
  for (let j = 0; j < b / 0.18; j++) f.box(-b / 2 + 0.077 + j * 0.18, 3.2, 0.921, 0.047, 0.696, 0.067, wood);
  for (const u of [-0.45, -0.15, 0.15, 0.45]) {
    const x = b * u;
    f.post(x, -1.16, 0.79, 0.109, 3.88, darkWood);
    f.post(x, -0.99, 0.79, 0.142, 0.56, stone);
    f.box(x, (top + 2.611) / 2, 0.883, 0.109, top - 2.611, 0.109, darkWood);
    f.rod([x, 0.51, 0.084], [x, 2.61, 0.841], 0.079, wood);
    f.box(x, 2.617, 0.55, 0.149, 0.133, 1.14, darkWood);
  }
}

function house(f: Frame, p: Inks, roof: Roofs, lot: Lot, dry: boolean) {
  const [start, end, type, h, d] = lot;
  const b = end - start,
    z = (start + end) / 2;
  const { darkWood, wood, stucco, ashlar } = f.s;
  const shop = type === "shop",
    yard = type === "yard",
    gable = type === "gable";
  const gallery = type === "gallery",
    full = gallery || type === "lantern";
  const detail = Math.abs(z) < 37 ? 2 : 1;
  if (shop) {
    f.box(0, (h + 2.62) / 2, -d / 2, b, h - 2.62, d, stucco);
    for (const side of [-1, 1]) foot(f.face(side * (b / 4 + 1.02), 0), b / 2 - 2.04, 2.62, d);
  } else if (yard) {
    foot(f, b, h, 0.31);
    foot(f.face(0, -2.02), b, h + 2.68, d);
    roof.roof(f.face(0, -2.02), b, h + 2.6, d, 0.566, 1);
  } else foot(f, b, h, d, type === "blank" && z < 0);
  if (!dry) f.box(0, -0.639, -d / 2, b + 0.018, 1.39, d + 0.082, ashlar);
  const ridgeEnd = gable || (type === "lantern" && z < 0);
  if (ridgeEnd) {
    const side = f.face(-b / 2, -d / 2, -Math.PI / 2);
    roof.roof(side, d, h - 0.04, b, 0.171, detail, gable ? 0.418 : 0.316);
    // The outward-facing ridge end often has just a small attic vent.
    f.box(0, h + 0.235, 0.046, 0.53, 0.41, 0.067, 0x201b17);
    for (let j = -2; j <= 2; j++) f.box(j * 0.09, h + 0.235, 0.087, 0.036, 0.442, 0.048, darkWood);
    f.box(0, h + 0.473, 0.051, 0.69, 0.074, 0.148, f.s.tile);
  } else {
    roof.roof(f, b, h - 0.063, yard ? 0.31 : d, yard ? 0.18 : gallery ? 1.19 : 0.592, detail);
    f.box(0, h - 0.191, 0.03, b + 0.023, 0.161, 0.189, darkWood);
  }
  if (dry && !shop) {
    if (type !== "blank" || b > 5.7) gate(f.face(b * 0.17, 0), p, roof);
    else meter(f.face(b * 0.23, 0));
    if (type !== "yard" && type !== "blank")
      sashes(f.face(-b * 0.24, 0), p, 1.645, Math.min(1.85, b * 0.33), 4, "dark", z > 18);
    if (type === "yard") {
      if (z === 0) light(f.face(-0.22, 0), p, 2.56, false);
      sashes(f.face(-b * 0.25, -2.02), p, h + 1.157, 2.326, 5, "dark", true);
      sashes(f.face(b * 0.205, -2.02), p, h + 1.157, 1.897, 4, "paper");
    }
    if (z !== -25 && b > 5) {
      pot(f, -b * 0.39, 0.27, 0.39);
      pot(f, -b * 0.29, 0.19, 0.235, 0, true);
    }
  } else if (!dry && type !== "blank") {
    const spans = gallery || (type === "lantern" && z > 0) ? 3 : 2;
    const section = b / spans;
    for (let i = 0; i < spans; i++) {
      const u = (i - (spans - 1) / 2) * section;
      const lit = type === "lantern" && i === 0;
      const glass = lit ? "lit" : i % 2 ? "paper" : "dark";
      const panes = gallery || lit ? 4 : i === 0 ? 2 : 3;
      sashes(
        f.face(u, 0),
        p,
        gable ? 1.72 : 1.533,
        Math.min(2.32, section * (full ? 0.716 : 0.563)),
        panes,
        glass,
        full && i === 1,
        full ? 1.51 : 1.29,
      );
      if (gallery) {
        f.box(u, 0.514, 0.041, section - 0.024, 0.578, 0.095, wood);
        f.box(u, 2.541, 0.041, section - 0.024, 0.392, 0.095, darkWood);
        for (let j = -3; j <= 3; j++) f.box(u + (section * j) / 8, 0.521, 0.106, 0.027, 0.57, 0.033, darkWood);
        f.box(u - section * 0.49, 1.49, 0.094, 0.107, 2.575, 0.136, darkWood);
      }
    }
    if (full && !gallery) {
      roof.roof(f.face(0, 0.513), b, 2.638, 0.503, 0.401, detail, 0.61);
      for (let i = 0; i <= spans; i++) {
        const x = (i - 0.5 * spans) * section;
        f.rod([x, 2.23, 0.087], [x, 2.548, 0.688], 0.051, wood);
        f.box(x, 2.546, 0.362, 0.122, 0.104, 0.852, darkWood);
      }
      light(f.face(spans === 2 ? -0.023 : -b * 0.161, 0), p, 2.047, true, 2.37);
      drain(f.face(b / 2 - 0.177, 0), 2.494);
      if (z < 0) {
        f.rod([0.783, 2.594, 0.572], [2.825, 2.594, 0.572], 0.027, 0x906c48);
        blind(f, 1.81, 2.39, 1.75, 0.402);
        wire(f, [-b / 2, 3.196, 0.114], [b / 2, 3.69, 0.101], 0.446, 0.014);
      }
    }
    if (gallery) {
      balcony(f, b, h);
      const x = z < 0 ? -1.874 : 2.223;
      f.box(0, h - 0.134, 0.88, b, 0.137, 0.147, darkWood);
      // Airing textiles hang back behind the rail, under the roof.
      const peg = f.face(-x, 0.625);
      peg.rod([-0.89, h - 0.569, 0], [0.89, h - 0.569, 0], 0.023, 0x976e38);
      for (const side of [-1, 1]) {
        peg.post(0.775 * side, h - 0.602, 0, 0.008, 0.618, 0x4a463f);
        for (let j = 0; j < 14; j++) {
          const y = h - 0.56,
            dx = side * 0.286 + (j - 7) * 0.031;
          const len = (side === 1 ? 0.721 : 0.523) + 0.016 * Math.cos(j * 0.525);
          peg.box(
            dx,
            y - len / 2,
            0.015 * Math.sin(j),
            0.034,
            len,
            0.025,
            side === 1 ? 0x475861 : 0xafa895,
            0.48 * Math.cos(j),
          );
          peg.box(
            dx,
            y - len + 0.041,
            0.015 * Math.sin(j) + 0.014,
            0.034,
            0.011,
            0.006,
            0x78766e,
            0.48 * Math.cos(j),
          );
        }
      }
      pot(f, x, 0.719, 0.358, 2.886, true);
      pot(f, x + 0.447, 0.657, 0.246, 2.886);
    }
  }
  if (h > 4.7) {
    const timber = (gallery && z > 0) || shop;
    const panes = timber ? 3 : 2;
    const span = b / panes;
    if (timber) {
      f.box(0, 4.009, 0.029, b, 2.496, 0.08, darkWood);
      f.box(0, h - 0.225, 0.102, b, 0.259, 0.114, darkWood);
      for (let j = 0; j < b / 0.168; j++) f.box(-b / 2 + j * 0.168, 4.051, 0.087, 0.139, 2.409, 0.04, wood);
    }
    const out = f.face(0, timber ? 0.11 : 0);
    for (let i = 0; i < panes; i++) {
      const u = span * (i - 0.5 * (panes - 1));
      const lit = (gallery && i === 1) || (shop && i === 0) || (z === 0 && i === 1);
      sashes(
        out.face(u, 0),
        p,
        h - 1.34,
        Math.min(2.355, span * (timber ? 0.912 : 0.574)),
        i === 1 ? 4 : 3,
        lit ? "lit" : i % 2 ? "dark" : "paper",
        i === 0 && z < 26,
        timber ? 1.712 : 1.29,
      );
      if (i === 0 && type === "lantern") blind(out, u, h - 0.361, 1.827, 0.743);
      if (timber) out.box(u + span * 0.5, h - 1.36, 0.122, 0.105, 2.557, 0.144, darkWood);
    }
    f.box(0, 2.864, 0.041, b, 0.143, 0.162, darkWood);
  }
  if (type === "lantern" && z > 0) {
    const rail = 4.347;
    f.box(0, rail - 0.616, 0.228, b - 0.4, 0.131, 0.496, darkWood);
    for (const u of [-0.442, -0.216, 0.216, 0.442]) f.box(u * b, rail - 0.291, 0.426, 0.081, 0.754, 0.082, darkWood);
    for (const off of [0, 0.283]) f.box(0, rail - off, 0.427, b - 0.62, 0.066, 0.074, wood);
    pot(f, 1.707, 0.205, 0.329, rail - 0.551, true);
    pot(f, 2.193, 0.196, 0.267, rail - 0.551);
    wire(f, [-b * 0.48, h - 0.534, 0.116], [b * 0.48, h - 0.409, 0.129], 0.304);
  }
  if (!full) {
    drain(f.face(-b / 2 + 0.198, 0), gable ? h - 0.12 : h - 0.26);
    wire(f, [-b / 2, 2.967, 0.123], [b / 2, 2.898, 0.119], 0.143);
    if (type === "blank") wire(f, [-b / 2, 2.968, 0.137], [b / 2, 2.909, 0.133], 0.087);
  }
  if (dry && type === "blank" && z > 0) bicycle(f.face(0.12, 0.36));
  if ((type === "blank" && z > 0 && !dry) || (type === "shed" && z < 0 && dry)) {
    const utility = f.face(b * 0.289, 0);
    utility.box(0, 2.065, 0.196, 0.78, 0.567, 0.343, 0x92978c);
    utility.rod([-0.091, 2.061, 0.356], [-0.091, 2.061, 0.384], 0.214, 0x333936);
    for (let i = -6; i <= 6; i++) {
      utility.box(-0.09, 2.06 + 0.033 * i, 0.393, 0.439, 0.009, 0.015, 0xa0a69c);
    }
    for (const sign of [-1, 1]) {
      utility.box(0.282 * sign, 1.764, 0.174, 0.053, 0.054, 0.433, f.s.iron);
      utility.rod([0.282 * sign, 1.491, 0.011], [0.282 * sign, 1.758, 0.334], 0.024, f.s.iron);
    }
    utility.rod([-0.381, 1.958, 0.189], [-0.556, 1.79, 0.077], 0.034, 0x878677);
    utility.post(-0.555, 0.086, 0.075, 0.021, 1.717, 0x7c807a);
  }
  if (dry && type === "house" && z < 0) light(f.face(-0.226, 0), p, 2.496, true);
}

function lane(w: World, s: Surfaces, p: Inks, roof: Roofs) {
  const north = new Frame(w, s, 23.77, 31.03);
  const south = new Frame(w, s, 22.77, 32.97, Math.PI);
  const end = new Frame(w, s, 15.03, 31.48, Math.PI / 2);
  const near = new Frame(w, s, 16.97, 29.53, -Math.PI / 2);
  const mouth = new Frame(w, s, 12.99, 28.03);

  // Split the actual courtyard opening into masonry returns, a lintel
  // and a floor so the view can pass between the two hinged leaves.
  for (const [lo, hi] of [
    [16.97, 24.26],
    [25.66, 30.57],
  ] as const)
    foot(north.face((lo + hi) / 2 - north.x, 0), hi - lo, 3.912, 0.283);
  north.box(1.19, 3.056, -0.143, 1.403, 1.716, 0.283, s.stucco);
  roof.roof(north, 13.6, 3.833, 0.283, 0.306, 2);
  gate(north.face(1.19, 0), p, roof, true);
  court(north.face(1.19, 0), p);
  light(north.face(-0.054, 0), p, 2.38, false, 3.8);
  drain(north.face(3.838, 0), 3.642);
  meter(north.face(4.356, 0));
  sashes(north.face(-2.31, 0), p, 1.79, 1.718, 4, "dark");
  blind(north, -2.31, 2.529, 1.92, 0.34);
  pot(north, 0.14, 0.192, 0.347);
  pot(north, -0.292, 0.172, 0.263, 0, true);
  pot(north, 3.288, 0.177, 0.262);
  pot(north, -5.87, 0.215, 0.36);
  foot(north.face(-4.746, -0.26), 4.084, 5.4, 3.49);
  roof.roof(north.face(-4.746, -0.26), 4.084, 5.33, 3.49, 0.722, 2);
  sashes(north.face(-4.95, -0.26), p, 4.476, 2.13, 5, "paper", true, 0.919);

  foot(south, 15.499, 3.193, 0.29);
  roof.roof(south, 15.499, 3.131, 0.29, 0.22, 2);
  foot(south.face(-4.987, -0.317), 5.541, 5.68, 4.79);
  roof.roof(south.face(-4.987, -0.317), 5.541, 5.61, 4.79, 0.807, 2);
  sashes(south.face(-4.891, -0.317), p, 4.25, 2.739, 6, "dark", true);
  gate(south.face(-0.398, 0), p, roof);
  drain(south.face(-2.613, 0), 3.04);
  sashes(south.face(-3.988, 0), p, 1.612, 1.393, 3, "paper");
  meter(south.face(2.31, 0));
  for (const x of [-6.14, -5.61, -2.09, 1.582, 4.382, 4.831, 5.236])
    pot(south, x, 0.21, 0.301 + 0.07 * Math.cos(x * 6), 0, x > 4.8);
  // Bamboo rails and slack lines cross the lane at different depths.
  for (const x of [20.46, 27.3]) {
    for (const dx of [-0.98, 0.98])
      north.rod([x - north.x + dx, 3.23, 0], [x - north.x + dx, 3.042, 0.767], 0.031, s.iron);
    north.rod([x - north.x - 1.43, 3.123, 0.699], [x - north.x + 1.43, 3.123, 0.699], 0.026, 0xa68853);
    for (const dx of [-0.49, -0.37, 0.246]) {
      const u = x - north.x + dx;
      north.rod([u, 3.136, 0.7], [u, 3.013, 0.699], 0.007, s.iron);
      for (const side of [-1, 1])
        north.rod([u, 3.013, 0.699], [u + side * 0.104, 2.92, 0.702 + side * 0.191], 0.007, s.iron);
      north.rod([u - 0.104, 2.92, 0.511], [u + 0.104, 2.92, 0.893], 0.007, s.iron);
    }
  }
  for (let i = 0; i < 4; i++)
    wire(
      north,
      [-6.81, 3.38 + i * 0.087, 0.14],
      [6.84, 3.61 + i * 0.039, 0.162],
      0.389 + 0.031 * i,
      0.009 + i * 0.002,
    );
  for (const x of [18.94, 25.68, 29.21])
    wire(north, [x - north.x, 3.423, 0.13], [x - north.x - 0.862, 2.949, 1.957], 0.263);
  foot(end, 3.012, 3.818, 0.267);
  roof.roof(end, 3.012, 3.772, 0.267, 0.324, 2);
  sashes(end.face(-0.641, 0), p, 1.524, 1.025, 2, "dark");
  light(end.face(0.121, 0), p, 2.467, true, 2.9);
  pot(end, -0.835, 0.264, 0.409);
  pot(end, -0.291, 0.221, 0.276, 0, true);
  foot(near, 3.013, 4.178, 0.291, true);
  roof.roof(near, 3.013, 4.145, 0.291, 0.206, 2);
  foot(mouth, 7.966, 3.719, 0.287);
  roof.roof(mouth, 7.966, 3.648, 0.287, 0.245, 2);
  sashes(mouth.face(1.173, 0), p, 1.799, 2.136, 5, "paper");
  mouth.box(-2.916, 2.062, 0.058, 0.264, 0.169, 0.047, p.quay);
  light(mouth.face(-2.218, 0), p, 2.317);
  pot(mouth, -3.422, 0.246, 0.397);
  pot(mouth, -2.971, 0.176, 0.236, 0, true);
  const exit = new Frame(w, s, 12.016, 29.97, Math.PI);
  foot(exit, 6.086, 3.383, 0.212, true);
  roof.roof(exit, 6.086, 3.308, 0.212, 0.276, 2);
  drain(exit.face(-2.68, 0), 3.276);
  const back = new Frame(w, s, 30.5, 32, -Math.PI / 2);
  foot(back, 2.029, 4.417, 0.263, true);
  roof.roof(back, 2.029, 4.37, 0.263, 0.281, 2);
}

export function buildHomes(w: World, s: Surfaces) {
  const roof = new Roofs(w),
    p = inks();
  lane(w, s, p, roof);
  const banks: [Side, Lot[]][] = [
    [1, east],
    [-1, west],
  ];
  for (const [side, lots] of banks) {
    for (const lot of lots) {
      const [lo, hi, type] = lot,
        z = (lo + hi) / 2;
      const street = (side * z > 0 && Math.abs(z) < 40) || Math.abs(z) < 5;
      let x = frontage(side, z);
      for (let i = 1; i < 12; i++) {
        const candidate = frontage(side, lo + ((hi - lo) * i) / 12);
        if ((candidate - x) * side > 0) x = candidate;
      }
      if (type === "shop") x = frontage(side, z) + 0.28;
      const f = new Frame(w, s, x, z, (-side * Math.PI) / 2);
      house(f, p, roof, lot, street);
      if (type === "house" && z > 20 && side === 1) f.box(0, 2.507, 0.042, 4.68, 0.148, 0.192, s.wood);
      if (!street && ["gable", "blank", "shed", "lantern"].includes(type)) {
        // Set-back rear ranges lift the skyline above the low waterside wing.
        const rear = f.face(0.23, -lot[4] - 0.346);
        const height = 5.433 + 0.597 * Math.sin(z * 4.528);
        const width = hi - lo - 0.15;
        foot(rear, width, height, 3.86);
        roof.roof(rear, width, height - 0.034, 3.86, 0.324, 1);
        sashes(rear.face(-width * 0.217, 0), p, height - 1.171, 1.712, 4, "dark");
        sashes(rear.face(width * 0.262, 0), p, height - 1.171, 1.115, 3, "paper");
      }
      if (hi === -5 || lo === 5) {
        const edge = Math.sign(z) * -side;
        const flank = f.face((edge * (hi - lo)) / 2, -2.707, (edge * Math.PI) / 2);
        sashes(flank, p, 1.623, 1.842, 4, "dark");
        if (!street) light(flank.face(-edge * 1.33, 0), p, 2.393);
      }
    }
    for (const sign of [-1, 1]) {
      const start = sign < 0 ? -41 : side === 1 ? 46 : 45;
      for (let i = 0; i < 7; i++) {
        const a = start + sign * i * 7,
          b = a + sign * 7,
          z = (a + b) * 0.5;
        const slope = (frontage(side, b) - frontage(side, a)) / (b - a);
        const f = new Frame(w, s, frontage(side, z), z, (-side * Math.PI) / 2 + Math.atan(slope));
        const h = 3.92 + Math.sin(i * 3.62 + sign) * 1.28;
        foot(f, 7.8, h, 4.22);
        f.box(0, -0.51, -2.1, 7.934, 1.22, 4.28, s.ashlar);
        roof.roof(f, 7.81, h - 0.09, 4.22, 0.467, 0);
        f.box(0, 1.69, 0.071, 4.759, 1.341, 0.153, s.darkWood);
      }
    }
  }
  roof.finish();
  return breakfast(new Frame(w, s, frontage(1, 15) + 0.28, 15, -Math.PI / 2), p);
}

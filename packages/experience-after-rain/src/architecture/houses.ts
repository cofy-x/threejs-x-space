import { cell } from "./finishes";
import type { Frame, Point } from "./geometry";
import { facade, slope, type Lot } from "./lots";
import { overhang, roof } from "./roofs";

const sides = [-1, 1];
const iron = 0x433d38;
const timber = 0x9b8d81;
const paints = [0xcecfbc, 0xeee3ce, 0xd5c1b4, 0xfdf6e5, 0xb8c6c5, 0xe5dbcf];

function sash(frame: Frame, width: number, height: number, light: number, style: number, detail: boolean) {
  const bronze = style % 3 === 0 ? 0x75635a : iron;
  frame.box("metal", 0x231c1a, 0, 0, 0.054, width + 0.1, height + 0.12, 0.114, 0, 0, true);
  frame.panel("glass", 0x354052, 0, 0, 0.114, width, height, cell(light));
  if (light < 12) frame.light(0, 0, 0.5, light === 10 ? 0xc6dee8 : 0xffb366, light < 8 ? 2.6 : 0.68, 4);
  const half = width / 2;
  const sill = height / 2;
  for (const side of sides) {
    frame.box("metal", bronze, half * side, 0, 0.117, 0.046, height + 0.07, 0.078);
    frame.box("metal", bronze, 0, side * sill, 0.12, width, 0.05, 0.085);
  }
  const panes = width > 2.51 ? 4 : 2;
  for (let j = 1; j < panes; j++) {
    frame.box("metal", bronze, (j * width) / panes - half, 0, 0.13, 0.04, height, 0.062);
  }
  if (!detail) return;

  frame.box("metal", 0x685d56, 0, -sill - 0.05, 0.1, width + 0.18, 0.044, 0.24);
  if (style % 3 !== 1) {
    // Narrow transom and muntins on older sliding sashes.
    frame.box("metal", bronze, 0, sill - 0.284, 0.136, width, 0.041, 0.042);
    frame.box("metal", bronze, 0, -0.138, 0.126, width, 0.022, 0.028);
    if (style % 3 === 0) {
      for (let j = 1; j < panes * 3; j++) {
        if (j % 3)
          frame.box("wood", timber, (j * width) / (panes * 3) - half, -0.14, 0.124, 0.019, height - 0.29, 0.018);
      }
    }
  } else {
    // Shallow aluminum weather hood.
    frame.at(0, sill + 0.133, 0.15, 0, 0.143).box("metal", 0x756c60, 0, 0, 0, width + 0.23, 0.055, 0.35);
  }
  if (style % 5 === 0) {
    // Partially closed storm shutter.
    const x = width * 0.36;
    frame.box("metal", 0x433931, x, 0, 0.183, width * 0.3, height, 0.035);
    for (let k = -sill + 0.03; k < sill; k += 0.068) {
      frame.box("metal", 0x695b52, x, k, 0.205, width * 0.3, 0.048, 0.017, 0, 0, true);
    }
  }
}

function kitchenBay(frame: Frame, width: number, height: number, light: number, id: number) {
  frame.box("wood", timber, 0, 0, 0.103, width + 0.086, height + 0.123, 0.216);
  const sill = height / 2 + 0.09;
  frame.box("metal", 0x6d625a, 0, -sill, 0.166, width + 0.219, 0.076, 0.388);
  for (const sign of sides) {
    const x = sign * (width / 2 - 0.118);
    frame.beam("metal", iron, [x, -sill - 0.245, 0.016], [x, -sill, 0.32], 0.041, 0.035);
    const jamb = frame.at(sign * (width / 2 + 0.048), 0, 0.132, (sign * Math.PI) / 2);
    jamb.panel("glass", 0x354052, 0, 0, 0, 0.141, height - 0.068, cell(light));
  }
  sash(frame.at(0, 0, 0.205), width, height, light, id, true);
}

function porch(frame: Frame, id: number, detail: boolean) {
  const sliding = id % 4 !== 1;
  const width = sliding ? 1.6 : 1.22;
  const lit = id % 3 !== 2;
  const sill = 0.242;
  frame.box("concrete", 0xdcd6cb, 0, 0.12, 0.37, width + 0.38, 0.16, 0.8);
  frame.box("concrete", 0xf2e8d7, 0, 0.21, 0.276, width + 0.21, 0.065, 0.61);
  frame.box("wood", 0x5b5453, 0, 1.35, 0.064, width + 0.12, 2.27, 0.14, 0, 0, true);
  frame.panel("glass", 0x282b30, 0, 1.512, 0.14, width - 0.061, 1.81, cell(lit ? 8 + (id % 2) : 13));
  if (!detail) return;

  frame.box("wood", timber, 0, 0.426, 0.17, width, 0.37, 0.06);
  for (const side of sides) {
    frame.box("wood", timber, side * (width / 2 + 0.04), 1.39, 0.129, 0.097, 2.31, 0.17);
  }
  frame.box("wood", timber, 0, 2.235, 0.153, width, 0.064, 0.057);
  frame.box("metal", 0x51433b, 0, sill + 0.022, 0.2, width, 0.042, 0.07);
  frame.box("wood", 0xb3a091, 0, 1.24, 0.181, 0.071, 1.99, 0.082);
  const count = sliding ? 16 : 10;
  for (let j = 1; j < count; j++) {
    if (j !== count / 2) {
      frame.box("wood", timber, width * (j / count - 0.5), 1.417, 0.167, 0.024, 1.61, 0.04);
    }
  }
  const handle = sliding ? 0.09 : -width * 0.36;
  frame.pipe(0xc0ab89, [handle, 0.97, 0.253], [handle, 1.265, 0.253], 0.018);
  for (const y of [0.981, 1.254]) frame.box("metal", 0xb8a77d, handle, y, 0.213, 0.03, 0.031, 0.094);

  if (id % 3 === 0) {
    overhang(frame.at(0, 2.732, 0.96, 0, 0.183), width + 0.66, 0.996, 0xe5e7e7, true);
    for (const s of sides) {
      frame.box("wood", timber, s * (width / 2 + 0.123), 1.39, 0.638, 0.097, 2.49, 0.097);
    }
  } else {
    frame.at(0, 2.64, 0.379, 0, 0.105).box("metal", 0x62564b, 0, 0, 0, width + 0.61, 0.09, 0.82);
    for (const s of sides)
      frame.beam("metal", iron, [s * width * 0.5, 2.39, 0.09], [s * width * 0.5, 2.61, 0.573], 0.034, 0.04);
  }
  if (lit) {
    frame.box("metal", iron, 0, 2.613, 0.432, 0.35, id % 3 ? 0.214 : 0.23, 0.206);
    frame.box("lantern", 0xffffe2, 0, 2.476, 0.432, 0.313, 0.066, 0.188);
    frame.light(0, 2.315, 0.54, 0xffb15d, 4.2, 3.6);
  }
}

function laundryRail(frame: Frame, width: number, id: number) {
  frame.pipe(0xbaafa2, [-width * 0.56, 0, 0], [width * 0.56, 0, 0], 0.013, 6);
  for (const side of sides) {
    frame.pipe(0x658495, [width * 0.56 * side, 0, 0], [width * 0.57 * side, 0, 0], 0.017, 6);
  }
  if (id % 3 === 1) return;
  // A few empty coat hangers bunched at one end of the washing pole.
  const wire: Point[] = [
    [0, 0.002, 0.032],
    [0, 0.026, 0.023],
    [0, 0.028, -0.018],
    [0, 0.013, -0.031],
    [0, -0.013, -0.027],
    [0, -0.055, 0],
    [0, -0.095, 0],
    [-0.188, -0.178, 0],
    [-0.196, -0.206, 0],
    [0.196, -0.206, 0],
    [0.188, -0.178, 0],
    [0, -0.095, 0],
  ];
  const x = (id % 2 ? 1 : -1) * width * 0.27;
  for (let i = 0; i < 3; i++) {
    const rail = frame.at(x + 0.137 * i, 0, 0);
    const color = i % 2 ? 0x74889d : 0xddd4bc;
    const hanger = rail.at(0, 0, 0, 0.72 + 0.24 * Math.sin(id + i));
    for (let k = 1; k < wire.length; k++) {
      const part = k <= 6 ? rail : hanger;
      const from = wire[k - 1],
        to = wire[k];
      if (from && to) part.pipe(color, from, to, k > 6 ? 0.007 : 0.005, 4);
    }
  }
  for (const offset of [0.19, 0.23, 0.27, 0.37]) {
    const clip = frame.at(-x + offset, 0.014, 0, 0, offset * 0.46);
    clip.box("metal", 0x7aa2aa, 0, 0, 0, 0.016, 0.085, 0.037);
    clip.box("metal", 0x9cabaf, 0, 0.006, 0, 0.019, 0.012, 0.042);
  }
}

function balcony(frame: Frame, width: number, id: number) {
  const color = id % 3 ? 0x463d37 : 0x77726e;
  const d = 0.79;
  frame.box("metal", color, 0, -0.074, d / 2, width, 0.148, d);
  frame.box("metal", 0x978576, 0, 0.936, d - 0.03, width + 0.048, 0.046, 0.071);
  frame.box("metal", color, 0, 0.108, d - 0.03, width, 0.038, 0.041);
  for (const s of sides) {
    const x = s * (width / 2 - 0.02);
    frame.box("metal", color, x, 0.936, d / 2, 0.052, 0.046, d);
    frame.beam("metal", color, [x, -0.45, 0], [x, -0.1, 0.655], 0.052, 0.05);
    for (let k = 0; k < 6; k++) {
      frame.box("metal", color, x, 0.458, d - 0.03 - k * 0.128, 0.031, 0.92, 0.034);
    }
    frame.box("metal", color, x * 0.9, 1.32, 0.614, 0.03, 1.24, 0.034);
    frame.box("metal", color, x * 0.9, 0.93, 0.678, 0.044, 0.043, 0.2);
    frame.box("metal", color, x * 0.9, 1.88, 0.629, 0.036, 0.038, 0.445);
  }
  for (let x = -width / 2 + 0.14; x < width / 2 - 0.06; x += 0.126) {
    frame.box("metal", color, x, 0.503, d - 0.03, 0.023, 0.827, 0.026);
  }
  laundryRail(frame.at(0, 1.913, 0.747), width, id);
  if (id % 2) frame.box("metal", 0x6c7272, 0, 0.409, d - 0.066, width - 0.041, 0.62, 0.02);
}

/** A wet skirt at the plinth, either vertical cedar or a run of lap siding. */
function cladding(frame: Frame, width: number, height: number, vertical: boolean, salt: number) {
  if (vertical) {
    const boards = Math.round(width / 0.163);
    for (let k = 0; k < boards; k++) {
      const x = width * ((k + 0.5) / boards - 0.5);
      const color = k % 5 === 0 ? 0xa29e9a : k % 3 === 1 ? 0xc7c4bf : 0xbbb0a3;
      const toe = 0.54 + Math.sin(x * 45.93) * 0.094;
      frame.box(
        "wood",
        color,
        x,
        height / 2,
        0.018,
        width / boards - 0.005,
        height,
        0.047 + Math.sin(x * 19) * 0.006,
        x + salt,
        ((k * 7) % 11) * 0.246,
        true,
        [toe, toe, 1, 0.96]
      );
    }
  } else {
    const n = Math.round(height / 0.166);
    const size = height / n;
    for (let k = 0; k < n; k++) {
      frame
        .at(0, (k + 0.5) * size, 0.018, 0, -0.091)
        .box(
          "wood",
          k % 3 === 0 ? 0x999c9d : 0xabb0ac,
          0,
          0,
          0,
          width,
          size - 0.004,
          0.039,
          k * 0.336,
          salt + k * 0.252,
          true,
          [0.98, 0.94, 0.61, 0.64]
        );
    }
  }
  frame.box("metal", 0x685448, 0, height + 0.013, 0.021, width + 0.018, 0.027, 0.074);
}

function downpipes(frame: Frame, width: number, h: number, id: number) {
  const color = 0x65574d;
  const top = h - (id % 3 === 2 ? 0.459 : 0.446 + 0.51 * (0.348 + (id % 5) * 0.026));
  for (const s of sides) {
    const x = s * (width / 2 - 0.093);
    frame.pipe(color, [x, 0.073, 0.133], [x, top, 0.133], 0.044);
    for (const y of [0.36, 1.793, 3.36, 4.935]) {
      if (y > top - 0.12) break;
      frame.pipe(0x857468, [x, y, 0.133], [x, y + 0.047, 0.133], 0.053);
      frame.box("metal", color, x, y + 0.02, 0.059, 0.079, 0.032, 0.125);
    }
  }
}

export function buildHouse(street: Frame, lot: Lot, id: number, detail: boolean) {
  const { from, to, side } = lot;
  const center = (from + to) / 2;
  const k = slope(lot),
    scale = Math.hypot(1, k);
  const frame = street.at(facade(lot, center), 0, center, Math.atan2(-side, side * k));
  const w = (to - from - 1.64) * scale;
  const h = 5.67 + ((id * 5) % 7) * 0.126;
  const d = 6.32 + (id % 3) * 0.53;
  const plaster = paints[id % paints.length] ?? 0xeee9dc;
  const door = (lot.gate - center) * side * scale;
  const sign = Math.sign(door);
  const a = -w / 2 + 1.48,
    b = Math.abs(door) - 1.095;
  const room = (sign * (a + b)) / 2;
  const width = Math.min(2.85, b - a - 0.07);
  const deck = detail && ((!lot.tree && id % 3 !== 2) || id === 6 || id === 16);
  const bay = id === 17 || id === 14 || id === 5;
  const windowY = id % 4 === 3 ? 1.672 : 1.516;
  const light = (id * 7 + 3) % 16;

  frame.box("concrete", 0xb2b4af, 0, 0.171, -d / 2, w + 0.034, 0.368, d + 0.04);
  frame.box(
    "plaster",
    plaster,
    0,
    (h + 0.235) / 2,
    -d / 2,
    w,
    h - 0.425,
    d,
    id * 1.16,
    6 - (h - 0.425),
    false,
    [0.87, 0.83, 0.85, 0.93]
  );
  if (detail) {
    const lower = id % 4 === 3 ? 1.16 : 2.562;
    cladding(frame.at(0, 0.334, 0), w - 0.063, lower, id % 3 !== 2, id * 0.467);
    if (id === 5 || id === 15) {
      cladding(frame.at(0, 3.077, 0), w - 0.041, h - 3.284, false, id);
    }
  }
  for (const s of sides) {
    frame.box("wood", timber, s * (w / 2 - 0.036), h / 2, 0.015, 0.097, h - 0.266, 0.095);
  }
  frame.box("wood", timber, 0, 2.984, -d / 2, w + 0.13, 0.125, d + 0.155);
  frame.box("metal", 0x736355, 0, 3.048, -d / 2, w + 0.16, 0.027, d + 0.184);

  porch(frame.at(door, 0, 0), id, detail);
  const lowerWindow = frame.at(room, windowY, 0);
  if (bay) {
    kitchenBay(lowerWindow, width, 1.375, light, id);
    overhang(frame.at(room, 2.746, 0.677, 0, 0.238), width + 0.204, 0.715, 0xe7e6df, true);
  } else {
    sash(lowerWindow, width, id % 4 === 3 ? 1.22 : 1.55, light, id, detail);
  }
  sash(frame.at(room, deck ? 4.159 : 4.36, 0), width - 0.108, deck ? 1.966 : 1.411, (light + 7) % 16, id + 1, detail);
  sash(
    frame.at(door, id % 3 === 2 ? 4.56 : 4.35, 0),
    id % 3 === 2 ? 1.41 : 1.74,
    id % 3 === 2 ? 0.966 : 1.337,
    (light + 11) % 16,
    id + 4,
    detail
  );
  if (deck) balcony(frame.at(room, 3.091, 0), width + 0.364, id);

  if (detail) {
    downpipes(frame, w, h, id);
    for (const s of sides) {
      const wall = frame.at((s * w) / 2, 0, -1.83, (s * Math.PI) / 2);
      if (id % 3 !== 0) {
        cladding(wall.at(s * (d / 2 - 1.83), 0.334, 0), d - 0.061, id % 2 ? 2.562 : 1.267, id % 4 !== 2, id * 0.21);
      }
      sash(wall.at(0, 4.42, 0), 1.47, 1.166, 12 + (id % 4), id, false);
      sash(wall.at(0, 1.664, 0), 1.27, 0.78, 11 + (id % 5), id + 1, false);
      const riser = wall.at(-s * 0.966, 0, 0);
      riser.pipe(0x968677, [0, 0.03, 0.068], [0, 2.48, 0.068], 0.041, 6);
      riser.box("metal", 0x978d84, 0, 2.48, 0.086, 0.226, 0.32, 0.178);
      riser.box("metal", 0x2f322f, 0, 2.49, 0.181, 0.17, 0.118, 0.032);
    }
  }
  roof(frame.at(0, h, 0), w, d, plaster, id, detail);
}

// Simple homes across the junctions. The lower roofs keep a strip of sunset
// between the two taller silhouettes at the far end of the walk.
export function crossStreet(frame: Frame) {
  frame.box("concrete", 0x6c6b66, 0, -0.081, -3, 29, 0.153, 7);
  frame.box("block", 0xe0dbcf, 0, 0.518, -3.28, 26, 1.06, 0.184);
  frame.box("concrete", 0xbfb7b4, 0, 1.068, -3.28, 26, 0.076, 0.242);
  // A second row is visible through the gaps either side of the low house.
  for (const side of sides) {
    const rear = frame.at(side * 5.42, 0, -13.4);
    rear.box("plaster", 0x978b83, 0, 2.12, -2.7, 10.76, 4.54, 5.52);
    rear.box("tile", 0xb6b8bd, 0, 4.396, -2.7, 10.8, 0.21, 6.18);
    rear.panel("glass", 0x303947, -side * 1.25, 3.13, 0.078, 2.28, 1.23, cell(14));
  }
  for (const [x, z, h, id] of [
    [-8.6, -5.39, 5.42, 3],
    [-0.21, -5.91, 3.17, 9],
    [8.09, -4.86, 5.87, 7],
  ] as const) {
    const end = frame.at(x, 0, z);
    const paint = paints[id % paints.length] ?? 0xdfd4be;
    end.box("plaster", paint, 0, h / 2 - 0.12, -3.1, 7.13, h, 6.2, 0, 6 - h);
    end.box("wood", timber, 0, 2.79, -0.16, 7.14, 0.129, 0.47);
    for (const s of sides) {
      sash(end.at(1.75 * s, 1.61, 0), 2.55, 1.26, s === 1 ? 14 : 8, id, false);
      if (h > 5) sash(end.at(1.71 * s, 4.16, 0), 1.86, 1.34, s === 1 ? 5 : 15, id, false);
    }
    roof(end.at(0, h, 0), 7.13, 6.2, paint, id, false);
  }
}

// Backyard walls and a few roofs glimpsed down the gaps between houses.
export function behindHouses(frame: Frame, width: number, id: number) {
  frame.box("block", 0xa19c96, 0, 0.946, 0, width + 0.25, 1.952, 0.239);
  const height = 3.88 + (id % 5) * 0.58;
  frame.box("plaster", 0xc3bcb1, 0, height / 2 - 0.11, -2.88, width, height, 5.05);
  frame.box("tile", 0xc1c3c6, 0, height - 0.071, -2.87, width + 0.62, 0.204, 5.85);
  frame.beam("tile", 0xd8d8d8, [-width * 0.5, height, -2.9], [width * 0.5, height, -2.9], 1.23, 0.39);
  frame.panel("glass", 0x28282d, 0, height - 1.22, -0.346, 2.57, 1.05, cell(12 + (id % 4)));
}

import { ivy } from "./ivy";
import { lane } from "../world";
import { cell } from "./finishes";
import type { Frame } from "./geometry";
import type { Lot, Side } from "./lots";

const both = [-1, 1];
const iron = 0x4c4542;
const stone = 0xe6e2da;

// Chords keep the gates and walls straight while the street curves.
function segment(street: Frame, side: Side, a: number, b: number, offset: number) {
  const start = lane(a),
    end = lane(b);
  const w = Math.hypot(b - a, end - start);
  const yaw = Math.atan2(-side * (b - a), side * (end - start));
  const frame = street.at((start + end) / 2 + side * offset, 0, (a + b) / 2, yaw);
  return { frame, w };
}

function covers(frame: Frame, length: number, depth: number, i: number, grille: boolean) {
  const grey = i % 3 ? 0xe5e6e3 : i % 5 === 0 ? 0xc7c8c3 : 0xf6f6f3;
  const w = length - 0.009;
  const d = depth - 0.073;
  frame.box("concrete", 0x333630, 0, -0.148, 0, length + 0.014, 0.094, depth + 0.025);
  for (const sign of both) {
    frame.box(
      "gutter",
      0xdddcd9,
      0,
      -0.054,
      sign * (d / 2 + 0.021),
      length + 0.002,
      0.11,
      0.039,
      i * 0.6,
      sign === 1 ? 0 : 0.291
    );
  }
  if (grille) {
    for (const s of both) {
      frame.box("metal", 0x565451, 0, -0.021, s * (d / 2 - 0.007), w, 0.039, 0.014);
      frame.box("metal", 0x655e56, s * (w / 2 - 0.006), -0.02, 0, 0.012, 0.038, d);
    }
    for (let x = -w / 2 + 0.028; x < w / 2; x += 0.029) {
      frame.box("metal", 0x8c8780, x, -0.025, 0, 0.008, 0.043, d - 0.017);
    }
    frame.box("metal", 0x67645c, 0, -0.014, 0, w, 0.024, 0.008);
  } else {
    // A lifting slot at the joint between covers exposes the U channel.
    frame.box("gutter", grey, -0.013, -0.028, 0, w - 0.026, 0.056, d - 0.004, i * 0.6, 0.036);
    for (const s of both) {
      frame.box(
        "gutter",
        grey,
        (w - 0.026) / 2,
        -0.028,
        (s * (d + 0.071)) / 4,
        0.026,
        0.056,
        (d - 0.079) / 2,
        i * 0.6 + w - 0.026,
        s === 1 ? 0.036 : 0.202
      );
    }
  }
}

export function drains(street: Frame, start: number, end: number) {
  for (const s of [-1, 1] as const) {
    const n = Math.round((end - start) / 0.598);
    for (let i = 0; i < n; i++) {
      const a = start + (end - start) * (i / n),
        b = start + (end - start) * ((i + 1) / n);
      const { frame, w } = segment(street, s, a, b, 2.225);
      const depth = (0.33 * (b - a)) / w;
      if (a < -39 || a > 21) {
        frame.box("concrete", 0xb6b6b2, 0, -0.048, 0, w + 0.001, 0.096, depth + 0.004);
      } else {
        covers(frame, w, depth, i, (i + (s === 1 ? 4 : 8)) % 12 === 0);
      }
    }
  }
}

// Small sloping edges give the wet coping stones a line of reflected sky.
function coping(frame: Frame, w: number, d: number, h: number) {
  const bevel = 0.012;
  frame.box("concrete", 0xbcb8af, 0, (h - bevel) / 2, 0, w, h - bevel, d);
  const top = frame.at(0, h, 0);
  const x = w / 2 - bevel,
    z = d / 2 - bevel;
  top.quad(
    "gutter",
    0xd5d4cd,
    [
      [-x, 0, z],
      [x, 0, z],
      [x, 0, -z],
      [-x, 0, -z],
    ],
    [0, 0, w, d]
  );
  for (let i = 0; i < 4; i++) {
    const l = i % 2 ? z : x,
      f = i % 2 ? x : z;
    top.at(0, 0, 0, (i * Math.PI) / 2).quad(
      "concrete",
      0xe1dfd7,
      [
        [-l - bevel, -bevel, f + bevel],
        [l + bevel, -bevel, f + bevel],
        [l, 0, f],
        [-l, 0, f],
      ],
      [0, 0, 2 * l, 0.024]
    );
  }
}

function ventBlocks(frame: Frame, w: number, u: number, v: number) {
  const n = Math.max(1, Math.round(w / 0.4));
  const unit = w / n;
  for (let k = 0; k < n; k++) {
    const x = unit * (k + 0.5) - w / 2;
    if (k % 3 !== 1) {
      frame.box("block", stone, x, 0.1, 0, unit, 0.2, 0.174, u + k * 0.4, v);
    } else {
      for (const s of both) {
        frame.box("concrete", stone, x, 0.1 + s * 0.087, 0, unit, 0.026, 0.174);
        frame.box("concrete", stone, x + s * (unit / 2 - 0.02), 0.1, 0, 0.04, 0.16, 0.174);
        frame.beam("concrete", stone, [x - s * 0.104, 0.023, 0], [x + s * 0.104, 0.177, 0], 0.153, 0.038);
      }
    }
  }
}

function fence(frame: Frame, w: number, lot: Lot, id: number, detail: boolean, u: number) {
  const type = lot.fence;
  const h =
    type === "block"
      ? 1.2 + (id % 2) * 0.2
      : type === "low"
        ? 0.2
        : type === "bars"
          ? 0.4
          : type === "cedar"
            ? 0.6
            : 0.8;
  frame.box("block", stone, 0, h / 2 - 0.021, 0, w, h + 0.042, 0.174, u, -0.042, false, [0.61, 0.68, 0.97, 1]);
  if (type === "block") {
    if (detail) ventBlocks(frame.at(0, h, 0), w, u, h);
    else frame.box("block", stone, 0, h + 0.1, 0, w, 0.2, 0.174, 0, h);
    if (detail && w > 1.86) ivy(frame.at(0, h + 0.274, 0), w, Math.round(8912 + u * 419));
    coping(frame.at(0, h + 0.199, 0), w - 0.007, 0.241, 0.075);
    return;
  }
  coping(frame.at(0, h - 0.001, 0), w - 0.007, 0.215, 0.047);
  if (type === "low") return;

  const height = type === "cedar" ? 1.082 : type === "bars" ? 0.865 : 0.768;
  const top = h + height + 0.055;
  const center = top - height / 2;
  const metal = type === "bars" || type === "plaster";
  if (!detail || type === "plaster") {
    frame.box(type === "plaster" ? "plaster" : "wood", stone, 0, center, 0, w, height + 0.02, 0.14, id / 2, 6 - height);
  } else if (type === "slats") {
    for (let j = 0; j < 6; j++) {
      frame.box(
        "wood",
        j % 2 ? 0xbcb6b0 : 0xd2cbc5,
        0,
        h + 0.12 + 0.127 * j,
        0,
        w - 0.007,
        0.109,
        0.048,
        j / 3,
        j * 0.32
      );
    }
  } else {
    const count = Math.max(2, Math.round(w / (metal ? 0.102 : 0.138)));
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * w) / count - w / 2;
      if (metal) frame.box("metal", iron, x, center, 0, 0.019, height, 0.023);
      else {
        const color = i % 4 === 0 ? 0xb7a499 : i % 3 === 2 ? 0xd6c7b3 : 0xc7b9aa;
        frame.box(
          "wood",
          color,
          x,
          center,
          0,
          w / count - 0.007,
          height,
          0.037 + (i % 4) * 0.001,
          x,
          (i % 7) * 0.072,
          false,
          [0.63, 0.66, 1, 0.96]
        );
      }
    }
    for (const s of both) {
      frame.box(
        metal ? "metal" : "wood",
        metal ? iron : 0x8d8078,
        0,
        center + s * (height / 2 - 0.084),
        -0.034,
        w,
        0.047,
        0.047
      );
    }
  }
  const count = Math.max(1, Math.round(w / 1.48));
  for (let i = 0; i <= count; i++) {
    frame.box(
      metal ? "metal" : "wood",
      metal ? iron : 0xafa199,
      w * (i / count - 0.5),
      center,
      -0.056,
      0.067,
      height + 0.024,
      0.11
    );
  }
  if (detail && type === "plaster" && w > 2.8) {
    ivy(frame.at(0, top + 0.046, 0), w, Math.round(6196 + u * 512));
  }
  frame.box(
    type === "plaster" ? "tile" : "metal",
    type === "plaster" ? 0xf3f3ec : iron,
    0,
    top + 0.019,
    0,
    w + 0.07,
    0.054,
    type === "plaster" ? 0.251 : 0.153
  );
}

function postLamp(frame: Frame, round: boolean) {
  frame.box("metal", iron, 0, 0.027, 0, 0.211, 0.061, 0.202);
  if (round) {
    frame.pipe(0xffefd8, [0, 0.051, 0], [0, 0.255, 0], 0.093, 12, "lantern");
    frame.pipe(iron, [0, 0.14, 0], [0, 0.153, 0], 0.096, 12);
  } else {
    frame.box("lantern", 0xffe9c3, 0, 0.151, 0, 0.164, 0.19, 0.152);
  }
  frame.box("metal", iron, 0, 0.255, 0, 0.241, 0.029, 0.236);
  frame.box("metal", 0x67594f, 0, 0.282, 0, 0.172, 0.033, 0.171);
  frame.box("metal", iron, 0, 0.306, 0, 0.058, 0.019, 0.057);
  for (const x of both)
    for (const z of both) {
      frame.box("metal", iron, x * 0.081, 0.149, z * 0.075, 0.012, 0.195, 0.015);
    }
  // Move the point proxy just clear of the coping stone so the light
  // washes down the post and onto the wet concrete below.
  frame.light(0, 0.122, 0.495, 0xffb058, 6.7, 4.15);
}

function mailbox(frame: Frame, id: number) {
  const paint = id % 3 === 0 ? 0x8e3428 : id % 3 === 1 ? 0x40524f : 0x675d50;
  if (id % 3 === 2) {
    // A recessed letter slot on some of the stone pillars.
    frame.box("metal", paint, 0, 0, 0.013, 0.274, 0.1, 0.036);
    frame.panel("metal", 0x151110, 0, -0.007, 0.032, 0.227, 0.041);
    frame.at(0, 0.031, 0.04, 0, 0.32).box("metal", 0x9f8a70, 0, 0, 0, 0.241, 0.013, 0.042);
  } else {
    frame.box("metal", paint, 0, 0, 0.046, 0.285, 0.221, 0.092);
    frame.box("metal", 0x251e1d, 0, 0.055, 0.093, 0.23, 0.032, 0.008);
    frame.at(0, 0.081, 0.114, 0, 0.34).box("metal", paint, 0, 0, 0, 0.275, 0.012, 0.063);
    frame.box("metal", paint, 0, -0.043, 0.099, 0.259, 0.109, 0.015);
    frame.box("metal", 0xcebd9f, 0, -0.033, 0.109, 0.071, 0.02, 0.007);
    frame.box("metal", 0x3d3730, 0, -0.034, 0.113, 0.056, 0.009, 0.003);
  }
  const bell = frame.at(0, 0.224, 0);
  bell.box("metal", 0x887865, 0, 0, 0.015, 0.088, 0.135, 0.036);
  for (let i = 0; i < 6; i++) {
    bell.panel("metal", 0x1a1a1e, 0, 0.012 + 0.008 * i, 0.034, 0.065, 0.004);
  }
  bell.box("metal", 0x302b2d, 0, -0.03, 0.035, 0.041, 0.032, 0.009);
  bell.box("metal", 0xbab2a3, 0, -0.03, 0.039, 0.031, 0.021, 0.008);
}

function gate(frame: Frame, id: number, lot: Lot, detail: boolean, recess: number) {
  const h = lot.fence === "block" ? 1.721 : lot.fence === "cedar" ? 1.79 : 1.525;
  const timber = lot.fence === "cedar" || lot.fence === "slats";
  const base = lot.fence === "plaster" ? "plaster" : timber ? "concrete" : "block";
  for (const s of both) {
    const post = frame.at(s * 0.847, 0, 0);
    post.box(base, stone, 0, h / 2, -recess / 2, 0.341, h, 0.364 + recess, 0.02, 0, false, [0.55, 0.57, 1, 0.96]);
    coping(post.at(0, h - 0.002, -recess / 2), 0.403, 0.418 + recess, 0.064);
    if (!detail) continue;
    if (s === 1) {
      post.box("metal", 0x886f59, 0, 1.367, 0.192, 0.24, 0.092, 0.026);
      post.panel("plaque", 0xffffff, 0, 1.367, 0.206, 0.231, 0.085, cell(id, 6));
      mailbox(post.at(0, 0.918, 0.183), id);
      if (id % 3 === 0 || id % 7 === 0) postLamp(post.at(0, h + 0.06, 0), id % 2 === 0);
    }
  }
  if (lot.fence === "low" || id % 5 === 1) return;

  const finish = timber ? "wood" : "metal";
  const paint = timber ? 0xc6b6a6 : iron;
  const height = timber ? 1.27 : 1.089;
  const leaves = frame.at(0, 0.177, -0.081 - recess);
  for (const s of both) {
    const leaf = leaves.at(s * 0.33, 0, 0);
    for (const k of both) {
      leaf.box(finish, paint, k * 0.306, height / 2, 0, 0.038, height, 0.051);
      leaf.box(finish, paint, 0, height / 2 + k * (height / 2 - 0.087), 0, 0.637, 0.06, 0.049);
      leaf.box("metal", iron, s * 0.33, height / 2 + k * 0.389, 0, 0.067, 0.09, 0.067);
    }
    const count = timber ? 9 : 5;
    for (let i = 0; i < count; i++) {
      leaf.box(
        finish,
        paint,
        0.584 * ((i + 0.5) / count - 0.5),
        height / 2,
        0,
        timber ? 0.051 : 0.022,
        height - 0.06,
        0.026,
        i * 0.193
      );
    }
  }
  leaves.box("metal", 0x322e29, 0.028, 0.732, 0.035, 0.044, 0.122, 0.034);
  leaves.box("metal", 0xa89474, 0.068, 0.755, 0.058, 0.167, 0.029, 0.042);
}

export function buildFrontage(street: Frame, lot: Lot, id: number, detail: boolean) {
  const { from, to, side, gate: z } = lot;
  // Garden ground and the individual stepping stones behind each gate.
  const { frame: bed, w } = segment(street, side, from, to, 2.5);
  bed.box("concrete", 0x666253, 0, 0.005, -4.5, w + 0.02, 0.15, 9);
  const { frame } = segment(street, side, z - 1, z + 1, 2.563);
  const recess = id % 4 === 0 && lot.front > 4.05 ? 0.29 : 0;
  gate(frame, id, lot, detail, recess);
  frame.box("concrete", 0xbcb8ac, 0, 0.034, 0.01, 1.58, 0.087, 0.371);
  const pavers = Math.ceil((lot.front - 2.399) / 0.4);
  for (let i = 0; i < pavers; i++) {
    frame.box("concrete", 0xc9c6bf, 0, 0.063, -0.391 * i - 0.039, 1.275, 0.079, 0.384, i % 3);
  }
  function stretch(a: number, b: number) {
    const count = Math.ceil((b - a) / 4.15);
    let u = 0.4 * id;
    for (let i = 0; i < count; i++) {
      const left = a + (i * (b - a)) / count;
      const right = a + ((i + 1) * (b - a)) / count;
      const part = segment(street, side, left, right, 2.512);
      const span = Math.round((part.w + 0.005) / 0.4) * 0.4;
      if (side < 0) u -= span;
      fence(part.frame, part.w + 0.005, lot, id, detail, u);
      if (side > 0) u += span;
    }
  }
  stretch(from, z - 0.981);
  stretch(z + 0.981, to);
}

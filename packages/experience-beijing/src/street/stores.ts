import type { Point } from "../world";
import { type Front, noise } from "./frame";

export function cabbage(f: Front, x: number, y: number, d: number, index: number) {
  const { rod, w, at } = f;
  const base = [0xc9c797, 0xd3cca6, 0xa2ac70, 0xb4c483][index % 4] ?? 0x9c9e86;
  rod([x, y, d], [x + 0.014, y + 0.168, d], 0.066, 0xdbd8b5, 0.097);
  w.ball(at(x + 0.012, y + 0.206, d), [0.173, 0.244, 0.176], base);
  const offset = index * 0.7;
  for (let i = 0; i < 6; i++) {
    const a = offset + (i * Math.PI) / 3;
    const u = Math.cos(a) * 0.071;
    const v = Math.sin(a) * 0.068;
    rod([x + u * 0.75, y + 0.014, d + v * 0.72], [x + 0.016 + u, y + 0.177, d + v], 0.02, 0xd2d2ad, 0.034);
    const color = i % 2 ? 0x7b8a46 : 0x88914c;
    w.ball(at(x + 0.018 + u, y + 0.203 + (i % 2) * 0.04, d + v), [0.082, 0.157, 0.084], color);
  }
  if (index % 3) w.ball(at(x + 0.024, y + 0.312, d), [0.122, 0.037, 0.129], 0xd9e2e8);
}

function crate(f: Front, x: number, d: number, food: boolean) {
  const { at, box, rod, block, w } = f;
  const wood = w.mat("wood", 0x896647);
  const gray = w.mat("wood", 0x705844);
  box(x, 0.061, d, 0.817, 0.09, 0.437, wood);
  block(x, d, 0.818, 0.438);
  for (const s of [-1, 1]) {
    for (const r of [-1, 1]) box(x + s * 0.369, 0.201, d + r * 0.176, 0.039, 0.391, 0.039, gray);
    for (let j = 0; j < 3; j++) {
      const y = 0.125 + j * 0.104;
      box(x + s * 0.395, y, d, 0.026, 0.083, 0.418, wood);
      box(x, y, d + s * 0.209, 0.821, 0.085, 0.022, j === 1 ? wood : gray);
    }
    box(x, 0.386, d + s * 0.21, 0.831, 0.021, 0.031, 0xdfebee);
  }
  if (food) {
    for (let i = -1; i <= 1; i++)
      for (const j of [-1, 1]) cabbage(f, x + i * 0.232, 0.174, d + 0.103 * j, 10 + 3 * i + j);
  } else {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const u = x + 0.132 * (i - 2),
          z = d + 0.106 * (j - 1);
        const y = 0.408 + ((i + j) % 3) * 0.077;
        rod([u, 0.121, z], [u, y, z], 0.062, 0x282725);
        for (let k = 0.235; k < y - 0.03; k += 0.083) rod([u, k, z], [u, k + 0.008, z], 0.063, 0x191919);
        for (let k = 0; k < 7; k++) {
          const a = (Math.PI * k) / 3;
          w.ball(
            at(u + Math.cos(a) * (k ? 0.037 : 0), y, z + Math.sin(a) * (k ? 0.037 : 0)),
            [0.021, 0.004, 0.021],
            0x090909,
          );
        }
        if (i === 1 || j === 2) w.ball(at(u, y + 0.004, z), [0.115, 0.028, 0.114], 0xd9e0e6);
      }
    rod([x - 0.28, 0.061, d + 0.262], [x - 0.45, 0.94, d - 0.11], 0.012, 0x282931);
    rod([x - 0.13, 0.061, d + 0.262], [x - 0.45, 0.94, d - 0.11], 0.012, 0x282931);
    rod([x - 0.28, 0.063, d + 0.262], [x - 0.22, 0.063, d + 0.262], 0.012, 0x282931);
  }
}

function broom(f: Front, u: number, d: number) {
  const { rod } = f;
  const rng = noise(184);
  rod([u, 0.279, d], [u + 0.292, 1.49, d - 0.23], 0.023, 0x8b6440);
  for (let i = 0; i < 31; i++) {
    rod(
      [u - 0.11 + (rng() - 0.5) * 0.33, 0.031 + rng() * 0.038, d + rng() * 0.133],
      [u + 0.048, 0.481, d - 0.037],
      0.009,
      i % 3 === 0 ? 0x9b8355 : 0x825e38,
      0.004,
    );
  }
  for (const h of [0.227, 0.31, 0.36])
    rod([u - 0.15 + h * 0.3, h, d + 0.021], [u + 0.071, h, d + 0.017], 0.012, 0x59432b);
}

function pot(f: Front, u: number, z: number, index: number) {
  const { rod, w, at } = f;
  const color = index % 3 === 0 ? 0x553728 : 0x8e4d34;
  rod([u, 0.015, z], [u, 0.227, z], 0.093, color, 0.142);
  rod([u, 0.206, z], [u, 0.245, z], 0.153, color);
  rod([u, 0.245, z], [u, 0.248, z], 0.129, 0x443831);
  w.ball(at(u, 0.244, z), [0.244, 0.033, 0.247], 0xebeff0);
  const rng = noise(129 + index);
  for (let j = 0; j < 5; j++) {
    const end: Point = [u + (rng() - 0.5) * 0.216, 0.384 + rng() * 0.312, z + (rng() - 0.5) * 0.193];
    rod([u, 0.219, z], end, 0.006, 0x635239, 0.002);
    rod(
      [end[0] * 0.5 + u * 0.5, end[1] * 0.5 + 0.11, z],
      [end[0] + 0.054, end[1] - 0.117, end[2] + 0.076],
      0.004,
      0x6e4e2e,
      0.001,
    );
  }
  f.block(u, z, 0.244, 0.248);
}

function pile(f: Front, u: number, d: number) {
  const { rod, block } = f;
  const rng = noise(943);
  block(u, d, 0.793, 0.394);
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 7 - j; i++) {
      const x = u + (i - (6 - j) * 0.5) * 0.117;
      const y = 0.092 + j * 0.092;
      const radius = 0.037 + rng() * 0.026;
      const end = d + 0.143 + rng() * 0.104;
      rod([x, y, d - 0.173], [x, y, end], radius, i % 2 ? 0x634630 : 0x493528);
      rod([x, y, end], [x, y, end + 0.006], radius * 0.84, 0xb08859);
      if (i === 0 || i === 6 - j || j === 4)
        rod([x, y + radius, d - 0.173], [x, y + radius, end], 0.026, 0xe8edf4);
    }
  }
  rod([u + 0.413, 0.061, d + 0.116], [u + 0.513, 1.57, d - 0.192], 0.021, 0xab8051);
  f.box(u + 0.43, 0.17, d + 0.096, 0.256, 0.317, 0.032, 0x444547, -0.29);
}

export function stores(f: Front, style: "coal" | "cabbage" | "pots" | "wood" | "laundry" | "basket") {
  const { rod, box, w, block } = f;
  switch (style) {
    case "cabbage":
    case "coal":
      crate(f, 0, 0.312, style === "cabbage");
      if (style === "cabbage") broom(f, 0.69, 0.312);
      else {
        rod([-0.66, 0.054, 0.27], [-0.66, 0.36, 0.27], 0.116, 0x57595a, 0.149);
        rod([-0.66, 0.36, 0.27], [-0.66, 0.362, 0.27], 0.14, 0x282722);
        rod([-0.81, 0.354, 0.27], [-0.66, 0.52, 0.27], 0.007, 0x463a33);
        rod([-0.66, 0.52, 0.27], [-0.51, 0.354, 0.27], 0.007, 0x463a33);
      }
      break;
    case "wood":
      pile(f, 0, 0.291);
      break;
    case "pots":
      for (let j = -1; j <= 1; j++) pot(f, j * 0.349, 0.263 + (j % 2) * 0.035, j + 2);
      break;
    case "laundry":
      block(0, 0.305, 0.91, 0.56);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) box(a * 0.358, 0.294, 0.307 + b * 0.174, 0.059, 0.568, 0.061, 0x664839);
      box(0, 0.579, 0.31, 0.842, 0.064, 0.536, w.mat("wood", 0x7a5537));
      rod([-0.08, 0.612, 0.33], [-0.08, 0.739, 0.33], 0.123, 0xd6d4c2, 0.213);
      rod([-0.08, 0.734, 0.33], [-0.08, 0.748, 0.33], 0.219, 0x3c4e61);
      rod([-0.08, 0.748, 0.33], [-0.08, 0.754, 0.33], 0.205, 0xc6ccca);
      rod([0, 0.089, 0.121], [0, 1.131, 0.121], 0.021, 0x656368);
      rod([0, 1.131, 0.121], [0, 1.131, 0.313], 0.026, 0x999993);
      rod([0, 1.137, 0.313], [0, 1.05, 0.313], 0.029, 0x999993);
      rod([0, 1.127, 0.234], [0, 1.188, 0.234], 0.012, 0x6d6963);
      rod([-0.059, 1.188, 0.234], [0.059, 1.188, 0.234], 0.011, 0x8e857a);
      box(0.281, 0.539, 0.341, 0.16, 0.036, 0.485, w.mat("fabric", 0x856558));
      break;
    case "basket":
      block(0, 0.271, 0.769, 0.439);
      box(0, 0.161, 0.28, 0.712, 0.267, 0.379, 0x5f4433);
      for (let i = 0; i < 9; i++) {
        const y = 0.382 + Math.sin(i * 0.75) * 0.046;
        const x = 0.084 * (i - 4);
        box(x, y * 0.5, 0.274, 0.09, y, 0.442, w.mat("fabric", 0x5a604c));
        box(x, y + 0.006, 0.274, 0.091, 0.018, 0.435, 0xe4e7e6);
      }
      broom(f, -0.598, 0.297);
      break;
  }
}

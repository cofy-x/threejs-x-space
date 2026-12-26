import * as T from "three";
import { bank, frontage, type Side } from "./layout.ts";
import { Blocks } from "./banks/blocks.ts";
import { crossing } from "./banks/bridge.ts";
import { mooring } from "./banks/mooring.ts";
import { stream } from "./trees/atlas.ts";
import type { Surfaces } from "./surfaces";
import type { World } from "./world";

function pavement(w: World, s: Surfaces) {
  const pick = stream(9021);
  const street = new Blocks(pick);
  const path = new Blocks(pick, true);
  // Narrow joints disclose a recessed, much darker bed of mortar.
  street.box([21.5, 0.758, 31], [20, 0.44, 13], 0, 0.36);
  for (let j = 0; j < 21; j++) {
    const start = 26.15 + j * 0.405;
    const seam = pick(-0.024, 0.024);
    for (let x = 11.5; x < 31; ) {
      const end = x + pick(0.72, 1.48);
      const height = pick(0.988, 1.003);
      path.add(
        (a, b, c) => [
          T.MathUtils.lerp(x + 0.004, end - 0.004, a),
          0.891 + b * (height - 0.891),
          start + 0.004 + 0.397 * c + a * seam * 0.32,
        ],
        pick(0.008, 0.019),
      );
      x = end;
    }
  }
  street.commit(w.scene, s.stone, "Alley foundation");
  path.commit(w.scene, s.slate, "Lane flags");
  for (const side of [-1, 1] as const) {
    const joints = new Blocks(pick);
    // Use short runs so the whole 170 m retaining wall never shares
    // a single bounding sphere at either end of a narrow field of view.
    const walls = new Map<number, Blocks>();
    const pavement = new Map<number, Blocks>();
    function section(z: number, floor = false) {
      const map = floor ? pavement : walls;
      const index = Math.floor(z / 18);
      let part = map.get(index);
      if (!part) {
        part = new Blocks(pick, floor);
        map.set(index, part);
      }
      return part;
    }
    // Course lengths and mortar joints on the facing run independently
    // of the paving. The waterline course sits slightly proud of the wall.
    const elevations = [-0.51, 0.163, 0.502, 0.814, 0.999] as const;
    for (let j = 0; j < 4; j++) {
      const low = elevations[j] as number;
      const high = elevations[j + 1] as number;
      for (let z = -85; z < 85; ) {
        const close = Math.abs(z) < 43;
        const next = Math.min(85, z + (close ? pick(0.61, 1.35) : pick(1.18, 2.1)));
        const h = j > 0 && j < 3 ? pick(-0.016, 0.009) : 0;
        const lip = pick(0.005, 0.046) + (j === 0 ? 0.045 : j === 3 ? 0.061 : 0);
        section(z).add(
          (a, b, c) => {
            const u = side > 0 ? a : 1 - a;
            const t = T.MathUtils.lerp(z + 0.003, next - 0.003, c);
            const x = bank(side, t) + side * T.MathUtils.lerp(-lip, j === 3 ? 0.284 : 0.298, u);
            return [x, T.MathUtils.lerp(low + 0.003, high + h, b), t];
          },
          close ? pick(0.012, 0.027) : 0,
          [0.38, 0.72, 0.81, 1.05][j],
        );
        z = next;
      }
    }
    for (let z = -85; z < 85; z++) {
      joints.add(
        (a, b, c) => {
          const x = bank(side, z + c);
          const f = side > 0 ? a : 1 - a;
          return [x + side * (0.044 + f * 19), -0.45 + b * 1.412, z + c];
        },
        0,
        0.32,
      );
    }
    const endZ = side === 1 ? 41 : 6;
    for (let z = side === 1 ? -6 : -37; z < endZ; ) {
      const alley = side === 1 && z > 23 && z < 36;
      const width = alley
        ? 11.5 - bank(side, z) - 0.29
        : Math.max(4.18, Math.abs(frontage(side, z) - bank(side, z)) + 1);
      const length = pick(0.395, 0.58);
      const n = Math.round(width / pick(0.88, 1.35));
      let last = 0;
      for (let i = 0; i < n; i++) {
        const fraction = i === n - 1 ? 1 : (i + pick(0.2, 0.81)) / n;
        const tilt = pick(-0.004, 0.004);
        const level = pick(-0.002, 0.003);
        section(z, true).add(
          (a, b, c) => {
            const t = z + 0.006 + c * (length - 0.011);
            const u = side > 0 ? a : 1 - a;
            const span = alley ? 11.5 - bank(side, t) - 0.29 : width;
            const d = 0.29 + span * T.MathUtils.lerp(last, fraction, u) + (0.5 - u) * 0.011;
            return [bank(side, t) + side * d, 0.89 + b * (0.11 + u * tilt + level), t];
          },
          pick(0.009, 0.018),
        );
        last = fraction;
      }
      z += length;
    }
    joints.commit(w.scene, s.stone, "Recessed mortar");
    for (const stone of walls.values()) stone.commit(w.scene, s.stone, "Canal retaining wall");
    for (const slabs of pavement.values()) slabs.commit(w.scene, s.slate, "Waterfront flagstones");
  }
}

function landing(w: World, s: Surfaces, side: Side, z: number, steps: number) {
  const pick = stream(44523);
  const stair = new Blocks(pick);
  const half = 1.32;
  for (let j = 0; j < steps + 2; j++) {
    const from = j * 0.29 + (j > steps - 1 ? 0.54 : 0);
    const to = from + (j === steps - 1 ? 0.83 : 0.29);
    const top = 1 - 0.14 * (j + 1);
    const split = pick(-0.46, 0.46);
    for (const sign of [-1, 1]) {
      stair.add(
        (a, b, c) => {
          const t = z + T.MathUtils.lerp(sign === 1 ? split : -half, sign === 1 ? half : split, c);
          const distance = T.MathUtils.lerp(from, to, side === 1 ? 1 - a : a);
          return [bank(side, t) - side * distance, T.MathUtils.lerp(-0.462, top, b), t];
        },
        0.016,
        0.58 + 0.42 * Math.max(0, top),
      );
    }
  }
  stair.commit(w.scene, s.stone, "Landing and submerged treads");
  const x = bank(side, z + half + 0.08) - side * 1.94;
  w.rod([x, -0.57, z + half + 0.08], [x + 0.08, 0.762, z + half + 0.08], 0.075, s.darkWood, 0.064);
  for (let i = 0; i < 4; i++) {
    w.rod(
      [x + 0.068, 0.57 + i * 0.024, z + half + 0.08],
      [x + 0.068, 0.591 + i * 0.024, z + half + 0.08],
      0.081,
      0x776444,
    );
  }
}

function well(w: World, s: Surfaces) {
  const z = -24;
  const x = frontage(-1, z) + 0.71;
  w.block(x, z, 0.59);
  w.rod([x, 0.96, z], [x, 1.42, z], 0.53, s.ashlar, 0.474);
  w.rod([x, 1.398, z], [x, 1.485, z], 0.507, s.stone);
  w.rod([x, 1.46, z], [x, 1.49, z], 0.347, 0x161710);
  for (const sign of [-1, 1]) {
    w.box([x, 2.01, z + sign * 0.577], [0.088, 2.02, 0.089], s.darkWood);
    w.rod([x, 3.006, z + sign * 0.582], [x + sign * 0.751, 2.69, z + sign * 0.582], 0.063, s.wood);
    w.rod([x, 3.006, z - sign * 0.582], [x + sign * 0.751, 2.69, z - sign * 0.582], 0.063, s.wood);
    for (let k = 0; k < 14; k++) {
      const t = z - 0.728 + k * 0.112;
      w.rod([x, 3.038, t], [x + sign * 0.751, 2.739, t], 0.061, s.tile);
    }
  }
  w.rod([x, 3.105, z - 0.862], [x, 3.105, z + 0.862], 0.079, s.tile);
  w.rod([x, 2.253, z - 0.673], [x, 2.253, z + 0.812], 0.075, s.wood);
  w.rod([x, 2.253, z + 0.792], [x + 0.188, 2.109, z + 0.792], 0.028, s.iron);
  w.rod([x + 0.188, 2.109, z + 0.792], [x + 0.188, 2.109, z + 0.958], 0.026, s.wood);
  for (let k = 0; k < 9; k++) {
    w.rod([x, 2.253, z - 0.102 + k * 0.022], [x, 2.253, z - 0.082 + k * 0.022], 0.099, 0x9a896b);
  }
  w.rod([x + 0.091, 1.467, z], [x + 0.097, 2.274, z], 0.012, 0x9a896b);
}

function streetFurniture(w: World, s: Surfaces) {
  // A low stone guard runs along just the wider parts of the bank.
  for (const [side, start] of [
    [1, 10.8],
    [-1, -28.46],
    [1, 30.84],
  ] as const) {
    for (let j = 0; j < 3; j++) {
      const z = start + j * 1.214;
      const x = bank(side, z) + side * 0.126;
      w.box([x, 1.265, z], [0.162, 0.53, 0.162], s.stone);
      if (j < 2) {
        const nextX = bank(side, z + 1.214) + side * 0.126;
        const len = Math.hypot(nextX - x, 1.214);
        w.box(
          [(x + nextX) * 0.5, 1.465, z + 0.607],
          [0.191, 0.148, len + 0.096],
          s.stone,
          Math.atan2(nextX - x, 1.214),
        );
      }
      for (let k = 0; k < (j < 2 ? 3 : 1); k++) w.block(x, z + 0.38 * k, 0.13);
    }
  }
  for (const [side, z] of [
    [1, 9.5],
    [-1, -8.1],
    [1, 37.55],
  ] as const) {
    const x = bank(side, z) + side * 0.378;
    const dx = (bank(side, z + 0.84) - bank(side, z - 0.84)) / 1.68;
    w.box([x, 1.424, z], [0.412, 0.12, 1.829], s.stone, Math.atan(dx));
    for (const d of [-0.621, 0.621]) {
      w.box([x + d * dx, 1.191, z + d], [0.33, 0.393, 0.208], s.stone, Math.atan(dx));
    }
    for (let d = -0.75; d <= 0.75; d += 0.25) w.block(x + d * dx, z + d, 0.243);
  }
  for (const [side, z] of [
    [1, 22],
    [-1, -14],
    [1, 36.5],
    [-1, -32],
    [1, 4],
    [-1, -4],
  ] as const) {
    const x = bank(side, z) + side * 0.127;
    w.box([x, 1.059, z], [0.279, 0.118, 0.361], s.stone);
    w.block(x, z, 0.204);
    for (const sign of [-1, 1]) {
      w.box([x, 1.22, z + sign * 0.116], [0.238, 0.226, 0.098], s.stone);
    }
    w.box([x, 1.378, z], [0.252, 0.102, 0.344], s.stone);
  }
}

export function buildBanks(w: World, s: Surfaces) {
  pavement(w, s);
  crossing(w, s, 0);
  crossing(w, s, -45);
  landing(w, s, -1, -16, 6);
  landing(w, s, 1, 34.5, 6);
  streetFurniture(w, s);
  well(w, s);
  return mooring(w, s);
}

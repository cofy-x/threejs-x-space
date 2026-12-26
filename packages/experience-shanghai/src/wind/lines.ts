import { Color, Vector3 } from "three";
import { lanes } from "../layout";
import type { World } from "../world";
import { Bed } from "./geometry";
import { random, type Surface } from "./material";
import { clip } from "./sheets";

type Garment = "sheet" | "shirt" | "towel" | "dress" | "pants" | "vest" | "child";
const dimensions: Record<Garment, [number, number]> = {
  sheet: [1.57, 1.7],
  shirt: [0.83, 0.74],
  towel: [0.52, 0.89],
  dress: [0.77, 1.19],
  pants: [0.43, 0.97],
  vest: [0.41, 0.65],
  child: [0.48, 0.43],
};
const lines: [number, number, number, Garment[]][] = [
  // Forward distance, pole height, left margin, clothes.
  [8.26, 4.05, 0.67, ["vest", "sheet", "shirt", "towel"]],
  [10.65, 5.51, 1.79, ["pants", "shirt", "dress"]],
  [13.84, 3.93, 1.07, ["child", "shirt", "towel", "pants"]],
  [18.95, 4.62, 0.56, ["sheet", "towel", "shirt"]],
  [20.88, 5.58, 0.7, ["pants", "child", "shirt", "child"]],
  [22.81, 3.67, 0.74, ["vest", "dress", "towel", "shirt"]],
  [25.63, 4.48, 1.0, ["sheet", "child", "vest"]],
  [30.75, 4.61, 1.22, ["pants", "child", "shirt", "vest"]],
  [33.7, 3.68, 1.51, ["shirt", "vest", "towel"]],
  [37.73, 5.58, 0.72, ["dress", "towel", "shirt"]],
  [40.26, 4.21, 0.74, ["sheet", "shirt", "child"]],
  [47.54, 4.44, 1.17, ["vest", "towel", "sheet", "child", "shirt"]],
  [81.02, 4.45, 1.18, ["vest", "dress", "shirt", "child"]],
  [85.89, 4.15, 0.69, ["shirt", "shirt", "towel", "pants"]],
  [89.17, 4.23, 1.55, ["sheet", "shirt"]],
  [92.6, 3.76, 0.67, ["pants", "vest", "towel", "dress"]],
  [95.35, 5.38, 1.32, ["child", "sheet", "shirt"]],
  [31.05, 3.61, 0.45, ["vest", "child"]],
  [38.96, 4.6, 0.54, ["shirt"]],
];

const dye: Record<Garment, number[]> = {
  sheet: [0xfaf4e6, 0xeae8df, 0xf1eddf, 0xe6e8dc],
  shirt: [0xecece3, 0x9bbdd2, 0xb7d5da, 0xd6dedb],
  pants: [0x555867, 0x434e57, 0x797073, 0x838681],
  child: [0xe1bb65, 0xd67858, 0xb75c61, 0x83b6ba],
  dress: [0x9f4d43, 0x77969d, 0x627593, 0xa9746b],
  vest: [0xf5f3dc, 0xe1ecea, 0xe8e6d6],
  towel: [0xe49b78, 0x719da6, 0xf3dbb0, 0xe9c89a, 0x9caf9c],
};

function garment(
  w: World,
  bed: Bed,
  pick: ReturnType<typeof random>,
  kind: Garment,
  x: number,
  y: number,
  z: number,
  slope: number,
  shelter: number,
) {
  const [width, length] = dimensions[kind];
  const pigment = dye[kind];
  const tint = new Color(pigment[Math.floor(pick() * pigment.length)]);
  const print = kind === "dress" || (kind === "child" && pick() < 0.41) ? 1 : kind === "towel" ? 2 : 0;
  const shoulders = kind === "shirt" || kind === "child" || kind === "dress";
  const hang = shoulders && pick() < 0.54;
  const top = hang ? y - 0.164 : y;
  if (hang) {
    const hanger = 0x686158;
    w.rod([x, y + 0.012, z - 0.035], [x, y + 0.035, z + 0.019], 0.005, hanger);
    w.rod([x, y + 0.035, z + 0.019], [x, y - 0.151, z], 0.005, hanger);
    for (const sign of [-1, 1]) {
      w.rod([x, y - 0.151, z], [x + sign * width * 0.311, y - 0.216, z], 0.005, hanger);
    }
    w.rod([x - width * 0.311, y - 0.216, z], [x + width * 0.311, y - 0.216, z], 0.005, hanger);
  } else {
    for (const sign of [-1, 1]) {
      const d = width * (kind === "dress" ? 0.33 : 0.422) * sign;
      clip(w, x + d, y, z + d * slope);
    }
  }
  const cloth = kind === "sheet" || kind === "towel";
  const folds = pick(3.8, 5.7);
  const tilt = pick(-0.046, 0.056);
  const swing = pick(0.11, 0.23) * shelter;
  const rows = cloth ? 13 : 12;
  const cols = cloth ? 18 : 12;
  for (const sign of [1, -1]) {
    const opposite = sign < 0;
    const foldBack = cloth && opposite;
    const end = foldBack ? 4 : rows;
    for (let j = 0; j <= end; j++) {
      const v = j / rows;
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const sleeve = Math.abs(2 * u - 1);
        const taper = kind === "dress" ? 0.62 + 0.38 * v : shoulders ? 0.97 - 0.077 * v : 1;
        const dx = (u - 0.5) * width * taper;
        const creases = Math.sin(u * folds * 6.28 + 1.38 * v + 0.86 * Math.sin(u * 13));
        const pleat = Math.sin(u * 13.7 + v * 2.81);
        const neck =
          shoulders || kind === "vest" ? Math.max(0, 1 - sleeve * (kind === "vest" ? 1.37 : 3.6)) : 0;
        const hem = -(0.016 * pleat + tilt * u) * v;
        const dy = (hang ? 0.092 * sleeve : 0) + neck * (opposite ? 0.036 : 0.103) * (1 - v) ** 5 + hem;
        const depth = 0.024 + (cloth ? 0 : 0.039) * (1 - sleeve) * v;
        const ridge = width * (0.018 * creases + 0.021 * pleat) * Math.sqrt(v);
        const p = new Vector3(x + dx, top - v * length - dy, z + slope * dx + ridge + sign * depth);
        const index = bed.vertex(
          p,
          tint,
          0.91 + 0.065 * creases + 0.045 * pleat,
          u,
          v,
          swing * v ** 1.6,
          print,
        );
        if (!i || !j) continue;
        // Sleeves and trouser legs have their own open hems.
        if (shoulders && j > 4 && (i <= 2 || i > cols - 2)) continue;
        if (kind === "pants" && j > 3 && (i === 6 || i === 7)) continue;
        if (kind === "vest" && j <= 2 && (i <= 1 || i > cols - 1 || (i > 4 && i <= 8))) continue;
        const a = index - cols - 2;
        if (opposite) bed.quad(a, a + 1, index, index - 1);
        else bed.quad(a, index - 1, index, a + 1);
      }
    }
  }
}

export function laundry(w: World, cotton: Surface) {
  const pick = random(19960726);
  const groups = new Map<number, Bed>();
  for (const [s, y, margin, kinds] of lines) {
    const side = s === 31.05 || s === 38.96;
    const lane = lanes.find(([a, b, left]) => s > a && s < b && (side ? left === -8 : left !== -8));
    if (!lane) continue;
    const [, , l, r] = lane;
    const slope = pick(-0.16, 0.16);
    const z = (x: number) => -s + x * slope;
    const group = Math.floor(s / 20);
    const bed = groups.get(group) ?? new Bed();
    groups.set(group, bed);
    const bamboo = 0xb0915d;
    const line = pick() < 0.36;
    const radius = line ? 0.006 : 0.018;
    w.rod([l - 0.06, y, z(l)], [r + 0.06, y, z(r)], radius, line ? 0x72674e : bamboo);
    if (!line)
      for (let i = l + pick(0.12, 0.36); i < r; i += pick(0.27, 0.43)) {
        w.rod([i, y, z(i)], [i + 0.018, y, z(i + 0.018)], 0.021, 0x917742);
      }
    for (const wall of [l, r]) {
      const sign = wall === l ? 1 : -1;
      w.rod([wall, y - 0.21, z(wall)], [wall + sign * 0.245, y, z(wall + sign * 0.245)], 0.012, 0x634c36);
      w.rod(
        [wall + 0.15 * sign, y - 0.033, z(wall + 0.15 * sign)],
        [wall + 0.15 * sign, y + 0.034, z(wall + 0.15 * sign)],
        0.027,
        0x4c4339,
      );
    }
    let edge = l + margin;
    for (const kind of kinds) {
      const [width] = dimensions[kind];
      const x = edge + width / 2;
      if (edge + width > r - 0.34) break;
      garment(w, bed, pick, kind, x, y, z(x), slope, side ? 0.46 : 0.84 + 0.16 * Math.sin(s));
      edge += width + pick(0.058, side ? 0.08 : 0.236);
    }
  }
  for (const bed of groups.values()) bed.commit(w.scene, cotton, "Laundry over the lane");
}

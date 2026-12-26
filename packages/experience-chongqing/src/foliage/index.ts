import { Color, Vector3 } from "three";
import { floorAt } from "../route";
import type { Face, World } from "../world";
import { courtyardTree, wallTree } from "./ficus";
import { Growth, radial, surfaces, tau, up } from "./growth";
import { blade, fern, monstera, pothos, stream } from "./surfaces";

type Pick = ReturnType<typeof stream>;

function tuft(bed: Growth, pick: Pick, root: Vector3, size: number, kind: number, yaw?: number) {
  const narrow = kind === blade;
  const split = kind === monstera;
  const shade = new Color(split ? 0x9ebd93 : narrow ? 0xb6bd75 : 0xbac78e);
  const count = split ? 8 : narrow ? 16 : 11;
  for (let i = 0; i < count; i++) {
    const a = yaw === undefined ? i * 2.4 + pick(-0.25, 0.25) : yaw + pick(-1.34, 1.34);
    const t = (i + 0.32) / count;
    const r = size * pick(0.81, 1.39);
    const reach = (narrow ? 0.66 : 0.93) * r;
    const side = radial(a + Math.PI / 2).multiplyScalar(r * (split ? 0.29 : narrow ? 0.066 : 0.201));
    side.y += side.length() * pick(-0.51, 0.51);
    const from = root.clone().addScaledVector(radial(a), r * 0.081);
    const end = from
      .clone()
      .addScaledVector(radial(a), reach * Math.sqrt(t))
      .addScaledVector(up, (1.04 - t ** 1.6) * r);
    bed.leaf(
      from,
      end,
      side,
      r * (0.11 + 0.21 * t),
      shade.clone().multiplyScalar(pick(0.91, 1.91)),
      kind,
      Math.min(0.009, r * 0.028),
    );
  }
}

function trailing(bed: Growth, pick: Pick, root: Vector3, normal: Vector3, span: Vector3, h: number) {
  const stem = [root.clone().addScaledVector(normal, -0.13)];
  const sway = pick(-0.21, 0.21);
  const count = Math.ceil(h * 8);
  for (let j = 0; j <= count; j++) {
    const t = j / count;
    const p = root
      .clone()
      .addScaledVector(up, -h * t)
      .addScaledVector(normal, 0.074 + 0.042 * Math.sin(t * 5))
      .addScaledVector(span, sway * t + 0.037 * Math.sin(t * 8));
    stem.push(p);
    const r = pick(0.085, 0.253) * (1.3 - t * 0.64);
    const sign = j % 2 ? 1 : -1;
    const end = p
      .clone()
      .addScaledVector(span, sign * r * pick(0.29, 0.98))
      .addScaledVector(normal, r * pick(0.16, 0.45))
      .addScaledVector(up, -r * 0.83);
    const axis = end.clone().sub(p).normalize();
    const side = axis
      .clone()
      .cross(normal)
      .multiplyScalar(r * pick(0.32, 0.57));
    side.applyAxisAngle(axis, pick(-0.58, 0.58));
    bed.leaf(p, end, side, r * 0.13, new Color(0x9bb892).multiplyScalar(pick(0.65, 1.82)), pothos, 0.005);
  }
  bed.limb(stem, 0.008, 0.0021, new Color(0x91a456), 3);
}

function coverWall(bed: Growth, face: Face, pick: Pick) {
  const normal = new Vector3(Math.sin(face.yaw), 0, Math.cos(face.yaw));
  const span = new Vector3(normal.z, 0, -normal.x);
  const center = new Vector3(face.x, face.y, face.z);
  const yaw = Math.atan2(normal.z, normal.x);
  const covered = face.id === "turn" || face.id === "end";
  // Let a few clumps grow out of the same wet joints as the fig roots.
  // At the last bend their silhouettes catch the light from the terrace.
  if (face.id === "roots" || face.id === "fern" || face.id === "turn") {
    const rand = stream(Math.round(face.width * 100));
    const anchor =
      face.id === "roots"
        ? new Vector3(face.x, 12.57, 45.59)
        : face.id === "fern"
          ? new Vector3(face.x, 4.01, 12.97)
          : new Vector3(-1.69, 2.64, face.z);
    for (let i = 0; i < 6; i++) {
      const p = anchor.clone().addScaledVector(span, rand(-0.42, 0.42)).addScaledVector(up, rand(-0.17, 0.28));
      bed.contact(p, 0.4, normal);
      tuft(bed, rand, p, rand(0.18, 0.52), fern, yaw);
      trailing(bed, rand, p, normal, span, rand(0.42, 1.3));
    }
  }
  const count = Math.ceil(face.width * (covered ? 0.55 : 1.09));
  for (let j = 0; j < count; j++) {
    const root = center.clone().addScaledVector(span, face.width * pick(-0.43, 0.43));
    const floor = floorAt(root.x, root.z);
    root.y = covered ? floor + pick(1.67, 2.26) : center.y + face.height + 0.06;
    const exposed = pick() > 0.28;
    const h = covered ? 0.44 : pick(0.61, 2.53);
    if (exposed) {
      tuft(bed, pick, root, pick(0.31, 0.64), fern, yaw);
      for (let k = 0; k < 4; k++) {
        trailing(bed, pick, root.clone().addScaledVector(span, pick(-0.24, 0.24)), normal, span, h * pick(0.38, 1));
      }
    }
    const bud = root.clone().setY(floor + pick(0.13, covered ? 1.63 : 3.15));
    const r = pick(0.12, 0.37);
    bed.contact(bud, r, normal);
    tuft(bed, pick, bud, r, pick() < 0.69 ? fern : blade, yaw);
    if (j % 2 === 0) trailing(bed, pick, bud, normal, span, Math.min(bud.y - floor, pick(0.44, 1.03)));
  }
}

// Group pots at the ends of the facades to leave the doorways and drains clear.
const planters: [number, number, number, number, number][] = [
  [-5.01, 47.67, 0.157, monstera, 0xa35e47],
  [-5.084, 48.02, 0.112, blade, 0x77aca1],
  [-3.01, 43.96, 0.171, fern, 0xb6774f],
  [-3.03, 43.58, 0.119, blade, 0x906151],
  [-5.01, 38.42, 0.18, monstera, 0x9b522d],
  [-4.99, 38.13, 0.098, pothos, 0xe3d5ab],
  [3.76, 34.18, 0.206, fern, 0x93aebb],
  [3.34, 34.26, 0.154, monstera, 0xa5573f],
  [4.12, 20.33, 0.178, blade, 0xc75c4b],
  [-4.35, 19.77, 0.159, fern, 0xa74d2e],
  [-4.69, 19.82, 0.111, blade, 0xe0d5aa],
  [-4.16, 16.26, 0.185, monstera, 0x748a9a],
  [-3.74, 16.23, 0.154, pothos, 0x814f3b],
  [-6.84, 3.63, 0.133, fern, 0xbd7758],
  [1.66, -0.24, 0.182, blade, 0xb45d48],
  [2.14, -0.32, 0.218, monstera, 0xc97552],
  [1.38, -0.51, 0.129, fern, 0xe3cd99],
];

function groundCover(bed: Growth, pick: Pick, face: Face) {
  const normal = new Vector3(Math.sin(face.yaw), 0, Math.cos(face.yaw));
  const span = new Vector3(normal.z, 0, -normal.x);
  const stone = face.kind === "stone";
  const count = Math.floor(face.width * (stone ? 1.31 : 0.55));
  for (let j = 0; j < count; j++) {
    const root = new Vector3(face.x, 0, face.z)
      .addScaledVector(span, face.width * pick(-0.43, 0.43))
      .addScaledVector(normal, pick(0.018, 0.107));
    root.y = floorAt(root.x, root.z);
    const r = pick(0.055, stone ? 0.22 : 0.108);
    bed.contact(root, r * 1.4);
    tuft(bed, pick, root, r, pick() < 0.35 ? fern : blade, Math.atan2(normal.z, normal.x));
    litter(bed, pick, root, normal, span, 4);
  }
}

function litter(bed: Growth, pick: Pick, base: Vector3, normal: Vector3, span: Vector3, count: number) {
  for (let i = 0; i < count; i++) {
    const root = base
      .clone()
      .addScaledVector(span, pick(-0.23, 0.23))
      .addScaledVector(normal, 0.12 + pick() ** 3 * 1.37);
    root.y = floorAt(root.x, root.z) + pick(0.004, 0.008);
    const a = pick(0, tau);
    const r = pick(0.062, 0.143);
    const tip = root.clone().addScaledVector(radial(a), r);
    if (Math.abs(floorAt(tip.x, tip.z) - root.y) > 0.013) continue;
    const tint = new Color(0xbd5b26).lerp(new Color(0x899434), pick(0, 1)).multiplyScalar(pick(1.6, 3.93));
    bed.leaf(root, tip, radial(a + Math.PI * 0.5).multiplyScalar(r * 0.27), 0.006, tint, blade, 0);
  }
}

export function createFoliage(world: World) {
  const time = { value: 0 };
  const mat = surfaces(time);
  const pick = stream(3384);
  for (const [low, high] of [
    [-10, 0],
    [0, 16],
    [16, 22],
    [22, 35],
    [35, 54],
  ] as const) {
    const bed = new Growth();
    for (const face of world.faces) {
      if (face.z < low || face.z >= high || face.kind === "shop") continue;
      if (face.kind === "stone") coverWall(bed, face, pick);
      groundCover(bed, pick, face);
      if (face.id === "roots" || face.id === "long" || face.id === "fern") {
        const z = face.id === "roots" ? 44.17 : face.id === "long" ? 26.67 : 12.73;
        wallTree(
          bed,
          new Vector3(face.x, face.y + face.height, z),
          Math.round(z * 59),
          face.id === "roots" ? 0.97 : 0.78,
        );
      }
    }
    for (const [x, z, radius, kind, glaze] of planters) {
      if (z < low || z >= high) continue;
      const base = new Vector3(x, floorAt(x, z), z);
      const soil = bed.pot(base, radius, radius * pick(1.21, 1.88), new Color(glaze));
      world.block(x, z, radius);
      tuft(bed, pick, soil, radius * (kind === monstera ? 3.13 : 2.35), kind);
    }
    for (const [x, z, scale] of [
      [-5.8, -3.9, 1.24],
      [-2, 19.2, 0.95],
    ] as const) {
      if (z < low || z >= high) continue;
      const root = new Vector3(x, floorAt(x, z), z);
      courtyardTree(bed, root, scale, Math.round(z * 754));
      world.block(x, z, 0.69 * scale);
      for (let i = 0; i < 18; i++) {
        const offset = radial(i * 2.4);
        const p = root.clone().addScaledVector(offset, 0.74 * scale);
        tuft(bed, pick, p, pick(0.17, 0.41), i % 2 ? fern : blade);
        litter(bed, pick, p, offset, offset.clone().cross(up), 6);
      }
    }
    bed.commit(world.scene, mat);
  }
  return (seconds: number) => {
    time.value = seconds;
  };
}

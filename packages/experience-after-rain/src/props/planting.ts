import { Color, Float32BufferAttribute, LatheGeometry, Vector2, Vector3 } from "three";
import type { Side } from "../architecture/lots";
import { lane } from "../world";
import { TAU, type Parts, type XYZ } from "./parts";

type Plant = "hosta" | "shrub" | "iris" | "hydrangea" | "fern";
type Pot = [z: number, radius: number, plant: Plant, color: number, raised?: boolean];
const clay = 0xc07c58;
const brick = 0x994d39;
const ivory = 0xe5d9c3;
const marine = 0x3d7775;
const slate = 0x817a6b;

const left: Pot[] = [
  [12.63, 0.156, "iris", clay],
  [12.11, 0.221, "shrub", clay],
  [11.67, 0.14, "hosta", brick],
  [5.09, 0.139, "hosta", marine],
  [4.778, 0.137, "iris", ivory],
  [4.329, 0.236, "shrub", brick],
  [3.794, 0.201, "hydrangea", ivory],
  [0.876, 0.217, "fern", clay],
  [0.396, 0.13, "hosta", ivory],
  [-1.075, 0.158, "iris", marine, true],
  [-1.537, 0.136, "hosta", slate],
  [-3.47, 0.129, "hosta", ivory],
  [-3.86, 0.179, "iris", brick],
  [-8.881, 0.175, "iris", marine, true],
  [-9.332, 0.226, "shrub", brick],
  [-9.801, 0.19, "hosta", brick],
  [-12.623, 0.196, "hydrangea", marine],
  [-14.237, 0.162, "hosta", clay],
  [-18.153, 0.212, "iris", ivory, true],
  [-22.76, 0.173, "hosta", ivory],
  [-23.252, 0.208, "shrub", slate],
  [-28.612, 0.205, "shrub", marine],
  [-29.108, 0.216, "hosta", slate],
  [-32.578, 0.175, "iris", brick],
];

const right: Pot[] = [
  [13.805, 0.178, "shrub", ivory],
  [8.08, 0.15, "hosta", marine],
  [7.626, 0.226, "shrub", slate],
  [7.162, 0.162, "iris", ivory],
  [3.648, 0.125, "iris", brick],
  [3.194, 0.205, "hydrangea", ivory, true],
  [1.697, 0.158, "iris", slate],
  [1.115, 0.207, "hydrangea", ivory],
  [0.038, 0.208, "shrub", marine],
  [-3.681, 0.235, "shrub", slate],
  [-4.111, 0.146, "hosta", brick],
  [-4.573, 0.184, "iris", clay],
  [-8.123, 0.164, "hosta", marine],
  [-8.552, 0.218, "hydrangea", clay, true],
  [-8.996, 0.153, "iris", clay],
  [-10.824, 0.216, "fern", ivory],
  [-15.322, 0.208, "shrub", slate],
  [-15.728, 0.147, "hosta", brick],
  [-16.182, 0.181, "iris", clay],
  [-18.132, 0.179, "hydrangea", ivory],
  [-21.196, 0.214, "shrub", clay],
  [-21.702, 0.19, "iris", clay],
  [-25.631, 0.164, "hosta", slate],
  [-28.544, 0.181, "shrub", clay],
  [-28.974, 0.167, "iris", brick],
  [-31.984, 0.194, "hosta", ivory],
];

// A turned rim, deep lip and darkened damp foot on each pot.
function vessel(bell: boolean, sides: number) {
  const profile = [
    [0.645, 0],
    [0.681, 0.049],
    [bell ? 0.943 : 0.836, 0.696],
    [bell ? 0.929 : 0.854, 0.751],
    [0.991, 0.769],
    [1, 1],
    [0.894, 1],
    [0.859, 0.85],
  ] as const;
  const lathe = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    sides
  );
  const colors: number[] = [];
  const shading = [0.26, 0.52, 0.94, 0.55, 0.91, 1.12, 0.86, 0.25];
  for (let x = 0; x <= sides; x++) {
    const streak = Math.pow(Math.cos((x * Math.PI * 7) / sides), 8);
    for (const [index, [, height]] of profile.entries()) {
      lathe.getAttribute("uv").setY(x * profile.length + index, height);
    }
    for (const shade of shading) {
      const k = shade * (1 - 0.18 * streak);
      colors.push(k, k * (1 + 0.016 * streak), k);
    }
  }
  lathe.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return lathe;
}

function sprout(seed = 471775) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Random = () => number;

function spray(
  parts: Parts,
  rand: Random,
  center: Vector3,
  size: number,
  count: number,
  color: number,
  blade: boolean
) {
  const hue = new Color(color);
  for (let i = 0; i < count; i++) {
    const theta = rand() * TAU;
    const spread = Math.sqrt(rand());
    const x = Math.cos(theta),
      z = Math.sin(theta);
    const base = center.clone().addScaledVector(new Vector3(x, 0, z), size * (0.03 + rand() * 0.18));
    const length = size * (0.6 + rand() * 0.52);
    const width = length * (blade ? 0.029 : 0.139) * (0.77 + rand() * 0.5);
    const run = length * spread * (blade ? 0.61 : 0.84);
    const lift = length * (1 - spread ** 2 * (blade ? 0.88 : 1.04));
    const end = base.clone().add(new Vector3(x * run, lift, z * run));
    const side = new Vector3(width * z, (rand() - 0.5) * width, -width * x);
    const ink = hue.clone().multiplyScalar((0.57 + rand() * 0.84) * (1.23 - spread * 0.28));
    if (rand() < 0.16) ink.lerp(new Color(0xc5b468), 0.23);
    parts.leaf(base, end, side, ink, length * (0.13 + 0.25 * spread), !blade);
  }
}

function flowers(parts: Parts, rand: Random, base: Vector3, size: number, tone: number) {
  const radius = size * 0.39;
  const blue = new Color(tone);
  const core = radius * 0.89;
  parts.oval(
    blue.clone().multiplyScalar(0.41),
    [base.x, base.y + core * 0.22, base.z],
    [core, core * 0.64, core],
    "matte"
  );
  for (let j = 0; j < 18; j++) {
    const height = 0.05 + 0.95 * (j / 18);
    const spread = radius * Math.sqrt(1 - height ** 2);
    const azimuth = 2.4 * j;
    const origin = base
      .clone()
      .add(new Vector3(Math.cos(azimuth) * spread, height * radius * 0.88, Math.sin(azimuth) * spread));
    const tint = blue
      .clone()
      .lerp(new Color(0xeddcee), 0.3 * rand())
      .multiplyScalar(0.66 + height * 0.4);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + azimuth;
      const x = Math.cos(a) * radius * 0.31;
      const z = Math.sin(a) * radius * 0.31;
      const tip = origin.clone().add(new Vector3(x, radius * (0.05 + rand() * 0.17), z));
      parts.leaf(origin, tip, new Vector3(z * 0.56, 0, -x * 0.56), tint, 0.002);
    }
  }
}

/** A fern frond grows out, arches over and bears pairs of tapered pinnae. */
function fern(parts: Parts, rand: Random, root: Vector3, radius: number) {
  for (let i = 0; i < 12; i++) {
    const a = TAU * (i / 12 + rand() * 0.046);
    const run = radius * (0.5 + 1.31 * rand());
    const height = radius * (0.84 + rand() * 1.67);
    const reach = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(Math.sin(a), 0, -Math.cos(a));
    const color = new Color(i % 2 === 0 ? 0x638443 : 0x829456);
    const point = (t: number) =>
      root
        .clone()
        .addScaledVector(reach, run * t)
        .setY(root.y + height * (1.81 * t - (0.7 + run) * t * t));
    let prev = root;
    for (let k = 1; k <= 6; k++) {
      const next = point(k / 6);
      parts.rod(0x768048, prev.toArray(), next.toArray(), 0.0028, "matte", 3);
      prev = next;
    }
    for (let j = 0; j < 9; j++) {
      const t = 0.22 + j * 0.086;
      const start = point(t);
      const length = radius * (0.63 - t * t * 0.47);
      for (const s of [-1, 1]) {
        const tip = start
          .clone()
          .addScaledVector(side, s * length)
          .addScaledVector(reach, length * 0.31);
        tip.y -= length * (0.19 + rand() * 0.31);
        const width = reach.clone().multiplyScalar(-s * length * 0.215);
        parts.leaf(start, tip, width, color.clone().multiplyScalar(0.61 + t * 0.68), length * 0.19);
      }
    }
  }
}

function bush(parts: Parts, rand: Random, base: Vector3, radius: number, flowersOn: boolean) {
  const show = base.z > -4 && base.z < 5;
  const stems = flowersOn ? 4 : show ? 5 : 4;
  const color = new Color(flowersOn ? 0x649448 : show ? 0x417562 : rand() < 0.5 ? 0x49804b : 0x75944e);
  const bloom = rand() < 0.5 ? 0x8084df : 0xc078ac;
  const wall = Math.sign(base.x - lane(base.z));
  const slope = new Vector3(-wall, 0, 0);
  function twig(start: Vector3, end: Vector3, theta: number, count: number) {
    parts.rod(0x78643d, start.toArray(), end.toArray(), radius * 0.021, "matte", 4, radius * 0.009);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.6) / count;
      const a = theta + i * 2.714 + 0.81 * rand();
      const x = Math.cos(a),
        z = Math.sin(a);
      const r = radius * (flowersOn ? 0.96 : 0.61) * (0.76 + rand() * 0.48) * (1.41 - t * 0.57);
      const width = r * (flowersOn ? 0.31 : 0.23);
      const root = start.clone().lerp(end, t);
      const tip = root.clone().add(new Vector3(x * r, r * (rand() + 0.92 * t - 0.74), z * r));
      tip.x = lane(tip.z) + wall * Math.min((tip.x - lane(tip.z)) * wall, 2.376);
      const fold = new Vector3(z * width, (rand() - 0.5) * width, -x * width);
      parts.leaf(
        root,
        tip,
        fold,
        color.clone().multiplyScalar(0.66 + rand() * 0.68 + t * 0.35),
        r * (0.15 + 0.18 * rand()),
        show || flowersOn
      );
    }
  }

  for (let j = 0; j < stems; j++) {
    const theta = (TAU * j) / stems + rand() * 0.36;
    const span = radius * (0.23 + rand() * (flowersOn ? 0.91 : 1.12));
    const rise = radius * (flowersOn ? 1.1 + rand() * 1.13 : 2.35 + rand() * 2.78);
    const end = base.clone().add(new Vector3(Math.cos(theta) * span, rise, Math.sin(theta) * span));
    end.addScaledVector(slope, 0.037);
    const stem = base.clone().lerp(end, 0.34 + rand() * 0.15);
    stem.x += (rand() - 0.5) * radius * 0.64;
    stem.z += (rand() - 0.5) * radius * 0.76;
    parts.rod(0x665338, base.toArray(), stem.toArray(), radius * 0.039, "matte", 4, radius * 0.022);
    twig(stem, end, theta, flowersOn ? 8 : show ? 14 : 10);
    if (flowersOn) {
      flowers(parts, rand, end, radius, bloom);
    } else {
      // Offset forks break up the outline, especially on the taller camellias.
      const branch = stem.clone().lerp(end, rand() * 0.44);
      const tip = branch.clone().lerp(end, 0.61);
      tip.x -= wall * radius * 0.77;
      tip.z += radius * (j % 2 ? -0.84 : 0.97);
      twig(branch, tip, theta + 0.73, show ? 8 : 6);
    }
  }
}

function bed(parts: Parts, rand: Random, side: Side, z: number, paint: number) {
  const yaw = Math.atan(lane(z + 0.5) - lane(z - 0.5)) - (side * Math.PI) / 2;
  parts.at(lane(z) + side * 2.185, 0, z, yaw);
  const tile = new Color(paint).multiplyScalar(1.61);
  for (const d of [-1, 1]) {
    parts.box(0x907f69, [d * 0.262, 0.026, 0], [0.079, 0.055, 0.245], "matte");
    parts.box(tile, [0, 0.149, d * 0.129], [0.698, 0.207, 0.022], "concrete");
    parts.box(tile, [d * 0.338, 0.149, 0], [0.022, 0.207, 0.256], "concrete");
    parts.box(paint, [0, 0.244, d * 0.136], [0.717, 0.024, 0.033]);
    parts.box(paint, [d * 0.341, 0.244, 0], [0.033, 0.024, 0.271]);
  }
  parts.box(0x453628, [0, 0.139, 0], [0.661, 0.177, 0.242], "matte");
  const middle = parts.world([0, 0.223, 0]);
  const ends = [parts.world([-0.235, 0.222, 0]), parts.world([0.226, 0.222, 0])];
  parts.at();
  for (const end of ends) spray(parts, rand, end, 0.244, 34, 0x89a350, true);
  bush(parts, rand, middle, 0.175, true);
}

function wateringCan(parts: Parts) {
  const teal = 0x557d7b;
  parts.at(lane(-2) - 2.128, 0, -2, 1.392);
  parts.rod(teal, [0, -0.001, 0], [0, 0.212, 0], 0.107, "paint", 18, 0.098);
  parts.rod(0x22241d, [0.036, 0.21, 0], [0.036, 0.213, 0], 0.055, "matte", 12);
  parts.tube(
    teal,
    [
      [-0.172, 0.132, 0],
      [-0.158, 0.288, 0],
      [-0.028, 0.333, 0],
      [0.087, 0.295, 0],
      [0.083, 0.199, 0],
    ],
    0.014,
    "paint",
    14,
    7
  );
  parts.tube(
    teal,
    [
      [-0.089, 0.046, 0],
      [-0.165, 0.064, 0],
      [-0.172, 0.139, 0],
      [-0.081, 0.148, 0],
    ],
    0.013,
    "paint"
  );
  parts.rod(teal, [0.06, 0.031, 0], [0.284, 0.271, 0], 0.037, "paint", 10, 0.013);
  parts.rod(0xf0ebcd, [0.279, 0.265, 0], [0.311, 0.302, 0], 0.016, "paint", 10, 0.045);
  parts.at();
}

function roadEdge(parts: Parts, rand: Random, side: Side) {
  for (let i = 0; i < 70; i++) {
    const z = 15.4 - rand() * 51;
    const edge = rand() > 0.26 ? 2.365 : 2.053;
    const location = new Vector3(lane(z) + side * edge, -0.007, z);
    const size = 0.045 + 0.139 * rand() ** 2;
    spray(parts, rand, location, size, 8, 0x7f9744, true);
    if (rand() < 0.41) spray(parts, rand, location, size * 0.72, 5, 0x608247, false);
  }

  // Leaves settle in small drifts beside the drain and catch light above the wet surface.
  const litter = [0x7c7025, 0xa67230, 0xcd8631, 0x676e2c, 0x754d24];
  for (let i = 0; i < 18; i++) {
    const station = rand() * 47 - 33;
    const count = 2 + Math.floor(rand() * 6);
    for (let j = 0; j < count; j++) {
      const z = station + (rand() - 0.5) * 0.68;
      const x = lane(z) + side * (2.1 - 1.5 * rand() ** 4);
      const a = rand() * TAU;
      const r = 0.039 + rand() * 0.077;
      const root = new Vector3(x, 0.001, z);
      const tip = root.clone().add(new Vector3(Math.cos(a) * r, 0.0014, Math.sin(a) * r));
      const sideAxis = new Vector3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(r * 0.23);
      parts.leaf(root, tip, sideAxis, new Color(litter[Math.floor(rand() * litter.length)]), 0.005, true);
    }
  }
}

export function planting(parts: Parts) {
  parts.at();
  const rand = sprout();
  const flared = vessel(false, 16),
    urn = vessel(true, 16),
    small = vessel(false, 10);
  for (const side of [-1, 1] as const) {
    for (const [z, radius, kind, tone, raised] of side === -1 ? left : right) {
      const rand = sprout(Math.round(37258 + z * 6981));
      const pos: XYZ = [lane(z) + side * (2.309 - radius + rand() * 0.065), raised ? 0.156 : -0.002, z];
      if (raised) {
        for (const dir of [-1, 1]) {
          parts.box(0xd6c5b3, [pos[0], 0.078, z + dir * 0.085], [0.325, 0.158, 0.165], "concrete");
        }
      }
      const height = radius * (0.96 + 1.02 * rand());
      const glazed = tone === marine || tone === ivory;
      const shape = z > 10 || z < -29 || radius < 0.151 ? small : glazed ? urn : flared;
      parts.add(shape, new Color(tone).multiplyScalar(1.98), "concrete", pos, [radius, height, radius]);
      const soil = new Vector3(pos[0], pos[1] + height * 0.879, z);
      parts.soil(0x35271d, soil.toArray(), radius * 0.904);
      if (kind === "fern") fern(parts, rand, soil, radius);
      if (kind === "iris") spray(parts, rand, soil, radius * 2.99, 39, 0x85a14f, true);
      if (kind === "hosta") spray(parts, rand, soil, radius * 1.93, 22, 0x518749, false);
      if (kind === "shrub" || kind === "hydrangea") {
        bush(parts, rand, soil, radius, kind === "hydrangea");
        spray(parts, rand, soil, radius * 0.97, 10, 0x506733, false);
      }
    }
    roadEdge(parts, rand, side);
  }
  bed(parts, rand, -1, -0.225, ivory);
  bed(parts, rand, -1, -17.448, marine);
  bed(parts, rand, 1, 2.487, brick);
  bed(parts, rand, 1, -2.957, ivory);
  wateringCan(parts);
}

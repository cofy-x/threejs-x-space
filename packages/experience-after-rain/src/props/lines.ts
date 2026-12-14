import { Vector3 } from "three";
import { facade, lots, type Side } from "../architecture/lots";
import { lane, type World } from "../world";
import { Cables } from "./cables";
import { TAU, type Parts, type XYZ } from "./parts";

const wire = 0x211f1e;
const iron = 0x574f44;
const zinc = 0x8b8a80;
const porcelain = 0xb5b1a4;
const weathered = 0x506260;

function line(side: Side, levels: number[]) {
  return levels.map((z, i) => ({
    side,
    x: lane(z) + side * 2.1,
    z,
    height: (side === -1 ? 10.3 : 8.5) + Math.sin(z) * 0.22,
    can: side === -1 ? i === 0 || i === 2 : i === 2,
    lit: i !== 4 && (side === -1 || i !== 0),
  }));
}

const high = line(-1, [23, -2.7, -21.95, -45, -64.6]);
const low = line(1, [28.1, 9.2, -12.7, -35, -57]);
const poles = [...high, ...low];
type Pole = (typeof poles)[number];

function lamp(parts: Parts, world: World, reach: number) {
  // A bent gooseneck carries a four-sided municipal lantern.
  parts.box(iron, [0, 3.98, 0.155], [0.092, 0.62, 0.056], "steel");
  parts.rod(weathered, [0, 3.72, 0.206], [0, 4.15, 0.206], 0.049, "paint", 10);
  parts.tube(
    weathered,
    [
      [0, 3.93, 0.206],
      [0, 4.19, 0.206],
      [0, 4.37, 0.285],
      [0, 4.43, 0.44],
      [0, 4.43, reach - 0.11],
      [0, 4.413, reach - 0.02],
      [0, 4.32, reach],
    ],
    0.025,
    "paint",
    16,
    8
  );
  parts.tube(
    wire,
    [
      [-0.06, 4.41, 0.138],
      [-0.045, 4.09, 0.16],
      [-0.03, 3.83, 0.17],
      [0, 3.77, 0.2],
    ],
    0.009
  );
  for (const y of [3.77, 4.087]) {
    parts.box(zinc, [0, y, 0.202], [0.128, 0.035, 0.126], "steel");
    parts.rod(iron, [-0.084, y, 0.202], [0.084, y, 0.202], 0.014, "steel");
  }
  parts.rod(iron, [0, 4.29, reach], [0, 4.384, reach], 0.044, "steel", 10);
  parts.box(0x303a38, [0, 4.302, reach], [0.347, 0.038, 0.347]);
  parts.box(0x2a302d, [0, 4.275, reach], [0.376, 0.025, 0.376]);
  parts.box(0xffe8cb, [0, 4.124, reach], [0.233, 0.292, 0.233], "lantern");
  for (const x of [-0.12, 0.12]) {
    for (const z of [reach - 0.12, reach + 0.12]) {
      parts.box(0x2d3532, [x, 4.106, z], [0.018, 0.343, 0.018]);
    }
    parts.box(0x3f4238, [x, 4.126, reach], [0.012, 0.012, 0.23]);
    parts.box(0x3f4238, [0, 4.126, reach + x], [0.23, 0.012, 0.012]);
  }
  parts.box(0x2e332d, [0, 3.967, reach], [0.284, 0.027, 0.284]);
  world.lights.push({
    position: parts.world([0, 4.1, reach]),
    color: 0xffbe73,
    intensity: 18,
    radius: 9,
    direction: new Vector3(0, -1, 0),
  });
}

function transformer(parts: Parts, y: number) {
  for (const offset of [0.14, 0.68]) {
    parts.box(iron, [0, y + offset, 0.267], [0.182, 0.092, 0.35], "steel");
    parts.rod(iron, [0, y + offset - 0.044, 0], [0, y + offset + 0.044, 0], 0.139, "steel", 12);
  }
  parts.rod(0x777c78, [0, y, 0.523], [0, y + 0.83, 0.523], 0.243, "paint", 16);
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18;
    parts.box(0x65706b, [0.255 * Math.sin(a), y + 0.388, 0.523 + 0.255 * Math.cos(a)], [0.024, 0.604, 0.045], "paint", [
      0,
      a,
      0,
    ]);
  }
  for (const dy of [0, 0.078, 0.736, 0.828]) {
    parts.rod(iron, [0, y + dy, 0.523], [0, y + dy + 0.023, 0.523], 0.259, "steel", 16);
  }
  for (const dir of [-1, 1]) {
    const x = 0.115 * dir;
    parts.rod(porcelain, [x, y + 0.835, 0.523], [x, y + 1.097, 0.523], 0.035, "paint");
    for (let i = 0; i < 3; i++) {
      const h = y + 0.906 + 0.052 * i;
      parts.rod(porcelain, [x, h, 0.523], [x, h + 0.022, 0.523], 0.058, "paint");
    }
    parts.tube(
      wire,
      [
        [x, y + 1.093, 0.523],
        [x, y + 1.207, 0.58],
        [dir * 0.315, y + 1.23, 0.514],
        [dir * 0.445, y + 0.632, 0.103],
        [dir * 0.14, y + 1.246, 0],
      ],
      0.018
    );
  }
}

function hardware(parts: Parts, pole: Pole) {
  const { height, z, side } = pole;
  const near = z < 16 && z > -38;
  const radius = (y: number) => 0.166 - (0.067 * y) / height;
  parts.rod(0xf4f3ed, [0, -0.015, 0], [0, height, 0], 0.166, "concrete", near ? 20 : 10, 0.099);
  if (!near) {
    for (const y of [height - 0.16, 6.58]) {
      const half = y > 7 ? 0.927 : 0.62;
      parts.box(zinc, [0.123, y, 0], [0.082, 0.096, half * 2], "steel");
      for (const d of [-1, 0, 1]) {
        const mount = d * (half - 0.097);
        parts.rod(porcelain, [0.123, y, mount], [0.123, y + 0.19, mount], 0.057, "paint", 4);
      }
    }
    return;
  }
  parts.rod(0xa49785, [0, -0.015, 0], [0, 0.11, 0], 0.176, "concrete", 12);
  const bands = [0.41, 1.151, 1.68, 2.05, 3.77, 4.087, 5.65, 6.07, 6.52, height - 0.27];
  for (const y of bands) {
    parts.rod(y > 3 ? iron : zinc, [0, y - 0.012, 0], [0, y + 0.012, 0], radius(y) + 0.008, "steel", 12);
  }
  const hazard = side === -1 || z < 1;
  parts.rod(hazard ? 0x282729 : 0x858984, [0, 0.45, 0], [0, 1.12, 0], 0.172, "matte", 20);
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10;
    parts.box(
      hazard ? 0xd6a737 : 0xe3bc62,
      [Math.sin(a) * 0.172, 0.785, Math.cos(a) * 0.172],
      [0.045, 0.554, 0.005],
      "matte",
      [0, a, 0]
    );
  }
  // An aluminium address strip buckled onto the pole.
  const label = side === -1 ? "address" : "id";
  const turn = side * 0.59;
  const facing: XYZ = [0, turn, 0];
  const strip = (d: number): XYZ => [Math.sin(turn) * d, 1.865, Math.cos(turn) * d];
  parts.box(0x696a62, strip(0.154), [0.133, 0.404, 0.018], "steel", facing);
  parts.decal(label, strip(0.164), 0.127, 0.395, facing);
  parts.decal("tag", [0.105, 1.47, 0.125], 0.102, 0.133, [0, 0.698, 0]);
  parts.decal("inspection", [-0.138, 2.4, 0.067], 0.089, 0.156, [0, -1.117, 0]);
  for (let i = 0; i < 10; i++) {
    const y = 2.82 + i * 0.362;
    parts.rod(iron, [0, y, 0], [i % 2 ? -0.266 : 0.266, y, 0], 0.012, "steel");
  }
  for (let i = 0; i < 2; i++) {
    parts.tube(
      i ? 0x493f31 : wire,
      [
        [-0.16, 0, 0.046 - i * 0.06],
        [-0.186, 0.56, 0.048 - i * 0.06],
        [-0.17, 1.65, 0.045 - i * 0.06],
        [-0.163, 3.88, 0.02 - i * 0.06],
        [-0.16, 5.4, 0.047 - i * 0.06],
        [-0.102, 5.59, 0.168],
      ],
      0.014
    );
  }

  // Pole-top crossarms and porcelain bushings.
  for (const y of [height - 0.243, 6.52]) {
    const half = y > 7 ? 0.927 : 0.62;
    parts.box(zinc, [0.123, y, 0], [0.082, 0.096, half * 2], "steel");
    for (const d of [-1, 1]) {
      parts.rod(iron, [0.113, y - 0.58, 0], [0.113, y, half * 0.75 * d], 0.023, "steel");
    }
    for (const d of [-1, 0, 1]) {
      const mount = d * (half - 0.097);
      parts.rod(porcelain, [0.123, y, mount], [0.123, y + 0.236, mount], 0.043, "paint");
      for (const ring of [0.127, 0.17]) {
        parts.rod(porcelain, [0.123, y + ring, mount], [0.123, y + ring + 0.021, mount], 0.064, "paint");
      }
    }
  }
  parts.box(wire, [0, 5.78, 0.151], [0.663, 0.137, 0.122]);
  parts.box(iron, [0.163, 6.079, 0.15], [0.23, 0.322, 0.206]);
  parts.box(zinc, [0.163, 6.079, 0.252], [0.207, 0.292, 0.013]);
  for (const d of [-1, 1]) {
    parts.tube(
      wire,
      [
        [0, 6.746, 0.523 * d],
        [-0.275, 6.423, 0.367 * d],
        [-0.341, 5.776, 0.242 * d],
        [0.127, 5.292, 0.273 * d],
        [0.5, 5.526, 0.248 * d],
        [0.479, 5.761, 0.207 * d],
        [0.146, 5.806, 0.195 * d],
      ],
      0.013,
      "matte",
      16
    );
  }
  if (pole.can) {
    transformer(parts, height - 1.857);
    parts.decal("caution", [0.163, 6.079, 0.26], 0.135, 0.203);
  }
}

function sag(parts: Parts, bundle: Cables, a: XYZ, b: XYZ, drop: number, radius: number) {
  const sample = (t: number): XYZ => [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]) - 4 * drop * t * (1 - t),
    a[2] + t * (b[2] - a[2]),
  ];
  const span = Math.hypot(a[0] - b[0], a[2] - b[2]);
  const distant = Math.min(a[2], b[2]) > 15 || Math.max(a[2], b[2]) < -36;
  bundle.span(sample, Math.max(8, Math.ceil(span * (distant ? 0.68 : 1.42))), radius);
  if (!distant && radius > 0.023) {
    for (let i = 1; i < span; i += 1.84) {
      parts.rod(iron, sample((i - 0.045) / span), sample((i + 0.045) / span), radius * 1.6);
    }
  }
}

function cables(parts: Parts, bundle: Cables, run: Pole[]) {
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1];
    const b = run[i];
    if (!a || !b) continue;
    for (const span of [-1, 0, 1]) {
      const x = -a.side * span;
      sag(
        parts,
        bundle,
        [a.x + x * 0.83, a.height, a.z + a.side * 0.123],
        [b.x + x * 0.83, b.height, b.z + b.side * 0.123],
        0.42 + span * 0.037,
        0.0155
      );
      sag(
        parts,
        bundle,
        [a.x + x * 0.523, 6.756, a.z + a.side * 0.123],
        [b.x + x * 0.523, 6.756, b.z + b.side * 0.123],
        0.45 - span * 0.091,
        0.013
      );
    }
    sag(parts, bundle, [a.x - a.side * 0.21, 5.798, a.z], [b.x - b.side * 0.21, 5.798, b.z], 0.568, 0.028);
    sag(parts, bundle, [a.x - a.side * 0.19, 5.856, a.z], [b.x - b.side * 0.19, 5.856, b.z], 0.49, 0.016);
    sag(parts, bundle, [a.x - a.side * 0.08, 6.084, a.z], [b.x - b.side * 0.08, 6.084, b.z], 0.74, 0.014);
  }
}

export function overhead(parts: Parts, world: World) {
  for (const pole of poles) {
    parts.at(pole.x, 0, pole.z, (-pole.side * Math.PI) / 2);
    hardware(parts, pole);
    if (pole.lit) lamp(parts, world, Math.abs(pole.z) < 16 ? 1.14 : 0.96);
  }
  parts.at();
  const bundle = new Cables();
  cables(parts, bundle, high);
  cables(parts, bundle, low);
  for (const [i, pole] of high.entries()) {
    const other = low[i];
    if (!other) continue;
    sag(parts, bundle, [pole.x, 6.75, pole.z], [other.x, 6.75, other.z], 0.26, 0.016);
    sag(parts, bundle, [pole.x, 5.812, pole.z], [other.x, 5.812, other.z], 0.351, 0.019);
    if (i % 2 !== 0) {
      sag(parts, bundle, [pole.x + 0.525, 6.75, pole.z], [other.x - 0.525, 6.75, other.z], 0.43, 0.012);
    }
  }

  for (const [i, lot] of lots.entries()) {
    const z = lot.service;
    const x = facade(lot, z);
    const closest = poles.reduce((a, b) => (Math.abs(a.z - z) < Math.abs(b.z - z) ? a : b));
    parts.box(iron, [x - 0.053 * lot.side, 4.741, z], [0.146, 0.156, 0.09], "steel");
    sag(
      parts,
      bundle,
      [closest.x - closest.side * 0.183, 5.772, closest.z],
      [x, 4.74, z],
      0.239 + (i % 4) * 0.073,
      0.012
    );
    if (i % 3 !== 0) {
      sag(
        parts,
        bundle,
        [closest.x - closest.side * 0.214, 6.065, closest.z],
        [x, 4.807, z],
        0.433 + Math.sin(z) * 0.081,
        0.009
      );
    }
  }
  bundle.mount(world);
}

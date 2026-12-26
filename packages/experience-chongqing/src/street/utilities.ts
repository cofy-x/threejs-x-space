import type { Point } from "../world";
import { type Facade, black, halfPi, iron, rust, zinc } from "./facade";

export function condenser(f: Facade, x: number, y: number) {
  const paint = f.pick([0xd2cfbd, 0xbeb7a5, 0x979a91]);
  f.box(x, y, 0.214, 0.822, 0.552, 0.32, paint);
  f.box(x, y + 0.273, 0.214, 0.835, 0.023, 0.336, 0xd6d1bb);
  f.box(x, y - 0.273, 0.214, 0.82, 0.019, 0.329, 0x8d856e);
  f.box(x + 0.168, y, 0.373, 0.008, 0.528, 0.008, 0x70685d);
  f.decal("fan", x - 0.112, y, 0.377, 0.501, 0.501);
  f.decal("label", x + 0.273, y + 0.157, 0.38, 0.159, 0.08);
  f.rod([x - 0.112, y, 0.376], [x - 0.112, y, 0.391], 0.042, 0xaea796);
  for (const s of [-1, 1]) {
    f.decal("slats", x + s * 0.415, y, 0.197, 0.223, 0.434, s * halfPi);
    const u = x + s * 0.284;
    f.box(u, y - 0.104, 0.025, 0.044, 0.872, 0.059, iron);
    f.box(u, y - 0.316, 0.213, 0.055, 0.047, 0.421, rust);
    f.box(u, y - 0.289, 0.217, 0.086, 0.031, 0.273, black);
    f.rod([u, y - 0.555, 0.024], [u, y - 0.32, 0.332], 0.019, iron);
  }
  f.line(
    [
      [x + 0.349, y - 0.095, 0.164],
      [x + 0.478, y - 0.113, 0.147],
      [x + 0.52, y - 0.076, 0.085],
      [x + 0.533, y + 0.393, 0.043],
      [x + 0.504, y + 0.437, -0.008],
    ],
    0.036,
    0xa9a38f,
  );
  f.rod([x + 0.414, y - 0.175, 0.089], [x + 0.463, y - 0.175, 0.089], 0.038, rust);
  f.line(
    [
      [x + 0.464, y - 0.175, 0.089],
      [x + 0.467, y - 0.282, 0.066],
      [x + 0.419, y - 0.362, -0.022],
    ],
    0.013,
    0x8a6346,
  );
}

export function drain(f: Facade, x: number, ground: number) {
  const paint = f.pick([0xc0b8a9, 0x766655, 0x969c97, 0x767470]);
  const top = f.face.height - 0.23;
  f.rod([x, ground + 0.135, 0.092], [x, top, 0.092], 0.059, paint);
  f.rod([x, top, 0.092], [x, top + 0.079, -0.025], 0.062, paint);
  f.rod([x, ground + 0.091, 0.153], [x, ground + 0.157, 0.086], 0.061, paint);
  for (let y = ground + 0.332; y < top; y += 2.74) {
    f.rod([x, y, 0.092], [x, y + 0.128, 0.092], 0.068, paint);
    f.rod([x, y + 0.018, 0.092], [x, y + 0.053, 0.092], 0.072, iron);
    f.box(x, y + 0.031, 0.023, 0.201, 0.046, 0.043, rust);
  }
}

export function meter(f: Facade, x: number, y: number) {
  f.box(x, y, 0.052, 0.515, 0.47, 0.105, iron);
  f.box(x, y, 0.118, 0.507, 0.461, 0.056, 0xa09d8e);
  for (const s of [-1, 1]) {
    f.box(x + s * 0.116, y + 0.054, 0.149, 0.183, 0.166, 0.019, black);
    f.decal("dial", x + s * 0.116, y + 0.054, 0.162, 0.157, 0.137);
    f.box(x + s * 0.116, y - 0.133, 0.153, 0.064, 0.021, 0.018, rust);
    f.rod([x + s * 0.117, y + 0.225, 0.036], [x + s * 0.117, y + 1.44, 0.036], 0.021, 0xb6aa95);
    f.box(x + s * 0.117, y + 0.676, 0.029, 0.081, 0.024, 0.065, iron);
    f.line(
      [
        [x + 0.135 * s, y - 0.213, 0.068],
        [x + 0.12 * s, y - 0.357, 0.051],
        [x + 0.045 * s, y - 0.387, 0.026],
        [x + 0.023 * s, y - 0.34, -0.021],
      ],
      0.009,
      black,
    );
  }
  f.box(x, y + 1.37, 0.041, 0.37, 0.168, 0.083, 0x74645a);
  f.decal("label", x, y + 1.37, 0.086, 0.139, 0.066);
  f.decal("advert", x, y - 0.61, 0.006, 0.131, 0.198, 0, 0.124);
}

export function gas(f: Facade, x: number, y: number) {
  const brass = 0x957044;
  f.rod([x, y - 0.011, 0.051], [x, y + 2.51, 0.051], 0.022, brass);
  f.line(
    [
      [x, y + 1.259, 0.051],
      [x + 0.27, y + 1.259, 0.051],
      [x + 0.27, y + 1.231, -0.012],
    ],
    0.019,
    brass,
  );
  f.box(x + 0.119, y + 1.217, 0.113, 0.155, 0.141, 0.123, iron);
  f.rod([x + 0.12, y + 1.219, 0.176], [x + 0.12, y + 1.219, 0.197], 0.062, zinc);
  f.decal("dial", x + 0.119, y + 1.22, 0.2, 0.078, 0.066);
  for (const h of [0.21, 1.131, 1.358, 2.42]) {
    f.rod([x, y + h, 0.051], [x, y + h + 0.061, 0.051], 0.03, rust);
    f.box(x, y + h + 0.03, 0.019, 0.092, 0.029, 0.045, iron);
  }
  f.rod([x, y + 0.751, 0.023], [x, y + 0.751, 0.136], 0.022, rust);
  f.box(x, y + 0.751, 0.139, 0.119, 0.019, 0.025, 0x9a2e22);
  f.rod([x, y + 2.5, 0.051], [x, y + 2.55, -0.012], 0.022, brass);
}

function catenary(f: Facade, a: Point, b: Point, sag: number, radius: number) {
  const path: Point[] = [];
  for (let i = 0; i <= 8; i++) {
    const s = i / 8,
      t = 1 - s;
    path.push([a[0] * t + b[0] * s, a[1] * t + b[1] * s - 4 * sag * s * t, a[2] * t + b[2] * s]);
  }
  f.line(path, radius, black);
}

// Overhead service drops tie real opposing walls together.
export function wires(f: Facade, y: number, span: number, dx = 0, count = 4) {
  const edge = f.face.width / 2 - 0.061;
  const anchor = 0.11 - edge * 0.64;
  f.box(anchor, y, 0.099, 0.198, 0.278, 0.22, 0x635849);
  for (let i = 0; i < count; i++) {
    const sag = 0.38 + f.random() * 0.85;
    catenary(
      f,
      [anchor, y + i * 0.041, 0.144],
      [anchor + dx + i * 0.089, y + 0.84 * f.random(), span],
      sag,
      i === 0 ? 0.013 : 0.007,
    );
  }
  catenary(f, [-edge, y + 0.41, 0.079], [edge, y + 0.28, 0.079], 0.315, 0.018);
  catenary(f, [-edge, y + 0.401, 0.098], [edge, y + 0.12, 0.059], 0.38, 0.008);
  for (const u of [-edge, edge]) f.box(u, y + 0.28, 0.062, 0.083, 0.343, 0.131, iron);
}

/** Old service pole and splitter on the retaining wall at the bottom of the lane. */
export function servicePole(f: Facade) {
  const x = -2.661;
  f.rod([x, 0, 0.273], [x, 4.393, 0.273], 0.112, 0x837d70, 0.076);
  f.block(x, 0.273, 0.125);
  f.box(x, 4.107, 0.252, 1.073, 0.073, 0.082, rust);
  f.box(x + 0.12, 3.579, 0.278, 0.648, 0.058, 0.078, iron);
  for (const y of [0.181, 1.341, 1.886, 2.152, 3.49, 4.233]) {
    f.rod([x, y, 0.273], [x, y + 0.05, 0.273], 0.114 - y * 0.007, iron);
  }
  for (let i = 0; i < 4; i++) {
    const dx = x + (i - 1.5) * 0.285;
    f.rod([dx, 4.123, 0.253], [dx, 4.262, 0.253], 0.024, iron);
    for (let j = 0; j < 3; j++) {
      const y = 4.168 + 0.036 * j;
      f.rod([dx, y, 0.253], [dx, y + 0.021, 0.253], 0.047, 0xb8c2b3);
    }
    catenary(f, [dx, 4.252, 0.253], [3.379, 4.51 + i * 0.057, -0.002], 0.276 + i * 0.097, 0.009);
    catenary(f, [dx, 4.252, 0.253], [-5.729, 5.09 + i * 0.054, 0.01], 0.294 + i * 0.156, 0.009);
  }
  f.box(x + 0.061, 1.931, 0.413, 0.296, 0.552, 0.175, 0x5d665e);
  f.decal("label", x + 0.06, 2.085, 0.508, 0.199, 0.095);
  f.decal("advert", x, 0.893, 0.387, 0.156, 0.226, 0, -0.059);
  f.box(0.851, 2.434, 0.024, 1.135, 0.404, 0.053, iron);
  f.decal("street", 0.851, 2.434, 0.057, 1.113, 0.376);
  f.decal("paper", 0.783, 1.404, 0.015, 0.293, 0.412, 0, -0.058);
  f.decal("advert", 1.052, 1.335, 0.017, 0.201, 0.266, 0, 0.042);
  for (const u of [-2.723, -2.657, -2.561]) {
    f.line(
      [
        [u, 2.113, 0.396],
        [u, 2.38, 0.424],
        [u, 2.598, 0.369],
        [u, 3.647, 0.344],
      ],
      0.011,
      black,
    );
  }
  catenary(f, [x, 3.64, 0.344], [-5.541, 3.012, -0.02], 0.43, 0.014);
  catenary(f, [x, 3.52, 0.344], [-7.772, 2.837, -0.021], 0.634, 0.008);
}

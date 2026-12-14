import type { XYZ } from "../layout.ts";
import { type Batch, type Random, TAU, type XZ } from "./workshop.ts";
import { beds, inside, type Island, road, vergeOpen } from "./terrain.ts";

const greens = [0x718337, 0x86a041, 0x647c37, 0x6f8a3d, 0xa5ae45, 0x48704a];
const evergreen = [0x3e6548, 0x4e7449, 0x4a7052, 0x406948, 0x6a894d, 0x71894b];
const orchard = [0x7e9f3e, 0x8c9f32, 0x6c9445, 0xa6ad47, 0x9cab48, 0x9ba736];
const bloom = [0xf7e9c2, 0xfff6cb, 0xfec348, 0xffbe29, 0xf45226, 0xf46340];
const lilac = [0x9982d2, 0xb49ae9, 0x9663ac, 0xaa74ce];

function leaf(
  g: Batch,
  [x, y, z]: XYZ,
  angle: number,
  length: number,
  rise: number,
  color: number,
  weight: number,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    w = 0.36 * length;
  const dx = length * c,
    dz = length * s;
  g.face(
    "leaf",
    color,
    [
      [x, y, z],
      [x + 0.43 * dx - s * w, y + rise * 0.46, z + 0.43 * dz + c * w],
      [x + dx, y + rise - length * 0.26, z + dz],
      [x + 0.41 * dx + s * w, y + rise * 0.56, z + 0.41 * dz - c * w],
    ],
    [0.5, 0.88, 1.27, 1],
    [weight, weight + 0.02, weight + 0.053, weight + 0.02],
  );
}

function grass(g: Batch, r: Random, x: number, z: number, h: number) {
  for (let j = 0; j < 7; j++) {
    const angle = r.next() * TAU,
      width = r.between(0.006, 0.024);
    const u = x + r.between(-0.068, 0.068),
      v = z + r.between(-0.062, 0.062);
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const y = h * r.between(0.61, 1.11);
    g.face(
      "herb",
      r.pick(greens),
      [
        [u + dz * width, -0.041, v - dx * width],
        [u - dz * width, -0.041, v + dx * width],
        [u + y * 0.47 * dx, y, v + y * 0.47 * dz],
      ],
      [0.27, 0.34, 1.52],
      [0, 0, h * 0.32],
    );
  }
}

function flower(g: Batch, r: Random, [x, y, z]: XYZ, height: number, lavender = false, shade?: number) {
  const dx = r.between(-0.05, 0.068),
    dz = r.between(-0.045, 0.05),
    h = height + y;
  const head: XYZ = [x + dx, h, z + dz];
  const [u, , v] = head;
  const weight = height * 0.166;
  g.face(
    "herb",
    0x637437,
    [
      [x - 0.009, y, z],
      [x + 0.009, y, z],
      [u + 0.006, h, v],
      [u - 0.006, h, v],
    ],
    [0.46, 0.55, 1, 1],
    [0, 0, weight, weight],
  );
  if (lavender) {
    for (let i = 0; i < 4; i++) {
      const size = 0.037 - i * 0.0032,
        cy = h + 0.026 * i;
      const c = Math.cos(i * 2.1) * size,
        s = Math.sin(i * 2.1) * size;
      g.face(
        "herb",
        r.pick(lilac),
        [
          [u - c, cy, v - s],
          [u + s, cy + 0.032, v - c],
          [u + c, cy, v + s],
          [u - s, cy - 0.029, v + c],
        ],
        [0.92, 1.24, 1, 0.51],
        weight + i * 0.003,
      );
    }
    return;
  }
  const petals = shade ?? r.pick(bloom),
    radius = r.between(0.044, 0.072);
  for (let i = 0; i < 7; i++) {
    const theta = (TAU * i) / 7;
    const c = Math.cos(theta),
      s = Math.sin(theta),
      w = 0.327 * radius;
    const y = h + 0.014 - s * 0.017;
    g.face(
      "herb",
      petals,
      [
        [u, h, v],
        [u + c * radius - s * w, y, v + s * radius + c * w],
        [u + c * radius + s * w, y, v + s * radius - c * w],
      ],
      [0.7, 1.04, 1.13],
      weight,
    );
  }
  g.face(
    "herb",
    0xff9b26,
    [
      [u - 0.025, h + 0.018, v - 0.017],
      [u, h + 0.018, v + 0.028],
      [u + 0.025, h + 0.018, v - 0.017],
    ],
    1,
    weight,
  );
}

export function posy(g: Batch, r: Random, [x, y, z]: XYZ, size: number, lavender = false, shade?: number) {
  for (let i = 0; i < 8; i++) {
    const theta = i * 2.399;
    leaf(
      g,
      [x, y, z],
      theta,
      r.between(0.31, 0.66) * size,
      r.between(0.22, 0.78) * size,
      r.pick(greens),
      0.003,
    );
  }
  for (let j = 0; j < (lavender ? 7 : 6); j++) {
    const scale = r.between(0.13, 0.52) * size;
    flower(
      g,
      r,
      [x + Math.cos(j * 2.41) * scale, y, z + Math.sin(j * 2.41) * scale],
      r.between(0.58, 1.21) * size,
      lavender,
      shade,
    );
  }
}

function branch(
  g: Batch,
  start: XYZ,
  end: XYZ,
  width: number,
  twist: number,
  color: number,
  weight: number,
  spruce = false,
) {
  const [x, y, z] = start,
    [u, v, w] = end;
  const tangent = Math.atan2(w - z, u - x);
  const dy = Math.sin(twist) * width,
    dw = Math.cos(twist) * width;
  const dx = -Math.sin(tangent) * dw,
    dz = Math.cos(tangent) * dw;
  g.face(
    spruce ? "needle" : "spray",
    color,
    [
      [x - dx, y - dy, z - dz],
      [x + dx, y + dy, z + dz],
      [u + dx, v + dy, w + dz],
      [u - dx, v - dy, w - dz],
    ],
    [0.5, 0.68, 1.18, 1.22],
    [weight, weight, weight + 0.054, weight + 0.054],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
}

export function ivy(g: Batch, r: Random, [x, y, z]: XYZ, length: number, climbing = false) {
  let previous: XYZ = [x, y, z];
  const direction = climbing ? 1 : -1;
  const steps = Math.ceil(length / 0.137);
  for (let i = 0; i < steps; i++) {
    const v = i / steps;
    const u = x + 0.068 * Math.sin(v * 8),
      w = z + 0.06 * Math.sin(i * 0.768);
    const h = y + direction * v * length;
    const knot: XYZ = [u, h, w];
    if (i && (i % 3 === 0 || i === steps - 1)) {
      const [a, b, c] = previous;
      g.face("leaf", 0x574b2c, [
        [a - 0.009, b, c - 0.005],
        [a + 0.009, b, c + 0.005],
        [u + 0.009, h, w + 0.005],
        [u - 0.009, h, w - 0.005],
      ]);
      previous = knot;
    }
    const angle = i * 2.399,
      span = r.between(0.113, 0.247) * (1 - v * 0.41);
    branch(
      g,
      knot,
      [u + span * Math.cos(angle), h - 0.273, w + span * Math.sin(angle)],
      span * 0.78,
      r.between(-0.455, 0.219),
      r.pick(evergreen),
      v * 0.016,
    );
    leaf(g, knot, i * 2.4, span * 0.527, -0.093, r.pick(greens), v * 0.02);
  }
}

function crown(g: Batch, r: Random, [x, y, z]: XYZ, radius: number, colors: number[], needles: boolean) {
  // A dark heart, several inclined boughs and a broken fringe.
  const lift = needles ? 0.456 : 0.884;
  const half = radius * 0.505;
  g.pebble(
    "leaf",
    r.pick(evergreen),
    [x, y + radius * 0.067, z],
    [half, half * lift, half],
    [r.next(), 0, r.next()],
    0.026,
  );
  const count = needles ? 27 : 25;
  for (let j = 0; j < count; j++) {
    const angle = j * 2.399,
      v = r.between(-0.53, 0.94);
    const width = Math.sqrt(1 - v * v) * radius * r.between(0.829, 1.236);
    const dx = width * Math.cos(angle),
      dz = width * Math.sin(angle);
    const h = radius * v * lift;
    const twig: XYZ = [x + dx * 0.31, y + 0.142 * radius + h * 0.33, z + dz * 0.31];
    branch(
      g,
      twig,
      [x + dx, y + h + radius * (needles ? -0.274 : 0.185), z + dz],
      radius * r.between(0.31, 0.525),
      r.between(-1.279, 1.268),
      r.pick(colors),
      0.012,
      needles,
    );
  }
}

export function shrub(g: Batch, r: Random, x: number, z: number, radius: number) {
  crown(g, r, [x, radius * 0.29, z], radius, greens, false);
  g.contact([x, 0.004, z], radius * 1.33, radius * 1.09);
}

export function tree(g: Batch, r: Random, x: number, z: number, size: number, spruce = true) {
  g.local(
    [x, -0.066, z],
    [0, r.next() * TAU, 0],
    () => {
      const trunk: XYZ[] = [
        [0, 0, 0],
        [0.047, 0.45, 0.069],
        [0.017, 1.2, -0.043],
        [0.076, 1.84, 0.011],
      ];
      g.cylinder("bark", 0x684431, [0, 0.193, 0], 0.191, 0.435, 7, 0.084);
      g.tube("bark", 0x634433, trunk, 0.098, 7, 6);
      if (spruce) {
        for (let i = 0; i < 7; i++) {
          const h = 0.766 + i * 0.293;
          crown(g, r, [0.055 + 0.036 * Math.sin(i * 1.307), h, -0.019], 0.731 - i * 0.087, evergreen, true);
        }
        crown(g, r, [0.039, 2.704, -0.012], 0.127, evergreen, false);
      } else {
        for (let i = 0; i < 8; i++) {
          const angle = i * 2.399;
          const span = r.between(0.52, 0.86);
          const dx = Math.cos(angle) * span,
            dz = Math.sin(angle) * span,
            h = 1.39 + i * 0.112;
          g.tube(
            "bark",
            0x79533a,
            [
              [0.033, h * 0.42, 0],
              [dx * 0.27, h * 0.59, dz * 0.18],
              [dx * 0.77, h * 0.809, dz * 0.71],
              [dx, h, dz],
            ],
            0.05,
            5,
          );
          crown(g, r, [dx, h, dz], r.between(0.412, 0.715), orchard, false);
        }
        crown(g, r, [0.053, 2.43, 0], 0.57, orchard, false);
      }
      g.contact([0, 0.066, 0], 0.978, 0.722);
    },
    [size, size, size],
  );
}

export function garden(id: number, island: Island, rim: XZ[], main: Batch, close: Batch, r: Random) {
  const [cx, cz] = island.center;
  for (const [x, z] of rim) {
    if (!vergeOpen(id, x, z)) continue;
    const angle = Math.atan2(z - cz, x - cx);
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const length = r.between(0.62, 1.87);
    if (r.next() > 0.59) {
      const roots: XYZ[] = [
        [x - dx * 0.21, -0.038, z - dz * 0.21],
        [x + 0.095 * dx, -0.139, z + 0.113 * dz],
        [x + dx * 0.159, -0.535, z + dz * 0.161],
        [x + dx * 0.089 + r.between(-0.173, 0.192), -length, z + dz * 0.081 + r.between(-0.197, 0.166)],
      ];
      main.tube("bark", 0x674329, roots, 0.021, 6, 4);
      ivy(main, r, [x + dx * 0.105, -0.043, z + dz * 0.124], length * 0.754);
      ivy(close, r, [x + dx * 0.117, -0.082, z + dz * 0.117], length * 0.913);
    }
    if (r.next() > 0.52) {
      crown(main, r, [x - dx * 0.132, 0.003, z - dz * 0.113], r.between(0.13, 0.33), greens, false);
    }
    for (let j = 0; j < 7; j++) {
      const u = x + r.between(-0.71, 0.71),
        v = z + r.between(-0.69, 0.69);
      if (!inside(rim, u, v) || !vergeOpen(id, u, v) || road(island, u, v) < -0.148) continue;
      grass(close, r, u, v, r.between(0.089, 0.25));
      if (r.next() > (id === 1 ? 0.71 : 0.87)) {
        posy(close, r, [u, -0.038, v], r.between(0.163, 0.328), id === 1 && r.next() > 0.52);
      }
    }
  }
  // Tiny blades grow between, and never in the middle of, the worn paths.
  for (let i = 0; i < 64; i++) {
    const x = cx + r.between(-3, 3),
      z = cz + r.between(-3.08, 3.08);
    if (inside(rim, x, z) && road(island, x, z) > -0.069 && vergeOpen(id, x, z)) {
      grass(close, r, x, z, r.between(0.031, 0.118));
    }
  }
}

/** Ferns and windflowers shelter between the stepping stones. Kept beneath
 * knee height, they leave both the path and the three stamp faces visible. */
export function meadow(g: Batch, r: Random) {
  for (const [x, z] of beds) {
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399;
      const u = x + Math.sin(a) * r.between(0.028, 0.449);
      const v = z + Math.cos(a) * r.between(0.021, 0.334);
      grass(g, r, u, v, r.between(0.092, 0.216));
      if (i % 4) continue;
      flower(g, r, [u, -0.027, v], r.between(0.184, 0.324), i % 8 === 0, i % 3 ? 0xffe5a1 : 0xffba3f);
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.399;
      branch(
        g,
        [x, 0.018, z],
        [x + 0.289 * Math.sin(a), r.between(0.073, 0.218), z + 0.215 * Math.cos(a)],
        0.109,
        r.between(-0.554, 0.641),
        r.pick(greens),
        0.017,
        true,
      );
    }
    g.contact([x, 0.005, z], 0.557, 0.43, 0.747);
  }
  for (const [x, z] of [
    [8.616, -3.048],
    [9.293, -3.116],
    [13.347, -3.148],
    [13.343, 3.024],
    [10.19, 3.17],
    [7.713, 1.633],
  ] as const) {
    for (let i = 0; i < 4; i++) {
      const u = x + r.between(-0.258, 0.247),
        v = z + r.between(-0.137, 0.151);
      posy(g, r, [u, -0.021, v], r.between(0.185, 0.382), i % 2 === 1, i % 2 ? 0x64437f : 0xf7ecd9);
    }
  }
}

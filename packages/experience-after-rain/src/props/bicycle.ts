import { lane } from "../world";
import { TAU, type Parts, type XYZ } from "./parts";

const silver = 0x9f9f98;
const enamel = 0xad5541;
const tyre = 0x201e1f;
const leather = 0x402b23;
const zinc = 0x625c50;

function wheel(parts: Parts, side: number) {
  const x = side * 0.536;
  const axle: XYZ = [x, 0.339, 0];
  parts.ring(tyre, axle, 0.318, 0.022, "matte");
  parts.ring(silver, axle, 0.296, 0.012, "steel");
  parts.rod(zinc, [x, 0.339, -0.064], [x, 0.339, 0.064], 0.024, "steel", 10);
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24;
    const b: XYZ = [x + Math.cos(a) * 0.296, 0.339 + Math.sin(a) * 0.296, 0];
    parts.rod(silver, [x, 0.339, i % 2 ? -0.026 : 0.026], b, 0.0024, "steel", 3);
  }
  const arch: XYZ[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (i / 12 + (side < 0 ? 0.077 : -0.058));
    arch.push([x + 0.357 * Math.cos(a), 0.339 + 0.357 * Math.sin(a), 0]);
  }
  parts.tube(silver, arch, 0.019, "steel", 22, 7);
  for (const d of [-1, 1]) {
    const tip = side > 0 ? 0.873 : -0.86;
    parts.rod(zinc, [x, 0.339, 0.04 * d], [tip, 0.45, 0.012 * d], 0.005, "steel");
    if (side === 1) {
      parts.rod(enamel, [0.084, 0.304, 0.037 * d], [x, 0.339, 0.04 * d], 0.013, "paint");
      parts.rod(enamel, [0.195, 0.673, 0], [x, 0.339, 0.04 * d], 0.012, "paint");
      parts.rod(zinc, [x, 0.339, 0.044 * d], [0.745, 0.736, 0.067 * d], 0.008, "steel");
    } else {
      parts.tube(
        enamel,
        [
          [-0.384, 0.745, 0],
          [-0.413, 0.68, 0.037 * d],
          [-0.483, 0.448, 0.047 * d],
          [x, 0.339, 0.04 * d],
        ],
        0.014,
        "paint"
      );
    }
  }
}

function basket(parts: Parts) {
  const point = (u: number, v: number, t: number): XYZ => [
    -0.618 + u * (0.114 + 0.029 * t),
    0.741 + 0.257 * t,
    v * (0.13 + 0.047 * t),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const radius = i === 4 ? 0.007 : 0.0036;
      parts.rod(zinc, point(-1, s, t), point(1, s, t), radius, "steel", 4);
      parts.rod(zinc, point(s, -1, t), point(s, 1, t), radius, "steel", 4);
    }
    for (let i = 0; i < 9; i++) {
      const edge = i / 4.5 - 1;
      parts.rod(zinc, point(edge, s, 0), point(edge, s, 1), 0.0036, "steel", 4);
      parts.rod(zinc, point(s, -edge, 0), point(s, -edge, 1), 0.0036, "steel", 4);
    }
    parts.rod(silver, [-0.539, 0.34, 0.052 * s], [-0.632, 0.741, 0.076 * s], 0.007, "steel");
    parts.rod(zinc, [-0.475, 0.942, 0.046 * s], [-0.317, 0.937, 0], 0.007, "steel");
  }
  parts.box(zinc, [-0.621, 0.741, 0], [0.234, 0.014, 0.265], "steel");
  parts.oval(zinc, [-0.792, 0.809, 0], [0.056, 0.046, 0.046], "steel");
  parts.oval(0xb3ad96, [-0.841, 0.812, 0], [0.014, 0.034, 0.034], "glass");
}

/** A parked step-through city bike, leaning against the garden wall. */
export function bicycle(parts: Parts) {
  const z = -5.385;
  const yaw = Math.PI / 2 + Math.atan(lane(z + 0.5) - lane(z - 0.5));
  parts.at(lane(z) - 2.04, -0.001, z, yaw, -0.096);
  wheel(parts, -1);
  wheel(parts, 1);
  basket(parts);

  // Step-through frame and pedals.
  parts.tube(
    enamel,
    [
      [-0.38, 0.734, 0],
      [-0.281, 0.492, 0],
      [-0.136, 0.357, 0],
      [0.084, 0.304, 0],
    ],
    0.028,
    "lacquer",
    14,
    8
  );
  parts.tube(
    enamel,
    [
      [-0.341, 0.858, 0],
      [-0.251, 0.6, 0],
      [-0.093, 0.47, 0],
      [0.131, 0.448, 0],
    ],
    0.016,
    "lacquer",
    12,
    7
  );
  parts.rod(enamel, [0.084, 0.304, 0], [0.218, 0.754, 0], 0.024, "lacquer", 8);
  parts.rod(silver, [0.215, 0.744, 0], [0.245, 0.866, 0], 0.016, "steel", 8);
  parts.oval(leather, [0.254, 0.867, 0], [0.126, 0.049, 0.096], "matte");
  parts.oval(leather, [0.171, 0.859, 0], [0.079, 0.03, 0.05], "matte");
  parts.rod(0x9a8e7d, [0.084, 0.304, -0.072], [0.084, 0.304, 0.075], 0.091, "steel", 18);
  parts.box(0x9c9486, [0.308, 0.337, 0.049], [0.491, 0.102, 0.025], "steel");
  parts.rod(zinc, [0.565, 0.347, 0.035], [0.084, 0.219, 0.035], 0.006, "steel");

  // Swept bars with brake cables and grips.
  parts.rod(enamel, [-0.39, 0.715, 0], [-0.331, 0.893, 0], 0.025, "lacquer", 8);
  parts.rod(silver, [-0.34, 0.87, 0], [-0.285, 1.059, 0], 0.016, "steel", 8);
  for (const d of [-1, 1]) {
    parts.tube(
      silver,
      [
        [-0.287, 1.055, 0],
        [-0.297, 1.083, 0.123 * d],
        [-0.229, 1.127, 0.221 * d],
        [-0.09, 1.126, 0.255 * d],
      ],
      0.015,
      "steel",
      9,
      7
    );
    parts.rod(zinc, [-0.219, 1.12, 0.217 * d], [-0.136, 1.085, 0.174 * d], 0.006, "steel");
    parts.rod(leather, [-0.199, 1.127, 0.231 * d], [-0.079, 1.126, 0.259 * d], 0.019);
    parts.tube(
      tyre,
      [
        [-0.216, 1.109, 0.226 * d],
        [-0.402, 0.869, 0.158 * d],
        [-0.438, 0.761, 0.029 * d],
        [-0.389, 0.737, 0],
      ],
      0.0035
    );
    parts.rod(silver, [0.084, 0.304, 0.081 * d], [0.084 + 0.095 * d, 0.304 - 0.128 * d, 0.092 * d], 0.012, "steel");
    parts.box(tyre, [0.084 + 0.095 * d, 0.304 - 0.128 * d, 0.126 * d], [0.068, 0.026, 0.094]);
    parts.rod(zinc, [0.221, 0.734, 0], [0.367, 0.736, 0.067 * d], 0.008, "steel");
    parts.rod(zinc, [0.367, 0.736, 0.067 * d], [0.781, 0.736, 0.067 * d], 0.008, "steel");
  }
  parts.oval(silver, [-0.207, 1.155, 0.196], [0.034, 0.026, 0.034], "steel");
  parts.box(0x9e321e, [0.89, 0.464, 0], [0.041, 0.069, 0.048], "lacquer");
  for (let i = 0; i < 5; i++) {
    const x = 0.365 + i * 0.104;
    parts.rod(zinc, [x, 0.736, -0.067], [x, 0.736, 0.067], 0.006, "steel");
  }
}

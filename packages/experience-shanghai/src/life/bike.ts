import * as T from "three";
import type { Point } from "../world";
import { Model, tau, type Surfaces } from "./model.ts";

const chrome = 0xd0d0c7,
  steel = 0x90887b,
  tyre = 0x221f1c,
  saddle = 0x422e23;
export const radius = 0.355;
export const grip = (side: number): Point => [0.208, 1.069, side * 0.227];

function rims() {
  const p = new Model();
  p.ring([0, 0, 0], 0.334, 0.021, tyre, "z", 52);
  p.ring([0, 0, 0], 0.313, 0.0115, chrome, "z", 52);
  p.rod([0, 0, -0.064], [0, 0, 0.064], 0.014, steel);
  for (const s of [-1, 1]) {
    p.rod([0, 0, 0.023 * s], [0, 0, 0.031 * s], 0.032, steel);
    p.rod([0, 0, 0.062 * s], [0, 0, 0.074 * s], 0.011, chrome, 0.011, 6);
    p.ring([0, 0, 0.018 * s], 0.324, 0.002, 0x807057, "z", 48);
  }
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36,
      b = a + (i % 4 < 2 ? 0.92 : -0.92);
    p.rod(
      [0.026 * Math.cos(b), 0.026 * Math.sin(b), i % 2 ? 0.027 : -0.027],
      [0.313 * Math.cos(a), 0.313 * Math.sin(a), 0],
      0.00155,
      chrome,
    );
  }
  p.rod([0, 0.31, 0], [0, 0.273, 0], 0.004, 0x3a342f);
  p.box([0.234, 0.018, 0], [0.018, 0.055, 0.014], 0xe9c980);
  return p;
}

function basket(m: Model) {
  const at = (u: number, v: number, h: number): Point => [
    0.555 + u * (0.117 + 0.029 * h),
    0.744 + 0.228 * h,
    v * (0.141 + 0.036 * h),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const r = i === 6 ? 0.005 : 0.0025,
        h = i / 6;
      m.rod(at(s, -1, h), at(s, 1, h), r, 0x6d6b61);
      m.rod(at(-1, s, h), at(1, s, h), r, 0x6d6b61);
    }
    for (let i = -6; i < 6; i++) {
      m.rod(at(s, i / 6, 0), at(s, i / 6, 1), 0.0023, steel);
      m.rod(at(i / 6, s, 0), at(i / 6, s, 1), 0.0023, steel);
    }
    m.rod([0.55, radius, s * 0.055], [0.563, 0.74, s * 0.07], 0.006, steel);
    m.rod([0.389, 0.915, 0], at(-1, s * 0.5, 0.72), 0.006, steel);
  }
  m.box([0.555, 0.744, 0], [0.237, 0.008, 0.285], 0x574e42);
}

export function roadster(s: Surfaces, basketOn = false, paint = 0x1e2221) {
  const group = new T.Group(),
    frame = new Model(),
    trim = new Model(),
    stand = new Model();
  const wheel = rims().mesh(s.metal, group, [0.55, radius, 0]);
  const rear = wheel.clone();
  rear.position.x = -0.55;
  group.add(rear);
  const crank: Point = [-0.079, 0.301, 0],
    lug: Point = [-0.216, 0.802, 0],
    headset: Point = [0.382, 0.802, 0],
    fork: Point = [0.419, 0.695, 0];
  frame.rod(crank, lug, 0.018, paint);
  frame.rod(lug, headset, 0.016, paint);
  frame.rod(crank, fork, 0.018, paint);
  frame.rod([0.376, 0.835, 0], fork, 0.022, paint);
  trim.rod([0.374, 0.841, 0], [0.42, 0.692, 0], 0.018, chrome);
  trim.rod(lug, [-0.249, 0.926, 0], 0.014, chrome);
  trim.rod([0.376, 0.835, 0], [0.331, 1.007, 0], 0.012, chrome);
  trim.rod([0.331, 1.007, 0], [0.382, 1.013, 0], 0.016, chrome);
  for (const a of [0.364, 0.376, 0.635])
    frame.rod([a - 0.525, 0.812, 0.013], [a - 0.512, 0.812, 0.013], 0.003, 0xac8e55);
  frame.ball([-0.251, 0.943, 0], [0.121, 0.028, 0.085], saddle, 14);
  frame.ball([-0.164, 0.934, 0], [0.06, 0.023, 0.042], saddle);
  frame.box([-0.92, 0.447, 0], [0.017, 0.064, 0.048], 0xb03a21);
  for (const d of [-1, 1]) {
    const arc: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = d === 1 ? 0.38 + i * 0.081 : 0.22 + i * 0.11;
      arc.push([d * 0.55 + 0.375 * Math.cos(a), radius + 0.375 * Math.sin(a), 0]);
    }
    frame.curve(arc, 0.022, paint, 30, 7);
    trim.curve(
      arc.map(([x, y]) => [x, y, d * 0.022]),
      0.003,
      steel,
      30,
    );
    trim.rod([0.55, radius, d * 0.054], [0.281, 0.601, d * 0.029], 0.004, chrome);
    trim.rod([-0.55, radius, d * 0.054], [-0.903, 0.462, d * 0.027], 0.004, chrome);
    frame.curve(
      [
        [0.419, 0.694, 0],
        [0.433, 0.662, d * 0.037],
        [0.513, 0.396, d * 0.046],
        [0.55, radius, d * 0.052],
      ],
      0.012,
      paint,
    );
    trim.rod([0.419, 0.697, 0], [0.436, 0.648, d * 0.038], 0.015, chrome);
    frame.rod([-0.55, radius, d * 0.05], lug, 0.012, paint);
    frame.rod([-0.55, radius, d * 0.05], [crank[0], crank[1], d * 0.029], 0.013, paint);
    for (let i = 0; i < 4; i++) trim.ring([-0.317, 0.88 + 0.01 * i, d * 0.055], 0.019, 0.0034, steel, "y", 9);
    trim.rod([-0.317, 0.881, d * 0.055], [-0.247, 0.905, 0], 0.005, steel);
    trim.rod([-0.327, 0.935, d * 0.054], [-0.318, 0.938, d * 0.062], 0.005, chrome);
    frame.rod([-0.55, radius, d * 0.064], [-0.659, 0.766, d * 0.078], 0.009, paint);
    frame.rod([-0.55, radius, d * 0.064], [-0.442, 0.766, d * 0.078], 0.009, paint);
    frame.curve(
      [
        [-0.221, 0.799, 0],
        [-0.356, 0.767, d * 0.078],
        [-0.65, 0.766, d * 0.078],
        [-0.802, 0.768, d * 0.078],
      ],
      0.008,
      paint,
    );
    trim.curve(
      [
        [0.376, 1.013, 0],
        [0.368, 1.024, d * 0.132],
        [0.294, 1.07, d * 0.211],
        [0.149, 1.069, d * 0.243],
      ],
      0.012,
      chrome,
      14,
      7,
    );
    frame.rod([0.266, 1.069, d * 0.215], [0.143, 1.069, d * 0.242], 0.017, tyre);
    for (let i = 0; i < 10; i++)
      frame.rod(
        [0.261 - i * 0.012, 1.069, d * (0.215 + i * 0.0027)],
        [0.259 - i * 0.012, 1.069, d * (0.215 + i * 0.0027)],
        0.0176,
        0x554a40,
      );
    trim.curve(
      [
        [0.447, 0.656, d * 0.045],
        [0.404, 0.746, d * 0.051],
        [0.368, 0.942, d * 0.084],
        [0.359, 0.977, d * 0.181],
        [0.169, 1.027, d * 0.208],
      ],
      0.005,
      chrome,
    );
    trim.rod([0.304, 1.051, d * 0.204], [0.303, 1, d * 0.193], 0.006, steel);

    const x = crank[0] + 0.09 * d,
      y = crank[1] - 0.14 * d;
    trim.rod([crank[0], crank[1], d * 0.079], [x, y, d * 0.089], 0.011, chrome);
    trim.rod([x, y, d * 0.088], [x, y, d * 0.174], 0.01, steel);
    frame.box([x, y, d * 0.139], [0.069, 0.023, 0.094], 0x362c25);
    trim.box([x, y, d * 0.189], [0.066, 0.019, 0.008], chrome);
    frame.box([x, y, d * 0.195], [0.041, 0.014, 0.006], 0xc38a35);
  }
  for (let i = 0; i < 7; i++)
    frame.rod([-0.798 + 0.068 * i, 0.768, -0.079], [-0.798 + 0.068 * i, 0.768, 0.079], 0.006, paint);
  trim.rod([-0.079, 0.301, -0.078], [-0.079, 0.301, 0.083], 0.027, chrome);
  trim.ring([-0.079, 0.301, 0.056], 0.096, 0.008, steel);
  trim.rod([-0.55, 0.301, 0.056], [-0.079, 0.201, 0.056], 0.005, 0x403830);
  for (let i = 0; i < 5; i++)
    trim.rod(
      [-0.079, 0.301, 0.056],
      [-0.079 + 0.094 * Math.cos((i * tau) / 5), 0.301 + 0.094 * Math.sin((i * tau) / 5), 0.056],
      0.008,
      steel,
    );
  frame.box([-0.319, 0.384, 0.054], [0.527, 0.067, 0.039], paint, 0, -0.016);
  frame.ball([-0.093, 0.37, 0.054], [0.115, 0.052, 0.021], paint);
  trim.rod([-0.446, 0.388, 0.074], [-0.144, 0.382, 0.074], 0.002, 0xab8753);
  trim.rod([0.314, 1.057, -0.181], [0.314, 1.094, -0.181], 0.012, steel);
  trim.ball([0.314, 1.093, -0.181], [0.032, 0.021, 0.032], chrome, 14);
  const bell = new Model();
  bell.rod([0, 0, 0], [-0.051, 0, 0.02], 0.004, steel);
  bell.ball([-0.055, 0, 0.022], [0.011, 0.007, 0.009], 0x5d4631);
  const lever = bell.mesh(s.metal, group, [0.314, 1.085, -0.181]);
  lever.name = "Bell striker";
  const brake = new Model();
  brake.curve(
    [
      [-0.51, 0.655, 0.06],
      [-0.519, 0.734, 0.06],
      [-0.519, 0.748, 0],
      [-0.519, 0.734, -0.06],
      [-0.51, 0.654, -0.06],
    ],
    0.009,
    steel,
  );
  brake.box([-0.508, 0.65, -0.05], [0.061, 0.051, 0.059], paint);
  brake.mesh(s.lacquer, group);
  for (const x of [-0.55, 0.55]) {
    const contact = s.contact(group, [x, 0.005, 0], 0.54, 0.18);
    contact.name = "Tire";
  }
  stand.rod([0, 0, 0], [0, -0.3, -0.145], 0.008, steel);
  stand.rod([-0.035, -0.296, -0.14], [0.021, -0.296, -0.14], 0.009, tyre);
  if (basketOn) basket(trim);
  frame.mesh(s.lacquer, group);
  trim.mesh(s.metal, group);
  const prop = stand.mesh(s.metal, group, [-0.22, 0.318, -0.054]);
  return { group, wheel, rear, prop };
}

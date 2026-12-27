import * as T from "three";
import { Model, tau, type Finishes, type Point } from "./model.ts";

const chrome = 0xd0d0c7,
  steel = 0x90887b,
  tyre = 0x221f1c,
  saddle = 0x422e23;
export const radius = 0.355;
export const axle: Point = [-0.079, 0.301, 0];
export const throwLength = 0.165;
const paint = 0x11614c,
  gold = 0xe9bf77;
function rims() {
  const p = new Model();
  p.ring([0, 0, 0], 0.334, 0.021, tyre, "z", 52);
  p.ring([0, 0, 0], 0.313, 0.0115, chrome, "z", 52);
  p.rod([0, 0, -0.064], [0, 0, 0.064], 0.014, steel);
  for (const s of [-1, 1]) {
    p.rod([0, 0, 0.023 * s], [0, 0, 0.031 * s], 0.032, steel);
    p.rod([0, 0, 0.062 * s], [0, 0, 0.074 * s], 0.011, chrome, 0.011, 6);
    p.ring([0, 0, 0.018 * s], 0.324, 0.0036, 0xb7925f, "z", 48);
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
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72;
    p.box([0.354 * Math.cos(a), 0.354 * Math.sin(a), 0], [0.003, 0.013, 0.021], 0x292625, 0, a, 0.35);
  }
  return p;
}

function basket(m: Model) {
  const at = (u: number, v: number, h: number): Point => [
    0.619 + u * (0.117 + 0.029 * h),
    0.744 + 0.228 * h,
    v * (0.141 + 0.036 * h),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const r = i === 6 ? 0.005 : 0.0016,
        h = i / 6;
      m.rod(at(s, -1, h), at(s, 1, h), r, 0x6d6b61);
      m.rod(at(-1, s, h), at(1, s, h), r, 0x6d6b61);
    }
    for (let i = -6; i < 6; i++) {
      m.rod(at(s, i / 6, 0), at(s, i / 6, 1), 0.0015, steel);
      m.rod(at(i / 6, s, 0), at(i / 6, s, 1), 0.0015, steel);
    }
    m.rod([0.55, radius, s * 0.055], [0.619, 0.74, s * 0.07], 0.006, steel);
    m.rod([0.389, 0.915, 0], at(-1, s * 0.5, 0.72), 0.006, steel);
  }
  m.box([0.619, 0.744, 0], [0.237, 0.008, 0.285], 0x574e42);
}

// The front axle, mudguard, basket, bell and rider grips turn together.
// Author in side elevation, then take the steering column as the joint origin.
export function chassis(parent: T.Group, s: Finishes) {
  const frame = new Model(),
    trim = new Model(),
    front = new Model(),
    bars = new Model();
  const steering = new T.Group(),
    fork = new T.Group();
  steering.position.set(0.382, 0, 0);
  fork.position.x = -0.382;
  parent.add(steering);
  steering.add(fork);
  const wheel = rims().mesh(s.steel, fork, [0.55, radius, 0]);
  const rear = wheel.clone();
  wheel.name = "Front wheel";
  rear.name = "Rear wheel";
  rear.position.x = -0.55;
  parent.add(rear);
  const lug: Point = [-0.216, 0.802, 0];
  frame.rod(axle, lug, 0.018, paint);
  frame.rod(lug, [0.382, 0.802, 0], 0.016, paint);
  frame.rod(axle, [0.419, 0.695, 0], 0.018, paint);
  frame.rod([0.376, 0.835, 0], [0.419, 0.695, 0], 0.022, paint);
  trim.rod([0.374, 0.841, 0], [0.42, 0.692, 0], 0.018, chrome);
  trim.rod(lug, [-0.249, 0.926, 0], 0.014, chrome);
  bars.rod([0.376, 0.835, 0], [0.318, 1.072, 0], 0.013, chrome);
  bars.rod([0.318, 1.072, 0], [0.428, 1.087, 0], 0.017, chrome);
  bars.rod([0.429, 1.087, -0.019], [0.429, 1.087, 0.019], 0.022, steel, 0.022, 16);
  bars.rod([0.318, 1.08, 0], [0.318, 1.093, 0], 0.01, chrome, 0.01, 6);
  bars.rod([0.318, 1.092, 0], [0.318, 1.094, 0], 0.005, 0x474039, 0.005, 6);
  for (const a of [-0.165, -0.14, 0.304, 0.312, 0.339]) {
    trim.rod([a, 0.802, 0], [a + 0.005, 0.802, 0], 0.0167, gold, 0.0167, 12);
  }
  frame.ball([-0.251, 0.943, 0], [0.121, 0.028, 0.085], 0x7f4529, 22);
  frame.ball([-0.164, 0.934, 0], [0.06, 0.023, 0.042], saddle);
  frame.box([-0.92, 0.447, 0], [0.017, 0.064, 0.048], 0xb03a21);
  const brakes: T.Mesh[] = [];
  for (const d of [-1, 1]) {
    const arc: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = d === 1 ? 0.82 + i * 0.061 : 0.22 + i * 0.11;
      arc.push([d * 0.55 + 0.375 * Math.cos(a), radius + 0.375 * Math.sin(a), 0]);
    }
    const fender = d > 0 ? front : frame;
    fender.curve(arc, 0.017, paint, 30, 8);
    for (const side of [-1, 1]) {
      fender.curve(
        arc.map(([x, y]) => [x, y, side * 0.016]),
        0.006,
        paint,
        30,
      );
    }
    bars.rod([0.55, radius, d * 0.054], [0.281, 0.601, d * 0.029], 0.004, chrome);
    trim.rod([-0.55, radius, d * 0.054], [-0.903, 0.462, d * 0.027], 0.004, chrome);
    front.curve(
      [
        [0.419, 0.694, 0],
        [0.433, 0.662, d * 0.037],
        [0.513, 0.396, d * 0.046],
        [0.55, radius, d * 0.052],
      ],
      0.012,
      paint,
    );
    bars.rod([0.419, 0.697, 0], [0.436, 0.648, d * 0.038], 0.015, chrome);
    frame.rod([-0.55, radius, d * 0.05], lug, 0.012, paint);
    frame.rod([-0.55, radius, d * 0.05], [axle[0], axle[1], d * 0.029], 0.013, paint);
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
    bars.curve(
      [
        [0.429, 1.087, 0],
        [0.435, 1.096, 0.096 * d],
        [0.41, 1.135, 0.154 * d],
        [0.381, 1.15, 0.193 * d],
        [0.342, 1.15, 0.31 * d],
      ],
      0.012,
      chrome,
      21,
      12,
    );
    function grip(r: number, to: number, from: number, color: number) {
      const point = (z: number): Point => [0.381 - (z - 0.193) / 3, 1.15, z * d];
      bars.rod(point(from), point(to), r, color, r, 15);
    }
    grip(0.018, 0.316, 0.194, 0x392720);
    grip(0.0185, 0.322, 0.315, gold);
    grip(0.017, 0.324, 0.322, 0x3b2a1b);
    grip(0.0185, 0.195, 0.187, chrome);
    for (let i = 0; i < 26; i++) grip(0.0186, 0.199 + i * 0.0045, 0.196 + i * 0.0045, 0x754632);
    bars.rod([0.386, 1.143, d * 0.179], [0.439, 1.135, d * 0.18], 0.013, steel);
    bars.rod([0.428, 1.119, d * 0.18], [0.428, 1.152, d * 0.18], 0.007, chrome, 0.007, 6);
    const lever = new Model();
    lever.curve(
      [
        [0, 0, 0],
        [0.014, -0.006, 0.025 * d],
        [-0.014, -0.015, 0.108 * d],
      ],
      0.0068,
      chrome,
      12,
      8,
    );
    lever.ball([-0.014, -0.015, 0.108 * d], [0.008, 0.008, 0.009], chrome);
    brakes.push(lever.mesh(s.alloy, fork, [0.43, 1.135, 0.18 * d]));
    bars.curve(
      [
        [0.43, 1.136, 0.18 * d],
        [0.557, 1.104, 0.135 * d],
        [0.579, 1.059, 0.053 * d],
        [0.446, 0.978, -0.037 * d],
        [0.426, 0.693, -0.049 * d],
      ],
      0.0032,
      0x303231,
      27,
      6,
    );
    bars.rod([0.427, 0.695, 0.047 * d], [0.47, 0.656, 0.031 * d], 0.008, steel);
    trim.rod([-0.23, 0.783, 0.032 * d], [-0.277, 0.565, 0.032 * d], 0.003, steel);
    trim.rod([-0.277, 0.565, 0.032 * d], [-0.306, 0.565, 0.032 * d], 0.007, steel);
  }
  for (let i = 0; i < 7; i++)
    frame.rod([-0.798 + 0.068 * i, 0.768, -0.079], [-0.798 + 0.068 * i, 0.768, 0.079], 0.006, paint);
  basket(bars);
  // Folded indigo cotton draped over the basket lip.
  const kerchief = new Model();
  for (let i = 0; i < 19; i++) {
    const z = 0.038 + i * 0.006;
    kerchief.curve(
      [
        [0, 0, z],
        [-0.008, -0.019, z],
        [-0.007, -0.046, z],
        [-0.018 + 0.008 * Math.cos(i * 0.81), -0.098 + 0.01 * Math.sin(i * 0.4), z],
      ],
      0.004,
      i % 7 === 0 || i === 3 || i === 17 ? 0xe5dfcf : 0x2b538d,
      9,
    );
  }
  front.ball([0.552, 0.827, 0.06], [0.086, 0.085, 0.074], 0x294d84);
  front.ball([0.596, 0.837, -0.048], [0.085, 0.081, 0.083], 0xbc7730);
  const cloth = kerchief.mesh(s.fabric, fork, [0.474, 0.98, 0]);
  // Brass-domed bell with a retaining nut, hammer, and lever.
  bars.rod([0.415, 1.114, -0.145], [0.415, 1.165, -0.145], 0.009, steel);
  bars.ball([0.415, 1.161, -0.145], [0.036, 0.008, 0.036], 0x433b34, 18);
  bars.ball([0.415, 1.173, -0.145], [0.034, 0.024, 0.034], gold, 24);
  bars.ring([0.415, 1.164, -0.145], 0.034, 0.002, chrome, "y");
  bars.rod([0.415, 1.192, -0.145], [0.415, 1.201, -0.145], 0.005, chrome, 0.005, 6);
  const bell = new Model();
  bell.rod([0, 0, 0], [-0.064, 0.002, 0.006], 0.0035, steel);
  bell.ball([-0.06, 0.005, 0.007], [0.011, 0.007, 0.01], tyre);
  const hammer = bell.mesh(s.alloy, fork, [0.415, 1.159, -0.145]);
  const leg = new Model();
  leg.rod([0, 0, 0], [-0.078, -0.284, -0.169], 0.008, steel);
  leg.rod([-0.109, -0.285, -0.169], [-0.06, -0.285, -0.169], 0.009, tyre);
  const stand = leg.mesh(s.steel, parent, [-0.22, 0.314, -0.057]);
  frame.mesh(s.lacquer, parent);
  trim.mesh(s.alloy, parent);
  front.mesh(s.lacquer, fork);
  bars.mesh(s.alloy, fork);
  return { wheel, rear, steering, fork, stand, brakes, cloth, hammer };
}

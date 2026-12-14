import * as T from "three";
import { sequence, type Anchor } from "./ground";
import type { Surface } from "./mesh";

const { cos, sin, PI } = Math;
const up = new T.Vector3(0, 1, 0);

/** Local colonies hug the relief even when a simpler mesh is loaded. */
export function patch(anchors: Anchor[], x: number, y: number, z: number, radius: number) {
  const center = new T.Vector3(x, y, z);
  return anchors
    .filter(({ point }) => point.distanceToSquared(center) < radius * radius)
    .sort((a, b) => a.point.distanceToSquared(center) - b.point.distanceToSquared(center));
}

// Each section lists height, radius and light retained in the crevice.
const shell = [
  [-0.24, 0.048, 0.23],
  [0.06, 1, 0.53],
  [0.61, 0.84, 0.78],
  [1, 0.59, 1],
  [0.98, 0.44, 1.09],
  [0.74, 0.37, 0.14],
  [0.73, 0.014, 0.23],
] as const;
const sponge = [
  [-0.37, 0.92, 0.33],
  [0.13, 1, 0.64],
  [0.43, 1.09, 0.85],
  [0.79, 1, 1],
  [0.95, 0.89, 1.1],
  [1, 0.67, 1.19],
  [0.96, 0.36, 0.92],
  [0.65, 0.32, 0.06],
  [0.61, 0.014, 0.02],
] as const;

function cone(
  surface: Surface,
  anchor: Anchor,
  radius: number,
  tubular: boolean,
  mobile: boolean,
  random: () => number,
) {
  const height = radius * (tubular ? 1.86 + random() * 2.36 : 0.58 + random() * 0.71);
  const axis = anchor.normal.clone();
  if (tubular) axis.lerp(up, 0.35).normalize();
  const orient = new T.Quaternion().setFromUnitVectors(up, axis);
  const origin = anchor.point.clone().addScaledVector(anchor.normal, -radius * 0.14);
  const color = new T.Color(tubular ? (random() > 0.45 ? 0xc58a34 : 0xb9612b) : 0xc2b497);
  const phase = random() * PI * 2,
    n = mobile ? 9 : tubular ? 15 : 12;
  const p = new T.Vector3();
  let first = true;
  for (const [v, w, shade] of tubular ? sponge : shell) {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n + phase;
      const rib = 0.5 + 0.5 * cos(5 * a);
      const swell = 0.061 * sin(3 * a + v) + 0.093 * cos(2 * a - phase);
      const r = radius * w * ((tubular ? 1 + swell : 0.82 + 0.23 * rib) + 0.082 * random());
      const irregularity = 0.12 * sin(a * 3 + phase) + 0.24 * random();
      const y = v * height + (v < 0 ? 0 : irregularity * radius);
      const lean = v * v * radius * (tubular ? 0.43 * sin(phase) : 0.18);
      p.set(cos(a) * r + lean, y, sin(a) * r * (tubular ? 1 : 1 - 0.21 * v));
      p.applyQuaternion(orient).add(origin);
      const striation = tubular ? 0.64 + 0.48 * random() : 0.49 + 0.64 * rib;
      surface.add(p, color, shade * striation);
    }
    if (!first) surface.join(n);
    first = false;
  }
}

function urchin(surface: Surface, anchor: Anchor, radius: number, mobile: boolean) {
  const orient = new T.Quaternion().setFromUnitVectors(up, anchor.normal);
  const color = new T.Color(0x432f40);
  const count = mobile ? 62 : 108;
  const random = sequence(8272);
  const axis = new T.Vector3(),
    center = new T.Vector3(),
    p = new T.Vector3();
  const edge = new T.Vector3(),
    side = new T.Vector3();
  // Sink the lower ring of the dark test into the crevice. The spine bases
  // start inside it so that no light leaks through the animal at a low angle.
  const sides = mobile ? 8 : 12;
  for (let j = 0; j <= 4; j++) {
    const angle = -0.43 + j * 0.493,
      r = 0.44 * radius * cos(angle);
    for (let i = 0; i < sides; i++) {
      const a = (2 * PI * i) / sides;
      p.set(cos(a) * r, 0.41 * radius * sin(angle), sin(a) * r);
      surface.add(p.applyQuaternion(orient).add(anchor.point), color, 0.36 + 0.14 * cos(a * 5));
    }
    if (j) surface.join(sides);
  }
  for (let i = 0; i < count; i++) {
    const h = i / count,
      a = i * 2.39996,
      w = Math.sqrt(1 - h * h);
    axis.set(cos(a) * w, h, sin(a) * w);
    edge.crossVectors(axis, up).normalize();
    side.crossVectors(edge, axis);
    center.copy(axis).multiplyScalar(radius * (0.067 + 0.12 * h));
    const first = surface.count;
    for (let j = 0; j < 3; j++) {
      const b = (j * PI * 2) / 3;
      p.copy(center)
        .addScaledVector(edge, radius * 0.082 * sin(b))
        .addScaledVector(side, radius * 0.082 * cos(b));
      surface.add(p.applyQuaternion(orient).add(anchor.point), color, 0.36);
    }
    p.copy(axis).multiplyScalar(radius * (0.64 + random() * 0.43));
    const tip = surface.add(
      p.applyQuaternion(orient).add(anchor.point),
      color,
      1.5 + random() * 0.89,
    );
    for (let j = 0; j < 3; j++) surface.triangle(first + j, first + ((j + 1) % 3), tip);
  }
}

export function addColonies(surface: Surface, mobile: boolean, anchors: Anchor[]) {
  const random = sequence(1967);
  for (const [x, y, z, radius, size, count, tubular] of [
    [-2.13, 1.96, 1.14, 0.28, 0.075, 15, false],
    [-2.29, 1.57, 0.99, 0.17, 0.039, 8, false],
    [-1.67, 1.76, 0.41, 0.23, 0.056, 11, true],
    [-2.46, 1.22, 1.11, 0.26, 0.073, 12, false],
    [-2.03, 2.26, 1.19, 0.2, 0.042, 8, true],
    [-2.19, 0.41, 2.47, 0.22, 0.068, 9, false],
    [1.05, 0.25, 2.68, 0.25, 0.057, 12, false],
    [3.27, 0.42, 0.86, 0.31, 0.082, 13, true],
    [2.83, 0.28, -0.16, 0.31, 0.067, 15, false],
    [4.28, 0.93, 0.28, 0.32, 0.087, 13, false],
    [1.91, 0.34, -2.27, 0.42, 0.083, 12, true],
    [-0.91, 2.72, 0.09, 0.22, 0.058, 10, false],
    [0.64, 2.92, -0.92, 0.21, 0.072, 7, true],
  ] as const) {
    const occupied: T.Vector3[] = [];
    for (const anchor of patch(anchors, x, y, z, radius)) {
      if (occupied.length >= count) break;
      if (occupied.some((p) => p.distanceTo(anchor.point) < size * 0.87)) continue;
      occupied.push(anchor.point);
      cone(surface, anchor, size * (0.31 + random() * 0.53), tubular, mobile, random);
    }
  }
  for (const [x, y, z, size] of [
    [-2.37, 1.66, 0.9, 0.134],
    [3.03, 0.28, 0.33, 0.172],
    [1.46, 0.28, 2.72, 0.12],
  ] as const) {
    const site = patch(anchors, x, y, z, 0.19)[0];
    if (site) urchin(surface, site, size, mobile);
  }
}

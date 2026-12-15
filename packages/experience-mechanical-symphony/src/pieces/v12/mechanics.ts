import { MathUtils } from "three";
import d from "./dimensions.json" with { type: "json" };

const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const modulo = (value: number, limit: number) => value - Math.floor(value / limit) * limit;

export const cylinders = d.firings.map((degrees, i) => {
  const bank = i < 6 ? "A" : "B";
  return {
    name: `${bank}${(i % 6) + 1}`,
    bank,
    firing: degrees * DEG,
    tilt: (bank === "A" ? -1 : 1) * d.halfBank * DEG,
    station: (2.5 - i % 6) * d.pitch + (bank === "A" ? 1 : -1) * d.sideOffset,
  };
});

export type Cylinder = typeof cylinders[number];

/** Enter and leave the cylinder banks at rest relative to the moving camera. */
export function shellReveal(t: number) {
  return MathUtils.smoothstep(t, .395, .54) * (1 - MathUtils.smoothstep(t, .815, .955));
}

export function crankAngle(time: number) {
  return TAU * modulo(time, 2);
}

/** Solve in a cylinder's own plane. Rotation is about +Z, measured from +Y. */
export function slider(phase: number) {
  const x = -d.crank * Math.sin(phase);
  const y = d.crank * Math.cos(phase);
  return {
    x,
    y,
    rodAngle: Math.asin(x / d.rod),
    piston: y + Math.sqrt(d.rod * d.rod - x * x),
  };
}

/** Radial support of a cam against a flat bucket, in mm above the base circle. */
export function lift(alpha: number) {
  const u = Math.abs(modulo(alpha + Math.PI, TAU) - Math.PI) / (d.halfLobe * DEG);
  if (u >= 1) return 0;
  return d.lift * (0.5 + 0.5 * Math.cos(Math.PI * u) + d.harmonic * (1 - Math.cos(TAU * u)));
}

export function valveLift(phase: number, intake: boolean) {
  return lift((phase - TAU - (intake ? 1 : -1) * d.nose * DEG) / 2);
}

export function cycle(phase: number) {
  // Preserve exact stroke boundaries through degree/radian round trips.
  const angle = modulo(Math.round(phase / DEG * 1e8) / 1e8, 720);
  const stroke = ["Power", "Exhaust", "Intake", "Compression"][Math.floor(angle / 180) % 4];
  return { angle, stroke };
}

const x = d.seatX + d.camDistance * Math.sin(d.valveAngle * DEG);
const y = d.seatY + d.camDistance * Math.cos(d.valveAngle * DEG);
const diagonal = Math.hypot(x, y);

function route(radius: number) {
  const beta = Math.atan2(x, y) + Math.asin(radius / diagonal);
  const straight = Math.sqrt(diagonal ** 2 - radius ** 2);
  const arc = (Math.PI + 2 * beta) * radius;
  const length = 2 * (straight + arc + x) + (Math.PI - 2 * beta) * radius;
  const pitch = radius * TAU / d.crankTeeth;
  return { beta, straight, arc, length, pitch, radius };
}

// A triangular drive with two external tangents, a short top span and 2:1 pulleys.
// Solve the pitch radius so the band closes on a whole number of teeth.
function timingBelt() {
  let low = 15;
  let high = 25;
  for (let i = 0; i < 48; i++) {
    const radius = (low + high) / 2;
    const { length, pitch } = route(radius);
    if (length > pitch * d.beltTeeth) low = radius;
    else high = radius;
  }
  const path = route((low + high) / 2);
  return { ...path, cos: Math.cos(path.beta), sin: Math.sin(path.beta) };
}

export const belt = timingBelt();

/** Pose of a belt tooth on the pitch line. Write into one reusable record. */
export function tooth(s: number, out: { x: number; y: number; angle: number }) {
  const { beta, straight, arc, length, radius, sin, cos } = belt;
  const u = modulo(s, length);
  const upper = straight + arc;
  const lower = 2 * (upper + x);
  if (u < straight || (u >= lower - straight && u < lower)) {
    const right = u < straight;
    const t = right ? u : lower - u;
    out.x = (right ? 1 : -1) * (radius * cos + sin * t);
    out.y = -radius * sin + cos * t;
    out.angle = right ? -beta : Math.PI + beta;
  } else if (u >= upper && u < upper + 2 * x) {
    out.x = x - (u - upper);
    out.y = y + 2 * radius;
    out.angle = Math.PI / 2;
  } else {
    const crank = u >= lower;
    const right = u < upper;
    const r = crank ? radius : radius * 2;
    out.angle = crank ? Math.PI + beta + (u - lower) / r
      : right ? -beta + (u - straight) / r : Math.PI / 2 + (u - upper - 2 * x) / r;
    out.x = (crank ? 0 : right ? x : -x) + r * Math.cos(out.angle);
    out.y = (crank ? 0 : y) + r * Math.sin(out.angle);
  }
}

import type { Point } from "../game";

export const PITCH = 1.25;
export const LEVEL = [0, 0.55, 4.25, 4.8] as const;
export const LIFT_X = 11;
export const LIFT_Z = -4.5;
export const SPAN = 4.75;
export const DRAW_X = 3.125;
export const TURN_X = 14.125;
export const TURN_Z = -9;
export const TOWER = [22.65, 4.8, -10.95] as const;
export type XYZ = readonly [number, number, number];

export function X(x: number) {
  if (x === 5) return 5.5;
  if (x === 11) return 16.5;
  return (x - 2) * PITCH + (x > 11 ? 7 : x > 5 ? 3.5 : 0);
}
export function Z(z: number) {
  if (z === 5) return LIFT_Z;
  return (z - 8) * PITCH - (z < 5 ? 1.5 : 0);
}
export function ground([x, z]: Point, liftHigh: boolean) {
  if (z === 5) return liftHigh ? LEVEL[2] : LEVEL[1];
  if (z > 5) return x === 5 ? 0.275 : x < 5 ? LEVEL[0] : LEVEL[1];
  return x === 11 ? 4.525 : x < 11 ? LEVEL[2] : LEVEL[3];
}
export function place(p: Point, liftHigh: boolean): XYZ {
  return [X(p[0]), ground(p, liftHigh), Z(p[1])];
}

// Station coordinates are at the foot of the housing. Keep the path through
// the center of its logical cell open for the courier's boots.
export const FITTINGS = {
  parcel: [-1.875, 0, -0.625],
  bridge: [3.08, 0, -1.25],
  lockBridge: [7.92, 0.55, -1.25],
  lift: [11.63, 0.55, -4.5],
  turntable: [14.08, 4.25, -7.75],
  lockTurn: [18.92, 4.8, -7.75],
  beacon: [22, 4.8, -9.62],
} as const;
export type Fitting = keyof typeof FITTINGS;

// Only the decks slope. The first and last half-stride of a crossing
// remain on the stone landing, and the hinge stays exactly at its lip.
export function deck(x: number, upper: boolean) {
  const dx = x - (upper ? TURN_X : DRAW_X);
  const base = upper ? LEVEL[2] : LEVEL[0];
  return base + .55 * Math.max(0, Math.min(1, dx / SPAN));
}

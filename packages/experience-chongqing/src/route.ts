export const rise = 0.155;
export const tread = 0.34;

// The walkable footprint is the union of the flights and the landings.
// Each rectangle is [west, east, north, south], in metres.
export type Bounds = [number, number, number, number];
export const paving: Bounds[] = [
  [-5.23, -2.77, 34.5, 52],
  [-2.77, -1.55, 38.5, 43.5],
  [-5.23, 4.38, 31.5, 34.5],
  [1.62, 4.38, 20, 31.5],
  [-8, 5, 16, 20],
  [-7.06, -4.94, 3.45, 16],
  [-7.06, 1, 1.55, 3.45],
  [-1, 1, 0, 1.55],
  [-8, 8, -8, 0],
];

// South edge of top tread, number of risers. Each run ends in a level landing.
export const flights = [
  [47.5, 10],
  [38, 10],
  [31, 12],
  [24, 10],
  [15.6, 14],
  [7.2, 10],
  [1.36, 4],
] as const;

const totalSteps = flights.reduce((total, [, count]) => total + count, 0);

export function floorAt(_x: number, z: number, smooth = false) {
  let steps = totalSteps;
  for (const [top, count] of flights) {
    if (z > top) break;
    const t = Math.min(count, (top - z) / tread);
    steps -= smooth ? t : Math.min(count, Math.floor(t) + 1);
  }
  return steps * rise;
}

// Distances in metres along the lane increase towards negative world Z.
// Each span gives the start, end, left wall X and right wall X.
export const lanes: [number, number, number, number][] = [
  [-7, -1, -3, 3],
  [-1, 5, -1.82, 1.82],
  [5, 15, -2.45, 2.45],
  [15, 18, -5, 4.5],
  [18, 26, -1.95, 2.6],
  [26, 29, -8, 2.6],
  [29, 42, -1.8, 3],
  [42, 46, -8, 4],
  [46, 49, -3.6, 4],
  [49, 61, -6, 6],
  [61, 75, -1.7, 4.8],
  [75, 79, -4, 7],
  [79, 99, -1.6, 3.3],
  [29, 42, -8, -6.05],
];

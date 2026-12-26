// The canal runs north to south (+Z), with the main arch centered on the origin.
export type Side = -1 | 1;

export function center(z: number) {
  const d = Math.max(0, Math.abs(z) - 7);
  return Math.sign(z) * (1.35 * Math.sin(d * 0.081) + 0.0038 * Math.max(d - 24, 0) ** 2);
}

export function bank(side: Side, z: number) {
  const d = Math.max(0, Math.abs(z) - 7);
  return center(z) + side * (4.65 + 0.54 * Math.sin(d * 0.174) + 0.22 * Math.sin(d * 0.36));
}

export function frontage(side: Side, z: number) {
  if (Math.abs(z) <= 5) return side * 11;
  const street = side === 1 ? z > 0 && z < 40 : z < 0 && z > -36;
  return bank(side, z) + side * (street ? 3.12 + 0.42 * Math.sin(z * 0.44) : 0.22);
}
export const grade = 1;

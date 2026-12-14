import { lane } from "../world";

export type Side = -1 | 1;
export type Fence = "cedar" | "block" | "slats" | "low" | "bars" | "plaster";

export interface Lot {
  side: Side;
  /** Bounds, entrance, utility connection and optional tree, all in world Z. */
  from: number;
  to: number;
  gate: number;
  service: number;
  tree?: number;
  /** Setback from the lane center at the midpoint of the house. */
  front: number;
  fence: Fence;
}

// The property lines on one side don't line up with those across the lane.
type Parcel = [end: number, gate: number, front: number, fence: Fence, tree?: number];

function block(side: Side, start: number, parcels: Parcel[]): Lot[] {
  let from = start;
  return parcels.map(([to, gate, front, fence, tree]) => {
    const service = gate < (from + to) / 2 ? to - 1.61 : from + 1.61;
    const lot = { side, from, to, gate, service, tree, front, fence };
    from = to;
    return lot;
  });
}

export const lots = [
  ...block(-1, -66, [
    [-56, -59.2, 4.2, "block", -63],
    [-46, -53.6, 4.8, "bars", -49.3],
    [-37, -39.7, 3.9, "cedar"],
    [-27, -33.9, 5.5, "plaster", -30.8],
    [-18, -20.2, 4.9, "slats", -23.9],
    [-10, -15.6, 3.8, "low"],
    [0, -7.6, 5.3, "block", -4.45],
    [8, 2.2, 4.28, "cedar"],
    [16, 13.8, 4.5, "bars", 10.7],
    [24, 18.1, 3.85, "low"],
    [34, 30.7, 5.25, "block", 27.3],
  ]),
  ...block(1, -66, [
    [-58, -60.4, 4.6, "slats"],
    [-50, -55.5, 4.8, "block", -52.7],
    [-39, -41.8, 5.2, "cedar", -46.7],
    [-30, -36.6, 3.95, "bars"],
    [-22, -24.3, 4.22, "low"],
    [-13, -19.6, 5.4, "cedar", -16.3],
    [-4, -6.5, 4.2, "plaster", -10.4],
    [6, -1.45, 4.85, "bars", 2.7],
    [14, 11.2, 3.85, "block"],
    [22, 16.3, 4.7, "slats", 19.5],
    [34, 29.6, 5.1, "low", 25.3],
  ]),
];

export function slope({ from, to }: Lot) {
  return (lane(to) - lane(from)) / (to - from);
}

export function facade(lot: Lot, z: number) {
  const center = (lot.from + lot.to) * 0.5;
  return lane(center) + lot.side * lot.front + (z - center) * slope(lot);
}

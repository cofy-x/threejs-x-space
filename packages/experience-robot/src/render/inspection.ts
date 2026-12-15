import type { View } from "../state/director";
import type { Machine } from "../state/sequence";
import type { Shot } from "./shots";

const radians = Math.PI / 180;
const angles: Record<View, [number, number]> = {
  "Three-quarter": [38, 13],
  Front: [0, 0],
  Side: [90, 0],
  Rear: [180, 0],
  Top: [0, 89.99],
  "Long lens": [36, 19],
  "Deck level": [29, -10.1],
  "Rear quarter": [143, 16],
};

// Full travel at each bearing. Offsets are in the plane of the sensor, in
// metres. In particular the far tip of the tail and the landing gear must
// stay inside a single composition, including when a shot runs backwards.
type Frame = [height: number, width: number, across: number, up: number];
interface Inspection {
  centre: number;
  breadth: number;
  extra: Frame;
  frames: Record<View, Frame>;
}

export const inspection: Record<Machine, Inspection> = {
  vortex: {
    centre: 2.54,
    breadth: 6.31,
    extra: [2.22, 3.87, 0.1, 0.81],
    frames: {
      "Three-quarter": [6.89, 6.19, -0.29, -0.4],
      Front: [6.41, 5.95, 0, -0.25],
      Side: [6.32, 6.59, -0.04, -0.12],
      Rear: [6.31, 5.36, 0, -0.19],
      Top: [5.99, 5.89, 0, 0],
      "Long lens": [6.72, 6.16, -0.27, -0.35],
      "Deck level": [5.93, 6.2, -0.39, -0.12],
      "Rear quarter": [6.84, 6.25, -0.11, -0.39],
    },
  },
  titan: {
    centre: 4.19,
    breadth: 11.78,
    extra: [4.39, 4.23, -0.05, 1.33],
    frames: {
      "Three-quarter": [11.42, 11.17, -0.24, -0.66],
      Front: [10.64, 10.5, 0, -0.27],
      Side: [10.52, 11.6, -0.15, -0.18],
      Rear: [10.84, 10.31, 0, -0.31],
      Top: [11.19, 10.57, 0, 0.08],
      "Long lens": [11.44, 10.98, -0.2, -0.42],
      "Deck level": [10.24, 10.99, -0.36, 0.02],
      "Rear quarter": [11.53, 11.38, 0.07, -0.69],
    },
  },
  seraph: {
    centre: 4.25,
    breadth: 12.53,
    extra: [2.42, 3.97, 0.24, 0.54],
    frames: {
      "Three-quarter": [10.64, 12.34, 0.65, 0.01],
      Front: [10.29, 11.06, 0.25, -0.29],
      Side: [11.48, 11.31, 0.31, 0.52],
      Rear: [11.6, 13.11, -0.08, 0],
      Top: [10.32, 13.82, 0.13, 0.54],
      "Long lens": [11.56, 11.81, 0.76, 0.44],
      "Deck level": [10.27, 11.94, 0.59, 0.02],
      "Rear quarter": [11.51, 11.88, 0.68, -0.4],
    },
  },
  onyx: {
    centre: 0.81,
    breadth: 4.81,
    extra: [1.1, 2.39, 0, 0.15],
    frames: {
      "Three-quarter": [2.54, 3.91, -0.28, -0.23],
      Front: [2.76, 2.75, 0, 0.02],
      Side: [2.11, 5.43, 0.08, 0],
      Rear: [2.33, 3.33, 0.11, -0.08],
      Top: [5.34, 2.17, 0, 0.06],
      "Long lens": [2.59, 3.5, -0.04, -0.15],
      "Deck level": [2.59, 3.45, -0.21, 0.23],
      "Rear quarter": [2.67, 4.58, 0.62, -0.19],
    },
  },
};

export function inspect(shot: Shot, id: Machine, view: View, spread: number, aspect: number) {
  const { centre, frames, extra } = inspection[id];
  const [height, width, x, y] = frames[view];
  const [bearing, elevation] = angles[view];
  const az = bearing * radians;
  const el = elevation * radians;
  const skin = 1 - (1 - spread) ** 3;
  const top = view === "Top";
  const lateral = x + (top ? 0 : extra[2]) * spread;
  const axial = { vortex: 0.26, titan: -0.12, seraph: 0.41, onyx: -0.047 };
  const rise = y + (top ? axial[id] * skin : extra[3] * spread);
  // The outer skins open first, so width must lead the slower tray lift.
  const span = Math.max(
    height + (top ? extra[1] * 0.728 * skin : extra[0] * spread * (1.68 - 0.68 * spread)),
    (width + extra[1] * skin) / aspect,
  );
  shot.set([
    bearing,
    elevation,
    span,
    Math.cos(az) * lateral - Math.sin(az) * Math.sin(el) * rise,
    centre + Math.cos(el) * rise,
    -Math.sin(az) * lateral - Math.cos(az) * Math.sin(el) * rise,
    0,
  ]);
  return view === "Long lens" ? 8.7 : 28;
}

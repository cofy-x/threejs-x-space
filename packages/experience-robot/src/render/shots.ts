import { MathUtils, Vector3 } from "three";
import type { Machine } from "../state/sequence";

// Camera bearings in degrees around a point in metres. Span is the height
// in focus at the target plane. Bias pulls focus towards the front skin.
type Stop = [
  at: number,
  bearing: number,
  elevation: number,
  span: number,
  x: number,
  y: number,
  z: number,
  bias: number,
];
type Macro = [label: string, time: number, node: string, stop: OmitTime];
type OmitTime = [
  bearing: number,
  elevation: number,
  span: number,
  x: number,
  y: number,
  z: number,
  bias: number,
];

export const macroStops: Record<Machine, Macro[]> = {
  vortex: [
    ["Optical mask", 1, "head", [27, 3, 0.94, 0.006, 0.057, 0.044, 0.214]],
    ["Shoulder hub", 1, "front_l", [76, 13, 1.51, 0, 0, 0, 0.174]],
    ["Forged rim", 0, "front_l", [71, 7, 1.14, 0.038, 0.052, 0.04, 0.18]],
    ["Headlamp lenses", 0, "lamp_l", [21, 12, 0.824, 0.007, 0.069, 0.127, 0.13]],
    ["Clasp & digits", 0.842, "hand_l", [62, -7, 0.95, 0.012, -0.102, 0.01, 0.096]],
    ["Air jacks", 0.68, "core", [17, 4, 1.395, 0, 0.034, 0, 0.132]],
    ["Door hinge", 0.273, "door_l", [60, -6, 1.24, -0.228, -0.149, 0.045, 0.075]],
    ["Knee cam", 1, "knee_l", [41, 8, 1.08, 0, 0, 0.082, 0.166]],
    ["Dorsal fans", 0.968, "blower_l", [165, 7, 1.314, -0.219, 0.083, 0, 0.07]],
  ],
  titan: [
    ["Shutter assembly", 1, "head", [22, 6, 1.83, 0, 0.072, 0.045, 0.374]],
    ["Quarry tyre", 0, "left_wheel_a", [72, 6, 2.33, 0.14, 0, 0.18, 0.31]],
    ["Cab glazing", 0, "cab", [34, 17, 2.68, 0.42, 1.64, 3.17, 0.48]],
    ["Lift cylinder", 0.514, "left_erector_0", [69, 5, 2.62, 0.062, 0.421, 0, 0.04]],
    ["Load claw", 1, "left_hand", [57, -3, 2.17, 0.0, -0.19, 0.06, 0.32]],
    ["Cooling deck", 1, "cooler_upper", [166, 9, 2.56, 0, 0, 0, 0.13]],
  ],
  seraph: [
    ["Flight optics", 1, "head", [25, 3, 1.083, 0, 0.047, 0.048, 0.253]],
    ["Fan blades", 0.151, "rotor_l", [24, 37, 2.42, 0, 0.051, 0, 0.161]],
    ["Canopy", 0, "canopy", [34, 24, 2.43, 0.02, 0.22, 0.798, 0.36]],
    ["Primary feather", 0.72, "quill_l0", [51, 15, 2.48, 0.0, 0.17, 0.0, 0.25]],
    ["Landing joint", 0.845, "foot_l", [48, 9, 1.62, 0, 0, 0.11, 0.287]],
    ["Wrist", 1, "hand_l", [58, 0, 1.41, 0, -0.126, 0, 0.124]],
  ],
  onyx: [
    ["Predator optics", 1, "head", [31, 6, 0.841, 0, 0.03, 0.076, 0.18]],
    ["Split wheel", 0.101, "drive_fl", [71, 11, 0.999, 0.091, 0, 0.056, 0.067]],
    ["Headlight", 0, "lamp_left", [32, 6, 0.556, 0, 0.013, 0.016, 0.058]],
    ["Forepaw", 0.822, "paw_fl", [40, 11, 0.539, 0, 0.021, 0.049, 0.074]],
    ["Shoulder fork", 0.654, "fork_fl", [74, -4, 1.03, 0.052, -0.102, 0.052, 0.093]],
    ["Rear drive", 0.89, "drive_hr", [-103, 8, 1.21, -0.053, 0, 0, 0.154]],
    ["Cockpit", 0, "head", [173, 32, 0.779, 0, 0.116, -0.25, 0.02]],
  ],
};

const shots: Record<Machine, Stop[]> = {
  vortex: [
    [0, 43, 11.2, 4.12, 0, 0.647, 0.11, 1.11],
    [0.037, 40, 8, 3.7, 0.107, 0.588, 0.362, 1.21],
    [0.108, 31, 5, 1.43, 0.66, 0.557, 2.035, 0.4],
    [0.181, 61, 6, 1.84, 1.079, 0.659, 1.385, 0.461],
    [0.265, 78, 12, 3.98, 0.64, 1.29, 0.419, 0.856],
    [0.356, 64, 16, 5.17, 0.17, 1.54, 0.134, 0.68],
    [0.46, 38, 2, 5.28, 0.0, 1.635, 0.135, 0.615],
    [0.57, 4, 3, 5.71, 0.013, 2.051, 0.295, 0.394],
    [0.695, -29, -4, 6.98, -0.021, 2.47, -0.198, 0.411],
    [0.777, -33, 1, 5.97, -0.33, 2.883, 0.04, 0.48],
    [0.879, 4, 3, 2.615, -0.084, 4.08, 0.133, 0.251],
    [0.913, 16, -3, 2.683, -0.033, 4.168, 0.111, 0.285],
    [1, 24, -3.7, 6.92, -0.047, 2.521, -0.22, 0.431],
  ],
  titan: [
    [0, 37, 9, 8.94, 0, 1.712, 0.447, 2.15],
    [0.08, 28, 5, 6.42, 0.431, 1.335, 1.703, 2.134],
    [0.158, 47, 3, 3.92, 1.74, 1.214, 3.017, 0.721],
    [0.26, 72, 9, 8.82, 0.345, 2.276, 0.246, 1.62],
    [0.373, 58, 11, 11.83, 0.113, 3.85, 0.114, 1.7],
    [0.47, 27, 2, 12.18, 0.0, 3.93, 0.3, 1.23],
    [0.542, 7, 1, 10.86, 0, 3.574, 0.323, 1.17],
    [0.605, -19, 5, 6.07, 0, 2.024, 0.182, 0.849],
    [0.72, -46, -3, 11.922, -0.086, 3.871, -0.09, 1.39],
    [0.812, -27, -7, 11.43, -0.035, 4.46, -0.051, 1.156],
    [0.911, 5, -6, 5.503, 0.021, 6.44, 0.38, 0.701],
    [1, 24, -5.1, 11.53, 0.03, 4.096, -0.299, 1.31],
  ],
  seraph: [
    [0, 36, 23, 8.83, 0, 1.208, -0.015, 1.54],
    [0.084, 29, 34, 4.23, 2.126, 1.385, 0.116, 0.385],
    [0.16, 21, 29, 5.83, 1.401, 1.951, 0.552, 0.141],
    [0.279, 7, 13, 9.069, 0.033, 3.116, 0.104, 0.84],
    [0.396, -32, 10, 9.02, 0.114, 3.661, -0.559, 1.386],
    [0.514, -57, 8, 10.01, -0.053, 4.14, -0.743, 1.127],
    [0.645, -31, -1, 11.742, 0.037, 4.708, -0.211, 0.91],
    [0.763, 2, -5, 11.39, 0, 4.255, -0.331, 0.523],
    [0.82, 22, -3, 10.68, 0.01, 3.691, -0.392, 0.68],
    [0.916, 34, 3, 6.081, 0.17, 4.56, -0.334, 0.68],
    [1, 16, -3, 10.842, 0.05, 3.945, -0.551, 0.431],
  ],
  onyx: [
    [0, 53, 10.5, 2.612, 0, 0.625, -0.064, 0.456],
    [0.091, 41, 4, 1.325, 0.126, 0.593, 0.851, 0.236],
    [0.212, 14, 3, 1.836, 0.0, 0.52, 0.411, 0.368],
    [0.307, 32, 1, 2.07, 0.019, 0.648, 0.354, 0.396],
    [0.46, 75, 10, 2.93, 0.0, 0.598, -0.231, 0.319],
    [0.54, 69, 5, 2.73, 0.114, 0.61, -0.297, 0.471],
    [0.66, 48, 1, 2.64, 0, 0.794, -0.18, 0.533],
    [0.763, 27, 4, 2.37, 0.0, 0.826, 0.296, 0.69],
    [0.851, 15, 1, 1.644, -0.01, 1.053, 1.216, 0.456],
    [0.909, 24, 3, 1.86, 0.024, 1.006, 1.263, 0.431],
    [1, 45, 3, 3.245, 0.025, 0.857, 0.419, 0.813],
  ],
};

// Monotone Hermite splines avoid overshoot through a panel during a
// close-up. Adjacent spans share speed, including on a backwards seek.
function tangent(previous: Stop | undefined, point: Stop, next: Stop | undefined, column: number) {
  if (!previous || !next) return 0;
  const value = point[column] ?? 0;
  const a = (value - (previous[column] ?? 0)) / (point[0] - previous[0]);
  const b = ((next[column] ?? 0) - value) / (next[0] - point[0]);
  return a * b > 0 ? (2 * a * b) / (a + b) : 0;
}

export class Shot {
  readonly target = new Vector3();
  bearing = 0;
  elevation = 0;
  span = 1;
  bias = 0;

  set([bearing, elevation, span, x, y, z, bias]: OmitTime) {
    this.bearing = bearing;
    this.elevation = elevation;
    this.span = span;
    this.target.set(x, y, z);
    this.bias = bias;
  }

  sample(id: Machine, t: number) {
    const path = shots[id];
    const end = path.findIndex((point, i) => i > 0 && point[0] >= t);
    const a = path[end - 1];
    const b = path[end];
    if (!a || !b) return;
    const h = b[0] - a[0];
    const x = MathUtils.clamp((t - a[0]) / h, 0, 1);
    const y = 1 - x;
    const sample = (i: number) =>
      (a[i] ?? 0) * y * y * (1 + 2 * x) +
      (b[i] ?? 0) * x * x * (1 + 2 * y) +
      h * x * y * (y * tangent(path[end - 2], a, b, i) - x * tangent(a, b, path[end + 1], i));
    this.set([sample(1), sample(2), sample(3), sample(4), sample(5), sample(6), sample(7)]);
  }
}

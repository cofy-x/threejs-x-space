import type { Machine } from "./sequence";

export type Sound =
  | "wake"
  | "latch"
  | "slide"
  | "hydraulic"
  | "turn"
  | "gear"
  | "contact"
  | "impact"
  | "fan"
  | "seal"
  | "iris";
export type Vent = "spray" | "steam" | "wash";
export type Cue = [t: number, sound: Sound, energy: number, vent?: Vent, ...sockets: string[]];

export const cues: Record<Machine, Cue[]> = {
  vortex: [
    [0.008, "wake", 0.7],
    [0.068, "latch", 0.7],
    [0.095, "latch", 0.58],
    [0.119, "slide", 0.66, "steam", "door_l", "door_r"],
    [0.151, "gear", 0.52],
    [0.184, "contact", 0.24, "spray", "shoe_l", "shoe_r"],
    [0.201, "hydraulic", 0.73],
    [0.217, "slide", 0.76, "spray", "front_l", "front_r"],
    [0.286, "turn", 0.6],
    [0.328, "gear", 0.59, "spray", "rear_l", "rear_r"],
    [0.365, "seal", 0.58],
    [0.415, "slide", 0.57],
    [0.432, "contact", 0.61, "spray", "foot_l"],
    [0.456, "contact", 0.67, "spray", "foot_r"],
    [0.478, "hydraulic", 0.9, "steam", "knee_l", "knee_r"],
    [0.563, "turn", 0.73],
    [0.637, "seal", 0.79],
    [0.674, "impact", 0.77],
    [0.709, "slide", 0.54],
    [0.742, "turn", 0.48],
    [0.779, "latch", 0.58],
    [0.795, "gear", 0.54],
    [0.826, "slide", 0.45],
    [0.876, "latch", 0.4],
    [0.917, "iris", 0.58],
    [0.949, "latch", 0.6],
    [0.967, "impact", 0.89, "steam", "shoulder_l", "shoulder_r"],
    [0.989, "seal", 0.49],
  ],
  titan: [
    [0.009, "wake", 0.85],
    [0.035, "hydraulic", 0.71],
    [0.074, "contact", 0.73, "spray", "left_stabiliser", "right_stabiliser"],
    [0.111, "latch", 0.77, "steam", "left_rail", "right_rail"],
    [0.158, "turn", 0.72],
    [0.207, "hydraulic", 0.92],
    [0.24, "slide", 0.76, "spray", "left_wheel_d", "right_wheel_d"],
    [0.281, "impact", 0.63],
    [0.347, "gear", 0.79],
    [0.383, "hydraulic", 0.95],
    [0.44, "turn", 0.78, "steam", "left_erector_0", "right_erector_0"],
    [0.506, "seal", 0.69],
    [0.551, "slide", 0.61],
    [0.58, "contact", 1.14, "spray", "left_shoe"],
    [0.628, "contact", 1.22, "spray", "right_shoe"],
    [0.657, "hydraulic", 0.91],
    [0.723, "impact", 0.9, "steam", "left_press", "right_press"],
    [0.756, "gear", 0.7],
    [0.81, "turn", 0.64],
    [0.86, "impact", 0.93],
    [0.909, "iris", 0.6],
    [0.944, "latch", 0.78],
    [0.973, "impact", 1.08, "steam", "left_shoulder", "right_shoulder"],
  ],
  seraph: [
    [0.008, "wake", 0.58],
    [0.045, "fan", 0.78],
    [0.085, "slide", 0.53, "wash", "rotor_l", "rotor_r"],
    [0.132, "latch", 0.52],
    [0.206, "turn", 0.6],
    [0.244, "gear", 0.56],
    [0.281, "slide", 0.61, "steam", "chine_l", "chine_r"],
    [0.345, "turn", 0.49],
    [0.418, "seal", 0.55],
    [0.49, "hydraulic", 0.59],
    [0.539, "latch", 0.5],
    [0.59, "slide", 0.67],
    [0.627, "gear", 0.41],
    [0.656, "gear", 0.36],
    [0.694, "turn", 0.48],
    [0.75, "iris", 0.57],
    [0.793, "contact", 0.67, "spray", "foot_l"],
    [0.802, "contact", 0.61, "spray", "foot_r"],
    [0.849, "hydraulic", 0.48],
    [0.898, "latch", 0.5],
    [0.933, "seal", 0.54],
    [0.968, "impact", 0.57, "steam", "duct_l", "duct_r"],
  ],
  onyx: [
    [0.012, "wake", 0.5],
    [0.063, "latch", 0.51],
    [0.108, "slide", 0.47, "steam", "sill_fl", "sill_fr"],
    [0.148, "turn", 0.5],
    [0.183, "gear", 0.47],
    [0.211, "contact", 0.36, "spray", "paw_fl", "paw_fr"],
    [0.241, "contact", 0.36, "spray", "paw_hl", "paw_hr"],
    [0.29, "slide", 0.5],
    [0.318, "seal", 0.47],
    [0.35, "turn", 0.51],
    [0.408, "gear", 0.46],
    [0.46, "latch", 0.4],
    [0.515, "iris", 0.63],
    [0.576, "seal", 0.42],
    [0.618, "turn", 0.5],
    [0.679, "hydraulic", 0.34],
    [0.747, "contact", 0.34, "spray", "paw_hl"],
    [0.783, "gear", 0.21],
    [0.822, "contact", 0.38, "spray", "paw_fl"],
    [0.861, "turn", 0.28],
    [0.898, "contact", 0.32, "spray", "paw_hr"],
    [0.934, "gear", 0.24],
    [0.977, "contact", 0.42, "spray", "paw_fr"],
  ],
};

export function crossed(id: Machine, a: number, b: number) {
  const list = cues[id];
  if (b < a) return list.filter(([t]) => b <= t && t < a).reverse();
  return list.filter(([t]) => a < t && t <= b);
}

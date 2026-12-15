export const rack = ["vortex", "titan", "seraph", "onyx"] as const;
export type Machine = (typeof rack)[number];
export const speeds = [0.1, 0.25, 0.5, 1, 2] as const;
export type Speed = (typeof speeds)[number];
export type Direction = 1 | -1;
export const frameRate = 30;
export const leadIn = 1.2;
export const hold = 2.05;
// Accumulating 1/30 s can miss the end by a few ulps. Settle on the
// authored frame instead of waiting one extra tick before a change of shot.
const rounding = 1e-10;

interface RecordCard {
  code: string;
  name: string;
  vehicle: string;
  form: string;
  height: string;
  profile: string;
  seconds: number;
  stages: [number, string][];
}

export const machines: Record<Machine, RecordCard> = {
  vortex: {
    code: "VX–01",
    name: "Vortex",
    vehicle: "Endurance coupe",
    form: "Pursuit frame",
    height: "5.03",
    profile:
      "A coastal test car built for the tidal flats. Its front hubs ride up the torque tube to become the pivots of a narrow, fast-moving frame.",
    seconds: 9,
    stages: [
      [0, "Wake"],
      [0.1, "Unlock"],
      [0.25, "Deploy"],
      [0.45, "Rise"],
      [0.65, "Articulate"],
      [0.82, "Align"],
      [0.95, "Lock"],
      [1, "Active"],
    ],
  },
  titan: {
    code: "TT–02",
    name: "Titan",
    vehicle: "Eight-wheel hauler",
    form: "Industrial giant",
    height: "8.33",
    profile:
      "A salt mine veteran. Outriggers take the load while telescoping rams lift the bed, leaving both hands free to handle heavy machinery.",
    seconds: 12,
    stages: [
      [0, "Prime"],
      [0.074, "Brace"],
      [0.2, "Uncouple"],
      [0.38, "Lift"],
      [0.58, "Plant"],
      [0.72, "Transfer"],
      [0.86, "Lock"],
      [1, "Active"],
    ],
  },
  seraph: {
    code: "SR–03",
    name: "Seraph",
    vehicle: "Twin-duct VTOL",
    form: "Winged frame",
    height: "8.02",
    profile:
      "An offshore rescue aircraft. Twin fans carry it through the transition as the flight surfaces open into articulated vanes.",
    seconds: 10,
    stages: [
      [0, "Spool"],
      [0.08, "Lift"],
      [0.2, "Unfold"],
      [0.36, "Rotate"],
      [0.55, "Fan out"],
      [0.79, "Land"],
      [0.9, "Trim"],
      [1, "Active"],
    ],
  },
  onyx: {
    code: "OX–04",
    name: "Onyx",
    vehicle: "Long-wheelbase bike",
    form: "Mechanical panther",
    height: "1.61",
    profile:
      "A night survey machine for the breakwaters. Its frame unlocks into a flexible spine and the split wheels ride on four independent limbs.",
    seconds: 10,
    stages: [
      [0, "Stir"],
      [0.095, "Split"],
      [0.21, "Crouch"],
      [0.35, "Extend"],
      [0.5, "Observe"],
      [0.62, "Stretch"],
      [0.75, "Stalk"],
      [1, "Active"],
    ],
  },
};

export interface Sequence {
  machine: Machine;
  t: number;
  direction: Direction;
  playing: boolean;
  loop: boolean;
  speed: Speed;
  explode: number;
  selection: string | null;
  follow: boolean;
  // Seconds within a single reel shot, including the head and tail holds.
  reel: number | null;
}

export const initialSequence: Sequence = {
  machine: "vortex",
  t: 0,
  direction: 1,
  playing: false,
  speed: 1,
  loop: false,
  explode: 0,
  selection: null,
  follow: false,
  reel: null,
};

export type Command =
  | { type: "load"; machine: Machine }
  | { type: "play"; direction?: Direction }
  | { type: "reverse" | "pause" | "loop" | "showreel" | "takeover" }
  | { type: "speed"; speed: Speed }
  | { type: "seek"; t: number }
  | { type: "step"; by: Direction }
  | { type: "tick"; dt: number }
  | { type: "explode"; amount: number }
  | { type: "select"; name: string | null }
  | { type: "follow"; on: boolean };

export function clamp01(t: number) {
  return Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
}

export function stageAt(s: Sequence) {
  let name = "";
  for (const [t, label] of machines[s.machine].stages) if (s.t >= t) name = label;
  return name;
}

function play(s: Sequence, direction: Direction): Sequence {
  const t = (direction > 0 && s.t === 1) || (direction < 0 && s.t === 0) ? 1 - s.t : s.t;
  return { ...s, t, direction, playing: true, reel: null };
}

function tick(s: Sequence, dt: number): Sequence {
  if (!s.playing || !Number.isFinite(dt) || dt <= 0) return s;
  const duration = machines[s.machine].seconds;
  if (s.reel !== null) {
    const reel = s.reel + dt;
    const tail = duration + leadIn + hold;
    if (reel < tail - rounding) return { ...s, reel, t: clamp01((reel - leadIn) / duration) };
    const next = rack[rack.indexOf(s.machine) + 1];
    if (!next) return { ...s, reel: null, t: 1, playing: false };
    return tick({ ...s, machine: next, t: 0, reel: 0 }, reel - tail);
  }

  const raw = s.t + (dt * s.direction * s.speed) / duration;
  const nearest = Math.round(raw);
  const target = Math.abs(raw - nearest) <= rounding ? nearest : raw;
  if (s.loop) {
    // Reflect the surplus at the endpoints, including after a long frame.
    const phase = ((target % 2) + 2) % 2;
    const direction = phase === 0 ? 1 : phase === 1 ? -1 : phase > 1 ? -s.direction : s.direction;
    return { ...s, t: 1 - Math.abs(phase - 1), direction: direction as Direction };
  }
  return { ...s, t: clamp01(target), playing: target > 0 && target < 1 };
}

export function transport(s: Sequence, action: Command): Sequence {
  switch (action.type) {
    case "load":
      return { ...initialSequence, speed: s.speed, loop: s.loop, machine: action.machine };
    case "showreel":
      return { ...initialSequence, playing: true, reel: 0 };
    case "takeover":
      return { ...s, reel: null };
    case "tick":
      return tick(s, action.dt);
    case "pause":
      return { ...s, playing: false, reel: null };
    case "play":
      return play(s, action.direction ?? (s.t === 1 ? -1 : s.t === 0 ? 1 : s.direction));
    case "reverse":
      return play(s, s.direction === 1 ? -1 : 1);
    case "step": {
      const frames = machines[s.machine].seconds * frameRate;
      const frame = Math.round(s.t * frames) + action.by;
      return { ...s, playing: false, t: clamp01(frame / frames), reel: null };
    }
    case "seek":
      return { ...s, playing: false, t: clamp01(action.t), reel: null };
    case "speed":
      return { ...s, speed: action.speed, reel: null };
    case "loop":
      return { ...s, loop: !s.loop, reel: null };
    case "explode":
      return { ...s, explode: clamp01(action.amount), playing: false, reel: null };
    case "select":
      return { ...s, selection: action.name, follow: false, reel: null };
    case "follow":
      return { ...s, follow: s.selection !== null && action.on, reel: null };
  }
}

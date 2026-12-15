import type { Chapter, Piece, Point } from "./contract";

export interface Entry {
  numeral: string;
  title: string;
  object: string;
  sentence: string;
  tint: string;
  period: number;
  step: number;
  turn: number;
  maxRate: number;
  opening: number;
}

export const catalog: Record<Chapter, Entry> = {
  turbofan: {
    numeral: "I", title: "Breath", object: "High-Bypass Turbofan",
    sentence: "A ribbon of light travels across a circle of titanium blades.",
    tint: "#afcfe5", period: 4, step: 1/48, turn: 4, maxRate: 12, opening: 11,
  },
  v12: {
    numeral: "II", title: "Pulse", object: "Naturally Aspirated V12",
    sentence: "Twelve pistons trace one rhythm through two turns of a crank.",
    tint: "#e5a091", period: 2, step: 1/72, turn: 1, maxRate: 5, opening: 14,
  },
  tourbillon: {
    numeral: "III", title: "Time", object: "Flying Tourbillon",
    sentence: "A balance breathes inside a cage that turns once a minute.",
    tint: "#ecc49a", period: 60, step: 1/80, turn: 2, maxRate: 4, opening: 13,
  },
  projector: {
    numeral: "IV", title: "Light", object: "35mm Mechanical Film Projector",
    sentence: "A strip of film stops twenty-four times a second to make a picture move.",
    tint: "#f1bf74", period: 8, step: 1/24, turn: 1/24, maxRate: 2, opening: 14,
  },
  loom: {
    numeral: "V", title: "Weave", object: "Mechanical Jacquard Loom",
    sentence: "A hole in a card lifts a thread. A bird emerges in silk.",
    tint: "#e2af84", period: 48, step: .5, turn: .5, maxRate: 6, opening: 13,
  },
  hummingbird: {
    numeral: "VI", title: "Life", object: "The Mechanical Hummingbird",
    sentence: "A wound spring gives a jeweled bird one moment of flight.",
    tint: "#8dd2bc", period: 16, step: 1/64, turn: 2, maxRate: 3, opening: 16,
  },
  finale: {
    numeral: "VII", title: "Finale", object: "Mechanical Symphony",
    sentence: "Six voices meet in a two-minute performance. Conduct the ensemble or listen to one part.",
    tint: "#dfbc84", period: 120, step: .25, turn: 4, maxRate: 1.5, opening: 0,
  },
};

export interface Studio {
  background: [string, string];
  key: Point;
  keyColor: string;
  rim: Point;
  rimColor: string;
  direct: number;
  environment: number;
  exposure: number;
  angle: number;
}

export const studios: Record<Piece, Studio> = {
  turbofan: {
    background: ["#435b72", "#0c151d"], key: [-4, 6, 4], keyColor: "#edf5ff", rim: [4, 2, -5], rimColor: "#b7d5ff",
    direct: 1.4, environment: .88, exposure: 1, angle: -.1,
  },
  v12: {
    background: ["#43282c", "#090608"], key: [-4, 7, 4], keyColor: "#fff1e7", rim: [2, 2, -5], rimColor: "#ffdac9",
    direct: 1.62, environment: 1.02, exposure: 1.05, angle: -.16,
  },
  tourbillon: {
    background: ["#1f3458", "#03050a"], key: [4.1, 6, 4.15], keyColor: "#fff6ec", rim: [-.7, -1, -5.34], rimColor: "#bed8ff",
    direct: 1.07, environment: 1.13, exposure: 1.04, angle: 1.48,
  },
  projector: {
    background: ["#433221", "#070808"], key: [-4, 6, 4], keyColor: "#ffe0b1", rim: [4, 3, -5], rimColor: "#afcced",
    direct: 1.25, environment: 1, exposure: 1.18, angle: 0,
  },
  loom: {
    background: ["#96582c", "#17100e"], key: [-6, 5, 2], keyColor: "#ffe1b3", rim: [5, 3, -5], rimColor: "#fab877",
    direct: 2.24, environment: .94, exposure: 1.07, angle: 0,
  },
  hummingbird: {
    background: ["#194f49", "#03090d"], key: [-4, 5, 6], keyColor: "#fff0d5", rim: [5, 3, -4], rimColor: "#bbebff",
    direct: 1.42, environment: 1, exposure: 1.06, angle: .1,
  },
};

export function resolveChapter(value: string | null): Chapter | null {
  return value && Object.hasOwn(catalog, value) ? value as Chapter : null;
}

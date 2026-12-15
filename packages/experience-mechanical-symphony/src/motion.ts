import type { Chapter, Piece } from "./contract";

export const duration = 120;
export const wrap = (value: number, period: number) => value - period * Math.floor(value / period);
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const smooth = (t: number) => clamp(t)**2*(3-2*clamp(t));
export const spring = {
  tourbillon: { capacity: 48 * 3600, turns: 27, initial: .7, winder: "crown" },
  hummingbird: { capacity: 48, turns: 6, initial: 1/3, winder: "key" },
};

// A seek samples the mechanism. Only running the train consumes stored energy.
// In particular, moving the replay cursor backwards never winds the spring.
export class Transport {
  chapter: Chapter;
  time = 0;
  rate = 1;
  speed = 0;
  playing = false;
  reserve = 1;
  turns = 0;
  stopped = false;
  private targetSpeed = 1;

  constructor(chapter: Chapter) {
    this.chapter = chapter;
    this.reset();
  }

  get barrel() {
    return this.chapter === "tourbillon" || this.chapter === "hummingbird" ? spring[this.chapter] : null;
  }

  reset() {
    this.time = this.turns = 0;
    this.pause();
    this.stopped = true;
    this.reserve = this.barrel?.initial ?? 1;
  }

  start() {
    if (this.chapter === "finale" && this.time >= duration) this.time = 0;
    if (!this.reserve) return;
    this.targetSpeed = this.rate;
    this.playing = true;
    this.stopped = false;
    if (this.chapter !== "turbofan" && this.chapter !== "projector") this.speed = this.rate;
  }

  pause() {
    this.speed = 0;
    this.playing = false;
  }

  wind(turns: number) {
    if (!this.barrel) return 0;
    const count = Math.min(Math.max(0, turns), (1-this.reserve)*this.barrel.turns);
    this.turns += count;
    this.reserve = clamp(this.reserve + count / this.barrel.turns);
    return count;
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    this.stopped = false;
    this.time = this.chapter === "finale" ? clamp(seconds,0,duration) : seconds;
  }

  private get lag() { return this.chapter === "turbofan" ? .67 : this.chapter === "projector" ? .24 : .075; }

  // Forecast a short audio scheduling window by integrating the motor coast.
  // Retain the last driven speed as opening ramps can override the speed dial.
  predict(dt: number) {
    if (!this.playing || dt<=0) return 0;
    return this.targetSpeed*dt + (this.targetSpeed-this.speed)*Math.expm1(-dt/this.lag)*this.lag;
  }

  advance(dt: number) {
    if (!this.playing || dt <= 0 || !Number.isFinite(dt)) return;
    this.targetSpeed = this.rate;
    const lag = this.lag;
    // Integral of an exponential approach. Identical angles at 24 fps and 144 Hz.
    const nextSpeed = this.rate + (this.speed - this.rate)*Math.exp(-dt/lag);
    let elapsed = this.rate*dt + (this.speed-nextSpeed)*lag;
    this.speed = nextSpeed;
    if (this.barrel) {
      elapsed = Math.min(elapsed, this.reserve * this.barrel.capacity);
      this.reserve = clamp(this.reserve - elapsed / this.barrel.capacity);
      if (this.reserve <= 1.e-9) {
        this.reserve = 0;
        this.pause();
      }
    }
    this.time += elapsed;
    if (this.chapter === "finale" && this.time >= duration) {
      this.pause();
      this.time = duration;
    }
  }
}

// Integrate the opening in mechanical time, including frames which span a
// hold or a speed ramp. Subdivisions are fixed to the edit, never to display Hz.
export function advanceOpening(clock: Transport, position: number, dt: number, length: number) {
  if (position >= 1 || length <= 0) {
    clock.advance(dt);
    return 1;
  }
  if (!clock.playing || dt <= 0 || !Number.isFinite(dt)) return position;
  const start = position * length;
  const end = Math.min(length, start + dt);
  const hold = clock.chapter === "turbofan" ? .58 : clock.chapter === "projector" ? .088 : 0;
  let cursor = Math.max(start, hold * length);
  if (clock.chapter === "projector" || clock.chapter === "v12") {
    const rate = clock.rate;
    const hz = 120;
    for (let i = Math.floor(cursor * hz); cursor < end; i++) {
      const next = Math.min((i + 1) / hz, end);
      const t = (i + .5) / hz / length;
      clock.rate = rate * (clock.chapter === "projector" ? smooth((t - hold) / .147)
        : 1 - .88 * smooth((t - .53) / .07) * smooth((.81 - t) / .05));
      clock.advance(next - cursor);
      cursor = next;
    }
    clock.rate = rate;
  } else if (end > cursor) clock.advance(end - cursor);
  if (start + dt > length) clock.advance(start + dt - length);
  return end >= length - 1e-10 ? 1 : end / length;
}

export interface Cue { start: number; end: number; piece: Piece; shot: string; sweep: number; push: number }

// Two minutes in 4/4 at 120 BPM. Rotate the machinery in the first phrase,
// go inside it in the second and return to the wings during the coda.
const sequence: [number, Piece, string, number, number][] = [
  // Exposition. Match the diameters of the fan, pulley, cage and shutter.
  [0, "turbofan", "macro", .22, -.22],
  [4, "turbofan", "hero", -.34, .12],
  [9, "turbofan", "intake", -.07, .36],
  [12, "v12", "timing", -.13, -.12],
  [14, "v12", "hero", -.29, .08],
  [18, "v12", "pistons", .19, .14],
  [21, "v12", "crank", -.15, .16],
  [24, "tourbillon", "escapement", -.11, -.09],
  [26, "tourbillon", "macro", .19, -.16],
  [30, "tourbillon", "hero", .25, -.14],
  [34, "tourbillon", "train", -.13, .07],
  [36, "projector", "shutter", -.13, -.08],
  [38, "projector", "hero", -.16, -.11],
  [42, "projector", "gate", .08, .12],
  // Perforations become Jacquard cards. The image on silk softens to brass.
  [44, "projector", "screen", -.11, .19],
  [48, "loom", "cards", -.11, -.16],
  [51, "loom", "hero", .21, .07],
  [54, "loom", "shuttle", .13, .12],
  [57, "loom", "fabric", -.1, .09],
  [60, "hummingbird", "drum", -.18, .16],
  [64, "hummingbird", "gear", .13, -.13],
  [66, "hummingbird", "hero", -.22, .14],
  [70, "hummingbird", "flight", -.18, .11],
  [73.5, "hummingbird", "contact", .09, .08],
  // The return. The entire power train comes into view.
  [76, "turbofan", "interior", .21, .12],
  [79, "v12", "valves", -.09, .09],
  [82, "tourbillon", "back", .17, .18],
  [86, "projector", "macro", -.08, .12],
  [90, "loom", "macro", .13, -.13],
  [94, "hummingbird", "gear", -.19, -.16],
  // One bar per instrument on the way to the last sustained phrase.
  [98, "turbofan", "cover", .13, .14],
  [100, "v12", "macro", -.12, -.12],
  [102, "tourbillon", "balance", .12, .13],
  [104, "projector", "screen", -.05, .13],
  [106, "loom", "fabric", -.1, .09],
  [108, "hummingbird", "flight", -.1, -.13],
  [112, "hummingbird", "drum", .11, .12],
  [115, "hummingbird", "hero", .12, .08],
  [117, "hummingbird", "wing", -.12, .18],
];

export const cues: readonly Cue[] = sequence.map(([start,piece,shot,sweep,push],i) => ({
  start, piece, shot, sweep, push, end: sequence[i+1]?.[0] ?? duration,
}));
export function cueAt(time: number): Cue {
  return (cues.find(cue => time < cue.end) ?? cues[cues.length-1]) as Cue;
}

// A manual camera keeps the current score subject ready for handback.
// During rapid returns, a single bar can be shorter than a shader warm-up.
// Allow a second standby only when two changes fit in the next five seconds.
export function standby(wanted: Piece, time: number, rate: number, rapid = false) {
  const horizon = time + Math.max(1,rate)*5;
  const queue: Piece[] = [];
  let first = 0;
  for (const cue of cues) {
    if (cue.start > horizon) break;
    if (cue.end <= time || cue.piece === wanted || cue.piece === queue[0]) continue;
    if (!queue.length) first = cue.start;
    else if (cue.start-first > 2.2*rate) break;
    queue.push(cue.piece);
    if (!rapid || queue.length === 2) break;
  }
  return queue;
}

export const pitches = [74, 76, 78, 81, 83, 86, 88, 90] as const;
export const pitchNames = ["D5", "E5", "F♯5", "A5", "B5", "D6", "E6", "F♯6"];
// Engraved around one cylinder. Bit 0 is the longest tongue, D5.
// Each vertical slice is a single contact, including chords and rests.
export const melody = [
  9,0,4,0,16,8,4,0, 2,0,1,0,8,0,0,0,
  5,0,16,32,64,0,16,0, 40,0,4,0,33,0,0,0,
  17,0,32,0,128,64,32,0, 16,0,8,4,10,0,0,0,
  12,0,2,1,16,0,8,0, 4,2,1,0,33,0,0,0,
] as const;

export function notesAt(pattern: readonly number[], tick: number) {
  return (pattern.length ? pattern : melody)[wrap(tick, melody.length)] ?? 0;
}

// Dynamics in seconds along the master clock. The motor gives way to the
// escapement, the gate and shuttle trade beats, then the comb takes the lead.
// A quiet two-bar break precedes the final tutti and a single ringing chord.
const dynamics: Record<Piece, [number,number][]> = {
  turbofan: [[0,0],[2,1.12],[8,.96],[12,.45],[22,.32],[32,.16],[40,.27],[52,.46],[59,.25],[71,.43],[74,.91],
    [78,.33],[92,.28],[96,.14],[98,.88],[105,.52],[111,.4],[116,.16],[119,0]],
  v12: [[9.5,0],[12,.91],[18,.83],[22,.65],[24,.22],[29,.26],[31,0],[36,.23],[44,.44],[49,.23],[55,.48],
    [59,.29],[66,.51],[73,.26],[78,.9],[82,.24],[90,.29],[94,.09],[98,.66],[100,.88],[106,.64],[110,.54],[115,0]],
  tourbillon: [[19,0],[23,1.37],[25,1.56],[31,1.27],[36,.44],[44,.82],[48,.52],[56,.25],[62,.4],[74,.68],
    [80,.53],[82,1.44],[86,.58],[95,.21],[100,.88],[102,1.5],[104,.68],[113,.43],[117,0]],
  projector: [[31,0],[35,.91],[40,1.05],[44,.62],[48,.3],[54,.47],[58,.16],[71,.33],[79,.41],[84,.27],
    [86,1.07],[90,.42],[94,0],[99,.37],[104,1.1],[107,.48],[110,.32],[114,0]],
  loom: [[43,0],[47,.9],[52,.84],[56,.57],[60,.39],[72,.47],[80,.36],[88,.51],[90,.98],[94,.36],
    [96,0],[100,.41],[106,.98],[111,.65],[115,0]],
  hummingbird: [[55.5,0],[56.5,.56],[60,.79],[67,.75],[74,.41],[80,.34],[88,.53],[93,.4],[94,.68],
    [96,.48],[99,.39],[107,.56],[109,.8],[115,.72],[119,.63],[120,0]],
};

export function voiceLevel(piece: Piece, seconds: number) {
  const curve = dynamics[piece];
  for (let i=1;i<curve.length;i++) {
    const a = curve[i-1], b = curve[i];
    if (a && b && seconds<=b[0]) return a[1] + (b[1]-a[1])*smooth((seconds-a[0])/(b[0]-a[0]));
  }
  return 0;
}

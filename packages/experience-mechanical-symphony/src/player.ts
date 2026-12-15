import { catalog } from "./catalog";
import type { Chapter, Frame, Mode, Piece, Quality, Study } from "./contract";
import { advanceOpening, clamp, cueAt, duration, melody, smooth, Transport, wrap } from "./motion";
import { Sound } from "./sound/live";
import { centered } from "./stage/composition";
import { defaultView } from "./stage/projection";

export type Panel = "study" | "camera" | "settings" | "sound" | "index" | null;

export function automaticQuality(): Quality {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (navigator.hardwareConcurrency <= 4 || (memory && memory <= 3)) return "performance";
  return coarse || devicePixelRatio > 1.75 ? "balanced" : "high";
}

type Recovery = "retry" | "module" | "reload";

export class Player {
  readonly sound = new Sound();
  transport = new Transport("turbofan");
  cover = true;
  panel: Panel = null;
  mode: Mode = "run";
  piece: Piece = "turbofan";
  study?: Study;
  shot = "cover";
  selected = "";
  view = defaultView();
  composition = centered;
  quality = automaticQuality();
  automatic = true;
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  effects = true;
  hidden = false;
  loading = true;
  message = "";
  error?: { message: string; recovery: Recovery };
  seen = new Set<Piece>();
  sequence = 0;
  split = 0;
  separation = 0;
  intro = 1;
  handoff = false;
  cinema = false;
  tracing = false;
  tour = false;
  runningTime = 0;
  photograph = false;
  rewound = false;
  optical = { lens: 60, focus: 1, aperture: 0 };
  pins: number[] = [...melody];
  card: number[] = [129,66,36,24,24,36,66,129];
  settings: Partial<Record<Piece, Record<string, number>>> = {};
  displayFrame?: Frame;
  revision = 0;
  private previous = NaN;
  private readonly listeners = new Set<() => void>();
  private readonly dials = new Set<() => void>();
  private lastReadout = 0;
  private traceTime = 0;
  private tourTime = 0;
  private remember?: { mode: Mode; shot: string; selected: string; handoff: boolean; view: ReturnType<typeof defaultView> };

  get chapter() { return this.transport.chapter; }
  get finale() { return this.chapter === "finale"; }
  get entry() { return catalog[this.chapter]; }
  get options() { return this.settings[this.piece] ??= {}; }
  get pattern() { return this.piece === "loom" ? this.card : this.pins; }
  private get clockOffset() { return this.chapter==="tourbillon" ? (this.options.clock ?? 36571) : 0; }
  get part() { return this.study?.parts.find(item => item.id === this.selected); }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  readout = (fn: () => void) => { this.dials.add(fn); return () => { this.dials.delete(fn); }; };
  snapshot = () => this.revision;
  notify = () => {
    this.revision++;
    for (const fn of this.listeners) fn();
    this.dial();
  };
  dial() {
    for (const fn of this.dials) fn();
  }

  enter(chapter: Chapter, cover: boolean) {
    this.sound.stop();
    this.sound.solo = -1;
    this.cover = cover;
    this.composition = centered;
    this.transport = new Transport(chapter);
    this.piece = chapter === "finale" ? cueAt(0).piece : chapter;
    this.study = undefined;
    this.error = undefined;
    this.message = "";
    this.previous = NaN;
    this.loading = true;
    this.hidden = false;
    this.panel = null;
    this.sequence++;
    this.photograph = false;
    this.rewound = false;
    this.displayFrame = undefined;
    this.restore(false);
    if (!cover && !this.finale) this.resetInspection();
    this.intro = cover || this.reduced || this.finale ? 1 : 0;
    this.runningTime = 0;
    this.cinema = !cover && !this.reduced;
    if (this.cinema) this.transport.start();
    this.notify();
  }

  mounted(study: Study, piece: Piece) {
    this.study = study;
    if (this.cover && !study.shots.cover) this.shot = "macro";
    this.piece = piece;
    this.error = undefined;
    if (this.loading) this.previous = this.sound.now;
    this.loading = false;
    for (const option of study.options ?? []) this.options[option.id] ??= option.initial;
    if (!this.cover && !this.finale) this.seen.add(piece);
    this.notify();
  }

  open(panel: Panel) {
    this.panel = this.panel === panel ? null : panel;
    this.notify();
  }

  skip() {
    this.intro = 1;
    this.cinema = false;
  }

  play() {
    const clock = this.transport;
    if (clock.playing) {
      clock.pause();
      this.sound.stop();
    } else if (!clock.reserve && clock.barrel) {
      this.panel = "study";
      this.message = `Turn the ${clock.barrel.winder} to wind the spring.`;
    } else {
      if (this.mode === "crank") this.mode = "run";
      this.rewound = false;
      this.previous = this.sound.now;
      clock.start();
    }
    this.notify();
  }

  stop() {
    this.skip();
    this.transport.pause();
    this.transport.seek(0);
    this.transport.stopped = true;
    this.rewound = false;
    this.sound.stop();
    this.tour = this.tracing = false;
    this.notify();
  }

  seek(time: number, audible = false) {
    const clock = this.transport;
    this.skip();
    if (clock.playing) this.sound.stop();
    clock.pause();
    const alignment = this.clockOffset;
    if (audible && !this.finale) this.sound.turn(this.piece,clock.time+alignment,time+alignment,this.pattern,false);
    this.rewound = time < clock.time;
    clock.seek(time);
    this.notify();
  }

  step(direction: number) {
    const time = this.transport.time;
    // Register the next perforations in the gate even after the operator
    // stopped the handwheel in the middle of the intermittent movement.
    if (this.chapter === "projector") {
      const frame = Math.round(time*24);
      const target = (frame+direction)/24;
      this.seek(target);
      if (direction>0) this.sound.turn("projector",frame/24,target,this.pattern,false);
    } else this.seek(time+direction*this.entry.step,direction>0);
  }

  jog(turns: number, winding = false) {
    if (winding && this.transport.barrel) {
      this.skip();
      const previous = this.transport.turns;
      this.transport.wind(Math.abs(turns));
      this.sound.turn(this.piece,previous,this.transport.turns,this.pattern,true);
      this.message = "";
      this.notify();
    } else {
      this.seek(this.transport.time+turns*this.entry.turn,true);
    }
  }

  rate(value: number) {
    const rate = clamp(value, this.finale ? .5 : .025, this.entry.maxRate);
    if (rate === this.transport.rate) return;
    // The old tempo still governed the interval since the last display frame.
    if (this.transport.playing) this.tick(false);
    this.sound.retime(this.transport.time+this.clockOffset);
    this.transport.rate = rate;
    this.notify();
  }

  setPins(pattern: number[]) {
    this.pins = pattern;
    this.sound.retime(this.transport.time);
    this.notify();
  }

  restore(publish = true) {
    this.skip();
    this.mode = "run";
    this.shot = this.cover ? "cover" : "hero";
    this.selected = "";
    this.tracing = this.tour = this.handoff = false;
    this.hidden = false;
    this.separation = 0;
    this.view = defaultView();
    this.remember = undefined;
    if (!publish) this.split = 0;
    if (publish) {
      this.panel = null;
      this.resetInspection();
      this.sequence++;
      this.notify();
    }
  }

  private resetInspection() {
    const settings = this.options;
    for (const id of ["casing","flow","body","cylinder"]) if (id in settings) settings[id] = 0;
  }

  direct(hold: boolean) {
    if (!this.finale || this.handoff === hold) return;
    this.handoff = hold;
    if (hold) this.shot = this.displayFrame?.shot ?? "hero";
    else this.sequence++;
    this.notify();
  }

  selectMode(mode: Mode) {
    this.skip();
    if (mode === "photo") {
      if (this.mode !== "photo") this.remember = { mode: this.mode, shot: this.shot, selected: this.selected, handoff: this.handoff, view: { ...this.view } };
      this.mode = "photo";
      this.panel = "camera";
      this.direct(true);
      this.tour = this.tracing = false;
      this.notify();
      return;
    }
    if (mode === "run") { this.restore(); return; }
    this.mode = mode;
    this.panel = "study";
    this.tracing = this.tour = false;
    this.view.isolate = false;
    this.separation = mode === "explode" ? .78 : 0;
    this.view.focus = this.view.lens = 0;
    if (mode === "crank") {
      this.transport.pause();
      this.sound.stop();
      this.selected = "";
      this.shot = "hero";
    } else if (mode === "follow") {
      this.selected = this.part?.id ?? this.study?.parts[0]?.id ?? "";
      this.tracing = !this.reduced;
      this.traceTime = 0;
      this.shot = "hero";
    } else {
      this.shot = mode;
      this.selected = "";
    }
    this.sequence++;
    this.notify();
  }

  endPhoto() {
    if (this.remember) Object.assign(this,this.remember);
    this.remember = undefined;
    this.sequence++;
    this.hidden = false;
    this.panel = null;
    this.notify();
  }

  preset(shot: string) {
    this.skip();
    this.shot = shot;
    this.view.lens = this.view.focus = 0;
    this.view.iris = -1;
    this.view.isolate = false;
    this.tracing = this.tour = false;
    this.selected = "";
    if (this.mode === "follow" || this.mode === "macro") this.mode = "run";
    this.sequence++;
    this.notify();
  }

  choose(id: string, track = false) {
    this.skip();
    this.selected = id;
    if (!track) {
      this.tracing = false;
      this.traceTime = 0;
    }
    this.view.focus = this.view.lens = 0;
    this.sequence++;
    this.notify();
  }

  nextPart(dir: number, auto = false) {
    const parts = this.study?.parts ?? [];
    const index = parts.findIndex(item => item.id === this.selected);
    const target = parts[wrap(index+dir,parts.length)];
    if (target) this.choose(target.id,auto);
  }

  setOption(id: string, value: number) {
    this.skip();
    if (id === "clock") this.sound.stop();
    this.options[id] = value;
    if (id === "cylinder") this.preset(value ? "cylinder" : "hero");
    else this.notify();
  }

  performExplosion() {
    this.selectMode("explode");
    this.panel = null;
    this.tour = true;
    this.tourTime = 0;
    this.notify();
  }

  replay() {
    this.transport.reset();
    this.message = "";
    this.sound.stop();
    this.restore(false);
    this.resetInspection();
    this.panel = null;
    this.sequence++;
    this.cinema = true;
    this.intro = this.finale || this.reduced ? 1 : 0;
    this.previous = this.sound.now;
    this.transport.start();
    this.notify();
  }

  changeQuality(quality: Quality, automatic = false) {
    this.automatic = automatic;
    if (quality !== this.quality) {
      this.quality = quality;
      this.loading = true;
      this.study = undefined;
      this.sound.stop();
    }
    this.notify();
  }

  motionPreference(reduced: boolean) {
    this.reduced = reduced;
    if (reduced) {
      this.skip();
      this.transport.pause();
      this.tour = this.tracing = false;
      this.sound.stop();
    }
    this.notify();
  }

  fail(message: string, recovery: Recovery = "retry") {
    this.error = { message, recovery };
    this.loading = false;
    this.sound.stop();
    this.notify();
  }

  rebase() { this.previous = this.sound.now; }

  tick(hidden: boolean) {
    const now = this.sound.now;
    const elapsed = now-this.previous;
    const dt = Number.isFinite(elapsed) && elapsed>=0 ? elapsed : 0;
    this.previous = now;
    const clock = this.transport;
    if (this.loading || this.error || hidden) return;
    const wasPlaying = clock.playing;
    const previous = clock.time;
    if (this.cover && !this.reduced) {
      this.runningTime += dt;
      if (this.piece === "turbofan") clock.time = this.runningTime * .027;
    } else if (wasPlaying) {
      this.runningTime += dt;
      const opening = this.intro < 1;
      this.intro = advanceOpening(clock,this.intro,dt,this.entry.opening);
      if (opening && this.intro === 1) {
        this.cinema = false;
        this.shot = this.study?.openingEnd ?? "hero";
        this.notify();
      }
    }
    if (wasPlaying && !clock.reserve && clock.barrel) {
      this.message = `Spring at rest. Wind the ${clock.barrel.winder} to play again.`;
    }
    if (this.tracing) {
      this.traceTime += dt;
      if (this.traceTime > 4.6) {
        this.traceTime = 0;
        this.nextPart(1,true);
      }
    }
    if (this.tour) {
      this.tourTime += dt;
      this.separation = smooth(this.tourTime/3)*smooth((8-this.tourTime)/3);
      if (this.tourTime >= 8) this.restore();
    }
    const distance = this.separation-this.split;
    this.split = this.reduced || Math.abs(distance)<.0001 ? this.separation :
      this.split+distance*(1-Math.exp(-dt*6));
    const proximity = this.mode==="macro" ? 1 : clamp((9-this.optical.focus)/8);
    this.sound.update(clock,this.finale ? this.pins : this.pattern,proximity,previous,this.clockOffset);
    if (wasPlaying !== clock.playing) this.notify();
    else if (Math.abs(now-this.lastReadout)>.066) {
      this.lastReadout = now;
      this.dial();
    }
  }

  pose(): Frame {
    const clock = this.transport;
    const inPhoto = this.mode === "photo" && this.remember;
    const mode = inPhoto && inPhoto.mode !== "run" ? inPhoto.mode : this.mode;
    return {
      mode, selected: this.selected, explode: this.split, intro: this.intro,
      time: clock.time, speed: clock.speed, playing: clock.playing,
      reduced: this.reduced, effects: this.effects, cover: this.cover,
      turns: clock.turns, reserve: clock.reserve, options: this.options, pattern: this.pattern, shot: this.shot,
    };
  }
}

export function timecode(t: number) {
  const seconds = Math.floor(clamp(t,0,duration));
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}

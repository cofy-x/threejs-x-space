import { initialSequence, transport, type Command, type Sequence } from "./sequence.ts";
import type { HangarSound } from "../sound";
import type { Part } from "../render/rig";

export const cameraModes = ["Cinematic", "Orbit", "Engineering", "Macro"] as const;
export const views = [
  "Three-quarter",
  "Front",
  "Side",
  "Rear",
  "Top",
  "Long lens",
  "Deck level",
  "Rear quarter",
] as const;
export const lighting = ["Rainy hangar", "Automotive studio", "Daylight inspection"] as const;
export const finishes = [
  "Original finish",
  "Obsidian black",
  "Brushed titanium",
  "Pearl ceramic",
  "Industrial weathering",
] as const;
export const qualities = ["High", "Balanced", "Performance"] as const;
export type Mode = (typeof cameraModes)[number];
export type Quality = (typeof qualities)[number];
export type Finish = (typeof finishes)[number];
export type Lighting = (typeof lighting)[number];
export type View = (typeof views)[number];
export type Drawer = "Camera" | "Mechanics" | "Studio" | "Photo" | "Settings" | "Fleet" | null;

export interface Controls {
  mode: Mode;
  view: View;
  macro: number;
  framing: number;
  drawer: Drawer;
  hidden: boolean;
  finish: Finish;
  light: Lighting;
  quality: Quality;
  effects: boolean;
  trace: boolean;
  reduced: boolean;
  sound: boolean;
  volume: number;
  exposure: number;
  focal: number;
  aperture: number;
  focus: number | null;
  saving: boolean;
}

interface Snapshot extends Controls {
  sequence: Sequence;
  parts: Part[];
  loading: boolean;
  error: string;
  notice: string;
}

export interface Telemetry {
  width: number;
  height: number;
  fps: number;
  calls: number;
  triangles: number;
  textures: number;
  geometries: number;
}

export class Director {
  private snapshot: Snapshot;
  private readonly listeners = new Set<() => void>();
  private elapsed = 0;
  private beforeFollow: Mode = "Orbit";
  // The render loop consumes the live sample. React only needs the transport
  // display at a modest rate, plus immediate notification on input.
  current: Snapshot;
  telemetry: Telemetry | null = null;
  distance = 5;
  focal = 41;
  savePhoto?: () => Promise<void>;
  audio?: HangarSound;

  constructor(reduced: boolean, portable: boolean) {
    this.snapshot = this.current = {
      sequence: initialSequence,
      mode: reduced ? "Engineering" : "Cinematic",
      view: "Three-quarter",
      macro: 0,
      framing: 0,
      drawer: null,
      hidden: false,
      finish: finishes[0],
      light: lighting[0],
      quality: portable ? "Balanced" : "High",
      effects: !reduced,
      trace: false,
      reduced,
      sound: false,
      volume: 0.65,
      exposure: 0,
      focal: 42,
      aperture: 4,
      focus: null,
      saving: false,
      parts: [],
      loading: true,
      error: "",
      notice: "",
    };
  }

  read = () => this.snapshot;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  set = (patch: Partial<Snapshot>, publish = true) => {
    this.current = { ...this.current, ...patch };
    if (patch.volume !== undefined) this.audio?.setVolume(patch.volume);
    if (publish) {
      this.snapshot = this.current;
      this.elapsed = 0;
      for (const fn of this.listeners) fn();
    }
  };

  view = (mode: Mode, options: Partial<Controls> = {}) => {
    const { sequence, framing } = this.current;
    this.set({
      sequence: { ...sequence, reel: null, follow: false },
      mode,
      framing: framing + 1,
      focus: null,
      ...options,
    });
  };

  send = (action: Command) => {
    const { sequence: before, reduced, framing } = this.current;
    const sequence = transport(before, action);
    if (sequence === before) return;
    if (action.type === "tick") this.audio?.sample(sequence, true);
    else if (
      action.type !== "select" &&
      action.type !== "follow" &&
      action.type !== "loop" &&
      action.type !== "takeover"
    ) {
      this.audio?.sample(sequence, false);
    }
    const changes: Partial<Snapshot> = { sequence };
    if (!sequence.selection && this.current.trace) changes.trace = false;
    const switched = sequence.machine !== before.machine;
    if (action.type === "showreel" || action.type === "load" || switched) {
      changes.mode = reduced && sequence.reel === null ? "Engineering" : "Cinematic";
      changes.view = "Three-quarter";
      changes.framing = framing + 1;
      changes.macro = 0;
      changes.focus = null;
      changes.drawer = null;
      changes.hidden = false;
      if (switched) {
        changes.parts = [];
        changes.loading = true;
      }
    }
    if (
      action.type === "takeover" ||
      (action.type === "tick" && before.reel !== null && sequence.reel === null)
    ) {
      changes.mode = "Orbit";
    }
    if (action.type === "pause" && before.reel !== null) {
      changes.mode = "Orbit";
      changes.framing = framing + 1;
    }
    if (action.type === "select" && action.name) changes.drawer = "Mechanics";
    if (action.type === "follow" && !before.follow && sequence.follow) {
      this.beforeFollow = this.current.mode;
      changes.mode = "Orbit";
    }
    if ((action.type === "select" || action.type === "follow") && before.follow && !sequence.follow) {
      // The tracked component can finish metres outside the assembled machine.
      changes.mode = this.beforeFollow;
      changes.framing = framing + 1;
      changes.focus = null;
    }
    if (
      action.type === "explode" &&
      !before.explode &&
      sequence.explode &&
      !sequence.follow &&
      (this.current.mode === "Orbit" || this.current.mode === "Macro")
    ) {
      changes.mode = "Engineering";
      changes.view = "Three-quarter";
      changes.framing = framing + 1;
    }
    if (action.type === "tick") this.elapsed += action.dt;
    this.set(changes, action.type !== "tick" || this.elapsed >= 1 / 30 || switched || !sequence.playing);
  };

  contextLost() {
    this.fail(new Error("The graphics context was lost. Close other graphics tabs and reload the bay."));
  }

  fail = (error: unknown) => {
    if (this.current.error) return;
    this.send({ type: "pause" });
    this.set({
      error: error instanceof Error ? error.message : "The graphics device stopped responding.",
      loading: false,
      hidden: false,
      drawer: null,
    });
  };

  recover() {
    const { reduced, sequence } = this.current;
    const next = new Director(reduced, false);
    next.beforeFollow = this.beforeFollow;
    next.set({
      ...this.current,
      sequence: transport(sequence, { type: "pause" }),
      parts: [],
      loading: true,
      saving: false,
      error: "",
      sound: false,
      focus: null,
      notice: "",
      drawer: null,
      hidden: false,
    });
    return next;
  }
}

export type Settings = Director["current"];

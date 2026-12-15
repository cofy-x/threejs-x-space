import type { Group, PerspectiveCamera, MeshPhysicalMaterial, MeshPhysicalMaterialParameters, Object3D } from "three";

export const pieces = ["turbofan", "v12", "tourbillon", "projector", "loom", "hummingbird"] as const;
export type Piece = (typeof pieces)[number];
export type Chapter = Piece | "finale";
export type Quality = "high" | "balanced" | "performance";
export type Mode = "run" | "crank" | "explode" | "section" | "follow" | "macro" | "photo";
export type Point = readonly [number, number, number];

export type Finish =
  | "aluminium" | "titanium" | "steel" | "polished" | "iron" | "blued" | "oxide"
  | "brass" | "bronze" | "rose" | "gold" | "enamel" | "ceramic" | "carbon"
  | "rubber" | "walnut" | "glass" | "sapphire" | "ruby" | "leather" | "silk"
  | "paint" | "concrete" | "feather" | "pearl" | "geneva" | "sunburst";

export interface Workshop {
  quality: Quality;
  /** Load the chosen film directly when the next instrument is queued. */
  initial?: Readonly<Record<string, number>>;
  /** Shared per finish and material parameters within this study. Clone before animating. */
  material: (finish: Finish, overrides?: MeshPhysicalMaterialParameters) => MeshPhysicalMaterial;
  /** Load a local GLB with raw Blender materials. Replace them as appropriate. */
  load: (url: string) => Promise<Group>;
}

/** Y up. Vertical framing at 16:9, using a fixed 24 mm sensor height. */
export interface Shot {
  eye: Point;
  target: Point;
  lens: number;
  focus?: number; // camera-space distance, defaults to eye-to-target
  aperture?: number; // depth of field strength, typically 0–1
  roll?: number; // radians
  portrait?: Shot;
}

export interface Part {
  id: string;
  name: string;
  detail: string;
  /** One assembly or several related pieces. Used for picking, highlighting and isolation. */
  nodes: readonly Object3D[];
  shot: Shot;
  /** Follow a moving assembly without the usual damping between still views. */
  tracking?: boolean;
  /** Frame fine filaments that disappear when fitted to their full length. */
  isolatedShot?: Shot;
  /** Dragging this assembly turns the mechanism or stores spring energy. */
  drag?: "crank" | "wind";
}

export interface Frame {
  time: number; // absolute mechanical seconds, seekable in both directions
  interval?: number; // filtered time between exposures, in seconds
  speed: number; // actual playback multiplier, zero when held
  playing: boolean;
  reduced: boolean;
  effects: boolean;
  mode: Mode;
  selected: string; // part id or empty
  isolated?: boolean; // only the selected assembly is visible
  shot: string; // preset name or empty
  explode: number; // smoothed 0 to 1
  intro: number; // 0 to 1 during the opening, 1 outside
  cover: boolean; // exhibition title image
  reserve: number; // remaining energy 0 to 1
  turns: number; // accumulated key turns
  options: Readonly<Record<string, number>>; // settings, including zero-based choice indices
  pattern: readonly number[]; // bit mask per step
}

export interface Option {
  id: string;
  label: string;
  initial: number;
  choices?: readonly string[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface Study {
  /** Only the actual machine. Controller handles clipping, isolation and selection. */
  model: Group;
  /** Environment, grounding, lights and dust, independent of the section plane. */
  set: Group;
  shots: { hero: Shot; macro: Shot; section: Shot; explode: Shot; [name: string]: Shot };
  /** Opening camera stops, inclusive of start and end. */
  opening: readonly (Shot & { at: number })[];
  /** Preset held at the end of the opening. Defaults to the full view. */
  openingEnd?: string;
  /** Ordered along the transmission. */
  parts: readonly Part[];
  options?: readonly Option[];
  /** The default cut keeps points with normal.dot(p) + offset >= 0. */
  cut?: { normal: Point; offset?: number; range?: number };
  update: (frame: Frame) => void;
  /** Adjust the set to the point of view after the lens and optical axis are composed. */
  beforeRender?: (camera: PerspectiveCamera) => void;
  /** A second view of the same pose during an opening. update restores the exterior. */
  readonly reveal?: { weight: number; uncover(): void };
  /** Optional short live readout in the inspection drawer. */
  reading?: (frame: Frame) => string;
  /** Optional additional cleanup. Scene geometry, materials and textures are disposed centrally. */
  dispose?: () => void;
  exportFabric?: () => void;
  /** A late media decode may invalidate an otherwise stationary frame. */
  readonly revision?: number;
  /** Resolves when the media requested by the latest pose is present. */
  ready?: () => Promise<void>;
}

export type Build = (workshop: Workshop) => Promise<Study>;

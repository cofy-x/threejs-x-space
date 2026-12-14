import type * as T from "three";
import type { Game, Interaction } from "../game";
import type { Fitting } from "./layout";

// An action has a normalized phase. Before and after are immutable snapshots.
// The game commits only when the full interaction has finished.
export interface Motion {
  id: Interaction;
  from: Game;
  to: Game;
  progress: number;
}
export interface Frame {
  game: Game;
  motion: Motion | null;
  time: number;
  dt: number;
  reduced: boolean;
  dusk: number; // smoothly changes from 0 at the first stop to 1 at blue hour
  finale: number; // seconds since delivery, -1 before, 0..18 during the film
  camera: T.PerspectiveCamera;
  actor: T.Group;
  liftY: number;
}
export interface RunCycle {
  speed: number; // 0..1
  backward?: boolean;
  distance: number; // total world units walked
  slope: number; // rise per unit traveled in the direction of motion
  turn: number; // signed turn, -1..1
  edge: boolean;
  heading: number; // around Y, 0 faces +Z
  station: Fitting | null;
  contact: T.Vector3; // current socket center or grip position in world space
}
export type Metal = "brass" | "copper" | "iron";
export type Surface = Metal | "stone" | "slate" | "plaster" | "tile" | "wood" | "bark" | "grass" | "rock" | "leaf" | "fabric" | "rope" | "paper" | "paint" | "leather" | "glass" | "water";
export interface Materials {
  get(kind: Surface, color?: string): T.MeshStandardMaterial;
  glow(color: string, intensity: number): T.MeshStandardMaterial;
}

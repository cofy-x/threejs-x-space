import type { Scene, Vector3 } from "three";
import type { Surfaces } from "./surfaces";

/** Linear intensity in candela, radius in metres. */
export interface Emitter {
  position: Vector3;
  color: number;
  intensity: number;
  radius: number;
  direction?: Vector3;
}

export interface World {
  scene: Scene;
  surfaces: Surfaces;
  lights: Emitter[];
}

export { lane } from "./walk";

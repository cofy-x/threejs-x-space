import * as T from "three";
import { driver } from "./cab/driver";
import { contactShadow, exterior } from "./cab/exterior";
import { linkage, windows } from "./cab/glass";
import { interior } from "./cab/interior";
import { grain } from "./cab/parts";
import { rearView } from "./cab/rear-view";

interface CabState {
  time: number;
  speed: number;
  distance: number;
  steer: number;
  brake: boolean;
  door: number;
  dome: number;
  phase: number;
  inside: boolean;
}

export function createCab(scene: T.Scene, background: T.Texture) {
  const root = new T.Group();
  root.name = "Red taxi";
  scene.add(root);
  const door = new T.Group();
  door.position.set(-0.85, 0, 0.13);
  root.add(door);
  const noise = grain();
  const base = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.53,
  });
  const shell = exterior(root, door, base, noise);
  contactShadow(root);
  const trim = base.clone();
  trim.roughness = 0.73;
  trim.color.setHex(0xa0abb2);
  // Interior details cannot be seen in the road reflection below the sills.
  const seats = new T.Group();
  seats.userData.noReflection = true;
  root.add(seats);
  const cabin = interior(scene, seats, trim, noise);
  const animate = driver(seats, trim);
  const sweep = linkage(root, base);
  const panes = windows(root, door, background);
  return {
    root,
    ...rearView(root),
    glass: panes.glass,
    update(state: CabState) {
      const { time, speed, distance, steer, brake, phase, dome, inside } = state;
      door.rotation.y = -1.18 * state.door;
      shell(distance, steer, brake, time);
      cabin(time, distance, speed, steer, dome, inside);
      animate(time, steer, state.door);
      sweep(phase);
      panes.update(time, speed, phase, inside);
    },
  };
}

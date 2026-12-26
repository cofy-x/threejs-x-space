import * as T from "three";
import { center } from "./layout.ts";
import { rig } from "./boat/crew.ts";
import { buildHull } from "./boat/hull.ts";
import { wetWood } from "./boat/timber.ts";

export interface BoatState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  blade: T.Vector3;
  stroke: number;
}

function lane(z: number) {
  // Average the center line over the waterline length before applying yaw.
  return 0.5 * center(z) + 0.25 * (center(z + 2.5) + center(z - 2.5)) + 0.38 * Math.sin(0.123 * z);
}

export function buildBoat(scene: T.Scene) {
  const group = new T.Group();
  group.name = "Sculling boat";
  const wood = wetWood();
  const hull = buildHull();
  hull.shadeHull();
  group.add(hull.mesh(wood));
  const pose = rig(group, wood);
  scene.add(group);
  return (time: number, z: number, speed: number): BoatState => {
    const phase = time * 2.264 + 0.14 * Math.sin(0.85 * time) + 0.057 * Math.sin(time * 4.528);
    const stern = z - 2.4;
    const effort = T.MathUtils.smoothstep(Math.min(Math.abs(stern), Math.abs(stern + 45)), 2, 6.6);
    const stroke = effort * Math.abs(Math.cos(phase));
    const x = lane(z);
    const yaw = Math.atan2(lane(z + 1) - lane(z - 1), 2) + 0.013 * effort * Math.sin(phase - 0.45);
    group.position.set(x, 0.009 * Math.sin(1.72 * time) + 0.004 * Math.sin(phase * 2 - 0.68), z);
    group.rotation.set(
      0.004 * Math.sin(1.137 * time) + 0.003 * effort * Math.sin(phase * 2 - 0.71),
      yaw,
      0.006 * Math.sin(2.044 * time) - 0.014 * effort * Math.sin(phase - 0.57),
      "YXZ",
    );
    const blade = pose(phase, effort);
    return { x, z, yaw, speed, blade, stroke };
  };
}

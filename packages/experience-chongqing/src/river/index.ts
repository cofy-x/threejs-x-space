import { Group, type PerspectiveCamera, type Scene } from "three";
import { banks, bridge } from "./bridge";
import { Blocks, skyline } from "./city";
import { Lights, Structure } from "./geometry";
import { terraces } from "./terraces";
import { channel } from "./water";

export function createRiver(scene: Scene, mobile: boolean) {
  const group = new Group();
  group.name = "River";
  scene.add(group);
  const time = { value: 0 };
  const steel = new Structure();
  const foreground = new Structure();
  const blocks = new Blocks();
  const lights = new Lights();
  const cars = new Lights();
  skyline(blocks, steel, lights, mobile);
  bridge(steel, lights, cars);
  banks(steel, lights, cars, foreground);
  terraces(group, time, foreground, cars, mobile);
  blocks.add(group, time, true);
  steel.add(group, true);
  lights.add(group, time, true);
  cars.add(group, time);
  foreground.add(group);
  const move = channel(group, time, mobile);
  return (seconds: number, camera: PerspectiveCamera) => {
    // Past the last masonry return the opening is two metres wide.
    // Even a sideways look from the far end of the slot misses that opening.
    const { x, z } = camera.position;
    group.visible = z < 3.5 && (z <= 0 || x > -3.4);
    time.value = seconds;
    move();
  };
}

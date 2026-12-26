import { Color, MeshBasicMaterial, type Texture } from "three";
import type { World } from "../world";
import { Prints } from "./atlas";
import { Facade, type Update } from "./facade";
import { homes } from "./homes";
import { kitchen } from "./kitchen";
import { servicePole } from "./utilities";
import { Shades } from "./shades";
import { weatherPaint } from "./patina";

export function createStreet(world: World, map: Texture) {
  const updates: Update[] = [];
  weatherPaint(world.plain);
  const prints = new Prints();
  const shades = new Shades();
  const lamp = new MeshBasicMaterial({ color: new Color(13, 7, 2.7) });
  for (const face of world.faces) {
    const local = new Facade(world, face, prints, updates, lamp);
    if (face.id === "parapet") servicePole(local);
    if (face.kind === "stone") continue;
    if (face.kind === "shop") kitchen(local);
    homes(local, shades);
  }
  updates.push(prints.mount(world.scene, map));
  shades.mount(world.scene, updates);
  return (time: number) => {
    for (const update of updates) update(time);
  };
}

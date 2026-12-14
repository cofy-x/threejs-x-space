import * as T from "three";
import type { Frame, Materials } from "./types.ts";
import { Batch, Finishes, Random } from "./islands/workshop.ts";
import { driftstone, geology, islands, paving, suspension } from "./islands/terrain.ts";
import { windGarden } from "./islands/wind-garden.ts";
import { postOffice } from "./islands/post.ts";
import { observatory } from "./islands/observatory.ts";
import { landing } from "./islands/landing.ts";
import { afterRain } from "./islands/weather.ts";
import { garden } from "./islands/botany.ts";

export function createIslands(model: T.Group, materials: Materials) {
  const root = new T.Group(),
    palette = new Finishes(materials);
  root.name = "Cloudline Isles";
  const updates = islands.map((island, id) => {
    const town = new T.Group(),
      foreground = new T.Group(),
      bearing = new T.Group();
    town.name = island.name;
    town.position.y = island.floor;
    root.add(town);
    town.add(foreground, bearing);
    const pinion = new T.Group(),
      satellite = new T.Group();
    bearing.name = "Keel bearing";
    pinion.name = "Outboard pinion";
    satellite.name = "Loose stone";
    town.add(pinion, satellite);
    foreground.name = "Courtyard details";
    const main = new Batch(),
      close = new Batch(),
      rotor = new Batch();
    const gear = new Batch(),
      debris = new Batch();
    const r = new Random(1905 + id * 871);
    const { rim, ox, oz } = geology(id, island, main, r);
    paving(id, island, main, close, r);
    const { y, axle } = suspension(id, main, rotor, gear, island, ox, oz, r);
    bearing.position.set(ox, y, oz);
    pinion.position.set(...axle);
    garden(id, island, rim, main, close, r);
    const clock = id === 0 ? postOffice(town, model, palette, main, close, r) : null;
    if (id === 3) landing(main, close, r);
    const pump = id === 1 ? windGarden(town, model, palette, main, close, r) : null;
    const transit = id === 2 ? observatory(town, model, palette, main, close, r) : null;
    const spot = driftstone(id, debris, r);
    satellite.position.set(...spot);
    main.addTo(town, palette);
    gear.addTo(pinion, palette);
    debris.addTo(satellite, palette);
    close.addTo(foreground, palette);
    rotor.addTo(bearing, palette);
    // Keep building silhouettes, trees and the island structure in the sun
    // map even on wide establishing shots. Small fittings stop casting when
    // their shadows fall below a few texels.
    const focus = new T.Vector3(island.center[0], island.floor, island.center[1]);
    const secondary: T.Mesh[] = [];
    town.traverse((node) => {
      if (
        node instanceof T.Mesh &&
        node.castShadow &&
        ["brass", "paint", "bark", "leaf", "fabric", "cloth"].includes(node.name)
      )
        secondary.push(node);
    });
    let nearby = true;
    return (frame: Frame) => {
      clock?.(frame);
      pump?.(frame);
      transit?.(frame);
      const distance = focus.distanceTo(frame.camera.position);
      const factor = Math.min(1.33, frame.camera.projectionMatrix.elements[5] * 0.467);
      const show = distance < 17.7 * factor;
      if (nearby !== show) {
        nearby = show;
        foreground.visible = show;
        for (const piece of secondary) piece.castShadow = show;
      }
      const t = frame.reduced ? 0 : frame.time;
      bearing.rotation.y = (id % 2 ? -1 : 1) * t * (0.099 + id * 0.013);
      pinion.rotation.y = (Math.PI * 2) / 3 - Math.PI / 8 - (bearing.rotation.y * 24) / 8;
      satellite.position.y = spot[1] + 0.139 * Math.sin(id * 1.9 + t * 0.672);
      satellite.rotation.y = t * (id % 2 ? 0.092 : -0.063);
    };
  });
  const weather = afterRain(root);
  return {
    root,
    update(frame: Frame) {
      weather(frame);
      palette.update(frame.reduced ? 0 : frame.time, frame.dusk);
      updates.forEach((step) => step(frame));
    },
  };
}

import { FogExp2, Color } from "three";
import { createWorld } from "./world";
import { loadSurfaces } from "./surfaces";
import { buildHomes } from "./homes";
import { buildBanks } from "./banks";
import { buildTrees } from "./trees";
import { makeSky } from "./render/sky";

export async function buildWorld() {
  const w = createWorld();
  const s = await loadSurfaces();
  const sky = makeSky();
  w.scene.fog = new FogExp2(new Color(0.64, 0.729, 0.76), 0.023);
  w.scene.add(sky);
  const update = [buildHomes(w, s), buildBanks(w, s), buildTrees(w, s)];
  w.finish();
  return {
    ...w,
    sky,
    animate(time: number) {
      for (const tick of update) tick(time);
    },
  };
}

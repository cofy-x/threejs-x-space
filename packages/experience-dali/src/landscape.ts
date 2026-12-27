import * as T from "three";
import { sun } from "./world.ts";
import { sky } from "./landscape/atmosphere.ts";
import { ridges } from "./landscape/ridges.ts";
import { lake } from "./landscape/lake.ts";
import { refraction } from "./landscape/refraction.ts";
import { reflection } from "./landscape/reflection.ts";
import towersUrl from "./assets/towers.webp?url";
import shadowUrl from "./assets/shadow.webp?url";
import reliefUrl from "./assets/cangshan.webp?url";
import rippleUrl from "./assets/ripples.webp?url";

export { cloudGLSL } from "./landscape/atmosphere.ts";

// A pending load can finish after another instance mounts on a new canvas.
const decks = new WeakMap<T.Scene, T.Texture>();
export function cloudUniforms(scene: T.Scene) {
  return { lowDeck: { value: decks.get(scene) ?? null } };
}

// Maximum screen height of rays below the horizon. Include the higher
// corner for banked turns and allow for the small refraction offset.
function lakeExtent(camera: T.PerspectiveCamera) {
  if (camera.position.z > -178) return 0;
  const m = camera.matrixWorld.elements;
  const sx = 1 / camera.projectionMatrix.elements[0];
  const sy = 1 / camera.projectionMatrix.elements[5];
  const west = m[10] + sx * Math.abs(m[2]) + sy * Math.abs(m[6]);
  if (camera.position.z > -230 && west <= 0) return 0;
  const horizon = (m[9] + sx * Math.abs(m[1])) / Math.max(0.001, sy * m[5]);
  return T.MathUtils.clamp(0.54 + 0.5 * horizon, 0, 1);
}

export async function landscape(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  mobile: boolean,
) {
  const loader = new T.TextureLoader();
  const [towers, shadow, relief, waves] = await Promise.all([
    loader.loadAsync(towersUrl),
    loader.loadAsync(shadowUrl),
    loader.loadAsync(reliefUrl),
    loader.loadAsync(rippleUrl),
  ]);
  shadow.wrapS = shadow.wrapT = waves.wrapS = waves.wrapT = towers.wrapS = T.RepeatWrapping;
  relief.flipY = false;
  decks.set(scene, shadow);
  const mirror = reflection(mobile);
  const uniforms = {
    ...cloudUniforms(scene),
    solar: { value: sun },
    seconds: { value: 0 },
    towers: { value: towers },
    relief: { value: relief },
    waves: { value: waves },
  };
  const anchor = { value: 0 };
  const bed = refraction(mobile);
  const water = lake({ ...uniforms, ...mirror.uniforms, ...bed.uniforms, anchor }, mobile);
  const waterScene = new T.Scene();
  waterScene.add(water);
  const backdrop = [sky(uniforms), ridges(uniforms, mobile)];
  scene.add(...backdrop);
  let extent = 0;
  return {
    update(time: number) {
      uniforms.seconds.value = time;
      anchor.value = Math.round(camera.position.x);
      extent = lakeExtent(camera);
      if (extent) mirror.update(renderer, scene, camera, time);
    },
    composite: () => {
      if (extent) bed.composite(renderer, camera, waterScene, extent);
    },
    dispose() {
      bed.dispose();
      scene.remove(...backdrop);
      for (const mesh of [...backdrop, water]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      for (const texture of [towers, shadow, relief, waves]) texture.dispose();
      decks.delete(scene);
      mirror.dispose();
    },
  };
}

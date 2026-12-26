import { runoff } from "./runoff";
import { alley } from "./alley";
import { createWorld } from "./world";
import { loadSurfaces } from "./surfaces";
import { createSky, ridges } from "./render/sky";
import { loadPrints } from "./street/atlas";
import { createStreet } from "./street";
import { createFoliage } from "./foliage";

export async function buildWorld() {
  const [sky, surfaces, prints] = await Promise.all([createSky(), loadSurfaces(), loadPrints()]);
  const world = createWorld();
  world.scene.add(sky);
  ridges(world.scene);
  alley(world, surfaces);
  const street = createStreet(world, prints);
  const foliage = createFoliage(world);
  world.finish();
  const drip = runoff(world.scene);
  return {
    ...world,
    sky,
    surfaces,
    animate(seconds: number) {
      street(seconds);
      drip(seconds);
      foliage(seconds);
      const clock = sky.material.uniforms.clock;
      if (clock) clock.value = seconds;
    },
  };
}

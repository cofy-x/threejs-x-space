import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Scene } from "three";
import { buildArchitecture } from "./architecture";
import { buildProps } from "./props";
import { buildGarden } from "./garden";
import { createSky } from "./render/sky";
import { loadSurfaces } from "./surfaces";
import { lane, type World } from "./world";

function pavement() {
  const geometry = new BufferGeometry();
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  for (let z = 34; z >= -66; z -= 0.25) {
    const first = positions.length / 3;
    for (const side of [-2.065, 2.065]) {
      positions.push(lane(z) + side, 0, z);
      uvs.push(side, -z);
    }
    if (first > 0) indices.push(first - 2, first - 1, first, first, first - 1, first + 1);
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ color: 0x37383a }));
}

export async function buildWorld() {
  const [surfaces, sky] = await Promise.all([loadSurfaces(), createSky()]);
  const world: World = { scene: new Scene(), surfaces, lights: [] };
  const road = pavement();
  world.scene.add(road, sky);
  buildArchitecture(world);
  buildProps(world);
  buildGarden(world);
  return { ...world, sky, road };
}

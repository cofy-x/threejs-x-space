import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";

export interface SurfaceFinish {
  map: Texture;
  bumpMap: Texture;
  bumpScale: number;
  roughnessMap: Texture;
  roughness: number;
}

export interface RoadMaps {
  albedo: Texture;
  relief: Texture;
}

export interface Surfaces {
  plaster: SurfaceFinish;
  block: SurfaceFinish;
  concrete: SurfaceFinish;
  gutter: SurfaceFinish;
  wood: SurfaceFinish;
  tile: SurfaceFinish;
  cover: RoadMaps;
  road: RoadMaps & { puddles: Texture };
}

/** The architecture uses metres as UV units. The road uses two distinct scales in its shader. */
export async function loadSurfaces(): Promise<Surfaces> {
  const loader = new TextureLoader();
  const load = async (file: string, color: boolean, width = 1, height = 1) => {
    const url = new URL(`./assets/surfaces/${file}`, import.meta.url);
    const texture = await loader.loadAsync(url.href);
    texture.name = file;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / width, 1 / height);
    texture.anisotropy = file.includes("-detail") ? 1 : 4;
    if (color) texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const finish = async (name: string, width: number, height: number, bumpScale: number) => {
    const [map, detail] = await Promise.all([
      load(`${name}.webp`, true, width, height),
      load(`${name}-detail.webp`, false, width, height),
    ]);
    // MeshStandardMaterial takes bump height from red and roughness from green.
    return { map, bumpMap: detail, bumpScale, roughnessMap: detail, roughness: 1 };
  };
  const roadMaps = async (name: string) => {
    const [albedo, relief] = await Promise.all([load(`${name}.webp`, true), load(`${name}-relief.jpg`, false)]);
    return { albedo, relief };
  };

  const [plaster, block, concrete, gutter, wood, tile, cover, asphalt, puddles] = await Promise.all([
    finish("plaster", 6, 6, 0.52),
    finish("block", 6.4, 2.4, 0.76),
    finish("concrete", 2, 2, 0.62),
    finish("gutter", 3.6, 0.33, 0.48),
    finish("wood", 2, 3, 0.46),
    finish("tile", 1, 1, 0.29),
    roadMaps("cover"),
    roadMaps("asphalt"),
    load("puddles.webp", false),
  ]);
  return { plaster, block, concrete, gutter, wood, tile, cover, road: { ...asphalt, puddles } };
}

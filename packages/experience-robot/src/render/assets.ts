import {
  CubeUVReflectionMapping,
  Data3DTexture,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  Mesh,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  TextureLoader,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Machine } from "../state/sequence";
import { Rig } from "./rig";

const paths = {
  vortex: new URL("../assets/vortex.glb", import.meta.url).href,
  titan: new URL("../assets/titan.glb", import.meta.url).href,
  seraph: new URL("../assets/seraph.glb", import.meta.url).href,
  onyx: new URL("../assets/onyx.glb", import.meta.url).href,
  hangar: new URL("../assets/hangar.glb", import.meta.url).href,
  panorama: new URL("../assets/bay.hdr", import.meta.url).href,
  reflections: new URL("../assets/bay-reflections.webp", import.meta.url).href,
  diffuse: new URL("../assets/diffuse.bin", import.meta.url).href,
  milling: new URL("../assets/milling.png", import.meta.url).href,
  stock: new URL("../assets/stock.webp", import.meta.url).href,
  concrete: new URL("../assets/concrete.jpg", import.meta.url).href,
  apron: new URL("../assets/apron.webp", import.meta.url).href,
  weather: new URL("../assets/weather.webp", import.meta.url).href,
};

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loader = new TextureLoader();

async function buffer(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Asset unavailable (${response.status})`);
  return response.arrayBuffer();
}

export async function loadRig(id: Machine, signal: AbortSignal) {
  const file = await gltf.parseAsync(await buffer(paths[id], signal), "");
  const clip = file.animations[0];
  if (!clip) throw new Error("The drive sequence is missing.");
  const rig = new Rig(file.scene, clip);
  await rig.loadDetail(file.parser);
  return rig;
}

async function tile(url: string) {
  const t = await loader.loadAsync(url);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}

// Keep bright softboxes within the sRGB atlas while preserving the dark interior.
// scripts/cards.mjs uses the same scale when exporting the CubeUV texture.
export const reflectionRange = 24;

export async function loadBay(signal: AbortSignal, hdr = true) {
  const [hall, reflections, indirect, milling, stock, concrete, apron, weather] = await Promise.all([
    buffer(paths.hangar, signal).then((data) => gltf.parseAsync(data, "")),
    hdr ? new RGBELoader().loadAsync(paths.panorama) : loader.loadAsync(paths.reflections),
    buffer(paths.diffuse, signal),
    tile(paths.milling),
    tile(paths.stock),
    tile(paths.concrete),
    tile(paths.apron),
    tile(paths.weather),
  ]);
  reflections.mapping = hdr ? EquirectangularReflectionMapping : CubeUVReflectionMapping;
  if (!hdr) {
    reflections.colorSpace = SRGBColorSpace;
    reflections.generateMipmaps = false;
    reflections.minFilter = LinearFilter;
  }
  if (indirect.byteLength !== 65520) throw new Error("Invalid light volume.");
  const probe = new Data3DTexture(new Uint16Array(indirect), 13 * 6, 7, 15);
  probe.type = HalfFloatType;
  probe.format = RGBAFormat;
  probe.minFilter = probe.magFilter = LinearFilter;
  probe.needsUpdate = true;
  return {
    hall: hall.scene,
    reflections,
    probe,
    milling,
    stock,
    concrete,
    apron,
    weather,
    dispose() {
      release(hall.scene);
      for (const texture of [reflections, probe, milling, stock, concrete, apron, weather])
        texture.dispose();
    },
  };
}

export type Bay = Awaited<ReturnType<typeof loadBay>>;
export interface SurfaceMaps {
  probe: Data3DTexture;
  stock: Texture;
  milling: Texture;
}

export function release(root: Object3D, keepMaterials = false) {
  const resources = new Set<{ dispose(): void }>();
  root.traverse((child) => {
    if (child instanceof Mesh) {
      resources.add(child.geometry);
      if (!keepMaterials) {
        for (const material of [child.material].flat()) resources.add(material);
      }
    }
  });
  for (const x of resources) x.dispose();
}

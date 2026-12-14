import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createHeadlands, createShoal } from "./reef/open-water";
import { createMidden } from "./reef/midden";
import { createFlora } from "./reef/flora";
import { createGround } from "./reef/ground";

export async function createReef(mobile: boolean) {
  const root = new T.Group();
  root.name = "Shallow reef";
  const loader = new T.TextureLoader();
  const model = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [source, rockColor, rockRelief, sandColor, sandRelief] = await Promise.all([
    model.loadAsync(
      mobile
        ? new URL("./assets/reef/shelf-lite.glb", import.meta.url).href
        : new URL("./assets/reef/limestone.glb", import.meta.url).href,
    ),
    loader.loadAsync(new URL("./assets/reef/limestone-color.webp", import.meta.url).href),
    loader.loadAsync(new URL("./assets/reef/limestone-relief.webp", import.meta.url).href),
    loader.loadAsync(new URL("./assets/reef/sand-color.webp", import.meta.url).href),
    loader.loadAsync(new URL("./assets/reef/sand-relief.webp", import.meta.url).href),
  ]);
  const maps = [rockColor, rockRelief, sandColor, sandRelief];
  for (const texture of maps) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = mobile ? 2 : 4;
  }
  rockColor.colorSpace = sandColor.colorSpace = T.SRGBColorSpace;
  const { anchors, contact, stone } = createGround(
    root,
    mobile,
    source.scene,
    rockColor,
    rockRelief,
    sandColor,
    sandRelief,
  );
  createMidden(root, mobile, rockColor, anchors, contact);
  root.add(createHeadlands(mobile, stone));
  const clock = { value: 0 };
  root.add(createFlora(mobile, anchors, contact, rockColor, clock));
  root.userData.cameraObstacles = [
    new T.Sphere(new T.Vector3(-2.27, 0.41, 2.43), 0.55),
    new T.Sphere(new T.Vector3(1.09, 0.26, 2.95), 0.57),
    new T.Sphere(new T.Vector3(0.59, 0.19, 3.19), 0.49),
  ];
  const swim = createShoal(root, clock);

  return {
    root,
    update(ambientSeconds: number) {
      clock.value = ambientSeconds;
      swim(ambientSeconds);
    },
    dispose() {
      const materials = new Set<T.Material>();
      root.traverse((object) => {
        if (object instanceof T.Mesh) {
          object.geometry.dispose();
          materials.add(object.material);
          if (object.customDepthMaterial) materials.add(object.customDepthMaterial);
        }
        if (object instanceof T.InstancedMesh) object.dispose();
      });
      materials.forEach((material) => material.dispose());
      maps.forEach((texture) => texture.dispose());
      contact.texture.dispose();
    },
  };
}

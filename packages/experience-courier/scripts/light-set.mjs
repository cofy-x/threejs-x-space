// Loaded by bake_irradiance.py through the local development server. Extract
// geometry from the same builders as the game, before distance culling.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import buildingsUrl from "../src/assets/islands.glb?url";
import shipUrl from "../src/assets/ship.glb?url";
import { createIslands } from "../src/art/islands.ts";
import { createMachines } from "../src/art/machines.ts";
import { createMaterials, materialUrls } from "../src/art/materials.ts";

const dynamic = new Set([
  "Hinged timber span", "Steel truss span", "Travelling floor", "Counterweight",
  "Hydraulic piston", "Telescoping sleeve", "The last daylight", "MillRotor",
  "lift cradle", "Glass bell", "Planetarium", "PostVane", "Fresnel assembly",
]);

export async function survey() {
  const gltf = new GLTFLoader(), loader = new T.TextureLoader();
  const [{scene: islands}, {scene: ship}, surface, relief] = await Promise.all([
    gltf.loadAsync(buildingsUrl), gltf.loadAsync(shipUrl),
    ...materialUrls.map(url=>loader.loadAsync(url)),
  ]);
  const palette = createMaterials(surface, relief, 1);
  const staticSet = createIslands(islands, palette);
  const machinery = createMachines(ship, palette);
  const vertices = [], p = new T.Vector3();
  const c = new T.Color(), rgb = new T.Color(), matrix = new T.Matrix4();
  function gather(mesh, lamps) {
    if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial || mesh.material.transparent) return;
    for (let n = mesh; n; n=n.parent) {
      if (dynamic.has(n.name) || n === machinery.ship) return;
    }
    const {position, color} = mesh.geometry.attributes, index = mesh.geometry.index;
    const count = index?.count ?? position.count;
    const emission = !lamps ? 0 : mesh.name === "lamp" ? 10 : mesh.name === "pane" ? 4.5 : 0;
    const model = new T.Matrix4();
    for (let instance=0; instance < (mesh.isInstancedMesh ? mesh.count : 1); instance++) {
      model.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(instance,matrix);
        model.multiply(matrix);
      }
      for (let i=0; i<count; i+=3) {
        rgb.setRGB(0,0,0);
        for (let v=0; v<3; v++) {
          const k = index?.getX(i+v) ?? (i+v);
          p.fromBufferAttribute(position,k).applyMatrix4(model);
          vertices.push(p.x,p.y,p.z);
          if (color) rgb.add(c.fromBufferAttribute(color,k));
        }
        if (color) rgb.multiplyScalar(1/3);
        else rgb.setRGB(1,1,1);
        const m = mesh.material;
        // Approximate the integrated reflectance of small repeat textures.
        rgb.multiply(m.color).multiplyScalar((m.map ? .77 : .94) * (1 - m.metalness * .71));
        vertices.push(rgb.r,rgb.g,rgb.b,emission);
      }
    }
  }
  for (const set of [staticSet,machinery]) {
    set.root.updateMatrixWorld(true);
    set.root.traverse(mesh=>gather(mesh,set===staticSet));
  }
  const data = new Uint8Array(Float32Array.from(vertices).buffer);
  const pieces = [];
  for (let k=0; k<data.length; k+=24576)
    pieces.push(btoa(String.fromCharCode(...data.subarray(k,k+24576))));
  return pieces.join("");
}

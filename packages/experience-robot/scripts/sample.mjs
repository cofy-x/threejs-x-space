// Supply Blender's clearance test with the exact Three.js decode and interpolation.
// The temporary streams preserve mesh order, including multiple primitives per link.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Rig } from "../src/render/rig.ts";

const [path, folder, rate] = process.argv.slice(2);
const bytes = await readFile(path);
const file = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const { scene, animations, parser } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(file, "");
const rig = new Rig(scene, animations[0]);
await rig.loadDetail(parser);

const parts = [];
const geometry = [];
for (const mesh of rig.meshes) {
  const g = mesh.geometry;
  let link = mesh;
  while (link && !link.userData.explode) link = link.parent;
  if (!link) throw new Error("Unknown link for " + mesh.name);
  const position = g.attributes.position;
  const xyz = new Float32Array(3 * position.count);
  for (let i = 0; i < position.count; i++) {
    xyz[3 * i] = position.getX(i);
    xyz[3 * i + 1] = position.getY(i);
    xyz[3 * i + 2] = position.getZ(i);
  }
  const full = Uint32Array.from(g.index.array);
  const far = g.userData.baseCount || full.length;
  const moving = Uint32Array.from(rig.travel.get(g)?.array ?? full.subarray(0, far));
  const surface = Uint8Array.from({ length: position.count }, (_, i) => g.attributes._surface.getX(i));
  parts.push({ name: link.name, vertices: position.count, full: full.length, far, moving: moving.length });
  geometry.push(
    Buffer.from(xyz.buffer),
    Buffer.from(surface.buffer),
    Buffer.from(full.buffer),
    Buffer.from(moving.buffer),
  );
}

const steps = rig.duration * Number(rate);
const matrices = new Float32Array((steps + 1) * parts.length * 16);
for (let i = 0; i <= steps; i++) {
  rig.pose(i / steps, 0);
  for (const [j, mesh] of rig.meshes.entries()) {
    matrices.set(mesh.matrixWorld.elements, (i * parts.length + j) * 16);
  }
}
await writeFile(join(folder, "parts.json"), JSON.stringify(parts));
await writeFile(join(folder, "world.bin"), Buffer.from(matrices.buffer));
await writeFile(join(folder, "geometry.bin"), Buffer.concat(geometry));

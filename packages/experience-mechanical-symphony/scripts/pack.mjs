// Pack a single-buffer Blender GLB without rewriting names, origins or the scene graph.
// Meshopt's triangle codec preserves winding but may cycle the three corners of a face.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";

const [, , input, output] = process.argv;
if (!input || !output || input === output) throw new Error("Use node scripts/pack.mjs input.glb output.glb");
const read = readFileSync(input);
const end = 20 + read.readUInt32LE(12);
if (read.readUInt32LE(0) !== 0x46546c67 || read.readUInt32LE(end + 4) !== 0x004e4942)
  throw new Error("Expected a binary glTF with embedded data");
const doc = JSON.parse(read.toString("utf8", 20, end));
const raw = read.subarray(end + 8);
const ext = "EXT_meshopt_compression";
if (doc.buffers.length !== 1 || doc.extensionsUsed?.includes(ext)) throw new Error("Expected one unpacked buffer");
const indices = new Set();
for (const mesh of doc.meshes) {
  for (const primitive of mesh.primitives) {
    if (primitive.indices != null && (primitive.mode ?? 4) === 4) indices.add(primitive.indices);
  }
}

await MeshoptEncoder.ready;
const blocks = [];
let cursor = 0;
function append(bytes) {
  const offset = cursor;
  const pad = -bytes.byteLength & 3;
  blocks.push(bytes, Buffer.alloc(pad));
  cursor += bytes.byteLength + pad;
  return offset;
}
const sizes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const first = new Map();
doc.accessors.forEach((attr, index) => {
  if (attr.bufferView != null && !first.has(attr.bufferView)) first.set(attr.bufferView, index);
});
doc.bufferViews.forEach((view, i) => {
  const source = raw.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const index = first.get(i);
  const attr = doc.accessors[index];
  const stride = view.byteStride ?? (attr && sizes[attr.componentType] * components[attr.type]);
  const count = view.byteLength / stride;
  const triangles = indices.has(index);
  const mode = triangles ? "TRIANGLES" : "ATTRIBUTES";
  const supported = triangles ? (stride === 2 || stride === 4) && count % 3 === 0 : stride % 4 === 0 && stride <= 256;
  if (supported && Number.isInteger(count)) {
    const data = MeshoptEncoder.encodeGltfBuffer(source, count, stride, mode);
    if (data.length < source.length) {
      view.buffer = 1;
      view.extensions ??= {};
      view.extensions[ext] = { buffer: 0, byteOffset: append(data), byteLength: data.length, byteStride: stride, count, mode };
      return;
    }
  }
  // Embedded images, unusual strides and very small views remain raw.
  view.byteOffset = append(source);
});
for (const key of ["extensionsUsed", "extensionsRequired"]) (doc[key] ??= []).push(ext);
doc.buffers = [{ byteLength: cursor }, { byteLength: raw.length, extensions: { [ext]: { fallback: true } } }];
const json = Buffer.from(JSON.stringify(doc));
const size = (json.length + 3) & ~3;
const header = new Uint32Array([0x46546c67, 2, 28 + size + cursor, size, 0x4e4f534a]);
const binary = new Uint32Array([cursor, 0x004e4942]);
writeFileSync(output, Buffer.concat([Buffer.from(header.buffer), json, Buffer.alloc(size - json.length, 32), Buffer.from(binary.buffer), ...blocks]));
console.log(`${doc.nodes.length} nodes, ${read.length} → ${28 + size + cursor} bytes`);

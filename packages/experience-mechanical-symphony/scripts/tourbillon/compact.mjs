// Compress a Blender transfer without changing pivots, material names or topology.
// Three.js restores the projected UVs via a shared texture transform.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

const [, , input, output, recipe] = process.argv;
if (!input || !output || input === output) throw Error("Use compact.mjs transfer.glb output.glb [finishes.json]");
const recipes = JSON.parse(readFileSync(recipe ?? new URL("../../src/pieces/tourbillon/finishes.json", import.meta.url)));
const file = readFileSync(input);
const end = 20 + file.readUInt32LE(12);
const doc = JSON.parse(file.toString("utf8", 20, end));
if (file.readUInt32LE(0) !== 0x46546c67 || doc.images || doc.animations ||
    doc.buffers.length !== 1 || doc.extensionsRequired?.length)
  throw Error("Expected an uncompressed OPUS transfer");
const views = doc.bufferViews;
const accessors = doc.accessors;
doc.bufferViews = [];
doc.accessors = [];
const extension = "EXT_meshopt_compression";
doc.extensionsUsed = doc.extensionsRequired = [extension, "KHR_mesh_quantization"];
const buffers = [];
let offset = 0;
let rawOffset = 0;
let triangles = 0;
let vertices = 0;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

function read(index) {
  const attr = accessors[index];
  const view = views[attr.bufferView];
  const type = {5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array}[attr.componentType];
  if (!type || view.byteStride || attr.byteOffset) throw Error("Unsupported accessor");
  return new type(file.buffer, file.byteOffset + end + 8 + view.byteOffset, view.byteLength / type.BYTES_PER_ELEMENT);
}

function store(block, count, spec, filter, index = false) {
  const stride = block.byteLength / count;
  const mode = index ? "TRIANGLES" : "ATTRIBUTES";
  const source = new Uint8Array(block.buffer, block.byteOffset, block.byteLength);
  const packed = MeshoptEncoder.encodeGltfBuffer(source, count, stride, mode);
  const metadata = {buffer:0, byteOffset:offset, byteLength:packed.length, byteStride:stride, count, mode, filter};
  const view = doc.bufferViews.push({
    buffer:1, byteOffset: rawOffset, byteLength: block.byteLength, target:index ? 34963 : 34962,
    byteStride:index ? undefined : stride, extensions:{[extension]:metadata},
  }) - 1;
  const padding = -packed.length & 3;
  buffers.push(packed, Buffer.alloc(padding));
  offset += packed.length + padding;
  rawOffset += block.byteLength + (-block.byteLength & 3);
  if (filter === "EXPONENTIAL") {
    const points = new Float32Array(count * 3);
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(points.buffer), count, stride, packed, mode, filter);
    spec.min = [Infinity, Infinity, Infinity];
    spec.max = [-Infinity, -Infinity, -Infinity];
    for (let i=0; i<points.length; i++) {
      spec.min[i%3] = Math.min(spec.min[i%3], points[i]);
      spec.max[i%3] = Math.max(spec.max[i%3], points[i]);
    }
  }
  return doc.accessors.push({...spec, count, bufferView:view}) - 1;
}

for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
  const attributes = primitive.attributes;
  const mat = recipes[doc.materials[primitive.material].name];
  if (!mat) throw Error("Material missing from finishes.json");
  const indices = new Uint32Array(read(primitive.indices));
  const [order, count] = MeshoptEncoder.reorderMesh(indices, true, true);
  triangles += indices.length / 3;
  vertices += count;
  const reordered = (name, size, stride, type, transform = n => n) => {
    const result = new type(count * stride);
    const source = read(attributes[name]);
    for (let i = 0; i < order.length; i++) {
      const dest = order[i] * stride;
      for (let j = 0; j < size; j++) result[dest + j] = transform(source[i * size + j]);
    }
    return result;
  };
  const points = reordered("POSITION", 3, 3, Float32Array);
  const normals = reordered("NORMAL", 3, 4, Float32Array);
  const packed = {
    POSITION: store(MeshoptEncoder.encodeFilterExp(points, count, 12, 20),
      count, {type:"VEC3", componentType:5126}, "EXPONENTIAL"),
    NORMAL: store(MeshoptEncoder.encodeFilterOct(normals, count, 8, 12),
      count, {type:"VEC3", componentType:5122, normalized:true}, "OCTAHEDRAL"),
  };
  if (mat.map) {
    const uvs = reordered("TEXCOORD_0", 2, 2, Uint16Array, value => {
      if (value < -10 || value > 10) throw Error("UV out of range");
      return Math.round((value + 10) * 65535 / 20);
    });
    packed.TEXCOORD_0 = store(uvs, count, {type:"VEC2", componentType:5123, normalized:true});
  }
  if ("COLOR_0" in attributes) {
    const scale = {5121: 1, 5123: 1/257, 5126: 255}[accessors[attributes.COLOR_0].componentType];
    const contact = reordered("COLOR_0", 4, 4, Uint8Array, value => Math.round(value * scale));
    packed.COLOR_0 = store(contact, count, {type:"VEC4", componentType:5121, normalized:true});
  }
  primitive.attributes = packed;
  primitive.indices = store(count < 65535 ? new Uint16Array(indices) : indices, indices.length,
    {type:"SCALAR", componentType:count < 65535 ? 5123 : 5125}, undefined, true);
}
doc.buffers = [{byteLength:offset}, {byteLength:rawOffset, extensions:{[extension]:{fallback:true}}}];
const json = Buffer.from(JSON.stringify(doc));
const padded = (json.length + 3) & ~3;
const header = new Uint32Array([0x46546c67, 2, 28 + padded + offset, padded, 0x4e4f534a]);
const bin = new Uint32Array([offset, 0x004e4942]);
writeFileSync(output, Buffer.concat([Buffer.from(header.buffer), json, Buffer.alloc(padded - json.length, 32),
  Buffer.from(bin.buffer), ...buffers]));
console.log({triangles, vertices, primitives:doc.meshes.reduce((n,m) => n+m.primitives.length,0), bytes:header[2]});

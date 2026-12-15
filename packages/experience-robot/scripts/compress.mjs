// Pack each buffer view independently. The second buffer is the glTF virtual
// fallback, so no raw position or animation stream ships in the runtime file.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";
import { travelIndices } from "./travel.mjs";

const [, , directory, output] = process.argv;
const doc = JSON.parse(readFileSync(directory + "/scene.json", "utf8"));
const raw = await travelIndices(doc, readFileSync(directory + "/scene.bin"));
await MeshoptEncoder.ready;
const chunks = [];
let cursor = 0;
for (const accessor of doc.accessors) {
  const view = doc.bufferViews[accessor.bufferView];
  const { byteOffset, byteLength } = view;
  const { count } = accessor;
  const byteStride = byteLength / count;
  const mode = view.target === 34963 ? "TRIANGLES" : "ATTRIBUTES";
  const source = raw.subarray(byteOffset, byteOffset + byteLength);
  const encoded = MeshoptEncoder.encodeGltfBuffer(source, count, byteStride, mode);
  view.extensions = {
    EXT_meshopt_compression: {
      buffer: 0,
      byteOffset: cursor,
      byteLength: encoded.length,
      byteStride,
      count,
      mode,
    },
  };
  const padding = -encoded.length & 3;
  chunks.push(encoded, Buffer.alloc(padding));
  cursor += encoded.length + padding;
}
doc.extensionsUsed = doc.extensionsRequired = ["EXT_meshopt_compression", "KHR_mesh_quantization"];
doc.buffers = [
  { byteLength: cursor },
  { byteLength: raw.length, extensions: { EXT_meshopt_compression: { fallback: true } } },
];
const json = Buffer.from(JSON.stringify(doc), "utf8");
const size = (json.length + 3) & ~3;
const header = new Uint32Array([0x46546c67, 2, 28 + size + cursor, size, 0x4e4f534a]);
const binary = new Uint32Array([cursor, 0x004e4942]);
writeFileSync(
  output,
  Buffer.concat([
    Buffer.from(header.buffer),
    json,
    Buffer.alloc(size - json.length, 32),
    Buffer.from(binary.buffer),
    ...chunks,
  ]),
);

/** Convert smooth normals and baked contact values before lossless Meshopt.
 * Positions, axes, color space, UV seams, indices and pivot names stay intact.
 * The padded fourth short gives glTF's required four-byte stride alignment. */
import { readFileSync, writeFileSync } from "node:fs";

const [, , input, output] = process.argv;
if (!input || !output || input===output) throw new Error("Use compact.mjs source.glb compact.glb");
const file = readFileSync(input);
const end = 20+file.readUInt32LE(12);
const doc = JSON.parse(file.toString("utf8",20,end));
const data = file.subarray(end+8);
const attributes = new Map();
for (const mesh of doc.meshes) {
  for (const primitive of mesh.primitives) {
    for (const [key,id] of Object.entries(primitive.attributes)) {
      if (key!=="NORMAL" && key!=="COLOR_0") continue;
      const attr = doc.accessors[id];
      if (attr.byteOffset || attr.sparse || doc.bufferViews[attr.bufferView].byteStride)
        throw new Error("Use an ordinary Blender GLB with one packed array per accessor");
      attributes.set(attr.bufferView, { key,attr });
    }
  }
}
const chunks = [];
let cursor = 0, worst = 0;
for (const [i,view] of doc.bufferViews.entries()) {
  if (view.buffer!==0 || view.extensions?.EXT_meshopt_compression) throw new Error("Pass a single unpacked buffer");
  const offset = view.byteOffset ?? 0;
  let bytes = data.subarray(offset,offset+view.byteLength);
  const value = attributes.get(i);
  if (value) {
    const { attr,key } = value;
    if (key==="NORMAL") {
      if (attr.type!=="VEC3" || attr.componentType!==5126 || bytes.length!==12*attr.count)
        throw new Error("Expected three floats per normal");
      const normal = new Float32Array(bytes.buffer,bytes.byteOffset,attr.count*3);
      const compact = new Int16Array(attr.count*4);
      for (let k=0; k<attr.count; k++) {
        for (let axis=0; axis<3; axis++) {
          const n = normal[k*3+axis];
          const quantized = Math.round(n*32767);
          compact[k*4+axis] = quantized;
          worst = Math.max(worst,Math.abs(quantized/32767-n));
        }
      }
      bytes = Buffer.from(compact.buffer);
      attr.componentType = 5122;
      attr.normalized = true;
      view.byteStride = 8;
    } else {
      if (attr.type!=="VEC4" || attr.componentType!==5123 || !attr.normalized || bytes.length!==8*attr.count)
        throw new Error("Expected normalized RGBA16 contact data");
      const color = new Uint16Array(bytes.buffer,bytes.byteOffset,attr.count*4);
      bytes = Buffer.from(Uint8Array.from(color,c=>Math.round(c/257)));
      attr.componentType = 5121;
    }
  }
  const pad = -bytes.length & 3;
  view.byteOffset = cursor;
  view.byteLength = bytes.length;
  chunks.push(bytes,Buffer.alloc(pad));
  cursor += bytes.length+pad;
}
if (!(worst<1.6e-5)) throw new Error("Normal precision outside tolerance");
for (const field of ["extensionsUsed","extensionsRequired"]) (doc[field] ??= []).push("KHR_mesh_quantization");
doc.buffers[0].byteLength = cursor;
const json = Buffer.from(JSON.stringify(doc));
const n = (json.length+3)&~3;
const header = new Uint32Array([0x46546c67,2,28+n+cursor,n,0x4e4f534a]);
const body = new Uint32Array([cursor,0x004e4942]);
writeFileSync(output,Buffer.concat([Buffer.from(header.buffer),json,Buffer.alloc(n-json.length,32),Buffer.from(body.buffer),...chunks]));
console.log(`Largest normal-component change ${worst.toExponential(4)}`);

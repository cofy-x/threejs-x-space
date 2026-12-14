import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

async function load(name) {
  const file = readFileSync(new URL(`../src/assets/${name}.glb`, import.meta.url));
  assert.equal(file.toString("ascii", 0, 4), "glTF");
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  const end = 20 + file.readUInt32LE(12);
  const doc = JSON.parse(file.toString("utf8", 20, end));
  const data = file.subarray(end + 8);
  assert.ok(doc.buffers.every((buffer) => !buffer.uri));
  assert.ok(doc.extensionsRequired.includes("EXT_meshopt_compression"));
  await MeshoptDecoder.ready;
  for (const view of doc.bufferViews) {
    const block = view.extensions?.EXT_meshopt_compression;
    if (!block) continue;
    const { count, byteStride, byteOffset, byteLength, mode, filter } = block;
    const source = data.subarray(byteOffset, byteOffset + byteLength);
    assert.equal(source.length, byteLength);
    assert.equal(count * byteStride, view.byteLength);
    MeshoptDecoder.decodeGltfBuffer(
      new Uint8Array(view.byteLength),
      count,
      byteStride,
      source,
      mode,
      filter,
    );
  }
  const nodes = new Map(doc.nodes.map((node) => [node.name, node]));
  return { doc, nodes };
}

test("the GLB retains the breathing shapes, skin layers and independent eye pivots", async () => {
  const { doc, nodes } = await load("octo");
  const body = doc.meshes[nodes.get("OctoSkin").mesh];
  const surface = body.primitives[0];
  const material = doc.materials[surface.material];
  for (const name of ["POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0"]) {
    assert.ok(doc.accessors[surface.attributes[name]]);
  }
  assert.ok(material.normalTexture);
  assert.ok(material.pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(doc.images.length >= 4);
  assert.ok(doc.images.every((image) => !image.uri && doc.bufferViews[image.bufferView]));
  for (const name of ["Inhale", "Focus"]) {
    const i = body.extras.targetNames.indexOf(name);
    assert.ok(doc.accessors[surface.targets[i].POSITION]);
  }
  const mantle = nodes.get("OctoMantle");
  assert.ok(Math.abs(mantle.translation[1] - 0.76) < 1e-5);
  for (const eye of ["EyeLeft", "EyeRight"]) {
    const pivot = nodes.get(eye);
    assert.ok(mantle.children.some((id) => doc.nodes[id] === pivot));
    assert.ok(pivot.children.some((id) => doc.nodes[id].name === eye + "Cornea"));
  }
});

test("both reef meshes decode with the attachment nodes and baked color channel", async () => {
  const counts = [];
  for (const file of ["reef/limestone", "reef/shelf-lite"]) {
    const { doc, nodes } = await load(file);
    let indices = 0;
    for (const name of ["Shelf", "Cobble"]) {
      const child = doc.nodes[nodes.get(name).children[0]];
      const primitive = doc.meshes[child.mesh].primitives[0];
      assert.ok(doc.accessors[primitive.attributes.NORMAL]);
      if (name === "Shelf") assert.ok(doc.accessors[primitive.attributes.COLOR_0]);
      indices += doc.accessors[primitive.indices].count;
    }
    counts.push(indices);
  }
  assert.ok(counts[1] < counts[0]);
});

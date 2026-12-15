import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { Box3, Matrix4, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  fanCount, highDrive, hinge, lowDrive, phase, ratio, separate, stream, tau,
} from "../../src/pieces/turbofan/motion.ts";

const file = await readFile(new URL("../../src/assets/turbofan/breath.glb", import.meta.url));
const glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
const node = name => {
  const object = glb.scene.getObjectByName(name);
  assert.ok(object, "Missing assembly " + name);
  return object;
};
const near = (a, b, eps = 1e-7) => assert.ok(Math.abs(a - b) < eps, [a,b].join(" <> "));
const rotation = (a,b) => {
  near(Math.sin(a), Math.sin(b));
  near(Math.cos(a), Math.cos(b));
};

test("BREATH · the optimized mesh includes the pickable mechanism and independent set", () => {
  const document = glb.parser.json;
  assert.ok(document.extensionsUsed.includes("EXT_meshopt_compression"));
  assert.ok(document.extensionsUsed.includes("EXT_mesh_gpu_instancing"));
  assert.equal(document.images, undefined);
  assert.equal(glb.animations.length, 0);
  assert.equal(node("BreathEngine").parent, glb.scene);
  assert.equal(node("DawnHall").parent, glb.scene);
  for (const id of [...highDrive, ...lowDrive, ...Object.keys(separate(0)), "NearCowl", "FarCowl"]) {
    const group = node(id);
    assert.deepEqual(group.position.toArray(), [0,0,0], id);
    assert.ok(group.children.length);
  }
  const floor = new Box3().setFromObject(node("ConcreteBay")).max.y;
  const wheels = new Box3().setFromObject(node("SwivelsArray")).min.y;
  near(floor, -2.25, 3e-5);
  near(wheels, floor, 3e-5);

  let draws = 0, triangles = 0;
  glb.scene.traverse(obj => {
    if (!obj.isMesh) return;
    const { attributes, index } = obj.geometry;
    assert.ok(index, obj.name);
    assert.ok(attributes.position.array.every(Number.isFinite), obj.name);
    assert.ok(attributes.normal.array.every(Number.isFinite), obj.name);
    if (obj.material.name !== "Ground") {
      assert.ok(attributes.color.normalized, obj.name);
      assert.equal(attributes.color.array.BYTES_PER_ELEMENT, 1);
      assert.equal(attributes.color.count, attributes.position.count);
    }
    draws++;
    triangles += index.count / 3 * (obj.isInstancedMesh ? obj.count : 1);
  });
  assert.ok(triangles > 380000 && triangles < 700000, triangles);
  assert.ok(draws < 250, draws);
});

test("BREATH · one 18-seat wheel, thin leading strip, closed airfoil and real radial clearance", () => {
  const array = node("WideChordArray");
  const first = node("FirstBlade");
  assert.equal(first.parent, node("Blade"));
  assert.equal(node("Blade").parent, node("Fan"));
  assert.equal(first.children.length, 2);
  const materials = first.children.map(n => n.material.name).sort();
  assert.deepEqual(materials, ["ErosionStrip", "FanTitanium"]);
  for (const primitive of array.children) {
    assert.equal(primitive.count, fanCount - 1);
    const matrix = new Matrix4(), point = new Vector3();
    const seats = new Set([0]);
    for (let i = 0; i < primitive.count; i++) {
      primitive.getMatrixAt(i, matrix);
      point.set(0,1,0).applyMatrix4(matrix);
      const angle = Math.atan2(point.x, point.y);
      const seat = Math.round(angle * fanCount / tau);
      near(angle, seat * tau / fanCount, .0001);
      near(point.length(), 1, .0001);
      seats.add((fanCount + seat) % fanCount);
    }
    assert.equal(seats.size, fanCount);
  }

  // Coordinate welding across material and normal splits restores the authored
  // cross-sections. Every undirected edge must have two opposite traversals.
  const vertices = new Map(), directed = new Set();
  let faces = 0, rMin = Infinity, rMax = -Infinity;
  for (const part of first.children) {
    const { attributes, index } = part.geometry;
    const p = attributes.position;
    const ids = [];
    for (let i = 0; i < p.count; i++) {
      const coords = [p.getX(i), p.getY(i), p.getZ(i)];
      const name = coords.map(x => x.toFixed(6)).join(",");
      if (!vertices.has(name)) vertices.set(name, vertices.size);
      ids.push(vertices.get(name));
      const r = Math.hypot(coords[0], coords[1]);
      rMin = Math.min(rMin, r);
      rMax = Math.max(rMax, r);
      near(1 - attributes.uv.getY(i), r, .0001);
    }
    for (let i = 0; i < index.count; i += 3) {
      const a = ids[index.getX(i)], b = ids[index.getX(i+1)], c = ids[index.getX(i+2)];
      for (const [from,to] of [[a,b], [b,c], [c,a]]) {
        assert.notEqual(from, to);
        const key = from + "/" + to;
        assert.ok(!directed.has(key), key);
        directed.add(key);
      }
      faces++;
    }
  }
  for (const key of directed) assert.ok(directed.has(key.split("/").reverse().join("/")), key);
  assert.equal(vertices.size - directed.size/2 + faces, 2);
  near(rMin, .454, 2e-5);
  near(rMax, 1.493, 2e-5);
  // Use the apothem, since the liner is polygonal.
  const casing = node("ContainmentRing").children.find(n => n.material.name === "Hub");
  const p = casing.geometry.attributes.position;
  let bore = Infinity;
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) > 1.09) bore = Math.min(bore, Math.hypot(p.getX(i),p.getY(i)));
  }
  assert.ok(Number.isFinite(bore) && bore * Math.cos(Math.PI/144) - rMax > .008);
});

test("BREATH · clocking and different blade counts distinguish rotors from stators", () => {
  for (const [name, count] of [["Booster",3],["Compressor",8],["HighTurbine",2],["LowTurbine",5]]) {
    const rotating = node(name+"Rotor"), fixed = node(name+"Stator");
    assert.equal(rotating.parent, node(name));
    assert.equal(fixed.parent, node(name));
    for (let row = 1; row <= count; row++) {
      const moving = node(name+"Rotor"+row+"Array");
      const vanes = node(name+"Stator"+row+"Array");
      assert.ok(moving.isInstancedMesh && vanes.isInstancedMesh);
      assert.equal(moving.parent, rotating);
      assert.equal(vanes.parent, fixed);
      assert.equal(vanes.count - moving.count, 3);
    }
  }
});

test("BREATH · four slow turns and seventeen fast turns close one 16-second cycle", () => {
  assert.equal(ratio, 17/4);
  assert.ok(lowDrive.includes("Fan") && lowDrive.includes("BoosterRotor") && lowDrive.includes("LowTurbineRotor"));
  assert.ok(highDrive.includes("CompressorRotor") && highDrive.includes("HighTurbineRotor"));
  for (const t of [-142.31,-16.0001,-.00001,0,.03,3.999,4,8.65,15.999998,16,23095.68]) {
    const now = phase(t);
    rotation(now.fan, -t * tau / 4);
    rotation(now.core, -t * tau * ratio / 4);
    for (const step of [-2.7,0,.000001,.021,1.37,16]) {
      const next = phase(t + step);
      rotation(next.fan, now.fan - step * tau / 4);
      rotation(next.core, now.core - step * tau * ratio / 4);
    }
    assert.deepEqual(now, phase(t));
  }
  rotation(phase(4).fan, 0);
  rotation(phase(4).core, -Math.PI/2);
});

test("BREATH · the service hinges stay pinned and axial separation preserves order", () => {
  for (let i = 0; i <= 480; i++) {
    const fraction = i / 480;
    for (const side of [-1,1]) {
      const { x,y,roll } = hinge(fraction * 1.619, side);
      near(x - 1.744*Math.sin(roll), 0);
      near(y + 1.744*Math.cos(roll), 1.744);
    }
    const offsets = Object.values(separate(fraction));
    if (i === 0) assert.ok(offsets.every(x => x === 0));
    for (let j = 1; j < offsets.length; j++) {
      assert.ok(offsets[j-1] >= offsets[j]);
      if (i === 480) assert.ok(offsets[j-1] > offsets[j]);
    }
  }
  assert.deepEqual(separate(1.4), separate(1));
  assert.deepEqual(separate(-.4), separate(0));
});

test("BREATH · both stream families are continuous through the compressor and bypass", () => {
  for (const layer of [-1,0,1]) {
    for (const outer of [true,false]) {
      let previous = stream(outer, 0, .81, layer);
      for (let i = 1; i <= 1024; i++) {
        const point = stream(outer, i/1024, .81, layer);
        assert.ok(Object.values(point).every(Number.isFinite));
        near(Math.hypot(point.x,point.y), point.r);
        assert.ok(previous.z > point.z);
        assert.ok(Math.hypot(point.x-previous.x,point.y-previous.y) < .012);
        previous = point;
      }
    }
    for (const [z,inner,outer] of [[1.095,.423,.751],[.545,.391,.645],[-.336,.452,.54],[-1.122,.382,.617]]) {
      const t = (4.5-z)/8.65;
      const core = stream(false,t,0,layer), bypass = stream(true,t,0,layer);
      assert.ok(inner < core.r && core.r < outer);
      assert.ok(.86 < bypass.r && bypass.r < 1.4);
    }
  }
});

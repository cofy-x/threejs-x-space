import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { Box3, Matrix4, MeshBasicMaterial, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Events } from "../src/render/events.ts";
import { inspection, inspect } from "../src/render/inspection.ts";
import { cellSize, occluder } from "../src/render/occluders.ts";
import { macroStops, Shot } from "../src/render/shots.ts";
import { layerTravel, layers, Rig } from "../src/render/rig.ts";
import { rigidBatch } from "../src/render/rigid-batch.ts";
import { cues } from "../src/state/cues.ts";
import { hold, leadIn, machines, rack } from "../src/state/sequence.ts";
import { stance, supportMargin } from "./stance.mjs";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const unit = new Vector3(1, 1, 1);
const landmarks = {
  vortex: ["front_l", "rear_l"],
  titan: ["left_wheel_a", "left_wheel_d"],
  seraph: ["rotor_l", "wheel_l"],
  onyx: ["drive_fl", "paw_fl"],
};

// The reflection and shadow may share a coarser index stream. A retained
// corner must still be a real corner of the same casting, including its
// padded, quantized normal. The visible stream must stay intact.
function checkOccluders(id, rig) {
  let visible = 0,
    reflected = 0;
  const key = (p, s, i) => [p.getX(i), p.getY(i), p.getZ(i), s.getX(i)].join("/");
  const solids = rig.meshes.filter((m) => m.material.name !== "Optics");
  for (const g of new Set(solids.map((m) => m.geometry))) {
    const travel = rig.travel.get(g);
    const full = g.index;
    const count = travel?.count ?? (g.userData.baseCount || full.count);
    visible += count;
    const reduced = occluder(g, travel, cellSize[id]);
    assert.equal(g.index, full);
    if (!reduced) continue;
    const index = reduced.index.array;
    reflected += index.length;
    assert.ok(index.length > 0 && index.length <= count && index.length % 3 === 0);
    const { position, normal, _surface: stock } = reduced.attributes;
    const { position: points, normal: normals, _surface: finish } = g.attributes;
    const original = new Map();
    for (let i = 0; i < count; i++) {
      const j = (travel ?? full).getX(i);
      const k = key(points, finish, j);
      if (!original.has(k)) original.set(k, j);
    }
    for (let i = 0; i < position.count; i++) {
      const j = original.get(key(position, stock, i));
      assert.ok(j !== undefined);
      assert.equal(normal.getX(i), normals.getX(j));
      assert.equal(normal.getY(i), normals.getY(j));
      assert.equal(normal.getZ(i), normals.getZ(j));
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2];
      assert.ok(a !== b && b !== c && a !== c && Math.max(a, b, c) < position.count);
      assert.equal(stock.getX(a), stock.getX(b));
      assert.equal(stock.getX(a), stock.getX(c));
    }
    reduced.dispose();
  }
  assert.ok(reflected > 0 && reflected < visible * 0.5);
}

// A link can occur many times with the same geometry. Check both ends of
// each range against the independently posed graph, including across seeks.
function checkRigidDraws(rig) {
  const material = new MeshBasicMaterial();
  const expected = new Vector3();
  const actual = new Vector3();
  for (const glass of [false, true]) {
    const parts = rig.meshes
      .filter((m) => (m.material.name === "Optics") === glass)
      .map(({ geometry, matrixWorld }) => ({ geometry, matrix: matrixWorld }));
    if (!parts.length) continue;
    const batch = rigidBatch(parts, material, rig.travel, glass);
    if (glass) assert.equal(batch.meshes.length, parts.length);
    else assert.ok(batch.meshes.length < 12);
    for (const [level, t, spread] of [
      ["near", 0, 0],
      ["moving", 0.45, 0],
      ["far", 1, 0],
      ["near", 0.68, 0.95],
    ]) {
      rig.pose(t, spread);
      batch.detail(level);
      assert.equal(batch.detail(level), false);
      batch.pose();
      let id = 0;
      for (const mesh of batch.meshes) {
        assert.equal(mesh.castShadow, !glass);
        const { attributes, index, drawRange } = mesh.geometry;
        assert.ok(index.array instanceof Uint16Array);
        let start = 0;
        let cursor = 0;
        while (start < attributes.position.count) {
          const { geometry, matrix } = parts[id];
          const position = geometry.attributes.position;
          assert.equal(batch.matrices[id], matrix);
          for (const i of [0, position.count - 1]) {
            assert.equal(attributes.skinIndex.getX(start + i), id);
            assert.equal(attributes.skinWeight.getX(start + i), 1);
            expected.fromBufferAttribute(position, i).applyMatrix4(matrix);
            mesh.getVertexPosition(start + i, actual);
            assert.ok(expected.distanceTo(actual) < 1e-6);
            assert.ok(mesh.boundingSphere.distanceToPoint(actual) < 1e-5);
          }
          const travel = level === "moving" && rig.travel.get(geometry);
          const src = travel || geometry.index;
          const count = level === "near" || travel ? src.count : geometry.userData.baseCount || src.count;
          for (let j = 0; j < count; j++) {
            if (index.array[cursor++] !== src.array[j] + start) assert.fail("Wrong detail index");
          }
          start += position.count;
          id++;
        }
        assert.equal(cursor, Math.min(drawRange.count, index.count));
      }
      assert.equal(id, parts.length);
    }
    batch.dispose();
  }
  rig.pose(0, 0);
  material.dispose();
}

// Only test vertices on meshes that could reach the lowest five millimetres.
// A transformed bounding box alone overstates penetration under tilted parts.
function nearFloor(meshes) {
  const box = new Box3(),
    point = new Vector3();
  let low = 0.005;
  for (const { geometry, matrixWorld } of meshes) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (box.copy(geometry.boundingBox).applyMatrix4(matrixWorld).min.y > low) continue;
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      low = Math.min(low, point.fromBufferAttribute(position, i).applyMatrix4(matrixWorld).y);
    }
  }
  return low;
}

function checkMotion(id, rig, nodes) {
  const history = nodes.map(() => ({ origin: new Vector3(), rotation: new Quaternion() }));
  const point = new Vector3(),
    turn = new Quaternion();
  const steps = rig.duration * 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    rig.pose(t, 0);
    const low = nearFloor(rig.meshes);
    assert.ok(low >= -0.002, `Floor penetration ${low} m at ${t}`);
    if (id !== "seraph" || i === 0 || i === steps) assert.ok(low <= 0.002, `Floating at ${t}`);
    for (const [index, node] of nodes.entries()) {
      const { matrixWorld, quaternion, scale } = node;
      const rigid =
        scale.equals(unit) &&
        Math.abs(quaternion.lengthSq() - 1) < 1e-5 &&
        matrixWorld.elements.every(Number.isFinite) &&
        Math.abs(matrixWorld.determinant() - 1) < 1e-5;
      assert.ok(node.visible && rigid, `Hidden or invalid transform on ${node.name} at ${t}`);
      point.setFromMatrixPosition(matrixWorld);
      turn.setFromRotationMatrix(matrixWorld);
      const previous = history[index];
      if (i) {
        // At 60 Hz these bounds allow 9 m/s and 7.5 turns/s, including the impellers.
        assert.ok(point.distanceTo(previous.origin) < 0.15, `Position jump on ${node.name} at ${t}`);
        assert.ok(turn.angleTo(previous.rotation) < Math.PI / 4, `Rotation jump on ${node.name} at ${t}`);
      }
      previous.origin.copy(point);
      previous.rotation.copy(turn);
    }
  }
}

function checkOwnership(rig, nodes) {
  rig.pose(0, 0);
  const labels = new Set(rig.parts.map((part) => part.name));
  assert.equal(labels.size, rig.parts.length);
  assert.equal(new Set(rig.parts.map((part) => part.from)).size, labels.size);
  assert.deepEqual(labels, new Set(nodes.filter((node) => node.userData.track).map((node) => node.name)));
  for (const { name, from, to, detail } of rig.parts) {
    assert.ok([name, from, to, detail].every((text) => text.trim().length > 0));
    assert.equal(rig.owner(rig.node(name)), name);
  }
  const identities = rig.meshes.map((mesh) => {
    assert.ok(rig.owner(mesh), "Missing pick owner on " + mesh.name);
    assert.ok(!mesh.isSkinnedMesh && !mesh.morphTargetInfluences);
    const { geometry } = mesh;
    assert.ok(geometry.index.count > 0);
    assert.equal(geometry.attributes._surface.count, geometry.attributes.position.count);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    let ancestor = mesh;
    while (ancestor && !labels.has(ancestor.name)) ancestor = ancestor.parent;
    return { mesh, geometry, name: ancestor?.name ?? null };
  });

  const poses = [];
  for (const t of [0, 0.1, 0.25, 0.4137, 0.5, 0.75, 0.9, 1]) {
    for (const separation of [0, 0.57, 1]) {
      rig.pose(t, separation);
      if (separation) assert.ok(nearFloor(rig.meshes) >= -1e-6, `Separated below floor at ${t}`);
      const bounds = new Map(rig.parts.map((part) => [part.name, new Box3()]));
      for (const { mesh, geometry, name } of identities) {
        assert.ok(mesh.geometry === geometry, `Replaced geometry on ${mesh.name}`);
        assert.equal(rig.owner(mesh), name);
        if (name) bounds.get(name).union(geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
      for (const [name, expected] of bounds) {
        const actual = rig.bounds(name, new Box3());
        assert.ok(!expected.isEmpty() && actual.equals(expected), `Tracking bounds for ${name}`);
      }
      poses.push({ t, separation, matrices: nodes.map((node) => node.matrixWorld.clone()) });
    }
  }
  // Include the whole hierarchy. A displaced cradle or accumulated child
  // transform may be invisible to an endpoint-only comparison.
  for (const { t, separation, matrices } of poses.reverse()) {
    rig.pose(1 - t, 1 - separation);
    rig.pose(t, separation);
    nodes.forEach((node, i) => {
      assert.ok(node.matrixWorld.equals(matrices[i]), `Seek drift on ${node.name} at ${t} / ${separation}`);
    });
  }
}

function checkGuides(rig) {
  const home = new Vector3(),
    part = new Vector3();
  for (const t of [0, 0.237, 0.5, 0.851, 1]) {
    rig.pose(t, 0);
    const points = rig.parts.map(({ name }) => {
      rig.separationLine(name, 0, home, part);
      assert.ok(part.equals(home));
      return { name, centre: part.clone(), local: rig.node(name).worldToLocal(part.clone()) };
    });
    for (const amount of [0.32, 0.66, 1, 0.15]) {
      rig.pose(t, amount);
      for (const { name, centre, local } of points) {
        rig.separationLine(name, amount, home, part);
        const target = rig.node(name).localToWorld(local.clone());
        assert.ok(part.distanceTo(target) < 1e-6, name + " guide left its casting");
        home.y -= rig.root.position.y;
        assert.ok(home.distanceTo(centre) < 1e-6, name + " guide missed its seat");
      }
    }
  }
}

function checkPaths(rig) {
  const count = Math.round(60 * rig.duration);
  const live = new Vector3();
  const part = new Vector3();
  const world = new Vector3();
  rig.pose(0.413, 0.63);
  const before = rig.meshes.map((mesh) => mesh.matrixWorld.clone());
  const routes = rig.parts.map(({ name }) => {
    const points = rig.travelPath(name);
    assert.equal(points.length, count + 1);
    return { name, points };
  });
  rig.meshes.forEach((mesh, i) => assert.ok(mesh.matrixWorld.equals(before[i])));
  // Alternate between the two ends so every 60 Hz sample is checked
  // independently of the order used to build the route.
  for (let i = 0; i <= count; i++) {
    const index = i % 2 === 0 ? i / 2 : count - Math.floor(i / 2);
    const amount = i % 41 === 0 ? 0.83 : 0;
    rig.pose(index / count, amount);
    for (const { name, points } of routes) {
      rig.separationLine(name, amount, live, part);
      world.copy(points[index]).applyMatrix4(rig.root.matrixWorld);
      assert.ok(world.distanceTo(live) < 1e-6, name + " trail missed its seat at " + index);
    }
  }
  rig.pose(0, 0);
}

function checkSeparation(rig) {
  rig.pose(1, 0);
  const rest = [...rig.links.values()].map(({ node, layer, offset }) => ({
    node,
    layer,
    offset,
    position: node.position.clone(),
    rotation: node.quaternion.clone(),
  }));
  const moving = new Set();
  for (const amount of [0.16, 0.33, 0.5, 0.67, 0.84, 1, 0.51, 0]) {
    rig.pose(1, amount);
    for (const { node, layer, offset, position, rotation } of rest) {
      const travel = layerTravel(amount, layer);
      const expected = position.clone().addScaledVector(offset, travel);
      assert.ok(
        node.position.equals(expected) && node.quaternion.equals(rotation),
        `Bad offset on ${node.name}`,
      );
      if (travel > 0 && travel < 1 && !node.position.equals(position)) moving.add(layer);
    }
    if (amount > 0) {
      const low = nearFloor(rig.meshes);
      assert.ok(low >= -1e-6 && (rig.root.position.y === 0 || low < 1e-6), `Bad cradle lift at ${amount}`);
    } else assert.equal(rig.root.position.y, 0);
  }
  assert.deepEqual(moving, new Set(layers.keys()));
}

function checkLandmarks(id, rig) {
  const [upper, lower] = landmarks[id];
  const height = Number(machines[id].height);
  const world = (name) => rig.node(name).getWorldPosition(new Vector3());
  rig.pose(0, 0);
  for (const name of [upper, lower, "head"]) assert.equal(rig.owner(rig.node(name)), name);
  assert.ok(world(upper).y < 0.3 * height);
  if (id === "onyx") assert.ok(Math.abs(world(upper).x) < 0.01);
  rig.pose(0.5, 0);
  const mid = world(lower);
  if (id === "seraph") {
    assert.ok(new Box3().setFromObject(rig.root, true).min.y > 1);
    const fans = ["rotor_l", "rotor_r"].map((name) => rig.node(name));
    const start = fans.map((node) => node.quaternion.clone());
    rig.pose(0.51, 0);
    const [port, starboard] = fans.map((node, i) => start[i].invert().multiply(node.quaternion));
    assert.ok(port.angleTo(new Quaternion()) > 1 && port.angleTo(starboard.invert()) < 0.01);
  }
  if (id === "titan") assert.ok(Math.abs(world("left_stabiliser").y) < 0.002);
  rig.pose(1, 0);
  if (id === "onyx") assert.ok(world(upper).x > 0.2 && world(lower).z > mid.z + 0.3);
  assert.ok(world(upper).y > 0.55 * height && world(lower).y < 0.25 * height);
  assert.ok(Math.abs(new Box3().setFromObject(rig.root, true).max.y - height) < 0.0051);

  for (const [t, sound, , type, ...sockets] of cues[id]) {
    if (sound === "contact") assert.ok(sockets.length, `Missing contact socket at ${t}`);
    rig.pose(t, 0);
    for (const name of sockets) {
      const socket = rig.node(name);
      if (type === "spray") {
        const low = new Box3().setFromObject(socket, true).min.y;
        assert.ok(Math.abs(low) < 0.002, `${name} contact is ${low} m above the floor at ${t}`);
      }
    }
  }
}

function checkFeedback(id, rig) {
  const events = new Events(rig, id);
  const { duration } = rig;
  const snapshot = (t, reel = null, enabled = true) => {
    rig.pose(t, 0);
    events.update({ t, reel }, enabled);
    return {
      rings: events.rings.map((ring) => ring.toArray()),
      swing: events.swing,
      shake: events.shake,
      wash: events.wash,
      seconds: events.seconds,
    };
  };
  const contact = events.sources.find((s) => s.type === "spray");
  assert.ok(contact);
  const strike = (contact.at + 0.024) / duration;
  const live = snapshot(strike);
  assert.ok(
    live.rings.some(
      ([x, z, age, strength]) =>
        x === contact.centre.x && z === contact.centre.z && Math.abs(age - 0.024) < 1e-7 && strength > 0,
    ),
  );
  const off = snapshot(strike, null, false);
  assert.equal(off.swing, 0);
  assert.equal(off.shake, 0);
  assert.ok(off.rings.every((ring) => ring[3] === 0));
  assert.equal(snapshot(0, 0).seconds, -leadIn);
  const end = snapshot(1);
  assert.equal(end.seconds, duration);
  const tail = snapshot(1, leadIn + duration + hold);
  assert.ok(Math.abs(tail.seconds - duration - hold) < 1e-7);
  assert.ok(tail.rings.every((ring) => ring[3] === 0));
  assert.equal(tail.shake, 0);
  if (id === "onyx") assert.ok(end.rings.some((ring) => ring[3] > 0));
  assert.deepEqual(snapshot(strike), live);
}

// Verify the actual swept surface, including asymmetric quarter views. Do
// the expensive per-vertex check only for boxes that straddle the frame.
function checkFraming(id, rig) {
  const shot = new Shot();
  const camera = new PerspectiveCamera(28, 1, 0.034, 318);
  const clip = new Matrix4(),
    local = new Matrix4();
  const box = new Box3(),
    point = new Vector3();
  const rad = Math.PI / 180;
  const inside = (p) => Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1;
  for (const [label, at, target] of macroStops[id]) {
    assert.ok(rig.node(target) && at >= 0 && at <= 1, label);
  }
  for (const separation of [0, 0.25, 0.5, 0.75, 1]) {
    const views = [];
    for (const view of Object.keys(inspection[id].frames)) {
      for (const aspect of [16 / 9, 1, 390 / 844]) {
        camera.aspect = aspect;
        camera.fov = inspect(shot, id, view, separation, aspect);
        camera.updateProjectionMatrix();
        camera.position
          .setFromSphericalCoords(
            (shot.span * 0.5) / Math.tan(camera.fov * rad * 0.5),
            (90 - shot.elevation) * rad,
            shot.bearing * rad,
          )
          .add(shot.target);
        camera.position.y = Math.max(0.048, camera.position.y);
        camera.lookAt(shot.target);
        camera.updateMatrixWorld();
        views.push([
          view,
          aspect,
          clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).clone(),
        ]);
      }
    }
    for (let i = 0; i <= 40; i++) {
      rig.pose(i / 40, separation);
      for (const mesh of rig.meshes) {
        const { geometry } = mesh;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        for (const [name, aspect, view] of views) {
          local.multiplyMatrices(view, mesh.matrixWorld);
          box.copy(geometry.boundingBox).applyMatrix4(local);
          if (inside(box.min) && inside(box.max)) continue;
          const a = geometry.attributes.position;
          for (let v = 0; v < a.count; v++) {
            if (!inside(point.fromBufferAttribute(a, v).applyMatrix4(local)))
              assert.fail(
                `${id} ${name} at ${aspect}, t=${i / 40}, amount=${separation} cropped ${mesh.name}`,
              );
          }
        }
      }
    }
  }
}

test("Support distance is signed and ignores repeated and interior tread corners", () => {
  const points = [
    [4, 0],
    [0, 3],
    [1, 1],
    [0, 0],
    [0, 3],
    [2, 0],
  ].map(([x, z]) => new Vector3(x, 0, z));
  // A 3-4-5 triangle has inradius one. The rib's height is immaterial.
  assert.equal(supportMargin(points, new Vector3(1, 7, 1)), 1);
  assert.equal(supportMargin(points, new Vector3(2, 1, 1.5)), 0);
  assert.equal(supportMargin(points, new Vector3(4, 0, 3)), -2.4);
});

test("All five separation layers ease from zero to full travel in order", () => {
  assert.equal(layers.length, 5);
  let previous = -1;
  for (const layer of layers.keys()) {
    const curve = Array.from({ length: 101 }, (_, i) => layerTravel(i / 100, layer));
    assert.equal(curve[0], 0);
    assert.equal(curve.at(-1), 1);
    assert.ok(curve.every((x, i) => !i || x >= curve[i - 1]));
    const midpoint = curve.findIndex((x) => x >= 0.5);
    assert.ok(midpoint > previous);
    previous = midpoint;
  }
});

for (const id of rack) {
  test(`${id} exported assembly`, async (t) => {
    const bytes = await readFile(new URL(`../src/assets/${id}.glb`, import.meta.url));
    const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
    const { scene, animations, parser } = await loader.parseAsync(data, "");
    assert.ok(parser.json.extensionsRequired.includes("EXT_meshopt_compression"));
    const [clip] = animations;
    assert.equal(clip.duration, machines[id].seconds);
    const rig = new Rig(scene, clip);
    const nodes = [];
    scene.traverse((node) => nodes.push(node));
    await t.test(
      "motion indices address the original corners and preserve the visible finish",
      async () => {
        await rig.loadDetail(parser);
        let near = 0,
          moving = 0;
        for (const { geometry } of rig.meshes) {
          const full = geometry.index.array;
          const base = geometry.userData.baseCount || full.length;
          const reduced = rig.travel.get(geometry)?.array ?? full.subarray(0, base);
          const surface = geometry.attributes._surface;
          near += full.length;
          moving += reduced.length;
          assert.ok(reduced.length > 0 && reduced.length <= base && reduced.length % 3 === 0);
          for (let i = 0; i < reduced.length; i += 3) {
            const material = surface.getX(reduced[i]);
            assert.ok(Number.isInteger(material) && material < parser.json.extras.finishes.length);
            assert.equal(surface.getX(reduced[i + 1]), material);
            assert.equal(surface.getX(reduced[i + 2]), material);
          }
          // A crease on the painted skin can bend a reflection even when
          // projected error is small. Keep all three original corners.
          if (rig.travel.has(geometry)) {
            let cursor = 0;
            for (let i = 0; i < base; i += 3) {
              const slot = surface.getX(full[i]);
              if (slot < 18 && slot !== 6 && slot !== 8) continue;
              // The triangle codec can rotate the first corner. Winding is fixed.
              const offset = full[i] === reduced[cursor] ? 0 : full[i + 1] === reduced[cursor] ? 1 : 2;
              for (let j = 0; j < 3; j++) assert.equal(reduced[cursor++], full[i + ((j + offset) % 3)]);
            }
          }
        }
        assert.ok(moving < near * 0.7);
      },
    );
    await t.test("moving shadows and reflections retain local corners and finish normals", () =>
      checkOccluders(id, rig),
    );
    await t.test("the single-influence fallback keeps all links, bounds and detail indices", () =>
      checkRigidDraws(rig),
    );
    await t.test("only rigid animation channels with ordered keys", () => {
      assert.equal(new Set(clip.tracks.map((track) => track.name)).size, clip.tracks.length);
      for (const track of clip.tracks) {
        assert.match(track.name, /\.(position|quaternion)$/);
        assert.ok(
          track.times.every(
            (time, i) => time >= 0 && time <= clip.duration && (!i || time > track.times[i - 1]),
          ),
          track.name,
        );
        assert.ok(track.values.every(Number.isFinite));
        if (track.name.endsWith(".quaternion")) {
          const q = new Quaternion();
          for (let i = 0; i < track.values.length; i += 4) {
            assert.ok(Math.abs(q.fromArray(track.values, i).lengthSq() - 1) < 1e-5, track.name);
          }
        }
      }
    });
    const [expectation, checkStance] = stance[id];
    await t.test(expectation, (subtest) => checkStance(rig, subtest));
    await t.test("continuous world motion and floor clearance", () => checkMotion(id, rig, nodes));
    await t.test("geometry ownership, focus bounds and reversible seeks", () => checkOwnership(rig, nodes));
    await t.test("layered local offsets and floor correction", () => checkSeparation(rig));
    await t.test("every travel path meets its assembled seat on each 60 Hz frame", () => checkPaths(rig));
    await t.test("exploded guides return all tracked centres to their assembled positions", () =>
      checkGuides(rig),
    );
    await t.test("fixed views contain the full swept surface and the macro targets exist", () =>
      checkFraming(id, rig),
    );
    await t.test("vehicle landmarks, deployment and physical cue sockets", () => checkLandmarks(id, rig));
    await t.test("water contacts repeat on seek and dissipate during the reel hold", () =>
      checkFeedback(id, rig),
    );
  });
}

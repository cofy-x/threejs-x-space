// A second index stream for slow devices. Work in metres, in the rest space
// of one rigid link at a time. None of the joint frames or keys are reduced.
import { MeshoptSimplifier } from "meshoptimizer";

const tolerance = { vortex: 0.006, titan: 0.011, seraph: 0.009, onyx: 0.004 };
const tupleTypes = {
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};

// These compound housings carry thin retainers. The general 6 mm limit
// can leave an isolated face in place of a ring or fastener.
const closeFits = new Set([
  "gill",
  "port",
  "shoulder",
  "arm",
  "hand",
  "digit",
  "upper",
  "fender",
  "head",
  "ear",
  "jaw",
  "shuttle",
  "hatch",
  "hip",
  "foot",
  "toe",
]);

function stockKey(machine, name) {
  if (machine === "titan" && name.includes("_wheel_")) {
    return name.endsWith("_axle") ? "axle" : "wheel";
  }
  const assembly = name.split("_")[0];
  return machine === "vortex" ? assembly.replace(/\d+$/, "") : assembly;
}

// Small clearances can disappear when a chord replaces an arc on the
// inside of a sleeve. Protect bearing walls and thin mounting surfaces.
const supportStock = {
  vortex: {
    hatch: "iron",
    ear: "iron",
    knee: "titanium",
    keel: ["black", "steel"],
    front: ["rubber", "iron", "alloy"],
    rear: ["rubber", "iron", "alloy"],
    heel: "black",
    slide: ["titanium", "iron"],
    thigh: ["iron", "steel", "chrome"],
    vane: "alloy",
    guard: "black",
    shin: "black",
  },
  titan: { wheel: "iron", axle: "chrome" },
  onyx: { frame: ["chrome", "iron"] },
  seraph: {
    // Guide walls, rotating shafts, shutter lugs and tread backing.
    deck: "titanium",
    rack: "titanium",
    neck: "navy",
    bow: "steel",
    shutter: ["steel", "alloy"],
    rotor: ["black", "steel"],
    duct: ["black", "titanium"],
    foot: ["rubber", "titanium", "chrome", "black", "iron"],
    // Lamp sockets, camera bushings, fin inlays and fingertip backing.
    head: ["black", "titanium"],
    hand: "navy",
    power: "iron",
    heel: ["titanium", "chrome"],
    toe: "black",
    knee: "black",
    fin: "navy",
    pad: "black",
    // Journal caps, hinge pins and the plates under the surface trim.
    brow: "steel",
    calf: ["alloy", "steel"],
    canopy: ["navy", "titanium"],
    cheek: "titanium",
    chord: ["steel", "titanium"],
    forearm: ["chrome", "titanium"],
    gear: "iron",
    hull: ["navy", "chrome", "titanium"],
    keel: ["alloy", "titanium"],
    latch: "black",
    pylon: ["chrome", "titanium"],
    quill: "titanium",
    shoulder: "black",
    slat: "chrome",
    spar: ["chrome", "titanium"],
    wheel: "chrome",
  },
};

function simplify(p, normal, stock, source, metres, keep) {
  // Weld UV, bevel and sharp normal splits for the collapse pass only.
  // Adjacent pressings of different stock stay physically separate.
  const base = [];
  const fixed = [];
  for (let i = 0; i < source.length; i += 3) {
    const id = stock[source[i] * 4];
    // Preserve the paint, clear optics, lens stacks, trim and tread.
    const stream = id >= 18 || id === 8 || id === 6 ? fixed : base;
    stream.push(source[i], source[i + 1], source[i + 2]);
  }
  if (base.length < 144) return source;
  const unique = new Map();
  const corners = [];
  const positions = [];
  const indices = new Uint32Array(base.length);
  const welded = new Uint32Array(p.length / 3);
  for (const i of new Set(base)) {
    const x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2];
    const tag = [x, y, z, stock[i * 4]].join("/");
    let id = unique.get(tag);
    if (id === undefined) {
      id = corners.length;
      unique.set(tag, id);
      positions.push(x, y, z);
      corners.push([]);
    }
    corners[id].push(i);
    welded[i] = id;
  }
  for (let i = 0; i < base.length; i++) indices[i] = welded[base[i]];

  const xyz = Float32Array.from(positions);
  const size = MeshoptSimplifier.getScale(xyz, 3);
  if (!size) return source;
  const goal = Math.max(36, 3 * Math.ceil(indices.length * 0.041));
  const [lod] = MeshoptSimplifier.simplify(indices, xyz, 3, goal, metres / size);
  if (lod.length < 12 || lod.length >= base.length * 0.93) return source;

  // A welded corner can have several shading normals. Reuse the original
  // UV and weighted normal on the side facing this surviving triangle.
  function closest(id, x, y, z) {
    let best = -Infinity;
    let index;
    for (const i of corners[id]) {
      const dot = x * normal[i * 4] + y * normal[i * 4 + 1] + z * normal[i * 4 + 2];
      if (dot > best) {
        best = dot;
        index = i;
      }
    }
    return index;
  }

  // Keep the original weld and simplification order. Replace only the
  // mounting faces in the result, after the protected exterior faces.
  if (keep) {
    for (let i = 0; i < base.length; i += 3) {
      if (keep.has(stock[base[i] * 4])) fixed.push(base[i], base[i + 1], base[i + 2]);
    }
  }
  const result = new source.constructor(fixed.length + lod.length);
  result.set(fixed);
  let count = fixed.length;
  for (let i = 0; i < lod.length; i += 3) {
    if (keep?.has(stock[corners[lod[i]][0] * 4])) continue;
    const a = lod[i] * 3,
      b = lod[i + 1] * 3,
      c = lod[i + 2] * 3;
    const ux = xyz[b] - xyz[a],
      uy = xyz[b + 1] - xyz[a + 1],
      uz = xyz[b + 2] - xyz[a + 2];
    const vx = xyz[c] - xyz[a],
      vy = xyz[c + 1] - xyz[a + 1],
      vz = xyz[c + 2] - xyz[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-24) continue;
    for (let j = 0; j < 3; j++) result[count++] = closest(lod[i + j], x, y, z);
  }
  return count >= 12 && count < source.length ? result.subarray(0, count) : source;
}

export async function travelIndices(doc, raw) {
  const error = tolerance[doc.extras?.machine];
  if (!error) return raw;
  await MeshoptSimplifier.ready;
  const stream = (id) => {
    const a = doc.accessors[id],
      view = doc.bufferViews[a.bufferView];
    const Type = tupleTypes[a.componentType];
    return new Type(raw.buffer, raw.byteOffset + view.byteOffset, view.byteLength / Type.BYTES_PER_ELEMENT);
  };
  const chunks = [raw];
  let size = raw.length;
  const labels = [];
  const protectedStock = supportStock[doc.extras.machine];
  if (protectedStock) {
    for (const { mesh, name } of doc.nodes) if (Number.isInteger(mesh)) labels[mesh] = name;
  }
  for (const [mesh, { primitives }] of doc.meshes.entries()) {
    const name = labels[mesh];
    const key = name && stockKey(doc.extras.machine, name);
    const precise = doc.extras.machine === "vortex" && closeFits.has(key);
    const finish = key && protectedStock[key];
    const keep = finish && new Set([finish].flat().map((s) => doc.extras.finishes.indexOf(s)));
    for (const { material, indices, attributes, extras } of primitives) {
      if (material === 1 || extras.baseCount < 144) continue;
      const base = stream(indices).subarray(0, extras.baseCount);
      const lite = simplify(
        stream(attributes.POSITION),
        stream(attributes.NORMAL),
        stream(attributes._SURFACE),
        base,
        precise ? 0.00065 : error,
        keep,
      );
      // Keep hydraulic rings and the two 13-blade impellers concentric.
      // Preserve simplifier call order for reproducible downstream choices.
      if (base === lite || name?.endsWith("_case") || name?.startsWith("blower_")) continue;
      const padding = -lite.byteLength & 3;
      const bufferView = doc.bufferViews.length;
      doc.bufferViews.push({ buffer: 1, byteOffset: size, byteLength: lite.byteLength, target: 34963 });
      extras.travel = doc.accessors.length;
      doc.accessors.push({ ...doc.accessors[indices], bufferView, count: lite.length });
      chunks.push(Buffer.from(lite.buffer, lite.byteOffset, lite.byteLength), Buffer.alloc(padding));
      size += lite.byteLength + padding;
    }
  }
  return Buffer.concat(chunks);
}

import * as T from "three";
import type { XYZ } from "../layout";
import type { Materials, Surface } from "../types";

export const N = Math.PI / 2;
export const TAU = 2 * Math.PI;
export const BOTH = [-1, 1] as const;
export const mix = T.MathUtils.lerp;
export const smooth = T.MathUtils.smoothstep;
export const UP = new T.Vector3(0, 1, 0);

const swatches = {
  brass: ["brass", "#e5a74b"],
  gold: ["brass", "#ffd37a"],
  bronze: ["brass", "#af6839"],
  iron: ["iron", "#37454c"],
  dark: ["iron", "#222931"],
  steel: ["iron", "#89979a"],
  jade: ["iron", "#33726e"],
  roof: ["copper", "#44867d"],
  red: ["paint", "#cf4428"],
  white: ["paint", "#fff0d4"],
  oak: ["wood", "#b1703b"],
  timber: ["wood", "#70432a"],
  hemp: ["rope", "#c9945c"],
  granite: ["stone", "#766963"],
  cream: ["stone", "#f8dfb8"],
  signal: ["stone", "#bd402a"],
} as const satisfies Record<string, [Surface, string]>;

type Axis = "x" | "y" | "z";
type Finish = keyof typeof swatches | T.Material;
const origin: XYZ = [0, 0, 0];
const unit: XYZ = [1, 1, 1];
const cube = new T.BoxGeometry();
const color = new T.Color();
const position = new T.Vector3();
const normal = new T.Vector3();
const rotation = new T.Quaternion();
const angles = new T.Euler();

export function group(parent: T.Object3D, name: string, at: XYZ = origin) {
  const obj = new T.Group();
  obj.name = name;
  obj.position.set(...at);
  parent.add(obj);
  return obj;
}

// A machine is assembled by moving part, with its small fittings sharing a
// vertex buffer per surface. No individual screw requires its own draw.
class Stream {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];

  finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    return geo;
  }
}

export class Workshop {
  readonly materials: Materials;
  private readonly surfaces = new Map<Surface, T.MeshStandardMaterial>();
  private readonly parts = new Map<T.Group, Batch>();
  private readonly details = new Map<T.Group, number>();
  private readonly small: { mesh: T.Mesh; size: number; casts: boolean }[] = [];

  constructor(materials: Materials) {
    this.materials = materials;
  }

  batch(root: T.Group) {
    const previous = this.parts.get(root);
    if (previous) return previous;
    const batch = new Batch(this, root);
    this.parts.set(root, batch);
    return batch;
  }

  fine(root: T.Group, range = 9.2) {
    const child = group(root, "Close fittings");
    this.details.set(child, range);
    return this.batch(child);
  }

  install(parent: T.Group, mesh: T.Mesh, solid: boolean) {
    mesh.geometry.computeBoundingSphere();
    const size = mesh.geometry.boundingSphere?.radius ?? 1;
    mesh.receiveShadow = solid;
    mesh.castShadow = solid && size > 0.21 && !this.details.has(parent);
    // A screw, pilot light or gear that falls below a few pixels can be
    // skipped independently of its housing.
    if (size < 0.24 || (mesh.castShadow && size < 1.25)) this.small.push({ mesh, size, casts: mesh.castShadow });
    parent.add(mesh);
  }

  surface(finish: Finish) {
    if (typeof finish !== "string") return finish;
    const [kind] = swatches[finish];
    let material = this.surfaces.get(kind);
    if (!material) {
      material = this.materials.get(kind, "#ffffff").clone();
      material.vertexColors = true;
      this.surfaces.set(kind, material);
    }
    return material;
  }

  finish() {
    for (const batch of this.parts.values()) batch.finish();
    this.parts.clear();
  }

  cull(camera: T.PerspectiveCamera) {
    const size = camera.projectionMatrix.elements[5];
    for (const [obj, range] of this.details) {
      obj.getWorldPosition(position);
      obj.visible = camera.position.distanceTo(position) < range * size;
    }
    for (const { mesh, size: radius, casts } of this.small) {
      const sphere = mesh.geometry.boundingSphere;
      if (!sphere) continue;
      mesh.localToWorld(position.copy(sphere.center));
      const distance = camera.position.distanceTo(position) / size;
      mesh.visible = distance < radius * 167;
      if (casts) mesh.castShadow = distance < 3.4 + 11 * radius;
    }
  }
}

export class Batch {
  private readonly shop: Workshop;
  private readonly parent: T.Group;
  private readonly streams = new Map<T.Material, Stream>();
  private sequence = 0;

  constructor(shop: Workshop, parent: T.Group) {
    this.shop = shop;
    this.parent = parent;
  }

  add(
    finish: Finish, geometry: T.BufferGeometry, at: XYZ = origin,
    size: XYZ = unit, orientation: XYZ | T.Quaternion = origin, uvScale?: readonly [number, number],
  ) {
    const mat = this.shop.surface(finish);
    let stream = this.streams.get(mat);
    if (!stream) {
      stream = new Stream();
      this.streams.set(mat, stream);
    }
    const { positions, normals, uvs, colors, indices } = stream;
    const sequence = ++this.sequence;
    const u = sequence * 0.618034 % 1, v = sequence * 0.754877 % 1;
    if (typeof finish === "string") {
      const [kind, hex] = swatches[finish];
      const variation = kind === "wood" || kind === "stone" ? 0.16 : 0.06;
      color.set(hex).multiplyScalar(1 + Math.sin(sequence * 2.4) * variation);
    } else color.setRGB(1, 1, 1);
    const offset = positions.length / 3;
    const quaternion = orientation instanceof T.Quaternion
      ? orientation : rotation.setFromEuler(angles.set(...orientation));
    const pos = geometry.getAttribute("position");
    const norm = geometry.getAttribute("normal");
    const tex = geometry.getAttribute("uv");
    for (let i = 0; i < pos.count; i++) {
      position.fromBufferAttribute(pos, i);
      position.set(position.x * size[0], position.y * size[1], position.z * size[2]);
      position.applyQuaternion(quaternion);
      positions.push(position.x + at[0], position.y + at[1], position.z + at[2]);
      normal.fromBufferAttribute(norm, i);
      const sx = uvScale?.[0] ?? (Math.abs(normal.x) > 0.9 ? size[2] : size[0]);
      const sy = uvScale?.[1] ?? (Math.abs(normal.y) > 0.9 ? size[2] : size[1]);
      normal.set(normal.x / size[0], normal.y / size[1], normal.z / size[2]);
      normal.normalize().applyQuaternion(quaternion);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(u + tex.getX(i) * sx / 1.6, v + tex.getY(i) * sy / 1.6);
      colors.push(color.r, color.g, color.b);
    }
    const index = geometry.index;
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(offset + index.getX(i));
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(offset + i);
    }
  }

  box(finish: Finish, at: XYZ, size: XYZ, euler: XYZ = origin) {
    this.add(finish, cube, at, size, euler);
  }

  // The top radius belongs to the positive end of the chosen axis.
  drum(
    finish: Finish, at: XYZ, r: number, depth: number,
    axis: Axis = "y", n = 16, top = r, flat?: number,
  ) {
    const orient: XYZ = axis === "x" ? [0, 0, -N] : axis === "z" ? [N, 0, 0] : origin;
    const geometry = new T.CylinderGeometry(top, r, depth, n);
    if (flat !== undefined) {
      const vertices = geometry.getAttribute("position");
      for (let i = 0; i < vertices.count; i++) vertices.setX(i, Math.max(-flat, vertices.getX(i)));
    }
    const uv = geometry.getAttribute("uv");
    const normals = geometry.getAttribute("normal");
    // Caps use the diameter in both directions, even on very thin rings.
    for (let i = 0; i < uv.count; i++) {
      const y = normals.getY(i);
      if (Math.abs(y) < 0.9999) continue;
      const d = 2 * (y < 0 ? r : top);
      uv.setXY(i, uv.getX(i) * d / (TAU * r), uv.getY(i) * d / depth);
    }
    this.add(finish, geometry, at, unit, orient, [TAU * r, depth]);
  }

  bar(finish: Finish, a: XYZ, b: XYZ, r: number, n = 6, tip = r) {
    position.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = position.length();
    const q = rotation.setFromUnitVectors(UP, position.normalize());
    const middle: XYZ = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    this.add(finish, new T.CylinderGeometry(tip, r, length, n, 1, true), middle, unit, q, [TAU * r, length]);
  }

  rim(
    finish: Finish, at: XYZ, r: number, thickness: number,
    axis: Axis = "y", n = 24, sides = 6,
  ) {
    const orient: XYZ = axis === "x" ? [0, N, 0] : axis === "y" ? [-N, 0, 0] : origin;
    this.add(finish, new T.TorusGeometry(r, thickness, sides, n), at, unit, orient, [TAU * r, TAU * thickness]);
  }

  tube(finish: Finish, points: XYZ[], r: number, steps = 12, sides = 6) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.add(finish, new T.TubeGeometry(curve, steps, r, sides), origin, unit, origin, [curve.getLength(), TAU * r]);
  }

  finish() {
    for (const [mat, stream] of this.streams) {
      const mesh = new T.Mesh(stream.finish(), mat);
      mesh.name = this.parent.name + " / " + mat.name;
      const glow = mat instanceof T.MeshStandardMaterial && mat.emissive.getHex() !== 0;
      this.shop.install(this.parent, mesh, !mat.transparent && !glow);
    }
  }
}

// Sample the involute from the base circle to the addendum. A little
// backlash and a half-pitch offset let the mating wheel turn between teeth.
export function gear(
  shop: Workshop, parent: T.Group, center: XYZ, radius: number,
  teeth: number, width: number, axis: "z" | "y" = "z",
) {
  const mount = group(parent, "Bearing", center);
  if (axis === "y") mount.rotation.x = -N;
  const wheel = group(mount, teeth + "-tooth wheel");
  const shape = new T.Shape();
  const module = (2 * radius) / teeth;
  const ring = radius - 1.14 * module;
  const inside = ring * 0.78;
  const pressure = 25 * Math.PI / 180;
  const base = radius * Math.cos(pressure);
  const half = 0.495 * Math.PI / teeth + Math.tan(pressure) - pressure;
  const radii = [ring, Math.max(base, (ring + radius) * 0.5), radius, radius + module * 0.432, radius + module * 0.9];
  const flank = radii.map((r) => {
    const a = Math.acos(Math.min(1, base / r));
    return { r, offset: half - Math.tan(a) + a };
  });
  const pattern = flank.map(({ r, offset }) => ({ r, offset: -offset })).concat(flank.reverse());
  for (let i = 0; i < teeth; i++) {
    for (const [j, { r, offset }] of pattern.entries()) {
      const angle = i * TAU / teeth + offset;
      if (!i && !j) shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
  }
  const hole = new T.Path();
  hole.absarc(0, 0, inside, 0, TAU, true);
  shape.holes.push(hole);
  const batch = shop.batch(wheel);
  batch.add("brass", new T.ExtrudeGeometry(shape, {
    bevelEnabled: false, depth: width, curveSegments: 10,
  }), [0, 0, -width / 2]);
  batch.drum("gold", origin, radius * 0.32, width * 1.34, "z", 12);
  batch.drum("bronze", origin, radius * 0.19, width * 1.58, "z", 6);
  const spokes = teeth >= 24 ? 6 : 4;
  for (let i = 0; i < spokes; i++) {
    const angle = i * TAU / spokes;
    const r = inside * 0.64;
    batch.box("brass", [r * Math.cos(angle), r * Math.sin(angle), 0],
      [inside * 0.87, radius * 0.133, width * 0.77], [0, 0, angle]);
  }
  return wheel;
}

export function line(parent: T.Group, mat: T.Material, r: number) {
  const cable = new T.Mesh(new T.CylinderGeometry(r, r, 1, 6, 1, true), mat);
  cable.name = "Wire rope";
  parent.add(cable);
  const delta = new T.Vector3();
  return (from: T.Vector3, to: T.Vector3) => {
    delta.subVectors(to, from);
    cable.scale.y = delta.length();
    cable.position.lerpVectors(from, to, 0.5);
    cable.quaternion.setFromUnitVectors(UP, delta.normalize());
  };
}

export function conduit(parent: T.Group, path: XYZ[], r: number) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
  const material = new T.MeshBasicMaterial({ color: new T.Color(4.1, 1.46, 0.16) });
  const wire = new T.Mesh(new T.TubeGeometry(curve, 64, r, 6), material);
  parent.add(wire);
  return (charge: number) => {
    wire.visible = charge > 0.001;
    wire.geometry.setDrawRange(0, Math.round(charge * 64) * 36);
  };
}

export function corona(parent: T.Object3D, color: string, at: XYZ = origin) {
  const pixels = new Uint8Array(64 * 64 * 4).fill(255);
  for (let i = 0; i < 64 * 64; i++) {
    const r = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32;
    const halo = 0.73 * (1 - smooth(r, 0.07, 0.386)) + 0.27 * (1 - smooth(r, 0.07, 0.94));
    pixels[i * 4 + 3] = Math.round(halo * 255);
  }
  const map = new T.DataTexture(pixels, 64, 64);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const glow = new T.Sprite(new T.SpriteMaterial({
    map, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  glow.position.set(...at);
  glow.renderOrder = 4;
  parent.add(glow);
  return glow;
}

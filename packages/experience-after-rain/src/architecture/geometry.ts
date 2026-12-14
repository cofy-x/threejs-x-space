import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Mesh, Vector3 } from "three";
import type { World } from "../world";
import type { Finishes } from "./finishes";

export type Point = [number, number, number];
type Corners = [Point, Point, Point, Point];
type Tint = [number, number, number, number];
export type Rect = [number, number, number, number];
export type Finish = keyof Finishes;

class Batch {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly tints: number[] = [];
  readonly uvs: number[] = [];
  readonly indices: number[] = [];

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.tints, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

const tint = new Color();
const vertex = new Vector3();
const normal = new Vector3();
const tangent = new Vector3();
const up = new Vector3(0, 1, 0);

// One indexed mesh per finish per stretch of street, with UVs measured in
// metres. Each frame has local X along a frontage and positive Z facing out.
export class Frame {
  constructor(
    private readonly world: World,
    private readonly transform = new Matrix4(),
    private readonly batches = new Map<Finish, Batch>()
  ) {}

  at(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0) {
    const local = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, "YXZ"));
    local.setPosition(x, y, z).premultiply(this.transform);
    return new Frame(this.world, local, this.batches);
  }

  finish(materials: Finishes) {
    for (const [name, batch] of this.batches) {
      const mesh = new Mesh(batch.geometry(), materials[name]);
      mesh.name = `Architecture · ${name}`;
      mesh.castShadow = mesh.receiveShadow = true;
      this.world.scene.add(mesh);
    }
    this.batches.clear();
  }

  light(x: number, y: number, z: number, color: number, intensity: number, radius: number) {
    this.world.lights.push({
      position: new Vector3(x, y, z).applyMatrix4(this.transform),
      color,
      intensity,
      radius,
    });
  }

  quad(
    surface: Finish,
    color: number,
    [a, b, c, d]: Corners,
    [u, v, s, t]: Rect = [0, 0, 1, 1],
    shade: number | Tint = 1,
    horizontal = false
  ) {
    let batch = this.batches.get(surface);
    if (!batch) {
      batch = new Batch();
      this.batches.set(surface, batch);
    }
    tint.setHex(color);
    normal.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    tangent.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    normal.cross(tangent).transformDirection(this.transform);
    const index = batch.positions.length / 3;
    let i = 0;
    for (const point of [a, b, c, d]) {
      vertex.set(...point).applyMatrix4(this.transform);
      batch.positions.push(vertex.x, vertex.y, vertex.z);
      batch.normals.push(normal.x, normal.y, normal.z);
      const k = typeof shade === "number" ? shade : (shade[i++] ?? 1);
      batch.tints.push(tint.r * k, tint.g * k, tint.b * k);
    }
    if (horizontal) batch.uvs.push(v, u, v, s, t, s, t, u);
    else batch.uvs.push(u, v, s, v, s, t, u, t);
    batch.indices.push(index, index + 1, index + 2);
    if (c !== d) batch.indices.push(index + 2, index + 3, index);
  }

  panel(
    surface: Finish,
    color: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    uv?: Rect,
    shade?: number | Tint
  ) {
    const l = x - width / 2,
      r = x + width / 2;
    const b = y - height / 2,
      t = y + height / 2;
    this.quad(
      surface,
      color,
      [
        [l, b, z],
        [r, b, z],
        [r, t, z],
        [l, t, z],
      ],
      uv ?? [0, 0, width, height],
      shade
    );
  }

  box(
    surface: Finish,
    color: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    u = 0,
    v = 0,
    openBack = false,
    frontShade: Tint | number = 1
  ) {
    const l = x - width / 2,
      r = x + width / 2;
    const b = y - height / 2,
      t = y + height / 2;
    const f = z + depth / 2,
      k = z - depth / 2;
    const a: Point = [l, b, f],
      d: Point = [r, b, f],
      e: Point = [r, t, f],
      g: Point = [l, t, f];
    const j: Point = [l, b, k],
      m: Point = [r, b, k],
      n: Point = [r, t, k],
      p: Point = [l, t, k];
    const horizontal = surface === "wood" && width > 1.8 * height;
    const span = surface === "block" && width > 0.4 ? Math.round(width / 0.4) * 0.4 : width;
    this.quad(surface, color, [a, d, e, g], [u, v, u + span, v + height], frontShade, horizontal);
    this.quad(surface, color, [d, m, n, e], [u + width, v, u + width + depth, v + height], 0.96);
    this.quad(surface, color, [j, a, g, p], [u - depth, v, u, v + height], 0.94);
    this.quad(surface, color, [g, e, n, p], [u, v, u + span, v + depth], 1, horizontal);
    this.quad(surface, color, [j, m, d, a], [u, v, u + width, v + depth], 0.65);
    if (!openBack) this.quad(surface, color, [m, j, p, n], [u, v, u + span, v + height], 1, horizontal);
  }

  beam(surface: Finish, color: number, a: Point, b: Point, width: number, depth: number) {
    const axis = new Vector3(...b).sub(new Vector3(...a));
    const length = axis.length();
    const mid = axis.multiplyScalar(0.5).add(new Vector3(...a));
    const rotation = new Matrix4().lookAt(new Vector3(...b), new Vector3(...a), up);
    rotation.setPosition(mid).premultiply(this.transform);
    new Frame(this.world, rotation, this.batches).box(surface, color, 0, 0, 0, width, depth, length);
  }

  pipe(color: number, a: Point, b: Point, radius: number, segments = 8, surface: Finish = "metal") {
    const axis = new Vector3(...b).sub(new Vector3(...a)).normalize();
    const i = axis
      .clone()
      .cross(Math.abs(axis.y) > 0.96 ? new Vector3(1, 0, 0) : up)
      .normalize();
    const j = axis.clone().cross(i);
    function ring(center: Point, step: number): Point {
      const angle = (step * Math.PI * 2) / segments;
      return new Vector3(...center)
        .addScaledVector(i, Math.cos(angle) * radius)
        .addScaledVector(j, Math.sin(angle) * radius)
        .toArray();
    }
    let lastA = ring(a, 0),
      lastB = ring(b, 0);
    for (let step = 1; step <= segments; step++) {
      const nextA = ring(a, step),
        nextB = ring(b, step);
      this.quad(surface, color, [lastA, nextA, nextB, lastB]);
      lastA = nextA;
      lastB = nextB;
    }
  }
}

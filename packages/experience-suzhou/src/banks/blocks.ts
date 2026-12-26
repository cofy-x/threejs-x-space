import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  Vector3,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import { tinted } from "../surfaces.ts";
import type { Point } from "../world";

// Number the eight corners in binary XYZ order. Each face is wound from
// the outside. Neighbouring faces meet in a strip, with a chip at each end.
const walls = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
] as const;
type Shape = (x: number, y: number, z: number) => Point;
export class Blocks {
  private positions: number[] = [];
  private shades: number[] = [];
  private indices: number[] = [];

  private readonly pick: (a?: number, b?: number) => number;
  private readonly buried: boolean;

  constructor(pick: (a?: number, b?: number) => number, buried = false) {
    this.pick = pick;
    this.buried = buried;
  }

  add(shape: Shape, bevel = 0.014, value = 1) {
    const points = Array.from({ length: 8 }, (_, i) => new Vector3(...shape(i & 1, (i >> 1) & 1, i >> 2)));
    const tint = value * this.pick(0.81, 1.16);
    const ochre = this.pick(-0.098, 0.095);
    const vertex = (p: Vector3, ao: number) => {
      this.positions.push(p.x, p.y, p.z);
      const c = ao * tint;
      this.shades.push(c * (1 + ochre), c, c * (0.98 - ochre));
      return this.positions.length / 3 - 1;
    };
    const copies: Vector3[] = [];
    for (const [i, corners] of walls.entries()) {
      const first = this.positions.length / 3;
      for (const k of corners) {
        const source = points[k] as Vector3;
        if (!bevel) {
          vertex(source, k & 2 ? 1 : 0.72);
          continue;
        }
        const p = source.clone();
        // Only contract along the two tangent edges of this face. Keeping
        // the front surface intact prevents light leaks between courses.
        for (let d = 0; d < 3; d++) {
          if (d === i >> 1) continue;
          const shift = (points[k ^ (1 << d)] as Vector3).clone().sub(source);
          const contraction = bevel * (this.pick(0.5, 1.25) + 1.9 * this.pick() ** 14);
          p.addScaledVector(shift, Math.min(0.29, contraction / Math.max(0.001, shift.length())));
        }
        copies[k * 3 + (i >> 1)] = p;
        vertex(p, k & 2 ? 1 : 0.71);
      }
      // For paving the lower cap and all four lower bevels lie inside
      // the mortar bed. Omit their triangles from every camera pass.
      if (!this.buried || i !== 2)
        this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    if (!bevel) return;
    const edge = (k: number, axis: number) => vertex(copies[k * 3 + axis] as Vector3, k & 2 ? 0.91 : 0.54);
    for (let k = 0; k < 8; k++) {
      const reverse = ((k ^ (k >> 1) ^ (k >> 2)) & 1) === 0;
      if (!this.buried || k & 2) {
        const a = edge(k, 0),
          b = edge(k, 1),
          c = edge(k, 2);
        if (reverse) this.indices.push(a, c, b);
        else this.indices.push(a, b, c);
      }
      for (let axis = 0; axis < 3; axis++) {
        const neighbour = k | (1 << axis);
        if (neighbour === k || (this.buried && !(neighbour & 2))) continue;
        const u = (axis + (reverse ? 2 : 1)) % 3,
          v = (axis + (reverse ? 1 : 2)) % 3;
        const p = edge(k, v),
          q = edge(k, u),
          r = edge(neighbour, u),
          s = edge(neighbour, v);
        this.indices.push(p, q, r, p, r, s);
      }
    }
  }

  box([x, y, z]: Point, [dx, dy, dz]: Point, bevel?: number, value?: number) {
    this.add((a, b, c) => [x + (a - 0.5) * dx, y + (b - 0.5) * dy, z + (c - 0.5) * dz], bevel, value);
  }

  commit(scene: Object3D, source: MeshStandardMaterial, name: string) {
    if (!this.indices.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.shades, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(new Float32Array((this.positions.length * 2) / 3), 2));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, tinted(source));
    mesh.name = name;
    scene.add(mesh);
  }
}

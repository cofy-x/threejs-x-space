import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type RGB = number | T.Color;
type Pt = [number, number, number];
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(0.5, 10, 7);
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const up = new T.Vector3(0, 1, 0);

export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const light = (hex: number, power: number) => new T.Color(hex).multiplyScalar(power);

// Weld the static parts of each moving assembly into a single indexed mesh.
// Luminous geometry uses a separate linear HDR batch.
export class Batch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly shades: number[] = [];
  private readonly indices: number[] = [];
  private readonly v = new T.Vector3();

  private shape(geo: T.BufferGeometry, offset: Pt, scale: Pt, color: RGB, rot?: T.Quaternion) {
    const shade = typeof color === "number" ? new T.Color(color) : color;
    const a = geo.getAttribute("position"),
      n = geo.getAttribute("normal");
    const base = this.positions.length / 3;
    const [x, y, z] = offset,
      [w, h, d] = scale;
    for (let i = 0; i < a.count; i++) {
      const p = this.v.set(a.getX(i) * w, a.getY(i) * h, a.getZ(i) * d);
      if (rot) p.applyQuaternion(rot);
      this.positions.push(p.x + x, p.y + y, p.z + z);
      p.set(n.getX(i) / w, n.getY(i) / h, n.getZ(i) / d).normalize();
      if (rot) p.applyQuaternion(rot);
      this.normals.push(p.x, p.y, p.z);
      this.shades.push(shade.r, shade.g, shade.b);
    }
    if (geo.index) for (const i of geo.index.array) this.indices.push(base + i);
    else for (let i = 0; i < a.count; i++) this.indices.push(base + i);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, rx = 0, ry = 0, rz = 0) {
    this.shape(
      cube,
      [x, y, z],
      [w, h, d],
      c,
      rx || ry || rz ? new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)) : undefined,
    );
  }

  rounded(x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: RGB) {
    this.shape(new RoundedBoxGeometry(w, h, d, 1, r), [x, y, z], [1, 1, 1], c);
  }

  ball(x: number, y: number, z: number, w: number, h: number, d: number, c: RGB) {
    this.shape(ball, [x, y, z], [w, h, d], c);
  }

  rod(a: Pt, b: Pt, width: number, c: RGB, depth?: number) {
    const start = new T.Vector3(...a);
    const delta = new T.Vector3(...b).sub(start);
    const middle = start.addScaledVector(delta, 0.5);
    const length = delta.length();
    this.shape(
      depth ? cube : cylinder,
      [middle.x, middle.y, middle.z],
      [width, length, depth ?? width],
      c,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    );
  }

  mesh(parent: T.Object3D, mat: T.Material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.shades, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo, mat);
    parent.add(mesh);
    return mesh;
  }
}

function metal(roughness: number, metalness: number) {
  return new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness });
}

export function surfaces() {
  return {
    wet: metal(0.28, 0.24),
    paint: metal(0.16, 0.38),
    lamp: new T.MeshBasicMaterial({ vertexColors: true }),
    matte: metal(0.73, 0),
    distant: new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
  };
}
export type Surfaces = ReturnType<typeof surfaces>;

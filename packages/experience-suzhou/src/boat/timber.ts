import * as T from "three";
import type { Point } from "../world";

// The grain follows local plank UVs through the bend in the hull and travels
// with it. Lighter short strokes break up the long seasonal rings.
export function wetWood() {
  const data = new Uint8Array(512 * 256 * 4);
  let seed = 417;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223;
    return (seed >>> 0) / 4294967296;
  }
  const lines = Array.from({ length: 256 }, random);
  for (let y = 0; y < 256; y++) {
    let streak = 0.5;
    for (let x = 0; x < 512; x++) {
      const v = y + 1.7 * Math.sin(y * 0.12 + x * 0.024) + 0.6 * Math.sin(0.062 * x + 0.072 * y);
      streak = 0.86 * streak + 0.14 * random();
      const hue = Math.min(
        255,
        106 +
          81 * (lines[Math.floor(v) & 255] as number) +
          102 * (streak - 0.5) +
          48 * random() +
          37 * Math.sin(v * 0.71),
      );
      data.set([hue, hue, hue, 255], (x + 512 * y) * 4);
    }
  }
  const map = new T.DataTexture(data, 512, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    roughnessMap: map,
    roughness: 0.54,
    side: T.DoubleSide,
  });
}

const up = new T.Vector3(0, 1, 0);

export class Parts {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  // The moving hull is excluded from the street bake. Keep contact
  // darkness beneath the canopy, gunwales and stern fittings in local space.
  shadeHull() {
    for (let i = 0; i < this.positions.length; i += 3) {
      const x = this.positions[i] as number;
      const y = this.positions[i + 1] as number;
      const z = this.positions[i + 2] as number;
      const cabin = 1 - T.MathUtils.smoothstep(Math.abs(z), 1.1, 1.96);
      const deck = 1 - T.MathUtils.smoothstep(Math.abs(x), 0.36, 0.83);
      const sheltered = cabin * deck * (1 - T.MathUtils.smoothstep(y, 0.42, 1.57));
      const footwell = 0.55 + 0.45 * T.MathUtils.smoothstep(y, 0.07, 0.36);
      const value = (1 - 0.74 * sheltered) * footwell;
      for (let j = 0; j < 3; j++) this.colors[i + j] = (this.colors[i + j] as number) * value;
    }
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return new T.Mesh(g, material);
  }

  // All parts with the same rigid transform share one index buffer.
  patch(cols: number, rows: number, color: number, at: (u: number, v: number) => Point) {
    const c = new T.Color(color);
    const start = this.positions.length / 3;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        this.positions.push(...at(i / cols, j / rows));
        this.uvs.push(i / cols, (j / rows) * 0.31 + start * 0.003);
        this.colors.push(c.r, c.g, c.b);
        if (i && j) {
          const b = start + j * (cols + 1) + i;
          this.indices.push(b - cols - 2, b - cols - 1, b, b - cols - 2, b, b - 1);
        }
      }
    }
  }

  private add(g: T.BufferGeometry, color: number) {
    const c = new T.Color(color);
    const start = this.positions.length / 3;
    for (let i = 0; i < g.getAttribute("position").count; i++) {
      const p = g.getAttribute("position"),
        uv = g.getAttribute("uv");
      this.positions.push(p.getX(i), p.getY(i), p.getZ(i));
      this.colors.push(c.r, c.g, c.b);
      this.uvs.push(uv.getX(i), 0.2 * uv.getY(i) + start * 0.015);
    }
    for (const i of g.index?.array ?? []) this.indices.push(start + i);
    g.dispose();
  }

  block(p: Point, size: Point, c: number, yaw = 0) {
    this.add(new T.BoxGeometry(...size).rotateY(yaw).translate(...p), c);
  }
  oval(p: Point, size: Point, c: number) {
    this.add(
      new T.SphereGeometry(1, size[0] < 0.012 ? 5 : 12, size[0] < 0.012 ? 3 : 8)
        .scale(...size)
        .translate(...p),
      c,
    );
  }
  post(a: Point, b: Point, r: number, c: number, end = r) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const m = new T.Vector3(...a).addScaledVector(axis, 0.5);
    this.add(
      new T.CylinderGeometry(end, r, axis.length(), r > 0.19 ? 34 : 8)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
        .translate(m.x, m.y, m.z),
      c,
    );
  }
  cord(points: Point[], r: number, c: number, closed = false) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed,
    );
    this.add(new T.TubeGeometry(curve, Math.max(points.length * 2, 12), r, 5, closed), c);
  }
  hoop(p: Point, r: number, t: number, c: number, yaw = 0) {
    this.add(new T.TorusGeometry(r, t, 7, 28).rotateY(yaw).translate(...p), c);
  }
}

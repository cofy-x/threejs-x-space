import * as T from "three";
import type { Point } from "../world";

const up = new T.Vector3(0, 1, 0);
export const tau = 2 * Math.PI;

// Static parts of each moving joint share one colored vertex buffer.
export class Model {
  private vertices: number[] = [];
  private colors: number[] = [];
  private uv: number[] = [];
  private index: number[] = [];

  mesh(material: T.Material, parent: T.Object3D, at: Point = [0, 0, 0]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.vertices, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.index);
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  add(geo: T.BufferGeometry, paint: number) {
    const base = this.vertices.length / 3;
    const c = new T.Color(paint);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      this.vertices.push(p.getX(i), p.getY(i), p.getZ(i));
      this.colors.push(c.r, c.g, c.b);
      const uv = geo.getAttribute("uv");
      this.uv.push(uv.getX(i) + 0.093 * base, 0.49 * uv.getY(i) + 0.131 * base);
    }
    for (const i of geo.index?.array ?? []) this.index.push(i + base);
    geo.dispose();
  }

  // Cross sections in the horizontal plane, ordered from bottom to top.
  skin(rings: [number, number, number, number?, number?][], paint: number, folds = 0, n = 20) {
    const c = new T.Color(paint);
    const start = this.vertices.length / 3;
    rings.forEach(([y, rx, rz, x = 0, z = 0], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        const f =
          1 +
          folds *
            (Math.sin(7 * a + j * 0.61) +
              0.64 * Math.cos(11 * a - j * 0.53) +
              0.42 * Math.sin(4 * a + 0.2 * j));
        this.vertices.push(x + rx * f * Math.cos(a), y, z + rz * f * Math.sin(a));
        const shade = 1 + (f - 1) * 1.9;
        this.colors.push(c.r * shade, c.g * shade, c.b * shade);
        this.uv.push(i / n, y);
        if (!j) continue;
        const l = start + n * j + i,
          r = start + n * j + ((i + 1) % n);
        this.index.push(l - n, l, r, r, r - n, l - n);
      }
    });
  }
  box(p: Point, size: Point, c: number, yaw = 0, roll = 0, pitch = 0) {
    this.add(
      new T.BoxGeometry(...size)
        .rotateX(pitch)
        .rotateZ(roll)
        .rotateY(yaw)
        .translate(...p),
      c,
    );
  }
  ball(p: Point, r: Point, c: number, n = 10) {
    this.add(new T.SphereGeometry(1, n, Math.ceil(n * 0.68)).scale(...r).translate(...p), c);
  }
  rod(a: Point, b: Point, r: number, c: number, end = r, n = r > 0.04 ? 24 : r > 0.006 ? 8 : 4) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid = new T.Vector3(...a).addScaledVector(axis, 0.5);
    const g = new T.CylinderGeometry(end, r, axis.length(), n, 1, r < 0.006);
    this.add(
      g
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
        .translate(mid.x, mid.y, mid.z),
      c,
    );
  }
  curve(points: Point[], r: number, c: number, steps = points.length * 2, radial = 5) {
    this.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        steps,
        r,
        radial,
        false,
      ),
      c,
    );
  }
  ring(p: Point, r: number, t: number, c: number, axis: "x" | "y" | "z" = "z", n = 28) {
    const g = new T.TorusGeometry(r, t, t > 0.01 ? 9 : 4, n);
    if (axis === "y") g.rotateX(Math.PI / 2);
    if (axis === "x") g.rotateY(Math.PI / 2);
    this.add(g.translate(...p), c);
  }
}

function patina(grain: boolean) {
  const n = 128,
    data = new Uint8Array(n * n * 4);
  let state = 3123;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const line = Array.from({ length: n }, random);
  for (let y = 0; y < n; y++) {
    let streak = 0.5;
    for (let x = 0; x < n; x++) {
      const ring = y + 2.7 * Math.sin((x * tau) / n + 0.023 * y) + 0.4 * Math.sin((4 * tau * x) / n);
      streak = 0.87 * streak + 0.13 * random();
      const fibers =
        42 * (line[Math.abs(Math.floor(ring)) % n] ?? 0.5) + 64 * streak + 19 * Math.sin(1.31 * ring);
      const age = 13 * Math.sin(0.156 * x + y * 0.1) + 9 * Math.cos(0.23 * y);
      const value = grain
        ? 157 + fibers + 35 * random()
        : 218 + age + 29 * random() - (random() < 0.036 ? 81 : 0);
      const c = Math.min(value, 255);
      data.set([c, c, c, 255], 4 * (x + y * n));
    }
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function surfaces() {
  const wear = patina(false);
  const material = (roughness: number, metalness = 0, map = wear) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness,
      metalness,
      side: T.DoubleSide,
      map,
      roughnessMap: map,
    });
  const n = 48,
    rgba = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (2 * (i % n)) / n - 1,
      y = (2 * Math.floor(i / n)) / n - 1;
    rgba[4 * i + 3] = Math.round(132 * Math.max(0, 1 - (x * x + y * y)) ** 3);
  }
  const map = new T.DataTexture(rgba, n, n);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const plane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  function contact(parent: T.Object3D, at: Point, width: number, length: number) {
    const mesh = new T.Mesh(plane, shade);
    mesh.scale.set(width, 1, length);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  }
  return {
    contact,
    face: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 }),
    cloth: material(0.9),
    lacquer: material(0.46, 0.12),
    metal: material(0.292, 0.58),
    wood: material(0.62, 0, patina(true)),
  };
}

export type Surfaces = ReturnType<typeof surfaces>;

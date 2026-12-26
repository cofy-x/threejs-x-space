import {
  BufferGeometry,
  CatmullRomCurve3,
  type Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
  type Material,
  type Scene,
} from "three";
import { wetLeaves } from "./atlas";

export const up = new Vector3(0, 1, 0);
export const tau = 2 * Math.PI;
export const radial = (angle: number, lift = 0) => new Vector3(Math.cos(angle), lift, Math.sin(angle));

export function surfaces(time: { value: number }, bark: MeshStandardMaterial) {
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < pixels.length / 4; i++) {
    const r = Math.hypot((i % 32) - 15.5, Math.floor(i / 32) - 15.5) / 15.5;
    pixels[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 1.5;
  }
  const map = new DataTexture(pixels, 32, 32);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return {
    bark,
    blade: wetLeaves(time),
    clay: new MeshStandardMaterial({ vertexColors: true, roughness: 0.51 }),
    shade: new MeshBasicMaterial({
      map,
      side: DoubleSide,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  };
}

class Bed {
  private positions: number[] = [];
  private colors: number[] = [];
  private coords: number[] = [];
  private flex: number[] = [];
  private indices: number[] = [];

  vertex(p: Vector3, color: Color, shade: number, u: number, v: number, flex?: number) {
    this.positions.push(p.x, p.y, p.z);
    this.colors.push(color.r * shade, color.g * shade, color.b * shade);
    if (flex !== undefined) this.flex.push(flex);
    this.coords.push(u, v);
    return this.positions.length / 3 - 1;
  }

  shade(p: Vector3, u: number, v: number, opacity: number) {
    this.positions.push(p.x, p.y, p.z);
    this.coords.push(u, v);
    this.colors.push(0, 0, 0, opacity);
    return this.positions.length / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  commit(scene: Scene, name: string, mat: Material) {
    if (!this.indices.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, mat.transparent ? 4 : 3));
    geo.setIndex(this.indices);
    geo.setAttribute("uv", new Float32BufferAttribute(this.coords, 2));
    if (!mat.transparent) geo.computeVertexNormals();
    if (this.flex.length) geo.setAttribute("flexibility", new Float32BufferAttribute(this.flex, 1));
    const mesh = new Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = !mat.transparent;
    scene.add(mesh);
  }
}

// Build one indexed mesh per material per section of the walk.
export class Growth {
  private bark = new Bed();
  private leaves = new Bed();
  private pots = new Bed();
  private shade = new Bed();

  commit(scene: Scene, mat: ReturnType<typeof surfaces>) {
    this.bark.commit(scene, "Roots, boughs and twigs", mat.bark);
    this.leaves.commit(scene, "Leaf sprays and fronds", mat.blade);
    this.pots.commit(scene, "Hydrangeas", mat.clay);
    this.shade.commit(scene, "Plant contact shadows", mat.shade);
  }

  contact(root: Vector3, radius: number, normal = up, depth = radius, strength = 0.61) {
    const center = root.clone().addScaledVector(normal, 0.004);
    const u = new Vector3(normal.y, normal.z, normal.x).normalize();
    const v = normal.clone().cross(u);
    const corner = (x: number, y: number) =>
      this.shade.shade(
        center
          .clone()
          .addScaledVector(u, (2 * x - 1) * radius)
          .addScaledVector(v, (2 * y - 1) * depth),
        x,
        y,
        strength,
      );
    this.shade.quad(corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0));
  }

  // Transport a cross section along the branch. Gently ridged buttresses
  // continue through bends, and narrow creases stay darker than outer faces.
  limb(chain: Vector3[], start: number, end: number, color: Color, sides = 6) {
    const path =
      sides < 8 ? chain : new CatmullRomCurve3(chain).getPoints((chain.length - 1) * (sides > 10 ? 4 : 2));
    let last = 0,
      distance = 0;
    const tangent = new Vector3(0.68, 0.05, 1).normalize();
    for (const [j, center] of path.entries()) {
      const prev = path[j - 1] ?? center;
      const axis = (path[j + 1] ?? center).clone().sub(prev).normalize();
      const cross = axis.clone().cross(tangent).normalize();
      tangent.crossVectors(cross, axis);
      const t = j / (path.length - 1);
      const width = (start * (1 - t) + end * t) * (1 + 0.114 * Math.sin(t * 19 + center.z * 14));
      distance += center.distanceTo(prev);
      let index = 0;
      for (let i = 0; i <= sides; i++) {
        const a = (tau * i) / sides;
        const ridge = Math.sin(5 * a + t * 1.7) + 0.5 * Math.sin(3 * a - t * 4.1);
        const r = width * (1 + 0.112 * ridge + 0.046 * Math.sin(18 * t));
        const p = center
          .clone()
          .addScaledVector(tangent, r * Math.cos(a))
          .addScaledVector(cross, r * Math.sin(a));
        const shade = Math.min(1.17, 0.81 + 0.34 * ridge + 0.08 * Math.sin(a * 11 + t * 6));
        const repeats = Math.max(1, Math.round(start * 10));
        index = this.bark.vertex(p, color, shade, (repeats * i) / sides, distance * 2.45);
        if (i && j) this.bark.quad(last + i - 1, last + i, index, index - 1);
      }
      last = index - sides;
    }
  }

  // A bent, slightly folded blade. The petiole stays planted while breeze
  // moves the tip. The two tree atlas cells use a cheaper two-strip version.
  leaf(
    root: Vector3,
    tip: Vector3,
    side: Vector3,
    arch: number,
    tint: Color,
    cell: number,
    flex = 0.007,
    baseFlex = 0,
  ) {
    const spray = cell < 2;
    const u0 = spray ? cell * 0.5 : (cell - 2) * 0.25;
    const v0 = spray ? 0.5 : 0;
    const narrow = side.lengthSq() < 0.004 || spray;
    const rows = narrow ? 2 : 4;
    const cols = narrow ? 1 : 2;
    const axis = tip.clone().sub(root).normalize();
    const twist = 0.56 * Math.sin(tip.z * 3.65 + tip.x * 14);
    let index = 0;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        curve = 4 * t * (1 - t);
      const center = root.clone().lerp(tip, t);
      center.y += curve * arch;
      const half = side.clone().applyAxisAngle(axis, flex ? t * twist : 0);
      if (spray) half.multiplyScalar(0.63 + curve * 0.47);
      if (cell === 1) center.addScaledVector(side, 0.31 * curve);
      for (let i = 0; i <= cols; i++) {
        const p = center.clone().addScaledVector(half, (2 * i) / cols - 1);
        const edge = i === 0 || i === cols;
        if (!narrow && edge) p.y -= curve * 0.19 * side.length();
        const shade = (0.47 + t * 0.67) * (edge ? 0.89 : 1.06);
        index = this.leaves.vertex(
          p,
          tint,
          shade,
          u0 + ((spray ? 0.5 : 0.25) * i) / cols,
          v0 + 0.5 * t,
          baseFlex * (1 - t) + flex * t,
        );
        if (i && j) this.leaves.quad(index - cols - 2, index - cols - 1, index, index - 1);
      }
    }
  }

  flower(center: Vector3, radius: number, tint: Color) {
    // Small clusters of four-petalled flowers fanning around a dome.
    for (let i = 0; i < 46; i++) {
      const n = radial(i * 2.4, Math.tan((i * 1.65) / 46 - 0.18)).normalize();
      const stem = center.clone().addScaledVector(n, radius);
      const x = radial(i * 2.4 + 1.57).multiplyScalar(radius * 0.21);
      const y = n.clone().cross(x);
      for (let j = 0; j < 4; j++) {
        const offset = x.clone().applyAxisAngle(n, j * Math.PI * 0.5);
        const side = y.clone().applyAxisAngle(n, j * Math.PI * 0.5);
        const point = (u: number, v: number, shade: number) =>
          this.pots.vertex(
            stem
              .clone()
              .addScaledVector(offset, u)
              .addScaledVector(side, v)
              .addScaledVector(n, u * 0.005),
            tint,
            shade,
            0,
            0,
          );
        this.pots.quad(
          point(0, 0, 0.4),
          point(0.58, -0.51, 0.81),
          point(0.96, 0, 1.22),
          point(0.58, 0.51, 0.87),
        );
      }
    }
  }
}

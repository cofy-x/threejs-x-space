import * as T from "three";
import type { Point } from "../world";
import { type Front, noise } from "./frame";

// One mesh per eave carries the tile barrels, the recessed dark faces of
// the end tiles and a separate scalloped covering of wind-packed snow.
export function eave(f: Front, width: number, level: number, reach: number, setback: number, slope: number) {
  const { w, box, at, roof, yaw } = f;
  const count = Math.max(Math.round(width / 0.172), 1);
  const unit = width / count;
  const rng = noise(Math.floor(level * 802 + width * 319));
  const top = level + slope * reach;
  const ridge = setback - reach;
  const angle = Math.atan(slope);
  const tile = w.mat("tile", 0x49484a);
  const snow = w.mat("snow", 0xeef2f5);
  const full = reach > 0.68;
  const flank = reach > 1.25;
  const height = level + (full ? 0.018 : 0.009);
  const loft = reach * Math.sqrt(1 + slope * slope);

  box(0, (top + level) * 0.5 - 0.048, ridge + reach * 0.5, width, 0.103, loft, tile, angle);
  box(0, (top + level) * 0.5 - 0.056, ridge - reach * 0.5, width, 0.1, loft, tile, -angle);
  box(0, (top + level) * 0.5 + 0.021, ridge - reach * 0.5, width, 0.067, loft, snow, -angle);
  if (full) {
    box(0, level - 0.087, setback - 0.066, width, 0.112, 0.085, 0x3a2a23);
    box(0, level - 0.135, setback - 0.17, width - 0.03, 0.074, 0.14, 0x544237);
    for (let i = 0; i < count; i += 2) {
      const u = -0.5 * width + (i + 0.55) * unit;
      box(u, level - 0.185, setback - 0.29, 0.105, 0.117, 0.44, 0x443126, angle * 0.55);
    }
  }
  if (flank) {
    // Low stepped gable fills are hidden behind the parapet caps.
    const n = Math.ceil((reach * slope) / 0.12);
    for (let i = 0; i < n; i++) {
      const d = (2 * reach * (n - i - 0.5)) / n;
      box(
        0,
        level + 0.11 + ((i - 0.65) * slope * reach) / n,
        ridge,
        width - 0.16,
        0.14,
        d,
        w.mat("brick", 0x625c56),
      );
    }
  }
  box(0, top + 0.064, ridge, width + 0.04, full ? 0.21 : 0.087, 0.162, tile);
  box(0, top + (full ? 0.164 : 0.131), ridge, width + 0.06, 0.046, 0.174, snow);
  if (full) {
    for (const s of [-1, 1]) {
      box(s * width * 0.5, top + 0.131, ridge, 0.113, 0.28, 0.19, tile);
      box(s * width * 0.5, top + 0.279, ridge, 0.123, 0.026, 0.191, snow);
      box(
        s * width * 0.5,
        (top + level) * 0.5 + 0.041,
        ridge + reach * 0.5,
        0.102,
        0.134,
        loft + 0.02,
        tile,
        angle,
      );
      box(s * width * 0.5, (top + level) * 0.5 + 0.122, ridge + reach * 0.5, 0.107, 0.031, loft, snow, angle);
    }
  }
  roof(0, level + 0.09, ridge, width, 2 * reach);

  const xyz: number[] = [];
  const rgb: number[] = [];
  const faces: number[] = [];
  const dark = new T.Color(0x383633);
  const face = new T.Color(0x555552);
  const light = new T.Color(0xecf1f6);
  const edge = new T.Color(0xd3dce5);
  function point(x: number, y: number, z: number, c: T.Color, gain = 1) {
    xyz.push(x, y, z);
    rgb.push(c.r * gain, c.g * gain, c.b * gain);
  }
  function quad(a: number, b: number, c: number, d: number) {
    faces.push(a, b, c, c, b, d);
  }
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * unit - width * 0.5;
    const r = unit * 0.317;
    const shade = 0.71 + rng() * 0.6;
    const excess = 0.011 + rng() * 0.022;
    const steps = 7;
    const center = xyz.length / 3;
    point(x, level - 0.002, setback + excess, dark);
    for (let j = 0; j <= steps; j++) {
      const a = Math.PI * (j / steps - 0.5);
      const u = Math.sin(a) * r;
      const h = Math.cos(a) * r;
      const q = xyz.length / 3;
      point(x + u * 0.57, level + h * 0.57, setback + excess + 0.001, dark, 0.58);
      point(x + u * 0.77, level + h * 0.77, setback + excess + 0.002, face, shade * 1.21);
      point(x + u, level + h, setback + excess, face, shade);
      point(x + u, top + h, ridge, dark, shade);
      if (j > 0) {
        faces.push(center, q, q - 4);
        quad(q - 4, q, q - 3, q + 1);
        quad(q - 3, q + 1, q - 2, q + 2);
        quad(q - 2, q + 2, q - 1, q + 3);
      }
    }
  }
  // Continuous snow lip. Values at tile seams are shared so narrow breaks
  // between waves expose burnt clay, not cracks in the geometry.
  for (let i = 0; i <= count * 5; i++) {
    const x = width * (i / (count * 5) - 0.5);
    const peak = (1 - Math.cos((Math.PI * 2 * i) / 5)) * 0.5;
    const drift = 0.026 + 0.007 * Math.sin(x * 5.8 + level) + 0.009 * rng();
    const h = drift + 0.037 * peak;
    const lip = setback + 0.005 + 0.013 * rng() - 0.024 * peak;
    const q = xyz.length / 3;
    point(x, height + 0.024 * peak - 0.004, lip - 0.005, edge);
    point(x, height + h * 0.85, lip, edge);
    point(x, height + h + slope * 0.07, setback - 0.07, light);
    point(x, top + 0.019 + h * 0.92, ridge, light);
    if (i > 0) for (let j = 0; j < 3; j++) quad(q - 4 + j, q + j, q - 3 + j, q + 1 + j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const trim = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 }),
  );
  trim.position.set(...at(0, 0, 0));
  trim.rotation.y = yaw;
  trim.castShadow = trim.receiveShadow = true;
  w.scene.add(trim);
}

export function chimney(f: Front, u: number, height: number, d: number, smoking: boolean, brick: boolean) {
  const { w, at, rod, box } = f;
  const steel = w.mat("metal", 0x51433d);
  if (brick) {
    box(u, height - 0.71, d, 0.38, 1.42, 0.41, w.mat("brick", 0x80655b));
    box(u, height - 0.055, d, 0.43, 0.1, 0.46, 0x463d38);
    box(u, height + 0.009, d, 0.413, 0.021, 0.44, 0xd3dbe2);
  } else {
    rod([u, height - 1.66, d], [u, height, d], 0.075, steel);
    for (let j = 0; j < 3; j++)
      rod([u, height - 0.14 - j * 0.48, d], [u, height - 0.11 - j * 0.48, d], 0.084, 0x312e2e);
    rod([u - 0.19, height, d], [u + 0.19, height, d], 0.079, steel);
    rod([u - 0.19, height + 0.071, d], [u + 0.19, height + 0.071, d], 0.026, 0xd1dce7);
  }
  if (smoking) w.smoke(at(u, height, d), "chimney", brick ? 1.1 : 0.76);
}

export function aerial(f: Front, u: number, h: number, d: number) {
  const { rod } = f;
  rod([u, h - 2.67, d], [u, h, d], 0.022, 0x47433c, 0.011);
  rod([u - 0.88, h, d - 0.25], [u + 0.83, h, d + 0.25], 0.014, 0x2e2c2c);
  for (let j = -4; j <= 3; j++) {
    const len = 0.35 - j * 0.031;
    rod(
      [u + 0.215 * j - 0.05, h, d + 0.062 * j + len],
      [u + 0.215 * j + 0.05, h, d + 0.062 * j - len],
      0.009,
      0x44403c,
    );
  }
  rod([u, h - 0.8, d], [u + 0.5, h - 1.45, d - 0.25], 0.005, 0x1c1916);
  rod([u + 0.5, h - 1.45, d - 0.25], [u + 1, h - 2.81, d - 0.6], 0.005, 0x1c1916);
}

// Polyline cable with a quadratic midspan sag.
export function cable(w: Front["w"], a: Point, b: Point, sag: number, r = 0.012, snow = false) {
  let prev = a;
  const n = Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.68));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const next: Point = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag,
      a[2] + (b[2] - a[2]) * t,
    ];
    w.rod(prev, next, r, 0x1e1c1c);
    if (snow) w.rod([prev[0], prev[1] + r, prev[2]], [next[0], next[1] + r, next[2]], r * 0.49, 0xd4dce3);
    prev = next;
  }
}

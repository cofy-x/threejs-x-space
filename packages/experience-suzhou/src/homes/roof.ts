import * as T from "three";
import type { Frame } from "./frame";
import type { Point, World } from "../world";

// Group nearby roofs in spatial cells. Keep the stair-step section of a tile
// where the camera can see it from below, and simplify the back slope.
export class Roofs {
  private readonly cells = new Map<string, { material: T.Material; vertices: number[]; uv: number[] }>();
  constructor(private readonly w: World) {}
  private face(m: T.Material, a: Point, b: Point, c: Point, d?: Point) {
    const id = m.uuid + Math.floor(a[2] / 18);
    let cell = this.cells.get(id);
    if (!cell) {
      cell = { material: m, vertices: [], uv: [] };
      this.cells.set(id, cell);
    }
    cell.vertices.push(...a, ...b, ...c);
    cell.uv.push(0, 0, 0, 1, 1, 1);
    if (d) {
      cell.vertices.push(...a, ...c, ...d);
      cell.uv.push(0, 0, 1, 1, 1, 0);
    }
  }
  finish() {
    for (const { vertices, uv, material } of this.cells.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, material);
      mesh.name = "Roof pitches and eave tiles";
      this.w.scene.add(mesh);
    }
    this.cells.clear();
  }
  roof(f: Frame, width: number, h: number, depth: number, reach: number, detail = 1, spanRise = 0.44) {
    const { tile, darkWood, stucco } = f.s;
    const b = width * 0.5 + 0.038;
    const run = depth * 0.5 + reach;
    const high = h + run * spanRise;
    const n = Math.round((2 * b) / 0.192),
      step = (2 * b) / n;
    const end = (x: number) => 0.072 * Math.pow(x / b, 6);
    function pitch(t: number) {
      return h + (high - h) * (0.72 * t + 0.28 * t * t);
    }
    for (const side of [-1, 1]) {
      const at = (u: number, y: number, t: number) => f.at(u, y, -depth * 0.5 + side * run * (1 - t));
      const point = (x: number, t: number, dy = 0) => at(x, pitch(t) + end(x) + dy, t);
      const rows = side === 1 ? detail : 0;
      const cuts = rows === 2 ? Math.min(5, Math.ceil(run / 0.23)) : rows;
      const a = side * b;
      // Mortar bed and timber soffit.
      for (let j = 0; j < 3; j++) {
        const t0 = j / 3,
          t1 = (j + 1) / 3;
        this.face(
          tile,
          at(-a, pitch(t0) - 0.071, t0),
          at(a, pitch(t0) - 0.071, t0),
          at(a, pitch(t1) - 0.071, t1),
          at(-a, pitch(t1) - 0.071, t1),
        );
        this.face(
          darkWood,
          at(a, pitch(t0) - 0.115, t0),
          at(-a, pitch(t0) - 0.115, t0),
          at(-a, pitch(t1) - 0.115, t1),
          at(a, pitch(t1) - 0.115, t1),
        );
      }
      const wallTop = pitch(reach / run);
      f.box(
        0,
        (h + wallTop) / 2 - 0.112,
        -depth * 0.5 + side * (depth * 0.5 - 0.07),
        width + 0.038,
        wallTop - h + 0.119,
        0.21,
        darkWood,
      );
      f.box(0, h - 0.076, -depth * 0.5 + side * (run - 0.065), width + 0.057, 0.139, 0.128, darkWood);
      for (const x of [-b, b]) {
        for (let j = 0; j < 3; j++) {
          const t0 = j / 3,
            t1 = (j + 1) / 3;
          const t = x * side > 0 ? t0 : t1,
            next = x * side > 0 ? t1 : t0;
          this.face(
            tile,
            at(x, pitch(t) - 0.116, t),
            at(x, pitch(next) - 0.116, next),
            at(x, pitch(next) + 0.063, next),
            at(x, pitch(t) + 0.063, t),
          );
        }
      }
      if (!rows) continue;
      for (let i = 0; i < n; i++) {
        const x = -b + step * i;
        const wear = 0.011 * Math.sin(x * 173 + h * 30);
        const tileAt = (u: number, t: number, lip = 0) =>
          point(x + step * u, t, wear + (u === 0.5 ? -0.016 : u === 0 || u === 1 ? 0.046 : 0.002) + lip);
        // Each course laps over its downhill neighbour. Shaded clay
        // returns are also visible from below the drip line.
        for (let j = 0; j <= cuts; j++) {
          const t = (j * 0.205) / run;
          if (t >= 1) break;
          const next = j === cuts ? 1 : Math.min(1, t + 0.205 / run);
          const interval = rows === 2 && j < 3 ? 0.25 : 0.5;
          for (let u = 0; u < 1; u += interval) {
            const a = tileAt(u, t, 0.014),
              b = tileAt(u + interval, t, 0.014);
            this.face(tile, a, b, tileAt(u + interval, next), tileAt(u, next));
            if (j === 0) {
              this.face(tile, at(x + u * step, h - 0.087, t), at(x + (u + interval) * step, h - 0.087, t), b, a);
            } else if (rows === 2) this.face(tile, tileAt(u, t, -0.015), tileAt(u + interval, t, -0.015), b, a);
          }
        }
        if (rows === 2) {
          const mid = x + step * 0.5;
          this.face(tile, tileAt(0, 0, -0.01), at(mid, h - 0.153 + end(mid), -0.012), tileAt(1, 0, -0.01));
          if (i % 4 === 0) this.w.drips.push(at(mid, h - 0.13 + end(mid), -0.01));
          if (i % 2 === 0)
            f.rod([mid, h - 0.121 + end(mid), reach - 0.06], [mid, h + 0.38 * reach, -0.49], 0.045, darkWood);
        }
      }
    }
    if (depth > 0.7) {
      // White gable ends close the outline above the eave beam.
      for (const side of [-1, 1]) {
        const point = (t: number, y: number) => f.at(side * (b - 0.04), y, -depth / 2 + (side * t * depth) / 2);
        const base = h - 0.05;
        const edge = pitch(reach / run) - 0.017;
        this.face(stucco, point(1, base), point(-1, base), point(-1, edge), point(1, edge));
        this.face(stucco, point(1, edge), point(-1, edge), point(0, high - 0.035));
        f.rod(
          [side * (b - 0.025), pitch(reach / run) + 0.04, 0],
          [side * (b - 0.025), high + 0.055, -depth / 2],
          0.085,
          tile,
        );
        f.rod(
          [side * (b - 0.025), high + 0.055, -depth / 2],
          [side * (b - 0.025), pitch(reach / run) + 0.04, -depth],
          0.085,
          tile,
        );
      }
    }
    const z = -depth * 0.5;
    f.box(0, high - 0.041, z, width + 0.12, 0.256, 0.207, tile);
    f.rod([-b, high + 0.088, z], [b, high + 0.088, z], 0.082, tile);
    for (const sign of [-1, 1])
      f.rod([sign * (b - 0.25), high + 0.095, z], [sign * (b + 0.098), high + 0.199, z], 0.086, tile, 0.068);
  }
}

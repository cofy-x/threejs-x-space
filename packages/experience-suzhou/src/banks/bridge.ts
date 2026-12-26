import * as T from "three";
import { center } from "../layout.ts";
import type { Surfaces } from "../surfaces";
import { stream } from "../trees/atlas.ts";
import type { Point, World } from "../world";
import { Blocks } from "./blocks.ts";

const sides = [-1, 1] as const;
const mix = T.MathUtils.lerp;

export function crossing(w: World, s: Surfaces, z: number) {
  const origin = center(z);
  const far = z !== 0;
  const random = stream(713);
  const stones = new Blocks(random);
  const worn = new Blocks(random);
  const edge = far ? 0 : 0.014;
  const halfWidth = 1.4;
  const ring = (n: number, y: number, depth: number): Point => {
    const r = 4.15 + 0.473 * y;
    return [origin - r * Math.cos(n), (3.12 + 0.41 * y) * Math.sin(n), z + depth];
  };

  // A ring of independent voussoirs. Narrower stones close the arch at
  // the crown. The outer courses stand proud of the spandrel masonry.
  const count = far ? 22 : 33;
  for (let k = 0; k < count; k++) {
    const dz = halfWidth + random(0.012, 0.038);
    const bands = far ? 1 : 4;
    for (let j = 0; j < bands; j++) {
      const face = j === 0 || j === bands - 1;
      const reach = j === 0 ? -dz : halfWidth * ((2 * j) / bands - 1);
      const tail = j === bands - 1 ? dz : halfWidth * ((2 * (j + 1)) / bands - 1);
      stones.add(
        (a, b, c) => {
          const angle = (Math.PI * (k + a)) / count;
          const depth = mix(reach, tail, c);
          return ring(angle, b, depth);
        },
        edge,
        face ? 0.93 : 0.63,
      );
    }
  }
  // Set back the coursed stonework where it meets the upper face of
  // the ring. A little overlap keeps the irregular mortar joints solid.
  for (const sign of sides) {
    const reach = (y: number) => (far ? 5.31 : Math.min(9.4, 9.4 - ((y - 1) * 0.43) / 0.16));
    const rows = far ? 6 : 13;
    for (let j = 0; j < rows; j++) {
      const base = (3.53 * j) / rows;
      const top = (3.53 * (j + 1)) / rows;
      const outer = (y: number) => 4.58 * Math.sqrt(Math.max(0, 1 - (y / 3.53) ** 2));
      const n = Math.max(1, Math.round((reach(top) - outer(top)) / random(0.83, 1.36)));
      for (let i = 0; i < n; i++) {
        const width = halfWidth + random(-0.083, -0.065);
        const seg = i === 0 && j === rows - 1 ? 5 : 1;
        for (let h = 0; h < seg; h++)
          stones.add(
            (a, b, c) => {
              const y = mix(base, top, (h + b) / seg);
              // The small cap fills the short flat span above the keystone.
              const l = outer(y),
                r = reach(y);
              const x = mix(l, r, (i + (sign > 0 ? a : 1 - a)) / n);
              return [origin + sign * x, y, z + (2 * c - 1) * width];
            },
            edge,
            0.91,
          );
      }
    }
    stones.box([origin + sign * 4.44, -0.2, z], [0.58, 0.42, 2.79], edge, 0.62);
    if (far) continue;
    for (let j = 0; j < 18; j++) {
      const top = 1 + (j + 1) * 0.16;
      const middle = 9.4 - (j + 0.5) * 0.43;
      const split = j % 3 === 0 ? random(-0.61, 0.61) : 1.385;
      const boundaries = [-1.385, split, 1.385];
      for (const [i, near] of boundaries.entries()) {
        const end = boundaries[i + 1];
        if (end === undefined || end === near) continue;
        worn.box(
          [origin + sign * middle, top - 0.116, z + (near + end) / 2],
          [0.429, 0.232, end - near],
          random(0.014, 0.026),
          1.04,
        );
      }
    }
  }
  if (!far) {
    stones.box([origin, 3.617, z], [4.22, 0.179, 2.65], 0.015, 0.91);
    for (let j = 0; j < 6; j++) {
      const gap = j % 2 ? -0.53 : 0.57;
      for (const sign of sides) {
        worn.box(
          [origin + ((j - 2.5) * 3.32) / 6, 3.777, z + (gap + sign * 1.385) * 0.5],
          [3.32 / 6 - 0.002, 0.206, 1.385 - sign * gap],
          0.02,
          1.02,
        );
      }
    }
  } else {
    stones.box([origin, 3.67, z], [10.62, 0.32, 2.78], 0);
  }

  const endpoints = far
    ? [-5.2, -3.2, -1.6, 0, 1.6, 3.2, 5.2]
    : [-9.18, -7.46, -5.74, -4.02, -2.3, -0.77, 0.77, 2.3, 4.02, 5.74, 7.46, 9.18];
  const grade = (x: number) => (far ? 3.83 : 1 + 0.16 * Math.min(18, (9.4 - Math.abs(x)) / 0.43 + 0.5));
  for (const sign of sides) {
    const atZ = z + sign * 1.255;
    for (const [j, x] of endpoints.entries()) {
      const y = grade(x);
      const width = far ? 0.24 : 0.272;
      const base: Point = [origin + x, y + 0.348, atZ];
      stones.box(base, [width, 1.022, width], edge, 1.16);
      stones.box([origin + x, y + 0.118, atZ], [0.322, 0.13, 0.325], edge, 0.97);
      if (!far) {
        stones.box([origin + x, y + 0.765, atZ], [0.304, 0.061, 0.304], 0.009, 0.94);
        stones.box([origin + x, y + 0.86, atZ], [0.318, 0.094, 0.318], 0.02, 1.18);
        stones.add(
          (a, b, c) => [
            origin + x + (a - 0.5) * (0.283 - b * 0.136),
            y + 0.905 + 0.089 * b,
            atZ + (c - 0.5) * (0.283 - b * 0.136),
          ],
          0.014,
          1.13,
        );
        if (Math.abs(x) > 9) {
          const at = origin + x + Math.sign(x) * 0.42;
          stones.box([at, 1.127, atZ], [0.658, 0.254, 0.38], 0.024, 1.05);
          const cyl = (radius: number, depth: number, shade: T.Material) => {
            const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, 28), shade);
            mesh.rotation.x = Math.PI / 2;
            mesh.position.set(at, 1.481, atZ);
            w.scene.add(mesh);
          };
          cyl(0.305, 0.28, s.stone);
          cyl(0.248, 0.306, s.stone);
          cyl(0.109, 0.328, s.stone);
          w.block(at, atZ, 0.27);
        }
      }
      const next = endpoints[j + 1];
      if (next === undefined) continue;
      const slab = (low: number, high: number, thickness: number, light: number) => {
        stones.add(
          (a, b, c) => {
            const u = mix(x + 0.099, next - 0.099, a);
            return [origin + u, mix(y, grade(next), a) + mix(low, high, b), atZ + (c - 0.5) * thickness];
          },
          Math.min(edge, (high - low) * 0.23),
          light,
        );
      };
      slab(-0.132, 0.136, 0.277, 0.9);
      slab(0.129, 0.553, 0.147, 1.05);
      slab(0.548, 0.677, 0.208, 1.17);
      if (!far) {
        slab(0.159, 0.18, 0.173, 0.87);
        slab(0.491, 0.517, 0.173, 1.06);
      }
    }
  }
  stones.commit(w.scene, s.stone, "Arch ring, spread footings and parapets");
  worn.commit(w.scene, s.slate, "Worn stair treads and saddle");
}

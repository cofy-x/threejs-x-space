import * as T from "three";
import { coast, height, pier, random } from "../world.ts";

const { sin, cos, PI } = Math;
type Curve = (t: number) => T.Vector3;
type Sprout = (
  point: T.Vector3,
  azimuth: number,
  elevation: number,
  roll: number,
  length: number,
  width: number,
  tint: T.Color,
) => void;

// Sweep tapering tubes along the actual centreline of each limb. One indexed
// mesh per cell keeps bark UVs and growth rings continuous through bends.
export class Wood {
  points: number[] = [];
  normals: number[] = [];
  uv: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  grow(x: number, z: number, h: number, sprout: Sprout) {
    const rand = random(Math.round(x * 29717 + z * 13007));
    const base = new T.Vector3(x, height(x, z) - 0.09, z);
    const old = z === -149;
    const lake = x === pier + 3.75;
    const field = x > 31 && z > coast(x) + 7;
    const willow = lake || (!field && x > 32 && rand() < 0.38);
    const high = field && rand() < 0.46;
    const width = old ? 1.62 : high ? 0.56 : willow ? 1.05 : 1.04 + rand() * 0.44;
    const hue = willow ? 0.211 : rand() < 0.21 ? 0.14 + rand() * 0.05 : 0.209 + rand() * 0.052;
    const bark = new T.Color(0x8d8174).lerp(new T.Color(0xaea18d), rand());
    const tube = (path: Curve, radius: number, end: number, rings: number, sides: number, trunk = false) => {
      const phase = rand() * 6.28;
      const axis = new T.Vector3(),
        radial = new T.Vector3(),
        point = new T.Vector3();
      const normal = new T.Vector3(1, 0, 0);
      let along = rand();
      for (let i = 0; i <= rings; i++) {
        const t = i / rings,
          p = path(t);
        const step = path(t + 0.002).sub(path(t - 0.002));
        const r = radius * (1 - (1 - end) * t);
        along += step.length() / (0.004 * rings * 2.4);
        step.normalize();
        axis.crossVectors(step, normal).normalize();
        normal.crossVectors(axis, step).normalize();
        const buttress = trunk ? Math.exp(-18 * t) : 0;
        for (let k = 0; k <= sides; k++) {
          const a = (k / sides) * 2 * PI;
          radial.copy(normal).multiplyScalar(cos(a)).addScaledVector(axis, sin(a));
          const flute = sin(a * 5 + phase + 0.93 * t) + 0.65 * cos(a * 3 + t * 2);
          point.copy(p).addScaledVector(radial, r * (1 + 0.083 * flute + buttress * (0.61 + 0.38 * flute)));
          const v = this.points.length / 3;
          this.points.push(point.x, point.y, point.z);
          this.normals.push(radial.x, radial.y, radial.z);
          this.uv.push(phase + k / sides, along);
          const c = (0.89 + flute * 0.129 - 0.36 * buttress) * (0.97 + 0.08 * rand());
          this.colors.push(c * bark.r, c * bark.g, c * bark.b);
          if (i && k) this.indices.push(v - sides - 2, v - sides - 1, v, v - sides - 2, v, v - 1);
        }
      }
    };
    const phi = rand() * 6.28;
    const leanX = rand() * 0.127 - 0.065;
    const leanZ = lake ? -0.165 : rand() * 0.095 - 0.065;
    const trunk: Curve = (t) =>
      base
        .clone()
        .addScaledVector(
          new T.Vector3(
            t * (leanX + 0.048 * sin(5 * t + phi)) + 0.013 * sin(8 * t),
            t * (high ? 0.82 : 0.705),
            t * (leanZ + 0.04 * cos(8 * t + phi)) + 0.016 * sin(t * 7),
          ),
          h,
        );
    const girth = old ? 0.048 : high ? 0.024 : 0.03 + rand() * 0.007;
    tube(trunk, h * girth, 0.082, field ? 7 : 12, field ? 7 : old ? 18 : 12, true);
    if (!field)
      for (let i = 0; i < 5; i++) {
        const a = phi + i * 1.257 + rand() * 0.68;
        const reach = h * girth * (1.78 + rand() * 1.5);
        tube(
          (t) =>
            trunk(0.09 * (1 - t) ** 2).add(new T.Vector3(cos(a) * t * reach, -0.085 * t, sin(a) * t * reach)),
          h * girth * 0.63,
          0.15,
          4,
          5,
        );
      }
    const count = old ? 9 : field ? 5 : 6 + Math.floor(rand() * 2);
    for (let j = 0; j <= count; j++) {
      const u = j / count;
      const a = phi + j * 2.4 + rand() * 0.89;
      const start = 0.297 + 0.58 * u + 0.038 * rand();
      const from = trunk(start);
      const reach = width * (0.248 + rand() * 0.122) * (1 - 0.59 * u);
      const lift = (willow ? 0.148 : 0.237) + rand() * 0.112 - 0.108 * u;
      const hook = 0.01 + rand() * 0.052;
      const limb: Curve = (t) => {
        const flare = sin(t * PI),
          r = reach * (t - 0.145 * flare),
          q = a + 0.38 * flare;
        return from
          .clone()
          .addScaledVector(
            new T.Vector3(
              r * cos(q) + 0.015 * sin(t * 7),
              t * lift + 0.028 * sin(t * 7 + u * 2) * t + hook * flare,
              r * sin(q) + leanZ * t * 0.41,
            ),
            h,
          );
      };
      const weight = h * girth * (0.52 - 0.33 * u);
      tube(limb, weight, 0.145, field ? 3 : 6, field ? 4 : 6);
      const shoots = field ? 4 : 5;
      for (let k = 0; k < shoots; k++) {
        const along = 0.32 + (0.68 * (k + rand() * 0.37)) / shoots;
        const fork = limb(along);
        const b = a + (k % 2 ? -1 : 1) * (0.48 + rand() * 1.49);
        const radius = (0.064 + rand() * 0.116) * width;
        const dy = (k === 0 ? 0.028 : 0.064) + rand() * 0.106;
        const twig: Curve = (t) =>
          fork
            .clone()
            .addScaledVector(
              new T.Vector3(
                t * radius * cos(b + 0.44 * t),
                t * dy - 0.024 * sin(2 * PI * t),
                t * radius * sin(b + 0.44 * t),
              ),
              h,
            );
        tube(twig, weight * 0.39, 0.085, field ? 1 : 3, 4);
        const tips = field ? 4 : 5;
        for (let n = 0; n < tips; n++) {
          const point = twig(0.39 + (0.61 * (n + rand())) / tips);
          const droop = willow && k % 2 === 0 && n >= 2;
          const len = (0.123 + rand() * 0.105) * (field ? 1.32 : 1) * h;
          const green = new T.Color().setHSL(
            hue + rand() * 0.042,
            0.4 + rand() * 0.24,
            0.159 + (0.17 * (point.y - base.y)) / h + 0.099 * rand(),
          );
          sprout(
            point,
            b + n * 2.4 + rand() * 0.9,
            droop ? -1.18 - 0.32 * rand() : -0.76 + rand() * 2.17,
            (rand() - 0.5) * 2.52,
            droop ? len * 1.28 : len,
            len * (droop ? 0.52 : 0.79 + rand() * 0.41),
            green,
          );
        }
      }
    }
  }

  geometry() {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
    mesh.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    mesh.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    mesh.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    mesh.setIndex(this.indices);
    mesh.computeBoundingSphere();
    return mesh;
  }
}

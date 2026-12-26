import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  type Scene,
} from "three";
import type { Point } from "../world";
import { type Facade, type Update, iron, ivory, wood, zinc } from "./facade";

export class Shades {
  private readonly xyz: number[] = [];
  private readonly color: number[] = [];
  private readonly wind: number[] = [];
  private readonly index: number[] = [];

  private vertex(p: Point, tint: Color, k: number, weight = 0) {
    this.xyz.push(...p);
    this.color.push(tint.r * k, tint.g * k, tint.b * k);
    this.wind.push(weight);
  }

  private join(i: number) {
    this.index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }

  awning(f: Facade, x: number, y: number, w: number, d: number, paint: number) {
    const drop = d * 0.234;
    const color = new Color(paint);
    const count = Math.ceil(w / 0.055) * 2;
    for (let j = 0; j <= count; j++) {
      const xx = x + w * (j / count - 0.5),
        yy = y + 0.019 * (j % 2);
      if (j) this.join(this.xyz.length / 3 - 2);
      this.vertex(f.point(xx, yy, 0.004), color, 0.47 + 0.12 * f.random());
      this.vertex(f.point(xx, yy - drop, d), color, 0.86 + 0.14 * f.random());
    }
    f.box(x, y - drop - 0.025, d, w + 0.02, 0.067, 0.041, paint);
    f.box(x, y - 0.039, 0.03, w + 0.008, 0.105, 0.075, zinc);
    for (const s of [-1, 1]) {
      const a = x + s * (w / 2 - 0.085);
      f.rod([a, y - 0.025, 0.012], [a, y - drop - 0.026, d], 0.016, iron);
      f.rod([a, y - drop - 0.022, d - 0.026], [a, y + 0.264, 0.02], 0.009, zinc);
    }
  }

  washing(f: Facade, x: number, y: number, width: number, d: number) {
    f.rod([x - width / 2, y, d], [x + width / 2, y, d], 0.018, wood);
    for (const s of [-1, 1]) {
      const u = x + s * (width / 2 - 0.07);
      f.rod([u, y, 0.02], [u, y, d + 0.06], 0.016, zinc);
      f.rod([u, y + 0.366, 0.03], [u, y, d - 0.02], 0.009, iron);
    }
    const count = Math.max(1, Math.floor(width / 0.53));
    for (let i = 0; i < count; i++) {
      const xx = x + ((i + 0.5 - count / 2) * (width - 0.16)) / count;
      const shirt = f.random() < 0.67;
      const h = shirt ? 0.66 : 0.5 + f.random() * 0.58,
        w = shirt ? 0.445 : 0.338;
      const shade = new Color(f.pick([ivory, 0x889eb0, 0x8f5141, 0xbb8870, 0x657073, 0x3b4c63]));
      if (shirt) {
        f.line(
          [
            [xx, y, d],
            [xx, y - 0.093, d],
            [xx - 0.21, y - 0.195, d],
            [xx + 0.21, y - 0.195, d],
            [xx, y - 0.093, d],
          ],
          0.006,
          zinc,
        );
      }
      const phase = f.random() * 4,
        yaw = (f.random() - 0.5) * 0.6;
      const top = shirt ? y - 0.153 : y + 0.019;
      // Pleats and an undercut at the sleeve form a draped silhouette.
      const levels = shirt ? [0, 0.206, 0.255, 0.69, 1] : [0, 0.5, 0.867, 0.906, 1];
      const offset = this.xyz.length / 3;
      levels.forEach((v, row) => {
        const extension = !shirt ? 1 : v === 0.206 ? 1.34 : v === 0 ? 1.22 : 0.93;
        for (let j = 0; j < 10; j++) {
          const t = j / 9 - 0.5,
            u = t * w * extension;
          const sag = Math.cos(t * 7) * (v === 0 && shirt ? 0.051 : 0.011);
          const fold = Math.cos(t * 26 + phase + v);
          const z = d + 0.019 * fold + u * yaw + 0.032 * v;
          const a = f.point(xx + u, top - v * h + sag, z);
          const k = (0.88 + 0.11 * fold) * (!shirt && v === 0.906 ? 0.37 : 1);
          this.vertex(a, shade, k, v);
          if (row && j) {
            const p = offset + row * 10 + j;
            this.index.push(p - 11, p - 10, p, p - 11, p, p - 1);
          }
        }
      });
    }
  }

  mount(scene: Scene, updates: Update[]) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.color, 3));
    g.setAttribute("wind", new Float32BufferAttribute(this.wind, 1));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: DoubleSide });
    const clock = { value: 0 };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = clock;
      shader.vertexShader =
        "uniform float breeze; attribute float wind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          float phase = position.z * 2. + position.x * 4. + breeze;
          transformed.xz += vec2(sin(phase) + .6 * cos(phase * 1.72), cos(phase)) * .024 * wind;
        `,
        );
    };
    updates.push((t) => {
      clock.value = t;
    });
    const mesh = new Mesh(g, m);
    mesh.name = "Corrugated awnings and washing";
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

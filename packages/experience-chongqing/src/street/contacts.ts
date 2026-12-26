import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import type { Point } from "../world";

/** Sub-probe shadows at the feet of furniture and tableware. */
export class Contacts {
  private readonly xyz: number[] = [];
  private readonly uv: number[] = [];
  private readonly opacity: number[] = [];
  private readonly index: number[] = [];

  add(center: Point, w: number, d: number, yaw: number, opacity: number) {
    const [x, y, z] = center;
    const base = this.xyz.length / 3;
    for (const [u, v] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ] as const) {
      const dx = 0.5 * u * w,
        dz = 0.5 * v * d;
      this.xyz.push(
        x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
        y + 0.002,
        z + dz * Math.cos(yaw) - dx * Math.sin(yaw),
      );
      this.uv.push(u, v);
      this.opacity.push(opacity);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  mesh() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute("weight", new Float32BufferAttribute(this.opacity, 1));
    geometry.setIndex(this.index);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `
        attribute float weight;
        varying vec3 stamp;
        void main() {
          stamp = vec3(uv, weight);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
        fragmentShader: `
        varying vec3 stamp;
        void main() {
          float blur = 1. - smoothstep(.09, .98, dot(stamp.xy, stamp.xy));
          gl_FragColor = vec4(0., 0., 0., stamp.z * blur * blur);
        }
      `,
      }),
    );
    mesh.name = "Contact shadows on tables and landings";
    return mesh;
  }
}

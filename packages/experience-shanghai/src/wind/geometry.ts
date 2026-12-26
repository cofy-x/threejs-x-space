import { BufferGeometry, Float32BufferAttribute, Mesh, type Color, type Scene, type Vector3 } from "three";
import type { Surface } from "./material";

// Following the Suzhou canopy, batch indexed surfaces within a section so
// the renderer can still cull the other end of the lane.
export class Bed {
  private positions: number[] = [];
  private colors: number[] = [];
  private texcoords: number[] = [];
  private bends: number[] = [];
  private indices: number[] = [];

  vertex(p: Vector3, c: Color, shade: number, u: number, v: number, flex = 0, detail = 0) {
    this.positions.push(p.x, p.y, p.z);
    this.colors.push(c.r * shade, c.g * shade, c.b * shade);
    this.texcoords.push(u, v);
    this.bends.push(flex, detail);
    return this.positions.length / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  commit(scene: Scene, paint: Surface, name: string) {
    if (!this.indices.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(this.texcoords, 2));
    geo.setAttribute("flex", new Float32BufferAttribute(this.bends, 2));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    if (geo.boundingSphere) geo.boundingSphere.radius += 0.47;
    const mesh = new Mesh(geo, paint.material);
    mesh.name = name;
    paint.attach(mesh);
    scene.add(mesh);
  }
}

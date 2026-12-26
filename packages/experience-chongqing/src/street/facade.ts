import { Color, type MeshBasicMaterial, type ColorRepresentation, type Material } from "three";
import type { Face, Point, World } from "../world";
import type { Prints } from "./atlas";

type Finish = ColorRepresentation | Material;
export type Update = (time: number) => void;
export const iron = 0x433e37;
export const rust = 0x81543c;
export const zinc = 0x998f80;
export const black = 0x201e1b;
export const wood = 0x956943;
export const ivory = 0xddd3bb;
export const scarlet = 0xaa3224;
export const halfPi = Math.PI / 2;

/** Work in the local frame of one frontage, with the origin at pavement level. */
export class Facade {
  private readonly cos: number;
  private readonly sin: number;
  private seed = 109;

  constructor(
    readonly world: World,
    readonly face: Face,
    private readonly prints: Prints,
    readonly updates: Update[],
    readonly lamp: MeshBasicMaterial,
  ) {
    this.cos = Math.cos(face.yaw);
    this.sin = Math.sin(face.yaw);
    for (const c of face.id) this.seed = (this.seed * 31 + c.charCodeAt(0)) >>> 0;
  }

  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  pick(colors: number[]) {
    return colors[Math.floor(this.random() * colors.length)] ?? zinc;
  }

  point(x: number, y: number, z: number): Point {
    return [this.face.x + x * this.cos + z * this.sin, this.face.y + y, this.face.z - x * this.sin + z * this.cos];
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Finish, turn = 0) {
    this.world.box(this.point(x, y, z), [w, h, d], color, this.face.yaw + turn);
  }

  ball(x: number, y: number, z: number, w: number, h: number, d: number, color: Finish) {
    this.world.ball(this.point(x, y, z), Math.abs(this.sin) > 0.5 ? [d, h, w] : [w, h, d], color);
  }

  rod(a: Point, b: Point, radius: number, color: Finish, top = radius) {
    this.world.rod(this.point(...a), this.point(...b), radius, color, top);
  }

  line(points: Point[], radius: number, color: Finish) {
    let last: Point | undefined;
    for (const p of points) {
      if (last) this.rod(last, p, radius, color);
      last = p;
    }
  }

  decal(name: string, x: number, y: number, z: number, w: number, h: number, turn = 0, angle = 0, light?: Color) {
    const sheet = light ? this.prints.light : this.prints.paint;
    sheet.add(name, this.point(x, y, z), w, h, this.face.yaw + turn, angle, light ?? new Color(1, 1, 1));
  }

  shade(x: number, y: number, z: number, w: number, d: number, opacity = 0.54) {
    this.prints.contacts.add(this.point(x, y, z), w, d, this.face.yaw, opacity);
  }

  block(x: number, z: number, radius: number) {
    const [px, , pz] = this.point(x, 0, z);
    this.world.block(px, pz, radius);
  }
}

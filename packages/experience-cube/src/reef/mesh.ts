import * as T from "three";

/** Pack all small forms sharing a material into one indexed surface. */
export class Surface {
  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  get count() {
    return this.positions.length / 3;
  }

  add(point: T.Vector3, color: T.Color, shade = 1) {
    this.positions.push(point.x, point.y, point.z);
    this.colors.push(color.r * shade, color.g * shade, color.b * shade);
    return this.count - 1;
  }

  triangle(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  /** Bridge the two latest rows of a swept shape. */
  join(size: number, close = true) {
    const start = this.count - 2 * size;
    const segments = close ? size : size - 1;
    for (let i = 0; i < segments; i++) {
      const a = start + i,
        b = start + ((i + 1) % size);
      this.indices.push(a, a + size, b, b, a + size, b + size);
    }
  }

  /** Settle the newest shell against the seabed after rotating it. */
  restOn(first: number, height: number) {
    let floor = Infinity;
    for (let i = first * 3 + 1; i < this.positions.length; i += 3)
      floor = Math.min(floor, this.positions[i] ?? Infinity);
    for (let i = first * 3 + 1; i < this.positions.length; i += 3)
      this.positions[i] = (this.positions[i] ?? 0) + height - floor;
  }

  geometry() {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

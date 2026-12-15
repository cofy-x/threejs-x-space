import { BufferAttribute, BufferGeometry, type TypedArrayConstructor } from "three";
import type { Machine } from "../state/sequence";

// At the moving Performance resolution, the mirror is 32% of the image
// width and the shadow map is 512 square. Cluster only for these passes.
// The visible machine, picking and inspection still use the authored mesh.
export const cellSize: Record<Machine, number> = {
  vortex: 0.044,
  titan: 0.098,
  seraph: 0.055,
  onyx: 0.03,
};

/** Re-index one rigid casting, retaining a real corner per material and cell.
 * No moving pivots are merged. Work once per unique shape, in its local frame.
 */
export function occluder(g: BufferGeometry, travel: BufferAttribute | undefined, cell: number) {
  const position = g.getAttribute("position");
  const surface = g.getAttribute("_surface");
  const base = travel ?? g.index;
  if (!base) return null;
  const count = travel ? travel.count : g.userData.baseCount || base.count;
  const map = new Map<number, number>();
  const points: number[] = [];
  const index: number[] = [];
  const lookup = new Int32Array(position.count).fill(-1);

  function corner(i: number) {
    const seen = lookup[i];
    if (seen !== undefined && seen >= 0) return seen;
    const x = Math.round(position.getX(i) / cell);
    const y = Math.round(position.getY(i) / cell);
    const z = Math.round(position.getZ(i) / cell);
    // Three signed 16-bit cell coordinates and a five-bit stock index.
    const key = ((x * 65536 + y) * 65536 + z) * 32 + surface.getX(i);
    let id = map.get(key);
    if (id === undefined) {
      id = points.length;
      points.push(i);
      map.set(key, id);
    }
    lookup[i] = id;
    return id;
  }
  for (let i = 0; i < count; i += 3) {
    const a = corner(base.getX(i));
    const b = corner(base.getX(i + 1));
    const c = corner(base.getX(i + 2));
    if (a !== b && b !== c && a !== c) index.push(a, b, c);
  }
  if (!index.length) return null;
  const result = new BufferGeometry();
  for (const [key, attribute] of Object.entries(g.attributes)) {
    const { array, itemSize, normalized } = attribute;
    const ArrayType = array.constructor as TypedArrayConstructor;
    const data = new ArrayType(points.length * itemSize);
    // Decoded normals can have a fourth padding word.
    const stride = "data" in attribute ? attribute.data.stride : itemSize;
    const offset = "offset" in attribute ? attribute.offset : 0;
    let write = 0;
    for (const point of points) {
      const start = point * stride + offset;
      for (let j = 0; j < itemSize; j++) data[write++] = array[start + j] ?? 0;
    }
    result.setAttribute(key, new BufferAttribute(data, itemSize, normalized));
  }
  result.setIndex(index);
  return result;
}

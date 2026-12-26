import * as T from "three";
import { bank } from "../layout.ts";
import { stream } from "../trees/atlas.ts";
import type { Surfaces } from "../surfaces";
import type { Point, World } from "../world";
import { Blocks } from "./blocks.ts";

// A low open skiff with clinker strakes. Lash it to the posts at two
// points so it can roll in the small wash while largely staying put.
export function mooring(w: World, s: Surfaces) {
  const rand = stream(775);
  // Different generations of posts and short plank landings sit against
  // the masonry below the houses. Allow a little slack in the hemp lines.
  for (const [side, station, deck] of [
    [-1, 6.6, false],
    [-1, 18.95, true],
    [-1, 25.75, true],
    [-1, 31.46, false],
    [1, -7.6, true],
    [1, -18, false],
    [1, -29.1, true],
    [1, 28.8, false],
    [-1, -10.57, false],
  ] as const) {
    const pos: Point[] = [];
    for (const sign of [-1, 1]) {
      const at = station + sign * 0.87;
      const x = bank(side, at) - side * (deck ? 0.97 : rand(0.26, 0.79));
      const top = deck ? rand(0.86, 1.16) : rand(0.41, 0.87);
      const r = rand(0.066, 0.114);
      w.rod([x + rand(-0.11, 0.11), -0.37, at + 0.04], [x, top, at], r, s.darkWood, r * 0.87);
      w.rod([x, top, at], [x, top + 0.014, at], r * 0.82, s.wood);
      for (let j = 0; j < 3; j++)
        w.rod([x, top - 0.19 + j * 0.023, at], [x, top - 0.17 + j * 0.023, at], r + 0.013, 0x9b8058);
      pos.push([x, top - 0.16, at]);
      if (deck) {
        w.box([x + side * 0.43, 0.43, at], [1.11, 0.168, 0.135], s.darkWood);
        w.rod([x, 0.36, at], [x + side * 0.944, -0.19, at], 0.066, s.wood);
      }
    }
    if (deck) {
      const base = bank(side, station);
      const shift = (bank(side, station + 1) - bank(side, station - 1)) / 2;
      for (let j = 0; j < 6; j++) {
        w.box(
          [base - side * (0.033 + j * 0.163), 0.547 + rand(-0.006, 0.006), station],
          [0.157, 0.076, rand(2.05, 2.14)],
          s.wood,
          Math.atan(shift),
        );
      }
      w.box([base - side * 0.148, 0.749, station], [0.421, 0.162, 1.445], s.stone, Math.atan(shift));
    }
    const a = new T.Vector3(...(pos[0] as Point));
    const b = new T.Vector3(...(pos[1] as Point));
    const slack = deck ? 0.126 : 0.32;
    let previous = pos[0] as Point;
    for (let j = 1; j <= 12; j++) {
      const t = j / 12;
      const p = a.clone().lerp(b, t);
      p.y -= slack * 4 * t * (1 - t);
      p.x -= side * Math.sin(Math.PI * t) * 0.106;
      const q: Point = [p.x, p.y, p.z];
      w.rod(previous, q, 0.011, 0x8d744d);
      previous = q;
    }
  }
  for (const [side, at] of [
    [-1, 23.6],
    [-1, 9.1],
    [1, -5.39],
    [1, -17.9],
    [1, 30.4],
    [-1, -18.1],
  ] as const) {
    const x = bank(side, at);
    w.rod([x, 0.64, at], [x - side * 0.193, 0.625, at], 0.083, s.iron);
    w.rod([x - side * 0.19, 0.625, at], [x - side * 0.196, 0.625, at], 0.064, 0x101611);
    w.drips.push([x - side * 0.194, 0.56, at]);
  }
  const z = 18;
  const x = bank(1, z) - 1.095;
  const hull = new T.Group();
  const wood = new Blocks(stream(314));
  const breadth = (u: number) => 0.652 - 0.48 * u * u;
  const sheer = (u: number) => 0.321 + 0.237 * u * u;
  const half = 2.07;
  hull.position.set(x, 0, z);
  hull.rotation.y = Math.atan((bank(1, z + 2) - bank(1, z - 2)) / 4);
  w.scene.add(hull);
  for (let i = 0; i < 14; i++) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        wood.add(
          (a, b, c) => {
            const t = (i + c) / 7 - 1;
            const height = j === 4 ? 0.016 + b * 0.045 : (j + b - 4) * 0.126;
            const radius = breadth(t) + height * 0.221 + (j === 4 ? 0.011 : 0);
            return [side * radius + (a - 0.5) * (j === 4 ? 0.068 : 0.042), sheer(t) + height, t * half];
          },
          0.005,
          j === 4 ? 1.34 : 0.82,
        );
      }
    }
    wood.add((a, b, c) => {
      const t = (i + c) / 7 - 1;
      return [(2 * a - 1) * (breadth(t) - 0.059), sheer(t) - 0.41 + b * 0.042, t * half];
    }, 0.005);
  }
  for (const side of [-1, 1]) {
    wood.box([0, 0.333, side * half], [0.312, 0.452, 0.049], 0.009);
    wood.box([0, 0.215, side * 1.09], [0.992, 0.061, 0.35], 0.009);
    const post = bank(1, z + side * 1.8) - 0.334;
    const at = z + side * 1.8;
    w.rod([post, -0.54, at], [post, 0.869, at], 0.075, s.darkWood, 0.066);
    for (let j = 0; j < 4; j++)
      w.rod([post, 0.62 + j * 0.022, at], [post, 0.639 + j * 0.022, at], 0.08, 0xa99a74);
    const end = post - 0.376;
    w.rod([post, 0.637, at], [end, 0.44, at + side * 0.199], 0.013, 0x948565);
    w.rod([end, 0.44, at + side * 0.199], [end - 0.381, 0.537, at + side * 0.249], 0.013, 0x948565);
  }
  wood.box([0, 0.17, 0], [1.187, 0.048, 0.208]);
  wood.commit(hull, s.darkWood, "Tethered skiff");
  return (t: number) => {
    hull.position.y = 0.016 * Math.sin(t * 1.8) + 0.009 * Math.sin(t * 0.66 + 1);
    hull.rotation.z = 0.027 * Math.sin(t * 1.137 - 0.4);
    hull.rotation.x = 0.009 * Math.sin(t * 1.3 + 1.7);
  };
}

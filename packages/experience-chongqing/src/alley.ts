import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { floorAt, flights, paving, rise, tread } from "./route";
import type { World, Point } from "./world";
import type { Surfaces } from "./surfaces";

// Thin shells stop exactly at the turns, so even the inner corner of a
// switchback never projects through the neighbouring apartment.
function buildings(w: World, m: Surfaces) {
  const brickwork = new Set(["brick", "shutters", "gallery", "entry", "terrace", "kiosk"]);
  for (const f of w.faces) {
    const { x, y, z, yaw, height: h, width: b } = f;
    const wall = f.kind === "stone" ? m.ashlar : brickwork.has(f.id) ? m.brick : m.stucco;
    function section(u: number, lo: number, hi: number, width: number, depth: number, mat = wall, offset = 0) {
      const v = offset - depth / 2;
      w.box(
        [x + Math.cos(yaw) * u + Math.sin(yaw) * v, y + (lo + hi) / 2, z - Math.sin(yaw) * u + Math.cos(yaw) * v],
        [width, hi - lo, depth],
        mat,
        yaw,
      );
    }
    if (f.kind === "shop") {
      section(0, 2.6, h, b, 0.3);
      for (const sign of [-1, 1]) section(2.35 * sign, -2, 2.6, 0.3, 0.25);
    } else section(0, -4, h, b, 0.3);
    section(0, h, h + 0.115, b + 0.05, 0.52, m.cement, 0.115);
    if (f.kind === "stone") {
      if (["long", "garden", "roots", "fern"].includes(f.id)) {
        section(0, h, h + 7.3, b, 0.44, m.brick, -1.34);
        section(0, h - 0.14, h, b, 1.74, m.ashlar);
        for (let u = 0.17 - b / 2; u < b / 2; u += 1.46) {
          section(u, h + 1, h + 2.56, 0.94, 0.06, m.iron, -1.28);
        }
      }
      continue;
    }
    // Floor slabs and a weathered moisture barrier along the foot of the wall.
    for (let level = 3; level < h - 0.3; level += 3) section(0, level - 0.14, level, b, 0.35, m.cement, 0.049);
    if (f.kind !== "shop") section(0, -2, 0.31, b, 0.15, m.cement, 0.017);
  }
  // Closing returns at setbacks, the stair landing and the last narrow slot.
  for (const [x, z, a, b, height] of [
    [-2.15, 43.64, 1.28, 0.28, 21],
    [-2.15, 38.36, 1.28, 0.28, 21],
    [4.78, 20.15, 0.8, 0.3, 14],
    [4.78, 15.85, 0.8, 0.3, 14],
    [-7.6, 15.84, 1.08, 0.32, 11],
    [1.18, 1, 0.36, 2, 7],
    [-1.17, 0.78, 0.34, 1.56, 5.32],
  ] as const)
    w.box([x, height / 2 - 2, z], [a, height + 4, b], m.ashlar);
  w.box([-3.45, 3.54, 2.5], [7.82, 0.28, 2.2], m.cement);
  for (const x of [-6.55, -4, -1.36]) {
    w.box([x, 3.23, 2.5], [0.22, 0.35, 2.1], m.cement);
    w.box([x, 1.65, 1.65], [0.24, 3.3, 0.23], m.cement);
  }
  w.box([-0.56, 5.25, 7.1], [9.55, 0.32, 3.15], m.cement);
  w.box([-5.97, 5.26, 7.1], [2.3, 0.32, 3.15], m.cement);
}

function pavement(w: World, m: Surfaces) {
  let seed = 7137;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [left, right, north, south] of paving) {
    const pieces: T.BufferGeometry[] = [];
    const cuts = [north, south];
    for (const [start, count] of flights) {
      for (let i = 0; i <= count; i++) {
        const z = start - i * tread;
        if (z > north && z < south) cuts.push(z);
      }
    }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const end = cuts[i] ?? south,
        start = cuts[i - 1] ?? north,
        len = end - start;
      const stair = len < 0.36;
      const rows = Math.ceil(len / (north < 0 ? 2.2 : 0.68));
      for (let row = 0; row < rows; row++) {
        const z = start + ((row + 0.5) * len) / rows;
        const y = floorAt(left, z);
        let x = left;
        while (x < right - 0.001) {
          const span = (north < 0 ? 1.65 : stair ? 1.21 : 0.72) * (0.76 + random() * 0.64);
          const width = x + span + 0.42 > right ? right - x : span;
          const slab = new RoundedBoxGeometry(width - 0.005, 0.24, len / rows - 0.004, 1, 0.012 + random() * 0.012);
          const pos = slab.getAttribute("position");
          // Measure across the tread from the curb under the left rail.
          // The open terrace and the last four steps have no curb.
          const gutter = new Float32Array(pos.count);
          for (let j = 0; j < pos.count; j++) {
            const px = pos.getX(j),
              pz = pos.getZ(j);
            gutter[j] = stair && north > 2 ? x + width / 2 + px - left - 0.26 : 1;
            const wear = Math.sin(33 * px + 88 * z) * Math.cos(28 * pz + 13 * x) * 0.0025;
            pos.setY(j, pos.getY(j) + wear);
          }
          slab.setAttribute("gutter", new T.BufferAttribute(gutter, 1));
          slab.translate(x + width / 2, y - 0.12 - random() * 0.006, z);
          pieces.push(slab);
          x += width;
        }
      }
    }
    const mesh = new T.Mesh(mergeGeometries(pieces), m.slate);
    pieces.forEach((g) => g.dispose());
    mesh.name = "Paving";
    w.scene.add(mesh);
    w.box(
      [(left + right) / 2, floorAt(left, north) - 1.8, (north + south) / 2],
      [right - left, 3.2, south - north],
      m.ashlar,
    );
  }
  for (const [top, count] of flights) {
    if (top < 2) continue;
    const z0 = top - count * tread;
    const x = top > 32 ? -5.04 : top > 18 ? 1.82 : -6.88;
    const y = floorAt(x, z0 - 0.01);
    const rail = (z: number) => y + 0.87 + ((z - z0) * rise) / tread;
    w.rod([x, rail(z0), z0], [x, rail(top), top], 0.033, m.iron);
    for (let i = 0; i <= count; i += 2) {
      const z = z0 + i * tread;
      w.rod([x, rail(z) - 1.08, z], [x, rail(z), z], 0.019, m.iron);
      w.rod([x, rail(z) - 0.85, z], [x - 0.18, rail(z) - 0.85, z], 0.024, m.iron);
    }
    for (let i = 0; i < count; i++) {
      const z = top - (i + 0.5) * tread;
      w.box([x - 0.1, floorAt(x, z) + 0.025, z], [0.185, 0.074, 0.335], m.cement);
    }
  }
  for (const [x, z] of [
    [-3.87, 39.38],
    [0.94, 18.63],
    [2.51, -2.96],
  ] as const) {
    const y = floorAt(x, z);
    for (const [dy, r] of [
      [0.001, 0.298],
      [0.004, 0.274],
      [0.007, 0.245],
      [0.01, 0.103],
    ] as const) {
      w.rod([x, y - 0.03, z], [x, y + dy, z], r, m.iron);
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      w.box([x + Math.cos(a) * 0.178, y + 0.01, z - Math.sin(a) * 0.178], [0.106, 0.014, 0.009], m.iron, a);
    }
  }
  for (const [x, z] of [
    [-4.79, 48.1],
    [-4.9, 40.16],
    [3.98, 25.8],
    [-6.7, 8.65],
    [0.65, 2.32],
    [3, -4],
  ] as const) {
    const y = floorAt(x, z);
    w.box([x, y, z], [0.32, 0.014, 0.61], 0x151411);
    for (let i = -6; i <= 6; i++) w.box([x, y + 0.01, z + i * 0.045], [0.302, 0.017, 0.023], m.iron);
    for (const sign of [-1, 1]) w.box([x + sign * 0.142, y + 0.012, z], [0.025, 0.025, 0.61], m.iron);
  }
}

function terrace(w: World, m: Surfaces) {
  // Low open rail so the roofs stay visible even one pace back.
  for (const [x, z, n, yaw] of [
    [0, -7.91, 10, 0],
    [-7.91, -4, 5, Math.PI / 2],
    [7.91, -4, 5, Math.PI / 2],
  ] as const) {
    const at = (u: number, y: number): Point => [x + u * Math.cos(yaw), y, z - u * Math.sin(yaw)];
    for (let j = 0; j <= n; j++) {
      const u = (j - n / 2) * 1.58;
      w.box(at(u, 0.44), [0.152, 0.97, 0.152], m.cement);
      w.box(at(u, 0.94), [0.19, 0.074, 0.19], m.ashlar);
      if (j === n) continue;
      for (const h of [0.18, 0.81]) w.rod(at(u, h), at(u + 1.58, h), h > 0.5 ? 0.031 : 0.018, m.iron);
      for (let k = 1; k < 10; k++) w.rod(at(u + k * 0.158, 0.18), at(u + k * 0.158, 0.81), 0.011, m.iron);
    }
    w.box(at(0, 0.04), [n * 1.58, 0.11, 0.18], m.cement, yaw);
  }
  for (const [x, z] of [
    [-3.95, -2],
    [5.45, -3.3],
  ] as const) {
    for (const sign of [-1, 1]) {
      w.box([x + 0.73 * sign, 0.21, z], [0.125, 0.45, 0.48], m.cement);
      w.rod([x + 0.73 * sign, 0.32, z + 0.17], [x + 0.73 * sign, 0.91, z + 0.26], 0.028, m.iron);
    }
    for (let i = -2; i <= 2; i++) {
      w.box([x, 0.46, z + 0.098 * i], [1.88, 0.045, 0.088], i % 2 ? 0x744331 : 0x633c2f);
      w.block(x + i * 0.37, z, 0.28);
    }
    for (let i = 0; i < 3; i++) w.box([x, 0.65 + 0.11 * i, z + 0.2 + 0.014 * i], [1.88, 0.085, 0.052], 0x6a4533);
  }
}

function lighting(w: World, m: Surfaces) {
  const glass = new T.MeshBasicMaterial({ color: new T.Color(10, 4.4, 1.36) });
  for (const [x, z, h, dir] of [
    [-5.04, 44.75, 3.04, 1],
    [-2.99, 35.76, 3.28, -1],
    [1.88, 29.32, 3, 1],
    [4.48, 17.61, 3.57, -1],
    [-3.48, 19.7, 3.12, 1],
    [-6.82, 12.27, 3.19, 1],
    [-6.81, 4.29, 2.97, 1],
    [5.23, -6.67, 3.55, -1],
  ] as const) {
    const foot = floorAt(x, z),
      y = foot + h;
    const end = x + dir * 0.65;
    w.block(x, z, 0.104);
    w.rod([x, foot - 0.17, z], [x, y + 0.19, z], 0.046, m.iron, 0.032);
    w.rod([x, foot - 0.1, z], [x, foot + 0.55, z], 0.087, m.iron, 0.063);
    w.rod([x, y + 0.13, z], [end, y + 0.13, z], 0.029, m.iron);
    w.rod([x, y - 0.55, z], [end - 0.12 * dir, y + 0.13, z], 0.014, m.iron);
    w.rod([end, y - 0.046, z], [end, y + 0.154, z], 0.241, 0x394039, 0.052);
    w.ball([end, y - 0.103, z], [0.206, 0.21, 0.206], glass);
    w.glow([end, y - 0.187, z], 0xffae52, 3.21, 0.47);
    w.lights.push({
      position: [end, y - 0.16, z],
      color: 0xffac63,
      intensity: 14,
      radius: 8.6,
      direction: [0, -1, 0],
    });
  }
  for (const [x, y, z, power] of [
    [-0.9, 11.4, 39.9, 10],
    [-1.77, 11.4, 42.1, 13],
    [-2.45, 2.82, 3.19, 1.24],
  ] as const)
    w.lights.push({ position: [x, y, z], color: 0xffc385, intensity: power, radius: 6.3, direction: [0, -1, 0] });
  w.lights.push({ position: [-0.27, 2.9, 0.68], color: 0x96bfff, intensity: 2.89, radius: 5 });
  w.lights.push({ position: [-3.5, 14.3, 48.7], color: 0x86baff, intensity: 3.71, radius: 5.6 });
  w.box([-2.45, 2.97, 3.23], [0.65, 0.068, 0.12], glass);
  w.glow([-2.45, 2.93, 3.23], 0xffbb84, 1.85, 0.48);
}

export function alley(w: World, m: Surfaces) {
  buildings(w, m);
  pavement(w, m);
  terrace(w, m);
  lighting(w, m);
}

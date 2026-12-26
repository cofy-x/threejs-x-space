import { Color, Float32BufferAttribute, Mesh, TorusGeometry, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Point } from "../world";
import { black, iron, ivory, rust, zinc, type Facade } from "./facade";

/** A parked step-through electric scooter with a rear hub motor. */
export function moped(f: Facade) {
  const blue = 0x71a7ad,
    trim = 0xd5c6a3,
    rubber = 0x222427,
    leather = 0x55372c;
  const chrome = 0xbabeb9,
    signal = 0xd16b2d;
  const yaw = f.face.yaw - 0.18;
  const [ox, oy, oz] = f.point(-2.44, 0, 0.656);
  const p = (x: number, y: number, z = 0): Point => [
    ox + x * Math.cos(yaw) + z * Math.sin(yaw),
    oy + y,
    oz + z * Math.cos(yaw) - x * Math.sin(yaw),
  ];
  const { world } = f;
  const rod = (a: Point, b: Point, r: number, color: number) => world.rod(p(...a), p(...b), r, color);
  const parts: BufferGeometry[] = [];
  function piece(shape: BufferGeometry, color: number, at: Point, pitch = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.rotateZ(pitch).translate(...at);
    const colors = new Float32Array(g.getAttribute("position").count * 3);
    const tint = new Color(color);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    parts.push(g);
  }
  function panel(at: Point, size: Point, radius: number, color: number, angle = 0) {
    piece(new RoundedBoxGeometry(...size, 2, radius), color, at, angle);
  }

  // Two cast rims, tyre beads, hub casings and front disc brake.
  for (const x of [-0.546, 0.546]) {
    piece(new TorusGeometry(0.18, 0.046, 10, 36), rubber, [x, 0.225, 0]);
    piece(new TorusGeometry(0.138, 0.014, 7, 32), chrome, [x, 0.225, 0]);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const spoke = (r: number, t: number): Point => [x + r * Math.sin(t), 0.225 + r * Math.cos(t), 0];
      rod(spoke(0.038, a), spoke(0.133, a + 0.27), 0.009, zinc);
      rod(spoke(0.077, a + 0.16), spoke(0.132, a - 0.14), 0.005, iron);
    }
    const hub = x < 0 ? 0.101 : 0.045;
    rod([x, 0.225, -0.044], [x, 0.225, 0.044], hub, iron);
    rod([x, 0.225, -0.078], [x, 0.225, 0.078], 0.017, zinc);
    if (x > 0) rod([x, 0.225, 0.029], [x, 0.225, 0.042], 0.078, zinc);
    for (const s of [-1, 1]) {
      rod([x, 0.225, s * 0.062], [x, 0.225, s * 0.069], hub * 0.67, x < 0 ? rubber : iron);
      rod([x, 0.225, s * 0.07], [x, 0.225, s * 0.081], 0.022, chrome);
      if (x > 0) {
        rod([x, 0.225, s * 0.059], [0.386, 0.733, s * 0.059], 0.018, chrome);
        rod([x, 0.225, s * 0.059], [0.471, 0.464, s * 0.059], 0.025, black);
      } else {
        rod([x, 0.225, s * 0.069], [-0.078, 0.215, s * 0.069], 0.032, iron);
        rod([x, 0.225, s * 0.079], [-0.407, 0.471, s * 0.132], 0.023, zinc);
      }
    }
    const [px, , pz] = p(x, 0);
    f.shade(px - f.face.x, 0, pz - f.face.z, 0.411, 0.212, 0.84);
  }
  // Rolled mudguards, battery box, footboard and painted front apron.
  for (const x of [-0.546, 0.546]) {
    const arc = new TorusGeometry(0.249, 0.024, 8, 25, Math.PI * 0.81);
    arc.scale(1, 1, 3.33);
    piece(arc, x < 0 ? iron : blue, [x, 0.225, 0], x < 0 ? 0.62 : 0.434);
  }
  panel([-0.35, 0.521, 0], [0.688, 0.266, 0.372], 0.121, blue, 0.016);
  panel([-0.206, 0.394, 0], [0.321, 0.391, 0.329], 0.079, blue, -0.179);
  panel([-0.411, 0.627, 0], [0.592, 0.062, 0.357], 0.029, trim);
  panel([-0.334, 0.687, 0], [0.654, 0.123, 0.361], 0.059, leather, -0.041);
  panel([-0.389, 0.719, 0], [0.495, 0.077, 0.35], 0.038, leather, -0.058);
  panel([0.073, 0.194, 0], [0.6, 0.117, 0.344], 0.046, blue);
  panel([0.111, 0.254, 0], [0.442, 0.028, 0.364], 0.012, rubber);
  panel([0.319, 0.467, 0], [0.128, 0.598, 0.411], 0.063, blue, -0.195);
  panel([0.381, 0.586, 0], [0.106, 0.346, 0.214], 0.048, trim, -0.195);
  rod([0.381, 0.724, 0], [0.341, 0.927, 0], 0.044, iron);
  panel([0.373, 0.952, 0], [0.22, 0.153, 0.331], 0.07, blue);
  rod([0.448, 0.956, 0], [0.5, 0.956, 0], 0.082, chrome);
  rod([0.498, 0.956, 0], [0.513, 0.956, 0], 0.068, ivory);
  piece(new TorusGeometry(0.073, 0.01, 6, 26).rotateY(Math.PI / 2), zinc, [0.509, 0.956, 0]);
  for (let i = -3; i <= 3; i++) {
    const extent = Math.sqrt(0.061 ** 2 - (0.016 * i) ** 2);
    rod([0.514, 0.956 + 0.016 * i, -extent], [0.514, 0.956 + 0.016 * i, extent], 0.002, chrome);
    rod([-0.051, 0.268, 0.039 * i], [0.199, 0.268, 0.039 * i], 0.004, iron);
  }
  panel([0.259, 0.978, 0], [0.041, 0.082, 0.145], 0.018, black, -0.317);
  panel([-0.688, 0.532, 0], [0.09, 0.087, 0.192], 0.039, 0x9c2019);
  panel([-0.715, 0.42, 0], [0.021, 0.117, 0.227], 0.01, 0x336c63, 0.14);
  for (const s of [-1, 1]) {
    // Swept bars, small convex mirrors, brake handles and coiled wiring.
    rod([0.36, 0.942, 0], [0.297, 0.959, 0.265 * s], 0.016, chrome);
    rod([0.313, 0.955, 0.198 * s], [0.26, 0.963, 0.356 * s], 0.022, rubber);
    rod([0.304, 0.954, 0.19 * s], [0.331, 0.932, 0.317 * s], 0.008, zinc);
    rod([0.314, 0.945, 0.194 * s], [0.389, 1.123, 0.312 * s], 0.007, chrome);
    rod([0.389, 1.123, 0.312 * s], [0.388, 1.182, 0.334 * s], 0.008, chrome);
    panel([0.385, 1.187, 0.351 * s], [0.046, 0.092, 0.136], 0.023, rubber);
    panel([0.36, 1.188, 0.351 * s], [0.01, 0.073, 0.114], 0.005, 0x9cabb6);
    rod([0.312, 0.955, 0.177 * s], [0.236, 0.833, 0.138 * s], 0.005, black);
    rod([0.236, 0.833, 0.138 * s], [0.32, 0.674, 0.095 * s], 0.005, black);
    panel([0.427, 0.695, 0.158 * s], [0.031, 0.065, 0.071], 0.014, signal, -0.195);
    panel([-0.573, 0.522, 0.179 * s], [0.095, 0.041, 0.031], 0.014, signal);
    rod([-0.512, 0.559, 0.193 * s], [-0.141, 0.541, 0.193 * s], 0.008, trim);
    for (let i = 0; i < 3; i++)
      rod([-0.413, 0.509 - i * 0.019, 0.185 * s], [-0.233, 0.497 - i * 0.019, 0.185 * s], 0.006, rubber);
    rod([-0.526, 0.579, 0.176 * s], [-0.658, 0.758, 0.119 * s], 0.014, zinc);
    rod([-0.134, 0.193, 0.101 * s], [-0.229, 0.014, 0.176 * s], 0.014, iron);
    rod([-0.228, 0.013, 0.176 * s], [-0.276, 0.013, 0.176 * s], 0.013, rust);
  }
  rod([-0.658, 0.758, -0.119], [-0.658, 0.758, 0.119], 0.014, zinc);
  panel([-0.667, 0.786, 0], [0.076, 0.104, 0.264], 0.041, leather);
  const material = world.plain.clone();
  material.vertexColors = true;
  material.roughness = 0.437;
  material.onBeforeCompile = world.plain.onBeforeCompile;
  const scooter = new Mesh(mergeGeometries(parts), material);
  parts.forEach((g) => g.dispose());
  scooter.position.set(ox, oy, oz);
  scooter.rotation.y = yaw;
  scooter.name = "Electric moped";
  world.scene.add(scooter);
  f.shade(-2.44, 0, 0.656, 1.941, 0.827, 0.468);
  for (const [x, radius] of [
    [-0.56, 0.215],
    [-0.17, 0.212],
    [0.281, 0.417],
    [0.642, 0.159],
  ] as const) {
    const [px, , pz] = p(x, 0);
    world.block(px, pz, radius);
  }
}

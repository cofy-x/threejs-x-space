import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { lane, type World } from "../world";
import { TAU, type Parts, type XYZ } from "./parts";

const paint = 0xafc4bc;
const rubber = 0x211f20;
const trim = 0x393638;
const chrome = 0xb3b3ad;
const ivory = 0xe2dcca;
const pane = 0x486077;

type Section = [height: number, halfWidth: number, front: number, rear: number, corner: number];

/** Smooth rounded contours. Successive rings sweep the sill, bonnet, cabin and roof. */
function shell(sections: Section[]) {
  const data: number[] = [];
  const indices: number[] = [];
  const count = 24;
  for (const [y, width, front, rear, radius] of sections) {
    const offset = data.length / 3;
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const x = (quadrant === 1 || quadrant === 2 ? -1 : 1) * (width - radius);
      const z = quadrant < 2 ? front - radius : rear + radius;
      for (let j = 0; j < 6; j++) {
        const a = ((quadrant + j / 5) * TAU) / 4;
        const i = data.length / 3;
        data.push(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
        if (offset > 0) {
          const next = offset + ((i - offset + 1) % count);
          indices.push(i - count, i, next - count, next - count, i, next);
        }
      }
    }
  }
  const top = data.length / 3 - count;
  for (let j = 2; j < count; j++) {
    indices.push(0, j - 1, j, top, top + j, top + j - 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function wheels(parts: Parts) {
  for (const side of [-1, 1]) {
    for (const z of [-1.029, 1.043]) {
      const x = 0.741 * side;
      const normal: XYZ = [0, Math.PI / 2, 0];
      parts.rod(rubber, [x - 0.15 * side, 0.286, z], [x + 0.034 * side, 0.286, z], 0.282, "matte", 28);
      parts.ring(0x292628, [x, 0.286, z], 0.223, 0.064, "matte", normal);
      parts.rod(chrome, [x, 0.286, z], [x + 0.062 * side, 0.286, z], 0.168, "steel", 24);
      parts.ring(ivory, [x + 0.059 * side, 0.286, z], 0.154, 0.013, "steel", normal);
      for (let i = 0; i < 10; i++) {
        const angle = (TAU * i) / 10;
        const y = 0.286 + Math.sin(angle) * 0.128;
        const d = z + Math.cos(angle) * 0.128;
        parts.rod(trim, [x + 0.056 * side, y, d], [x + 0.064 * side, y, d], 0.017);
      }
      parts.oval(chrome, [x + 0.069 * side, 0.286, z], [0.033, 0.104, 0.104], "steel");
      const arch: XYZ[] = [];
      for (let j = 0; j <= 12; j++) {
        const a = -0.181 + (j * (Math.PI + 0.362)) / 12;
        arch.push([x, 0.285 + Math.sin(a) * 0.319, z + Math.cos(a) * 0.319]);
      }
      parts.tube(trim, arch, 0.031, "matte", 20);
      parts.tube(
        paint,
        arch.map(([x, y, z]): XYZ => [x, y + 0.03, z]),
        0.036,
        "lacquer",
        20,
        8
      );
    }
  }
}

function cabin(parts: Parts) {
  // Seen through the glass, the two headrests and rear-view mirror break the silhouette.
  parts.box(0x282533, [0, 1.08, -1.32], [1.239, 0.57, 0.045], "glass", [0.384, 0, 0]);
  parts.box(0x322e2a, [0, 0.871, 0.334], [1.276, 0.105, 0.411], "matte");
  parts.rod(trim, [0, 1.359, 0.168], [0, 1.257, 0.14], 0.011);
  parts.box(trim, [0, 1.252, 0.135], [0.207, 0.071, 0.039], "matte", [0, -0.087, 0]);
  parts.ring(rubber, [-0.322, 0.933, 0.099], 0.169, 0.019, "matte", [-0.34, 0, 0]);
  parts.rod(trim, [-0.322, 0.933, 0.099], [-0.322, 0.871, 0.246], 0.034);
  for (const side of [-1, 1]) {
    const x = side * 0.319;
    parts.oval(0x554742, [x, 0.821, -0.333], [0.243, 0.263, 0.144], "matte");
    parts.oval(0x64504a, [x, 1.123, -0.391], [0.14, 0.109, 0.089], "matte");
    for (const d of [-1, 1]) {
      parts.rod(chrome, [x + 0.051 * d, 1.012, -0.363], [x + 0.051 * d, 1.108, -0.371], 0.008, "steel");
    }
    parts.rod(trim, [-0.322, 0.933, 0.099], [-0.322 + 0.155 * side, 0.962, 0.091], 0.018);
  }
  parts.add(
    shell([
      [0.811, 0.728, 0.69, -1.487, 0.173],
      [0.844, 0.726, 0.655, -1.477, 0.166],
      [1.355, 0.633, 0.241, -1.258, 0.134],
      [1.378, 0.63, 0.219, -1.237, 0.13],
    ]),
    pane,
    "windscreen"
  );
  parts.add(
    shell([
      [1.348, 0.642, 0.254, -1.273, 0.14],
      [1.376, 0.646, 0.247, -1.272, 0.145],
      [1.419, 0.617, 0.198, -1.225, 0.161],
      [1.439, 0.582, 0.173, -1.193, 0.175],
      [1.444, 0.533, 0.141, -1.134, 0.177],
    ]),
    ivory,
    "lacquer"
  );
  parts.add(
    shell([
      [0.817, 0.742, 0.694, -1.497, 0.154],
      [0.845, 0.736, 0.664, -1.486, 0.158],
      [0.856, 0.728, 0.648, -1.481, 0.158],
    ]),
    trim,
    "matte"
  );

  for (const side of [-1, 1]) {
    // Pillars, rubber window bead, quarter mirror and swept wiper arms.
    parts.rod(ivory, [side * 0.681, 0.829, 0.606], [side * 0.59, 1.383, 0.195], 0.052, "lacquer", 10);
    parts.rod(trim, [side * 0.585, 0.836, 0.665], [side * 0.512, 1.359, 0.236], 0.016, "matte");
    parts.rod(ivory, [side * 0.68, 0.821, -1.427], [side * 0.594, 1.378, -1.22], 0.066, "lacquer", 10);
    parts.box(paint, [side * 0.679, 1.103, -0.456], [0.041, 0.53, 0.075], "lacquer", [0, 0, 0.18 * side]);
    parts.rod(trim, [side * 0.738, 0.839, 0.391], [side * 0.898, 0.934, 0.387], 0.021, "steel");
    parts.oval(trim, [side * 0.899, 0.958, 0.396], [0.109, 0.073, 0.043], "glass");
    parts.oval(paint, [side * 0.899, 0.958, 0.409], [0.106, 0.069, 0.056], "lacquer");
    const x = side * 0.256;
    parts.rod(rubber, [x + 0.146, 0.854, 0.665], [x - 0.049, 0.899, 0.628], 0.009);
    parts.rod(rubber, [x + 0.193, 0.874, 0.648], [x - 0.218, 0.917, 0.613], 0.013);

    for (const z of [0.054, -1.141]) {
      parts.box(0x565452, [side * 0.522, 1.454, z], [0.057, 0.083, 0.108]);
    }
    parts.rod(chrome, [side * 0.522, 1.492, 0.092], [side * 0.522, 1.492, -1.183], 0.024, "steel", 8);
    parts.box(chrome, [side * 0.751, 0.753, -0.351], [0.031, 0.034, 0.157], "steel");
    parts.box(trim, [side * 0.747, 0.556, -0.457], [0.008, 0.529, 0.009]);
    parts.box(chrome, [side * 0.754, 0.332, 0], [0.014, 0.027, 1.396], "steel");
    parts.box(trim, [side * 0.748, 0.556, 0.506], [0.009, 0.529, 0.008]);
  }
}

function front(parts: Parts, world: World, yaw: number) {
  parts.box(0x23232a, [0, 0.558, 1.553], [1.12, 0.312, 0.024]);
  parts.decal("grille", [0, 0.558, 1.568], 1.095, 0.302);
  parts.box(chrome, [0, 0.713, 1.57], [1.067, 0.019, 0.029], "steel");
  parts.box(0x201a19, [0, 0.34, 1.557], [1.391, 0.082, 0.083]);
  parts.tube(
    chrome,
    [
      [-0.722, 0.375, 1.397],
      [-0.681, 0.375, 1.59],
      [-0.48, 0.375, 1.632],
      [0.48, 0.375, 1.632],
      [0.681, 0.375, 1.59],
      [0.722, 0.375, 1.397],
    ],
    0.054,
    "steel",
    22,
    10
  );
  parts.box(0x646366, [0, 0.339, 1.69], [0.367, 0.196, 0.027], "steel");
  parts.decal("plate", [0, 0.339, 1.705], 0.358, 0.188);
  parts.oval(0x85847b, [0, 0.592, 1.574], [0.065, 0.032, 0.016], "steel");
  for (const d of [-1, 1]) {
    const x = d * 0.53;
    parts.tube(
      trim,
      [
        [x, 0.845, 0.669],
        [x, 0.836, 1.042],
        [x, 0.829, 1.289],
        [x, 0.806, 1.423],
        [x, 0.751, 1.528],
      ],
      0.004,
      "matte",
      11,
      3
    );
    for (const offset of [0.102, 0.354]) {
      parts.rod(paint, [d * offset, 0.845, 0.726], [d * offset, 0.827, 1.286], 0.008, "lacquer");
    }
    parts.rod(trim, [x, 0.635, 1.514], [x, 0.635, 1.588], 0.141, "matte", 24);
    parts.ring(chrome, [x, 0.635, 1.586], 0.119, 0.016, "steel");
    parts.oval(0xffedc9, [x, 0.635, 1.588], [0.108, 0.108, 0.04], "headlight");
    parts.oval(chrome, [d * 0.665, 0.489, 1.529], [0.054, 0.054, 0.045], "steel");
    parts.oval(0xdd7638, [d * 0.665, 0.489, 1.547], [0.042, 0.042, 0.041], "amber");
    parts.rod(chrome, [d * 0.372, 0.361, 1.61], [d * 0.372, 0.512, 1.574], 0.023, "steel");
    world.lights.push({
      position: parts.world([x, 0.635, 1.642]),
      direction: new Vector3(Math.sin(yaw) + d * 0.054, -0.115, Math.cos(yaw)).normalize(),
      color: 0xffe8bd,
      radius: 12,
      intensity: 16,
    });
  }
}

export function car(parts: Parts, world: World) {
  const z = -34;
  const yaw = 0.056;
  parts.at(lane(z) + 0.12, 0, z, yaw);
  parts.box(0x252323, [0, 0.201, 0], [1.314, 0.124, 2.676], "matte");
  parts.add(
    shell([
      [0.174, 0.676, 1.493, -1.538, 0.171],
      [0.213, 0.715, 1.536, -1.567, 0.191],
      [0.348, 0.745, 1.548, -1.579, 0.19],
      [0.691, 0.749, 1.545, -1.585, 0.161],
      [0.753, 0.745, 1.523, -1.583, 0.16],
      [0.796, 0.739, 1.469, -1.565, 0.159],
      [0.829, 0.739, 1.283, -1.517, 0.168],
      [0.846, 0.711, 0.668, -1.468, 0.182],
    ]),
    paint,
    "lacquer"
  );
  wheels(parts);
  cabin(parts);
  front(parts, world, yaw);
}

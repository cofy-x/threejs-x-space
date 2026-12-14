import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sandHeight, sequence } from "./ground";
import { Surface } from "./mesh";

const { sin, cos, PI } = Math;

// Break up the horizon in overlapping groups. Height drops off at the
// shoulders of each outcrop, leaving an open passage behind the animal.
const ridges = [
  [4.7, -6.4, 1.36],
  [6.5, -9.2, 1.58],
  [10.3, -4.2, 1.46],
  [8.4, -1.2, 1.76],
  [10.8, -14.3, 2.6],
  [17.6, -6.8, 3.7],
  [16.1, -18.3, 1.9],
  [6.2, -19, 3.7],
  [22.9, -12.4, 4.35],
  [3.1, -12.1, 1.45],
  [-12.2, -8.8, 2.54],
  [-3.9, -14, 2.78],
] as const;

export function createHeadlands(mobile: boolean, stone: T.MeshStandardMaterial) {
  const primitive = new T.IcosahedronGeometry(1, 1);
  primitive.deleteAttribute("uv");
  const shape = mergeVertices(primitive);
  const points = shape.getAttribute("position");
  const colors = new Float32Array(points.count * 3);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const crust = 0.62 * sin(x * 11 + y * 3) * cos(z * 13 - y * 7) + 0.4 * sin(y * 16 - z * 4);
    const r = 0.96 + 0.24 * crust;
    points.setXYZ(i, r * x + 0.11 * y, y * (0.96 - 0.16 * y) + crust * 0.19 - 0.09 * x, r * z);
    const tint = 0.55 + 0.23 * y + 0.18 * crust;
    colors.set([tint * 0.72, tint, tint * 0.89], 3 * i);
  }
  shape.setAttribute("color", new T.BufferAttribute(colors, 3));
  shape.computeVertexNormals();

  const count = mobile ? 5 : 8;
  const group = new T.InstancedMesh(shape, stone, count * ridges.length);
  group.name = "Outer reef";
  const pose = new T.Object3D();
  let index = 0;
  for (const [cx, cz, h] of ridges) {
    const random = sequence(9874 + Math.round(cx * 100));
    for (let j = 0; j < count; j++) {
      const angle = j * 2.4;
      const distance = j === 0 ? 0 : (0.5 + random() * 1.2) * h;
      const x = cx + distance * cos(angle),
        z = cz + distance * sin(angle);
      const s = h - 0.39 * distance;
      pose.position.set(x, sandHeight(x, z) - 0.2 * s, z);
      pose.scale.set(
        (1.05 + random() * 0.86) * s,
        (0.81 + random() * 0.48) * s,
        (0.89 + random()) * s,
      );
      pose.rotation.set(0.6 * random() - 0.3, angle, 0.8 * random() - 0.4);
      pose.updateMatrix();
      group.setMatrixAt(index, pose.matrix);
      group.setColorAt(index++, new T.Color().setScalar(0.31 + random() * 0.43));
    }
  }
  return group;
}

function forageFish() {
  const shape = new Surface();
  const p = new T.Vector3();
  const back = new T.Color(0x254352),
    flank = new T.Color(0x7c9ba4);
  const crown = new T.Color(0xc1cbb7),
    spot = new T.Color(0x163e47);
  const section = [
    [-0.43, 0.038, 0.014],
    [-0.33, 0.047, 0.022],
    [-0.25, 0.097, 0.04],
    [-0.125, 0.139, 0.061],
    [0.06, 0.155, 0.078],
    [0.23, 0.124, 0.064],
    [0.32, 0.067, 0.032],
    [0.39, 0.01, 0.008],
  ] as const;
  for (const [x, h, w] of section) {
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6,
        y = h * cos(a);
      const pigment = x === -0.33 ? spot : y > 0.04 ? back : Math.abs(y) < 0.01 ? crown : flank;
      shape.add(p.set(x, y, -w * sin(a)), pigment);
    }
    if (x !== section[0][0]) shape.join(12);
  }
  // Deep fork, dorsal sail and anal fin.
  for (const [x, y] of [
    [-0.39, 0.031],
    [-0.622, 0.17],
    [-0.503, 0],
    [-0.622, -0.17],
    [-0.39, -0.031],
    [-0.26, 0.08],
    [0.075, 0.21],
    [0.16, 0.115],
    [-0.23, -0.087],
    [-0.1, -0.17],
    [0.05, -0.132],
  ] as const)
    shape.add(p.set(x, y, 0), back);
  const k = shape.count - 11;
  for (let j = 1; j <= 3; j++) shape.triangle(k, k + j, k + j + 1);
  shape.triangle(k + 5, k + 6, k + 7);
  shape.triangle(k + 8, k + 9, k + 10);
  const eye = new T.Color(0x080f13);
  for (const side of [-1, 1]) {
    const start = shape.count;
    for (let i = 0; i < 8; i++) {
      const angle = i * PI * 0.25;
      shape.add(p.set(0.248 + 0.025 * cos(angle), 0.033 + 0.025 * sin(angle), side * 0.065), eye);
      if (i > 1) shape.triangle(start, start + i - 1, start + i);
    }
  }
  return shape.geometry();
}

export function createShoal(root: T.Group, clock: T.IUniform<number>) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.39,
    metalness: 0.16,
  });
  material.customProgramCacheKey = () => "shoal";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.reefSeconds = clock;
    shader.vertexShader =
      "uniform float reefSeconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float swim = reefSeconds * (8.9 + .5 * float(gl_InstanceID)) + 5.8 * position.x;
        transformed.z += sin(swim) * .115 * pow(max(0., .37 - position.x), 2.);
      `,
      );
  };
  const paths = [
    [-0.72, 0.08, -0.54, 0.71],
    [0.32, 0.56, 0.58, 0.58],
    [1.42, 0.13, -0.32, 0.8],
    [-2.01, -0.38, 0.39, 0.66],
    [-2.36, 0.36, -0.11, 0.6],
    [2.66, -0.41, 0.43, 0.72],
    [0.41, -0.52, 0.15, 0.46],
  ] as const;
  const shoal = new T.InstancedMesh(forageFish(), material, paths.length);
  shoal.name = "Shoal above the outer reef";
  shoal.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shoal.frustumCulled = false;
  root.add(shoal);

  const pose = new T.Object3D();
  const swim = (time: number) => {
    paths.forEach(([dx, dy, dz, size], i) => {
      // The fish closest to the den turn earlier to clear the back of the
      // cave. Align each body with the tangent of its own swimming arc.
      const radius = 2.75 + Math.min(dx, 0) * 0.59;
      const a = time * 0.187 + (i * 0.214) / radius;
      const oscillation = time * 0.72 + i * 4;
      pose.position.set(
        6.51 + 0.87 * dx - radius * sin(a),
        2.18 + dy + 0.11 * sin(oscillation),
        -5.79 + dz + 1.44 * cos(a),
      );
      pose.rotation.set(
        0.14 * cos(oscillation),
        Math.atan2(1.44 * sin(a), -radius * cos(a)),
        0.088 * cos(oscillation),
        "YXZ",
      );
      pose.scale.setScalar(size * 1.22);
      pose.updateMatrix();
      shoal.setMatrixAt(i, pose.matrix);
    });
    shoal.instanceMatrix.needsUpdate = true;
  };
  swim(0);
  return swim;
}

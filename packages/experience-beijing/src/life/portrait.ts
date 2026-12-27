import * as T from "three";
import { Model } from "./model.ts";
import type { Point as V } from "../world.ts";

type Ring = [height: number, halfWidth: number, depth: number, center: number];
export const skin = 0xc58864;
const pigment = 0x201a1a,
  coffee = 0x49322a;
const tau = Math.PI * 2;

// Sweep tailor's measurements in local space. Positive Z faces forward.
// Sharing the seam gives the shoulders and jaw continuous shading in profile.
function sweep(rows: number, segments: number, point: (v: number, angle: number, index: number) => V) {
  const p: number[] = [],
    st: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < segments; i++) {
      const u = i / segments,
        v = j / rows;
      p.push(...point(v, u * tau, j));
      st.push(u, v);
      if (j === rows) continue;
      const a = j * segments + i,
        b = j * segments + ((i + 1) % segments);
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(st, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// The brow ridge, eye sockets, zygomatic arch and nose share the same
// surface so travelling highlights cross them without visible joins.
function skull() {
  const rings: Ring[] = [
    [-0.108, 0.004, 0.012, 0.056],
    [-0.104, 0.024, 0.024, 0.052],
    [-0.098, 0.039, 0.041, 0.039],
    [-0.088, 0.055, 0.059, 0.021],
    [-0.074, 0.063, 0.067, 0.012],
    [-0.067, 0.066, 0.071, 0.011],
    [-0.06, 0.067, 0.073, 0.011],
    [-0.055, 0.068, 0.073, 0.009],
    [-0.048, 0.07, 0.077, 0.006],
    [-0.039, 0.072, 0.082, 0.002],
    [-0.031, 0.075, 0.084, 0.001],
    [-0.024, 0.077, 0.088, -0.001],
    [-0.016, 0.079, 0.09, -0.002],
    [-0.007, 0.08, 0.092, -0.003],
    [0.003, 0.079, 0.093, -0.004],
    [0.011, 0.079, 0.094, -0.004],
    [0.02, 0.078, 0.096, -0.003],
    [0.028, 0.078, 0.097, -0.004],
    [0.037, 0.078, 0.097, -0.005],
    [0.051, 0.078, 0.096, -0.006],
    [0.071, 0.074, 0.089, -0.007],
    [0.09, 0.065, 0.079, -0.01],
    [0.108, 0.051, 0.058, -0.011],
    [0.121, 0.03, 0.035, -0.012],
    [0.126, 0.001, 0.002, -0.01],
  ];
  const bell = (x: number) => Math.exp(-x * x);
  return sweep(rings.length - 1, 56, (_v, a, j) => {
    const [y, w, d, z] = rings[j] ?? [0, 0, 0, 0];
    const x = Math.sin(a) * w,
      c = Math.cos(a);
    const dx = Math.abs(x);
    const eye = bell((dx - 0.032) / 0.023);
    const cheek = bell((dx - 0.045) / 0.024) * bell((y + 0.021) / 0.02);
    const nose = bell(x / 0.011) * (0.018 * bell((y + 0.01) / 0.026) + 0.019 * bell((y + 0.026) / 0.009));
    const nostril = 0.011 * bell((dx - 0.012) / 0.007) * bell((y + 0.031) / 0.005);
    const sculpt =
      0.005 * cheek +
      nose +
      nostril +
      eye * (0.005 * bell((y - 0.022) / 0.009) - 0.007 * bell((y - 0.003) / 0.01));
    return [x, y, z + d * c + (c > 0 ? sculpt : 0)];
  });
}

export function portrait(material: T.Material, style: number, glasses = false) {
  const head = new T.Group(),
    p = new Model();
  const dark = style === 1 ? 0x34241c : style === 3 ? 0x635b54 : 0x4d4441;
  // The same face topology as the Hong Kong portrait, with a separate moving mouth.
  const skullMesh = skull();
  const hairStart = skullMesh.getAttribute("position").count;
  p.add(skullMesh, skin);
  const scalp = sweep(15, 80, (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const temple = T.MathUtils.smoothstep(c, 0.1, 0.59);
    const fringe = 0.051 + 0.014 * s + 0.002 * Math.cos(6 * a + 0.82) + 0.0007 * Math.sin(22 * a);
    const edge =
      T.MathUtils.lerp(-0.074 + 0.11 * (1 + c), fringe, temple) -
      0.036 * Math.exp(-(((c - 0.244) / 0.13) ** 2)) +
      0.00045 * Math.cos(27 * a);
    const sweep = Math.asin(T.MathUtils.clamp((edge - 0.014) / 0.12, -0.97, 0.89));
    const b = T.MathUtils.lerp(sweep, Math.PI * 0.5, v);
    const theta = a + 0.18 * v + 0.055 * Math.sin(3 * v);
    const ridge = Math.cos(21 * a + 0.54 * Math.sin(8 * a)) * 0.00155 + 0.001 * Math.sin(a * 35);
    const depth = 0.111 + 0.016 * temple + 0.006 * Math.sin(theta) * temple;
    const size = style === 2 ? 1.085 : 1.012;
    return [
      Math.sin(theta) * Math.cos(b) * (0.089 * size + ridge) + v * 0.012,
      0.014 + 0.125 * Math.sin(b) + ridge + 0.006 * Math.sin(theta) * temple * (1 - v),
      -0.008 + Math.cos(theta) * Math.cos(b) * (depth + ridge) * size,
    ];
  });
  const hairEnd = hairStart + scalp.getAttribute("position").count;
  p.add(scalp, dark);
  if (style === 2) {
    p.ball([0, -0.032, -0.104], [0.058, 0.067, 0.056], dark);
    p.ball([0, -0.025, -0.1], [0.066, 0.014, 0.056], 0x542127);
  }
  for (const side of [-1, 1]) {
    const s = side;
    p.ball([0.078 * s, -0.016, 0.001], [0.015, 0.031, 0.019], skin, 10);
    p.ball([0.089 * s, -0.015, 0.002], [0.005, 0.019, 0.011], 0x915541, 8);
    p.curve(
      [
        [0.088 * s, -0.031, 0.001],
        [0.093 * s, -0.012, -0.01],
        [0.089 * s, 0.008, -0.005],
        [0.088 * s, 0.006, 0.01],
      ],
      0.0038,
      skin,
      7,
    );
    p.ball([0.088 * s, -0.018, 0.008], [0.006, 0.008, 0.005], skin, 7);
    if (style === 2) p.ball([0.085 * s, -0.043, 0.003], [0.004, 0.005, 0.005], 0xe6cf95, 6);
    if (style === 3) {
      p.curve(
        [
          [s * 0.004, -0.043, 0.09],
          [s * 0.017, -0.046, 0.088],
          [s * 0.027, -0.049, 0.078],
        ],
        0.0055,
        0x52483f,
        8,
      );
    }
    if (style >= 2) {
      for (let j = 0; j < 7; j++) {
        p.curve(
          [
            [s * 0.018, 0.133, -0.009],
            [s * (0.069 + j * 0.002), 0.097, 0.049 - j * 0.009],
            [s * 0.091, 0.041, 0.023 - j * 0.006],
            [s * 0.086, -0.02, 0.016 - j * 0.007],
          ],
          0.003,
          j % 3 ? 0x574a43 : 0x70625a,
          10,
        );
      }
      for (let j = 0; j < 3; j++)
        p.curve(
          [
            [s * 0.048, -0.003 - j * 0.002, 0.067],
            [s * 0.052, -0.004 - j * 0.003, 0.064],
            [s * 0.06, -0.004 - j * 0.004, 0.057],
          ],
          0.0005,
          0x9d644d,
          6,
        );
      p.curve(
        [
          [s * 0.017, -0.033, 0.089],
          [s * 0.023, -0.043, 0.081],
          [s * 0.028, -0.055, 0.075],
        ],
        0.0009,
        0xab7455,
        6,
      );
    }
    // Eyes sit under a separate lid. Keep very little sclera visible.
    p.curve(
      [
        [0.014 * s, 0.002, 0.085],
        [0.031 * s, 0.006, 0.079],
        [0.048 * s, 0.005, 0.067],
      ],
      0.004,
      0x795040,
      6,
    );
    p.curve(
      [
        [0.018 * s, 0.001, 0.085],
        [0.032 * s, 0.002, 0.079],
        [0.046 * s, 0.003, 0.068],
      ],
      0.0032,
      0xd9b19a,
      6,
    );
    p.ball([0.031 * s, 0.001, 0.081], [0.005, 0.004, 0.004], pigment, 8);
    p.curve(
      [
        [0.016 * s, 0.002, 0.086],
        [0.032 * s, 0.005, 0.082],
        [0.048 * s, 0.004, 0.069],
      ],
      0.0016,
      0x302321,
      6,
    );
    p.curve(
      [
        [0.012 * s, 0.024, 0.092],
        [0.027 * s, 0.024, 0.089],
        [0.044 * s, 0.022, 0.082],
        [0.055 * s, 0.019, 0.069],
      ],
      0.0029,
      coffee,
      7,
    );
    p.ball([0.011 * s, -0.034, 0.093], [0.004, 0.0019, 0.003], 0x542928, 7);
    if (glasses) {
      p.add(
        new T.TorusGeometry(0.025, 0.0016, 5, 22)
          .scale(1, 0.74, 1)
          .rotateY(0.22 * s)
          .translate(0.036 * s, 0.003, 0.1),
        0x614e3e,
      );
      p.curve(
        [
          [0.06 * s, 0.006, 0.095],
          [0.079 * s, 0.008, 0.057],
          [0.084 * s, 0.009, 0.006],
          [0.081 * s, -0.001, -0.006],
        ],
        0.0022,
        0x28211d,
        7,
      );
    }
  }
  if (glasses) p.rod([-0.012, 0.003, 0.105], [0.012, 0.003, 0.105], 0.0017, 0x957355);
  p.curve(
    [
      [-0.023, -0.054, 0.079],
      [0, -0.056, 0.086],
      [0.023, -0.054, 0.079],
    ],
    0.0033,
    0x934b41,
    8,
  );
  p.curve(
    [
      [-0.024, -0.054, 0.078],
      [0, -0.059, 0.087],
      [0.024, -0.054, 0.078],
    ],
    0.0015,
    0x512f2b,
    8,
  );
  p.ball([0, -0.064, 0.083], [0.016, 0.0034, 0.004], 0xbb725b, 8);
  p.mesh(material, head);
  // Tint the neck shadow and lay thin grey streaks into the temple hair.
  const geo = (head.children[0] as T.Mesh).geometry;
  const colors = geo.getAttribute("color"),
    pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      x = pos.getX(i),
      z = pos.getZ(i);
    const shade = 0.55 + 0.45 * T.MathUtils.smoothstep(y, -0.11, 0.003);
    const fibre =
      style >= 2 && i >= hairStart && i < hairEnd && Math.abs(x) > 0.063 && y < 0.062
        ? 0.12 * Math.pow(Math.cos(900 * x + 841 * z - 18 * y), 14)
        : 0;
    colors.setXYZ(
      i,
      colors.getX(i) * shade + fibre,
      colors.getY(i) * shade + fibre,
      colors.getZ(i) * shade + fibre,
    );
  }
  const lips = new Model();
  lips.ball([0, 0, 0], [0.017, 0.005, 0.0028], 0x53261c);
  const mouth = lips.mesh(material, head, [0, -0.06, 0.086]);
  return { head, mouth };
}

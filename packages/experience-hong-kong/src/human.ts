import * as T from "three";
import { Parts, type V } from "./cab/parts";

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

export function cut(rings: Ring[], fold = 0, segments = 22) {
  return sweep(rings.length - 1, segments, (_v, a, j) => {
    const [y, w, d, z] = rings[j] ?? [0, 0, 0, 0];
    const crease = fold * (Math.sin(7 * a + 0.68 * j) + 0.58 * Math.cos(11 * a - 0.23 * j));
    return [(w + crease) * Math.sin(a), y, z + (d + crease) * Math.cos(a)];
  });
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
    p = new Parts(material);
  const dark = style === 1 ? 0x34241c : style === 3 ? 0x29272a : 0x231e1d;
  const skullMesh = skull();
  const hairStart = skullMesh.getAttribute("position").count;
  p.add(skullMesh, skin);
  const scalp = sweep(15, 80, (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const temple = T.MathUtils.smoothstep(c, 0.1, 0.59);
    const fringe = 0.058 + 0.017 * s + 0.005 * Math.cos(6 * a + 0.82) + 0.002 * Math.sin(22 * a);
    const edge =
      T.MathUtils.lerp(-0.074 + 0.11 * (1 + c), fringe, temple) -
      0.036 * Math.exp(-(((c - 0.244) / 0.13) ** 2)) +
      0.003 * Math.cos(27 * a);
    const sweep = Math.asin(T.MathUtils.clamp((edge - 0.014) / 0.12, -0.97, 0.89));
    const b = T.MathUtils.lerp(sweep, Math.PI * 0.5, v);
    const theta = a + 0.18 * v + 0.055 * Math.sin(3 * v);
    const ridge = Math.cos(21 * a + 0.54 * Math.sin(8 * a)) * 0.00155 + 0.001 * Math.sin(a * 35);
    const depth = 0.111 + 0.016 * temple + 0.006 * Math.sin(theta) * temple;
    const size = style === 2 ? 1.1 : 1.048;
    return [
      Math.sin(theta) * Math.cos(b) * (0.089 * size + ridge) + v * 0.012,
      0.014 + 0.125 * Math.sin(b) + ridge + 0.006 * Math.sin(theta) * temple * (1 - v),
      -0.008 + Math.cos(theta) * Math.cos(b) * (depth + ridge) * size,
    ];
  });
  const hairEnd = hairStart + scalp.getAttribute("position").count;
  p.add(scalp, dark);
  if (style === 2) {
    p.oval([0, -0.032, -0.104], [0.058, 0.067, 0.056], dark);
    p.oval([0, -0.025, -0.1], [0.066, 0.014, 0.056], 0x542127);
  }
  for (const side of [-1, 1]) {
    const s = side;
    p.oval([0.078 * s, -0.016, 0.001], [0.015, 0.031, 0.019], skin, 10);
    p.oval([0.089 * s, -0.015, 0.002], [0.005, 0.019, 0.011], 0x915541, 8);
    p.line(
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
    p.oval([0.088 * s, -0.018, 0.008], [0.006, 0.008, 0.005], skin, 7);
    if (style === 2) p.oval([0.085 * s, -0.043, 0.003], [0.004, 0.005, 0.005], 0xe6cf95, 6);
    // Eyes sit under a separate lid. Keep very little sclera visible.
    p.line(
      [
        [0.014 * s, 0.002, 0.085],
        [0.031 * s, 0.006, 0.079],
        [0.048 * s, 0.005, 0.067],
      ],
      0.004,
      0x795040,
      6,
    );
    p.line(
      [
        [0.018 * s, 0.001, 0.085],
        [0.032 * s, 0.002, 0.079],
        [0.046 * s, 0.003, 0.068],
      ],
      0.0032,
      0xd9b19a,
      6,
    );
    p.oval([0.031 * s, 0.001, 0.081], [0.005, 0.004, 0.004], pigment, 8);
    p.line(
      [
        [0.016 * s, 0.002, 0.086],
        [0.032 * s, 0.005, 0.082],
        [0.048 * s, 0.004, 0.069],
      ],
      0.0016,
      0x302321,
      6,
    );
    p.line(
      [
        [0.012 * s, 0.019, 0.096],
        [0.027 * s, 0.022, 0.093],
        [0.044 * s, 0.023, 0.082],
        [0.055 * s, 0.019, 0.069],
      ],
      0.0034,
      coffee,
      7,
    );
    p.oval([0.011 * s, -0.034, 0.093], [0.004, 0.0019, 0.003], 0x542928, 7);
    if (glasses) {
      p.add(
        new T.TorusGeometry(0.025, 0.0016, 5, 22)
          .scale(1, 0.74, 1)
          .rotateY(0.22 * s)
          .translate(0.036 * s, 0.003, 0.1),
        0x614e3e,
      );
      p.line(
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
  p.line(
    [
      [-0.022, -0.058, 0.079],
      [0, -0.056, 0.086],
      [0.022, -0.058, 0.079],
    ],
    0.0033,
    0x934b41,
    8,
  );
  p.line(
    [
      [-0.024, -0.058, 0.078],
      [0, -0.059, 0.087],
      [0.024, -0.058, 0.078],
    ],
    0.0015,
    0x512f2b,
    8,
  );
  p.oval([0, -0.064, 0.083], [0.016, 0.0034, 0.004], 0xbb725b, 8);
  p.finish(head);
  // Tint the neck shadow and lay thin grey streaks into the driver's hair.
  const geo = (head.children[0] as T.Mesh).geometry;
  const colors = geo.getAttribute("color"),
    pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      x = pos.getX(i),
      z = pos.getZ(i);
    const shade = 0.55 + 0.45 * T.MathUtils.smoothstep(y, -0.11, 0.003);
    const fibre =
      style === 3 && i >= hairStart && i < hairEnd && Math.abs(x) > 0.063 && y < 0.062
        ? 0.12 * Math.pow(Math.cos(900 * x + 841 * z - 18 * y), 14)
        : 0;
    colors.setXYZ(
      i,
      colors.getX(i) * shade + fibre,
      colors.getY(i) * shade + fibre,
      colors.getZ(i) * shade + fibre,
    );
  }
  return head;
}

export function weave() {
  const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  fabric.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 cloth;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ncloth=position;");
    shader.fragmentShader =
      "varying vec3 cloth;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float thread = sin(730.*(cloth.x+cloth.z))*sin(780.*cloth.y);
      float fibre = fract(43758.*sin(dot(floor(cloth*610.),vec3(4.3,37.9,11.5))));
      diffuseColor.rgb *= .957+.074*fibre+.09*thread;
      if(diffuseColor.r<.036 && cloth.y<.15 && cloth.y>-.085 && length(cloth.xz)<.155){
        float a=atan(cloth.x,cloth.z)+cloth.y*3.82;
        float lock=pow(abs(sin(166.*a+sin(a*21.))),6.);
        diffuseColor.rgb += (.018+.018*fibre)*lock;
      }
    `,
      );
  };
  return fabric;
}

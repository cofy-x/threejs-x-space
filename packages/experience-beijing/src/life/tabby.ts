import * as T from "three";
import { Model, tau, type Surfaces } from "./model.ts";
import { segment } from "./people.ts";

const { sin, cos, PI } = Math;
const { clamp, lerp: mix, smoothstep: ease } = T.MathUtils;
const cream = 0xffe5bd,
  ginger = 0xdd8337,
  stripe = 0x91421c,
  gold = 0xf0a34a;
const V = T.Vector3;
export type Track = (kind: "paw" | "tire", x: number, z: number, yaw: number) => void;

type Section = [z: number, y: number, radiusX: number, radiusY: number];

// A tapered continuous winter coat. Stripes fade down to the cream belly.
// Small tapered guard hairs share the underlying back and shoulder skin weights.
function coat(parent: T.Group, s: Surfaces) {
  const measurements: Section[] = [
    [-0.205, 0.2, 0.003, 0.005],
    [-0.199, 0.206, 0.027, 0.044],
    [-0.181, 0.211, 0.056, 0.075],
    [-0.142, 0.211, 0.074, 0.089],
    [-0.097, 0.206, 0.072, 0.09],
    [-0.055, 0.201, 0.069, 0.091],
    [0, 0.199, 0.071, 0.09],
    [0.055, 0.2, 0.076, 0.087],
    [0.111, 0.207, 0.076, 0.083],
    [0.151, 0.225, 0.068, 0.084],
    [0.177, 0.239, 0.063, 0.076],
    [0.192, 0.255, 0.056, 0.063],
    [0.214, 0.264, 0.035, 0.045],
    [0.223, 0.273, 0.001, 0.001],
  ];
  let seed = 1093;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const points: number[] = [],
    rgb: number[] = [],
    uv: number[] = [],
    triangles: number[] = [];
  const skinIndices: number[] = [],
    weights: number[] = [];
  const joints = [-0.138, -0.018, 0.105, 0.19] as const;
  const colors = [cream, ginger, stripe].map((c) => new T.Color(c)) as [T.Color, T.Color, T.Color];
  function sample(u: number, v: number) {
    const j = Math.floor(v);
    const a = measurements[j] as Section,
      b = measurements[j + 1] ?? a;
    const z = mix(a[0], b[0], v - j),
      y = mix(a[1], b[1], v - j);
    const f = sin(u),
      g = cos(u);
    const side = g * mix(a[2], b[2], v - j);
    const band = cos(
      126 * z + g * 3.2 + 1.6 * sin(u + 22 * z) + 0.46 * cos(6 * u + 41 * z) + rand() * 0.55,
    );
    const tone = colors[1]
      .clone()
      .lerp(colors[2], ease(band, 0.22, 0.97) * (0.58 + 0.36 * f))
      .lerp(colors[0], 1 - ease(f, -0.92, -0.25));
    return { p: new V(side, y + mix(a[3], b[3], v - j) * f, z), tone, n: new V(g, f, 0) };
  }
  function add(p: T.Vector3, c: T.Color) {
    points.push(...p.toArray());
    rgb.push(...c.toArray());
    uv.push(p.z * 3, p.y * 3 + p.x);
    const k = p.z < joints[1] ? 0 : p.z < joints[2] ? 1 : 2;
    const influence = ease(p.z, joints[k], joints[k + 1] ?? 0.19);
    skinIndices.push(k, k + 1, 0, 0);
    weights.push(1 - influence, influence, 0, 0);
  }
  const width = 40,
    rows = (measurements.length - 1) * 7;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < width; i++) {
      const { p, tone } = sample((i * tau) / width, j / 7);
      add(p, tone);
      if (!j) continue;
      const a = j * width + i,
        b = j * width + ((i + 1) % width);
      triangles.push(a - width, b - width, b, a - width, b, a);
    }
  const shell = new T.BufferGeometry();
  shell.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  shell.setIndex(triangles);
  shell.computeVertexNormals();
  const normals = Array.from(shell.getAttribute("normal").array);
  for (let i = 0; i < 3650; i++) {
    const { p, n, tone } = sample(rand() * tau, 0.94 + rand() * 11.5);
    const k = points.length / 3;
    const r = 0.0009 + rand() * 0.0016;
    const end = p.clone().addScaledVector(n, 0.0025 + 0.006 * rand());
    end.z -= 0.004 + 0.004 * rand();
    end.y -= 0.002 + 0.004 * rand();
    p.addScaledVector(n, -0.001);
    add(p, tone);
    add(p.add(new V(-n.y * r, n.x * r, 0)), tone);
    add(end, tone.multiplyScalar(1.16));
    triangles.push(k, k + 1, k + 2);
    for (let j = 0; j < 3; j++) normals.push(n.x, n.y, n.z);
  }
  shell.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  shell.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  shell.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  shell.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  shell.setAttribute("skinIndex", new T.Uint16BufferAttribute(skinIndices, 4));
  shell.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  shell.setIndex(triangles);
  const skin = new T.SkinnedMesh(shell, s.cloth);
  const bones = joints.map((z) => {
    const bone = new T.Bone();
    bone.position.set(0, 0.2, z);
    skin.add(bone);
    return bone;
  });
  skin.bind(new T.Skeleton(bones));
  skin.castShadow = skin.receiveShadow = true;
  parent.add(skin);
  return bones;
}

function head(parent: T.Group, s: Surfaces) {
  const h = new Model(),
    blink = new Model();
  // Shape the muzzle, brow, cheek and nasal bridge in one surface.
  const rings: Section[] = [
    [-0.057, 0.006, 0.015, 0.03],
    [-0.048, 0.036, 0.042, 0.019],
    [-0.035, 0.055, 0.058, 0.009],
    [-0.023, 0.064, 0.062, 0.004],
    [-0.009, 0.067, 0.062, 0],
    [0.009, 0.065, 0.06, 0],
    [0.023, 0.062, 0.057, 0],
    [0.036, 0.056, 0.051, 0],
    [0.047, 0.046, 0.042, 0],
    [0.053, 0.028, 0.03, 0],
    [0.057, 0.001, 0.001, 0],
  ];
  const verts: number[] = [],
    st: number[] = [],
    tri: number[] = [];
  const fur: number[] = [],
    count = 66;
  const bell = (u: number) => Math.exp(-u * u);
  const warm = new T.Color(0xe28a37),
    light = new T.Color(cream),
    brown = new T.Color(stripe);
  for (let j = 0; j <= 50; j++) {
    const a = rings[Math.floor(j / 5)] as Section,
      b = rings[Math.floor(j / 5) + 1] ?? a;
    const v = (j % 5) / 5;
    const y = mix(a[0], b[0], v);
    for (let i = 0; i < count; i++) {
      const u = (i * tau) / count;
      const x = mix(a[1], b[1], v) * sin(u),
        dx = Math.abs(x);
      const eye = bell((dx - 0.027) / 0.015);
      const muzzle = bell((y + 0.032) / 0.019) * bell((dx - 0.012) / 0.025);
      const brow = bell((y - 0.02) / 0.008) * eye;
      const snout = bell(x / 0.012) * bell((y + 0.015) / 0.025);
      const socket = bell((y - 0.005) / 0.01) * eye;
      const front = cos(u) > 0;
      const z =
        mix(a[3], b[3], v) +
        mix(a[2], b[2], v) * cos(u) +
        (front ? 0.011 * snout + 0.013 * muzzle + 0.006 * brow - 0.006 * socket : 0);
      const cheeks =
        (0.7 * bell((y + 0.006 + z * 0.23) / 0.0035) + 0.8 * bell((y + 0.021 + z * 0.18) / 0.0035)) *
        ease(dx, 0.035, 0.056);
      const forehead =
        bell((dx - 0.007 - 0.38 * y + 0.007 * cos(190 * y)) / 0.003) * ease(y, 0.01, 0.029) +
        0.6 * bell((dx - 0.003 - 0.11 * y) / 0.002) * ease(y, 0.02, 0.046);
      const c = warm
        .clone()
        .lerp(
          light,
          front ? clamp(muzzle * 1.56 + brow * 0.58 + 0.4 * bell((y + 0.013) / 0.005) * eye, 0, 1) : 0,
        )
        .lerp(brown, clamp(cheeks + forehead, 0, 1));
      c.multiplyScalar(0.93 + 0.075 * cos(1488 * x + sin(y * 378)));
      verts.push(x, y, z);
      fur.push(...c.toArray());
      st.push(i / count, j / 50);
      const l = j * count + i,
        r = j * count + ((i + 1) % count);
      if (j) tri.push(l - count, r - count, r, l - count, r, l);
    }
  }
  const headMesh = new T.BufferGeometry();
  headMesh.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  headMesh.setAttribute("color", new T.Float32BufferAttribute(fur, 3));
  headMesh.setAttribute("uv", new T.Float32BufferAttribute(st, 2));
  headMesh.setIndex(tri);
  headMesh.computeVertexNormals();
  const face = new T.Mesh(headMesh, s.cloth);
  face.castShadow = face.receiveShadow = true;
  parent.add(face);
  h.ball([0, -0.023, 0.082], [0.008, 0.0045, 0.004], 0x9a574b);
  h.rod([0, -0.024, 0.083], [0, -0.036, 0.081], 0.00087, 0x36251b);
  for (const d of [-1, 1]) {
    h.curve(
      [
        [0, -0.035, 0.075],
        [0.01 * d, -0.039, 0.074],
        [0.024 * d, -0.036, 0.071],
      ],
      0.0012,
      0x4c3023,
    );
    for (let j = 0; j < 6; j++) {
      const y = -0.028 - j * 0.0015;
      h.ball([d * (0.021 + 0.002 * (j % 2)), y, 0.074], [0.001, 0.001, 0.001], 0x834f29, 6);
      h.curve(
        [
          [d * 0.025, y, 0.071],
          [d * 0.059, y + 0.002 * (3 - j), 0.078],
          [d * (0.105 + 0.005 * cos(j)), y + 0.007 * (2 - j), 0.068],
        ],
        0.00036,
        0xfff3de,
        6,
        3,
      );
    }
    blink.ball([d * 0.028, 0, 0.051], [0.014, 0.011, 0.01], 0x452617, 16);
    blink.ball([d * 0.028, 0, 0.053], [0.012, 0.009, 0.01], 0x9c9d47, 16);
    blink.ball([d * 0.027, 0, 0.059], [0.007, 0.008, 0.005], 0x191312, 12);
    blink.ball([d * 0.027 - 0.002, 0.003, 0.064], [0.0019, 0.0017, 0.001], 0xfff6e1, 7);
  }
  h.mesh(s.cloth, face);
  const eyes = blink.mesh(s.lacquer, face, [0, 0.005, -0.0036]);
  const ears = [-1, 1].map((d) => {
    const m = new Model();
    m.skin(
      [
        [-0.014, 0.028, 0.016],
        [0.005, 0.026, 0.016],
        [0.022, 0.02, 0.012, d * 0.004],
        [0.043, 0.011, 0.007, d * 0.012],
        [0.058, 0.004, 0.003, d * 0.016],
        [0.059, 0.0001, 0.0001, d * 0.016],
      ],
      ginger,
      0.009,
      14,
    );
    m.skin(
      [
        [0, 0.014, 0.002, 0, 0.014],
        [0.015, 0.013, 0.002, d * 0.004, 0.014],
        [0.045, 0.003, 0.001, d * 0.013, 0.007],
      ],
      0xc88168,
      0.01,
      10,
    );
    for (const side of [-1, 1])
      m.rod([side * 0.024, 0, 0.009], [d * 0.016, 0.056, 0.003], 0.002, gold, 0.0005);
    return m.mesh(s.cloth, face, [0.039 * d, 0.032, -0.007]);
  });
  return { face, eyes, ears };
}

function tail(parent: T.Group, s: Surfaces) {
  const parts: T.Mesh[] = [];
  for (let i = 0; i < 13; i++) {
    const m = new Model();
    const taper = 0.019 - (0.007 * i) / 13;
    m.rod([0, 0, 0], [0, 0.026, 0], taper, i > 10 ? cream : i % 2 ? stripe : ginger, taper - 0.00035, 10);
    m.ball([0, 0.026, 0], [taper, 0.006, taper], i >= 10 ? cream : ginger, 8);
    const bone = m.mesh(s.cloth, parts[i - 1] ?? parent, [0, 0.025, 0]);
    parts.push(bone);
  }
  return parts;
}

function limb(parent: T.Group, s: Surfaces, front: boolean, d: number) {
  function bone(thick: number, thin: number, band: boolean) {
    const m = new Model();
    m.skin(
      [
        [-0.16, 0.002, 0.002],
        [-0.08, 0.83 * thick, 0.9 * thick],
        [0.03, thick, 1.08 * thick],
        [0.3, thick, thick],
        [0.8, thin * 1.1, thin * 1.15],
        [1, thin, thin],
        [1.12, 0.003, 0.002],
      ],
      ginger,
      0.022,
      12,
    );
    if (band)
      m.rod(
        [0, 0.51, 0],
        [0, 0.637, 0],
        mix(thick, thin, 0.3) * 1.04,
        0xc16b2f,
        mix(thick, thin, 0.5) * 1.08,
        10,
      );
    return m.mesh(s.cloth, parent);
  }
  const upper = bone(front ? 0.037 : 0.05, front ? 0.027 : 0.038, false);
  const lower = bone(front ? 0.027 : 0.034, 0.019, true);
  const heel = bone(0.018, 0.016, false);
  const m = new Model();
  m.ball([0, 0.019, 0], [0.019, 0.02, 0.02], cream);
  for (let i = -1; i <= 1; i++)
    m.ball([0.012 * i, 0.012, 0.014 + 0.004 * (1 - Math.abs(i))], [0.011, 0.012, 0.014], cream);
  const paw = m.mesh(s.cloth, parent);
  const contactShade = s.contact(parent, [0, 0.005, 0], 0.115, 0.14);
  let down = false;
  return (
    phase: number,
    stride: number,
    power: number,
    sit: number,
    jump: number,
    shake: number,
    bodyY: number,
    t: number,
    shadeY: number,
  ) => {
    const duty = 0.559;
    // Offset hind contacts by precisely the fore to hind separation.
    // Stance cancels root translation while the planted paw bears weight.
    const v = (((phase + (d > 0 ? 0.5 : 0) + (front ? 0 : 1 - 0.24 / stride)) % 1) + 1) % 1;
    const swing = clamp((v - duty) / (1 - duty), 0, 1);
    const advance = (duty * 0.5 - v + ease(swing, 0, 1)) * stride * power;
    const lift = sin(swing * PI) * 0.063 * power;
    const ankle = paw.position
      .set(
        d * (front ? 0.039 : 0.045),
        lift + jump * 0.041 + shake * (0.069 + 0.011 * sin(t * 38)),
        (front ? 0.12 : -0.12) +
          advance +
          (front ? 0.056 : -0.065) * jump +
          shake * 0.048 +
          (front ? -0.021 : 0.099) * sit,
      )
      .clone();
    contactShade.position.set(ankle.x, Math.min(shadeY, 0.015), ankle.z + 0.009);
    contactShade.visible = ankle.y < 0.02 && jump < 0.01;
    paw.rotation.x = shake * 0.73 * sin(t * 37);
    const wrist = ankle.clone().add(new V(0, 0.028, -0.001));
    const foot = ankle
      .clone()
      .add(new V(0.002 * d, front ? 0.056 : 0.074, front ? -0.006 : -0.044 - 0.035 * sit));
    const hip = new V(
      0.042 * d,
      0.215 + bodyY - (front ? 0.026 : 0.145) * sit + (front ? 0.009 : 0),
      front ? 0.127 : -0.125 + 0.026 * sit,
    );
    const knee = hip.clone().lerp(foot, 0.55);
    knee.z += (front ? -0.04 : 0.054) + 0.017 * advance;
    knee.x += d * (0.007 + 0.015 * sit);
    segment(upper, hip, knee);
    segment(lower, knee, foot);
    segment(heel, foot, wrist);
    const contact = jump === 0 && lift < 0.001 && shake === 0;
    const hit = contact && !down;
    down = contact;
    if (hit) return new V(0, 0, 0.009).applyQuaternion(paw.quaternion).add(paw.position);
  };
}

export function tabby(s: Surfaces, parent: T.Scene) {
  const root = new T.Group();
  const spine = coat(root, s);
  const { face, eyes, ears } = head(root, s);
  const plume = tail(root, s);
  const paws = [true, false].flatMap((front) => [-1, 1].map((d) => limb(root, s, front, d)));
  const shade = s.contact(root, [0, 0.012, 0], 0.45, 0.78);
  const porch = new V(22.05, 0.252, -97.13),
    snow = new V(20.66, 0.012, -92.24);
  const span = porch.distanceTo(snow);
  const toward = Math.atan2(snow.x - porch.x, snow.z - porch.z);
  let elapsed = 0,
    affection = 0;
  root.position.copy(porch);
  parent.add(root);
  return {
    root,
    reset() {
      elapsed = 0;
      affection = 0;
      root.position.copy(porch);
    },
    pet() {
      affection = 1.72;
    },
    update(t: number, dt: number, x: number, z: number, stamp: Track) {
      root.visible = z < -78;
      if (!root.visible) return;
      if (elapsed || z < -88.35) elapsed += dt;
      affection = Math.max(0, affection - dt);
      const a = elapsed;
      const nuzzle = sin((PI * affection) / 1.72);
      const going = a < 10;
      const dash = going ? 0 : 1;
      const flight = going ? clamp((a - 1.2) / 0.414, 0, 1) : clamp((a - 13.42) / 0.414, 0, 1);
      const jump = flight * (1 - flight) * 4;
      const pace = going ? clamp((a - 1.614) / 4.44, 0, 1) : clamp((a - 10.56) / 2.86, 0, 1);
      const distance = pace * (span - 0.728);
      const motion = ease(pace, 0, 0.05) - ease(pace, 0.92, 1);
      const sit = 0.87 * ease(a, 6.95, 7.58) * (1 - ease(a, 9.64, 10.28)) + ease(a, 14.47, 15.18);
      const shake = ease(a, 6.07, 6.2) - ease(a, 6.8, 7.02);
      const stride = 0.393 + 0.097 * dash;
      const phase = distance / stride;
      const bounce = sin(phase * 2 * tau) * 0.009 * motion;
      root.position.lerpVectors(
        porch,
        snow,
        going ? (distance + 0.728 * flight) / span : 1 - (distance + 0.728 * flight) / span,
      );
      root.position.y = going ? mix(porch.y, snow.y, flight) : mix(snow.y, porch.y, flight);
      root.position.y += 0.207 * jump;
      const yaw = toward - PI * ease(a, 9.8, 10.62) + PI * ease(a, 13.94, 14.83);
      root.rotation.y = yaw;
      const ground = root.position.z < -96.8 ? porch.y : snow.y;
      shade.position.y = ground - root.position.y + (ground > 0.02 ? 0.004 : 0.02);
      shade.visible = jump < 0.1;
      const anticipation =
        -0.03 * (ease(a, 1, 1.18) - ease(a, 1.18, 1.3)) -
        0.03 * (ease(a, 1.59, 1.69) - ease(a, 1.69, 1.85));
      const bodyY = bounce + anticipation;
      for (const [i, b] of spine.entries()) {
        b.position.y =
          0.2 +
          bodyY -
          (0.145 - 0.04 * i) * sit +
          0.003 * sin(3.54 * t + i) +
          0.009 * motion * sin(tau * phase + i);
        b.position.x = 0.007 * motion * cos(phase * tau + i);
        b.rotation.x = -0.4 * sit + jump * (going ? 0.26 : -0.34);
        b.rotation.z = 0.071 * motion * sin(phase * tau + i);
      }
      face.position.set(
        0.006 * motion * sin(phase * tau),
        0.274 + bodyY - 0.014 * sit + 0.012 * nuzzle,
        0.208 - 0.025 * sit,
      );
      const aim = Math.atan2(x - root.position.x, z - root.position.z) - yaw;
      face.rotation.y =
        clamp(Math.atan2(sin(aim), cos(aim)), -0.76, 0.76) * (1 - 0.84 * motion) + 0.083 * sin(t * 2.46);
      face.rotation.x = 0.07 - 0.384 * (1 - motion) - 0.156 * nuzzle + 0.027 * sin(t * 5.8) + 0.28 * jump;
      face.rotation.z = 0.055 * sin(t * 2.51) + 0.25 * nuzzle;
      eyes.scale.y = clamp(1 - Math.pow(Math.max(0, cos(2.31 * t)), 150) - nuzzle, 0.052, 1);
      for (const [i, ear] of ears.entries()) {
        ear.rotation.y =
          (2 * i - 1) *
          (0.31 + 0.42 * Math.pow(Math.max(0, cos(3.22 * t + i)), 15) + 0.083 * sin(2.44 * t));
        ear.rotation.x = 0.16 * nuzzle - 0.072 * sin(4 * t + i);
      }
      plume[0]?.position.set(0, 0.234 + bodyY - 0.148 * sit, -0.168);
      for (const [i, b] of plume.entries()) {
        b.rotation.x =
          i === 0
            ? -0.82 - 0.68 * sit - 0.79 * jump + 0.24 * nuzzle
            : 0.095 - 0.015 * sit - 0.27 * ease(i, 7, 12);
        b.rotation.z = i === 0 ? 0.27 * sin(2.07 * t) : 0.043 * sin(3.17 * t - 0.27 * i) + 0.124 * sit;
      }
      paws.forEach((paw, i) => {
        const touch = paw(
          phase,
          motion > 0 ? stride : 0.393,
          motion,
          sit,
          jump,
          i === 0 ? shake : 0,
          bodyY,
          t,
          shade.position.y,
        );
        if (!touch || ground > 0.02 || jump > 0) return;
        touch.applyQuaternion(root.quaternion).add(root.position);
        stamp("paw", touch.x, touch.z, yaw);
      });
    },
  };
}

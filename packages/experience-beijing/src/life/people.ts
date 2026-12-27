import * as T from "three";
import { Model, type Surfaces } from "./model.ts";
import { portrait, skin } from "./portrait.ts";
import { grip, tread } from "./bike.ts";
import type { Point } from "../world.ts";

const { sin, cos } = Math;
const { smoothstep: ease, lerp: mix, clamp } = T.MathUtils;
const V = T.Vector3;
const up = new V(0, 1, 0);

export function segment(mesh: T.Mesh, a: T.Vector3, b: T.Vector3) {
  const axis = b.clone().sub(a);
  mesh.position.copy(a);
  mesh.scale.y = axis.length();
  mesh.quaternion.setFromUnitVectors(up, axis.normalize());
}

// Use the same endpoint for garment seams and wrist, or for trousers and shoe.
function bend(a: T.Vector3, b: T.Vector3, pole: T.Vector3, u: number, v: number) {
  const dir = b.clone().sub(a),
    length = dir.length();
  dir.normalize();
  const d = clamp((u * u - v * v + length * length) / (2 * length), 0, u);
  return a
    .clone()
    .addScaledVector(dir, d)
    .addScaledVector(
      pole.addScaledVector(dir, -dir.dot(pole)).normalize(),
      Math.sqrt(Math.max(0, u * u - d * d)),
    );
}

function garment(root: T.Group, s: Surfaces, paint: number, top: number, bottom: number, cuff: boolean) {
  const m = new Model();
  const taper = (h: number) => mix(top, bottom, h);
  const rows: [number, number, number][] = [];
  for (const [h, f] of [
    [-0.13, 0.1],
    [-0.09, 0.7],
    [0.04, 1],
    [0.27, 1.03],
    [0.42, 0.98],
    [0.49, 1.05],
    [0.69, 0.97],
    [0.82, 1.04],
    [0.88, 0.98],
    [0.97, 1.04],
    [1, cuff ? 0.82 : 0.99],
    [1.1, cuff ? 0.26 : 0.7],
    [1.13, 0],
  ] as const) {
    const r = f * taper(h);
    rows.push([h, r, r * 1.03]);
  }
  m.skin(rows, paint, 0.034, 14);
  if (cuff) m.rod([0, 0.934, 0], [0, 0.99, 0], bottom * 1.035, paint);
  return m.mesh(s.cloth, root);
}

function person(s: Surfaces, role: "grandma" | "vendor" | "rider") {
  const indoors = role === "grandma",
    riding = role === "rider";
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const { head, mouth } = portrait(s.face, indoors ? 2 : riding ? 1 : 3, indoors);
  body.add(head);
  if (indoors) head.scale.setScalar(1.065);
  head.position.set(0, 0.665, 0.026);
  const coat = indoors ? 0x85514d : riding ? 0x303844 : 0x53523f;
  const pants = indoors ? 0x39312f : riding ? 0x25262b : 0x383637;
  const lining = indoors ? 0x472b27 : 0x232325,
    buttons = indoors ? 0xb3856a : 0x675646;
  const jacket = new Model();
  jacket.skin(
    [
      [-0.139, 0.01, 0.01],
      [-0.135, 0.204, 0.156],
      [-0.118, 0.206, 0.157],
      [-0.108, 0.196, 0.15],
      [-0.051, 0.202, 0.153],
      [0.085, 0.188, 0.155],
      [0.158, 0.169, 0.149],
      [0.194, 0.175, 0.143],
      [0.219, 0.169, 0.147],
      [0.279, 0.185, 0.151],
      [0.368, 0.19, 0.156],
      [0.429, 0.196, 0.14],
      [0.473, 0.222, 0.132],
      [0.504, 0.202, 0.119],
      [0.527, 0.14, 0.105],
      [0.543, 0.069, 0.064],
    ],
    coat,
    0.018,
    30,
  );
  jacket.rod([0, 0.464, 0], [0, 0.628, 0.014], 0.058, skin, 0.054);
  jacket.rod([0, 0.507, 0], [0, 0.564, 0], 0.095, lining, 0.088);
  for (let i = 0; i < 6; i++)
    jacket.rod([0.018, i * 0.091 - 0.047, 0.144], [0.018, i * 0.091 - 0.047, 0.162], 0.011, buttons);
  jacket.curve(
    [
      [0.043, -0.117, 0.156],
      [0.035, 0.23, 0.145],
      [0.03, 0.377, 0.158],
      [0.04, 0.463, 0.127],
      [0.031, 0.529, 0.089],
    ],
    0.004,
    lining,
  );
  for (const d of [-1, 1]) {
    jacket.curve(
      [
        [d * 0.111, 0.023, 0.128],
        [d * 0.14, 0.068, 0.095],
        [d * 0.172, 0.132, 0.046],
      ],
      0.009,
      lining,
    );
    jacket.curve(
      [
        [d * 0.113, 0.496, 0.065],
        [d * 0.094, 0.471, 0.122],
        [d * 0.042, 0.394, 0.147],
      ],
      0.025,
      coat,
    );
  }
  if (!indoors) {
    const scarf = riding ? 0x735244 : 0x664537;
    jacket.skin(
      [
        [0.445, 0.115, 0.099],
        [0.474, 0.141, 0.138],
        [0.501, 0.154, 0.136],
        [0.537, 0.146, 0.134],
        [0.555, 0.151, 0.133],
        [0.587, 0.134, 0.128],
        [0.591, 0.096, 0.105],
      ],
      scarf,
      0.051,
    );
    jacket.curve(
      [
        [0.09, 0.54, 0.1],
        [0.052, 0.488, 0.126],
        [-0.06, 0.455, 0.133],
        [-0.097, 0.303, 0.144],
      ],
      0.037,
      scarf,
    );
    const hat = new Model(),
      cloth = riding ? 0x383634 : 0x483b34;
    hat.skin(
      [
        [0.032, 0.104, 0.135],
        [0.055, 0.11, 0.143],
        [0.105, 0.11, 0.134],
        [0.142, 0.083, 0.105],
        [0.16, 0.06, 0.08],
        [0.161, 0.01, 0.01],
      ],
      cloth,
      0.016,
    );
    if (riding) {
      hat.skin(
        [
          [0.036, 0.105, 0.138],
          [0.044, 0.113, 0.142],
          [0.086, 0.112, 0.144],
          [0.089, 0.103, 0.132],
        ],
        0x4d4641,
        0.011,
      );
      for (const d of [-1, 1]) {
        hat.ball([d * 0.098, 0.007, -0.013], [0.026, 0.078, 0.085], cloth);
        hat.ball([d * 0.106, 0.005, -0.007], [0.02, 0.063, 0.066], 0x56483c);
      }
    } else {
      hat.ball([0, 0.035, 0.106], [0.098, 0.012, 0.064], cloth, 20);
      hat.skin(
        [
          [0.025, 0.103, 0.124],
          [0.033, 0.109, 0.133],
          [0.056, 0.111, 0.133],
          [0.069, 0.109, 0.126],
        ],
        0x302c29,
      );
    }
    hat.mesh(s.cloth, head);
  } else {
    // Work apron over an older quilted jacket.
    const apron = 0x687577;
    jacket.skin(
      [
        [-0.319, 0.25, 0.22, 0, 0.029],
        [-0.308, 0.25, 0.221, 0, 0.029],
        [-0.182, 0.24, 0.203, 0, 0.023],
        [-0.09, 0.231, 0.191, 0, 0.02],
        [0.051, 0.216, 0.17],
        [0.155, 0.188, 0.16],
      ],
      apron,
      0.017,
    );
    jacket.box([0, 0.287, 0.161], [0.226, 0.278, 0.014], apron);
    for (const d of [-1, 1]) {
      jacket.curve(
        [
          [d * 0.089, 0.421, 0.164],
          [d * 0.108, 0.506, 0.102],
          [d * 0.114, 0.537, 0.015],
          [d * 0.102, 0.491, -0.107],
        ],
        0.013,
        apron,
      );
    }
    jacket.rod([0, 0.138, 0], [0, 0.162, 0], 0.19, 0x535e61);
    jacket.box([0.006, 0.088, 0.17], [0.182, 0.124, 0.009], 0x66787c);
    jacket.box([0.006, 0.15, 0.175], [0.186, 0.008, 0.008], 0xa1a9a2);
  }
  jacket.mesh(s.cloth, body);

  const limbs = [-1, 1].map((side) => {
    const u = garment(root, s, coat, 0.087, 0.073, false),
      l = garment(root, s, coat, 0.074, 0.061, true);
    const thigh = garment(root, s, pants, 0.096, 0.08, false),
      shin = garment(root, s, pants, 0.083, 0.068, true);
    const hand = new Model(),
      hue = indoors ? skin : 0x392f2b;
    hand.ball([0, 0, 0], [0.044, 0.038, 0.061], hue);
    hand.ball([-side * 0.035, 0.003, 0.028], [0.018, 0.021, 0.038], hue);
    for (let i = 0; i < 4; i++)
      hand.ball([0.019 * (i - 1.5), -0.013, 0.043], [0.012, 0.018, 0.04 - 0.003 * i], hue, 8);
    const shoe = new Model();
    shoe.ball([0, -0.021, 0.043], [0.061, 0.048, 0.127], 0x302a28);
    shoe.ball([0, 0.008, -0.011], [0.059, 0.062, 0.077], 0x382e2b);
    shoe.ball([0, -0.061, 0.04], [0.065, 0.016, 0.132], 0x1e1d1c);
    shoe.curve(
      [
        [-0.042, -0.016, 0.065],
        [0, 0.012, 0.074],
        [0.042, -0.016, 0.065],
      ],
      0.006,
      0x4e4138,
    );
    const palm = hand.mesh(s.cloth, root),
      foot = shoe.mesh(s.cloth, root);
    const shadowHeight = indoors ? 0.006 : 0.026;
    const shadow = riding ? null : s.contact(root, [0, shadowHeight, 0], 0.34, 0.53);
    return (handAt: Point, footAt: Point, turn: number) => {
      const wrist = palm.position.set(...handAt);
      const shoulder = new V(0.197 * side, 0.463, 0).applyQuaternion(body.quaternion).add(body.position);
      const elbow = bend(shoulder, wrist, new V(side * 0.58, -0.85, -1), 0.3, 0.323);
      segment(u, shoulder, elbow);
      segment(l, elbow, wrist);
      palm.quaternion.copy(l.quaternion);
      palm.rotateX(-Math.PI / 2);
      const ankle = foot.position.set(...footAt);
      foot.rotation.y = turn;
      shadow?.position.set(footAt[0], shadowHeight, footAt[2] + 0.04);
      const hip = body.position.clone().add(new V(side * 0.101, 0, 0));
      const knee = bend(hip, ankle, new V(0.1 * side, 0.07, 1), 0.415, 0.427);
      segment(thigh, hip, knee);
      segment(shin, knee, ankle);
    };
  });
  if (!riding) s.contact(root, [0, indoors ? 0.006 : 0.025, 0], 1.04, 0.85);
  return { root, body, head, mouth, limbs };
}

export function rider(s: Surfaces, parent: T.Group) {
  const p = person(s, "rider");
  parent.add(p.root);
  return (turn: number, t: number, ring: boolean) => {
    p.body.position.set(0.015 * cos(turn), 1.039 + 0.009 * cos(turn * 2), -0.236);
    p.body.rotation.set(0.278 + 0.018 * sin(turn), 0.032 * sin(turn), 0.024 * cos(turn));
    p.head.rotation.set(-0.223 + 0.035 * cos(turn * 2), 0.05 * sin(t) + 0.14 * Number(ring), -0.037);
    p.limbs.forEach((pose, index) => {
      const d = 1 - index * 2;
      const [gx, gy, gz] = grip(d),
        [tx, ty, tz] = tread(d, turn);
      pose([-gz, gy, gx], [-tz, ty + 0.089, tx - 0.063], -0.02 * d);
    });
  };
}

export function vendor(s: Surfaces, parent: T.Group) {
  const p = person(s, "vendor");
  p.root.position.set(-1.65, 0.01, -63.55);
  parent.add(p.root);
  return (t: number) => {
    const a = t % 9;
    const reach = ease(a, 0, 1) - ease(a, 4.6, 5.65);
    const lift = ease(a, 1, 1.8) - ease(a, 3.8, 4.6);
    p.body.position.set(0.037 * reach, 0.897 - 0.049 * reach + 0.005 * sin(3 * t), 0.02 + 0.024 * reach);
    p.body.rotation.set(0.064 + 0.208 * reach, -0.128 * reach, 0.018 * sin(t));
    p.head.rotation.set(
      -0.067 + 0.169 * reach + 0.054 * sin(t * 1.5),
      0.31 + 0.27 * sin(t * 1.43),
      0.031 * cos(t),
    );
    p.limbs[0]?.([-0.208, 0.992, 0.188 + 0.078 * lift], [-0.126, 0.074, 0.045], -0.17);
    p.limbs[1]?.(
      [0.194 - 0.064 * reach, 0.952 + 0.088 * reach + 0.24 * lift, 0.147 + 0.403 * reach],
      [0.13, 0.074, -0.041],
      0.15,
    );
  };
}

// Coordinates are measured in the room, with the threshold at Z = -98.
export function family(s: Surfaces, parent: T.Group) {
  const p = person(s, "grandma");
  parent.add(p.root);
  p.root.scale.setScalar(0.94);
  p.root.position.set(22, 0.25, -98.75);
  return (t: number, g: number, x: number, z: number) => {
    const approach = ease(-z, 92.05, 94.55) * Number(z > -98);
    const out = g < 0 ? 0.7 * approach : 0.7 + 0.3 * ease(g, 0, 0.87) - ease(g, 4.97, 7.24);
    const back = ease(g, 7.15, 11.46);
    const moving = Math.max(Math.sin(Math.PI * out), Math.sin(Math.PI * back));
    const walk = out * 12.52 - back * 20.42;
    const raise = ease(g, 0.22, 0.69) - ease(g, 4.74, 5.38);
    const lift = ease(g, 0.62, 1.59) - ease(g, 4.76, 5.27);
    const faceDoor = ease(out, 0.56, 0.96);
    const speaking = ease(g, 1.56, 1.72) - ease(g, 4.66, 4.79);
    p.root.position.set(22 - 1.91 * out + 0.75 * back, 0.25, -98.75 + 0.512 * out - 3.15 * back);
    p.root.rotation.y = mix(
      g > 4.8 ? 1.83 + 1.07 * ease(g, 6.75, 7.61) + 1.33 * ease(g, 11.29, 12.17) : -1.35,
      -0.087,
      faceDoor,
    );
    p.body.position.set(
      0.019 * sin(walk) * moving,
      0.899 + 0.017 * moving * cos(walk * 2) + 0.004 * sin(t * 4),
      0.024 * raise,
    );
    p.body.rotation.set(
      0.06 + 0.064 * raise,
      0.034 * sin(walk) * moving,
      0.023 * sin(t * 2) + 0.031 * raise,
    );
    p.head.rotation.set(
      -0.092 + 0.072 * sin(4 * g) * speaking,
      mix(0.22 * sin(t), clamp(Math.atan2(x - 20, z + 98), -0.57, 0.57), faceDoor),
      -0.066 * raise,
    );
    p.mouth.scale.y = 0.26 + speaking * (0.58 + 0.59 * sin(20 * g + 0.78 * sin(12 * g)));
    p.limbs.forEach((pose, index) => {
      const d = index * 2 - 1;
      const swing = -d * sin(walk) * moving * (g > 4.85 ? -1 : 1);
      const hand = d < 0 ? raise : 0;
      pose(
        [
          d * 0.24 + hand * (0.41 - 0.81 * lift),
          0.968 + 0.21 * hand + 0.448 * lift * hand + 0.038 * swing,
          0.113 + 0.288 * hand - 0.108 * swing,
        ],
        [d * 0.107, 0.076 + 0.067 * Math.max(0, d * cos(walk)) * moving, 0.16 * swing],
        d * 0.058,
      );
    });
  };
}

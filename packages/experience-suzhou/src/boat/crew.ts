import * as T from "three";
import type { Point } from "../world";
import { pivot } from "./hull.ts";
import { Parts } from "./timber.ts";

const boot = 0x211f1d,
  trousers = 0x242a32,
  jacket = 0x344756,
  skin = 0x9d6242;
const tau = 2 * Math.PI;
const up = new T.Vector3(0, 1, 0);

// The garment profiles include slack at each articulated joint. Corrugations
// across adjoining rings keep the sleeves and jacket from reading as cylinders.
function garment(parts: Parts, profile: Point[], color: number) {
  parts.patch(18, profile.length - 1, color, (u, v) => {
    const [y, w, d] = profile[Math.round(v * (profile.length - 1))] as Point;
    const a = tau * u;
    const r = 1 + 0.039 * Math.sin(a * 7 + v * 1.5) + 0.016 * Math.cos(a * 5 - v * 14);
    return [r * w * Math.cos(a), y, r * d * Math.sin(a)];
  });
}

function operator() {
  const p = new Parts();
  garment(
    p,
    [
      [-0.083, 0.136, 0.192],
      [-0.05, 0.149, 0.206],
      [0.022, 0.164, 0.196],
      [0.063, 0.147, 0.189],
      [0.11, 0.156, 0.192],
      [0.173, 0.13, 0.171],
      [0.25, 0.147, 0.187],
      [0.327, 0.156, 0.211],
      [0.398, 0.167, 0.223],
      [0.471, 0.144, 0.205],
      [0.5, 0.129, 0.184],
      [0.537, 0.072, 0.09],
    ],
    jacket,
  );
  // Sewn yoke, folded hood, chest placket and enameled snaps.
  p.cord(
    [
      [0.134, 0.064, 0.007],
      [0.154, 0.117, 0.007],
      [0.138, 0.168, 0.007],
      [0.173, 0.39, 0.007],
      [0.113, 0.51, 0.007],
    ],
    0.011,
    0x222e3a,
  );
  for (let i = 0; i < 4; i++) {
    const y = 0.162 + i * 0.078;
    p.oval([0.148 + i * 0.011, y, 0.007], [0.008, 0.009, 0.009], 0x73674e);
  }
  p.patch(20, 7, 0x293b47, (u, v) => {
    const a = (u - 0.5) * 2.81;
    const f = 0.052 * Math.cos(a * 1.5) * Math.sin(Math.PI * v);
    return [
      -Math.cos(a) * (0.16 + f),
      0.49 - 0.221 * v + 0.038 * Math.cos(a * 3) * v,
      Math.sin(a) * (0.186 - 0.049 * v),
    ];
  });
  p.cord(
    [
      [-0.031, 0.444, -0.19],
      [-0.162, 0.363, -0.121],
      [-0.173, 0.353, 0],
      [-0.162, 0.363, 0.121],
      [-0.031, 0.444, 0.19],
    ],
    0.005,
    0x536271,
  );
  p.oval([0, -0.012, 0], [0.137, 0.128, 0.178], trousers);
  p.post([0, 0.439, 0], [0.047, 0.65, 0], 0.064, skin);
  p.oval([-0.046, 0.494, 0], [0.119, 0.073, 0.152], 0x263140);
  p.oval([0.052, 0.659, 0], [0.093, 0.122, 0.087], skin);
  p.oval([0.132, 0.638, 0], [0.026, 0.039, 0.024], skin);
  p.oval([0.028, 0.695, 0], [0.095, 0.117, 0.094], boot);
  for (const side of [-1, 1]) {
    p.oval([0.034, 0.649, 0.087 * side], [0.019, 0.035, 0.012], skin);
    p.oval([0.132, 0.657, 0.031 * side], [0.008, 0.004, 0.014], boot);
    p.cord(
      [
        [0.019, 0.721, 0.132 * side],
        [0.065, 0.591, 0.069 * side],
        [0.111, 0.556, 0.003 * side],
      ],
      0.005,
      boot,
    );
  }
  // Woven straw hat with a stitched edge, annular bands and radial splints.
  p.post([0.055, 0.716, 0], [0.055, 0.858, 0], 0.289, 0xa68147, 0.037);
  p.post([0.055, 0.706, 0], [0.055, 0.718, 0], 0.292, 0x655033);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28;
    p.post(
      [0.055 + 0.286 * Math.cos(a), 0.719, 0.286 * Math.sin(a)],
      [0.055 + 0.032 * Math.cos(a), 0.863, 0.032 * Math.sin(a)],
      0.0038,
      0x785534,
    );
  }
  for (let i = 1; i < 7; i++) {
    const r = 0.289 - i * 0.036;
    p.cord(
      Array.from({ length: 19 }, (_, j) => {
        const a = (j * tau) / 19;
        return [0.055 + Math.cos(a) * r, 0.719 + i * 0.0203, Math.sin(a) * r];
      }),
      0.003,
      0x937149,
      true,
    );
  }
  p.post([0.055, 0.857, 0], [0.055, 0.872, 0], 0.041, 0x4e3928, 0.026);
  return p;
}

// Both grips are modeled on the shaft. The wrists target those exact points,
// independently of the weight transfer below the shoulders.
function oar() {
  const p = new Parts();
  p.post([0, -2.2, 0], [0, 1.259, 0], 0.042, 0xa86f3e, 0.025);
  p.block([0, -2.15, 0], [0.151, 1.04, 0.038], 0x83532e);
  p.block([0, -2.539, 0], [0.157, 0.26, 0.042], 0x462d1c);
  p.post([0, -0.13, 0], [0, 0.13, 0], 0.044, 0x35251c);
  for (const y of [0.777, 1.102]) {
    p.oval([-0.017, y, 0], [0.049, 0.062, 0.048], skin);
    p.oval([0, y + 0.03, 0.038], [0.044, 0.016, 0.018], skin);
    for (let i = 0; i < 4; i++) p.oval([0.024, y - 0.037 + i * 0.021, -0.008], [0.017, 0.011, 0.032], skin);
  }
  return p;
}

function sleeve(lower: boolean, leg: boolean, c: T.Material) {
  const p = new Parts();
  const d = leg ? (lower ? 0.087 : 0.099) : 0.079;
  garment(
    p,
    [
      [-0.14, 0.015, 0.015],
      [-0.075, d * 0.75, d * 0.7],
      [0.02, d, d],
      [0.17, d * 1.07, d],
      [0.39, d, d * 0.99],
      [0.435, d * 0.95, d * 0.906],
      [0.47, d * 1.084, d * 1.023],
      [0.505, d * 0.932, d * 0.812],
      [0.57, d * 1.093, d * 1.04],
      [0.675, d * 0.89, d * 0.89],
      [0.71, d, d * 0.96],
      [0.81, d * 0.85, d * 0.87],
      [0.92, d * 0.95, d * 0.95],
      [1, d * 0.75, d * 0.8],
      [1.06, 0.022, 0.021],
    ],
    leg ? trousers : jacket,
  );
  if (lower) p.post([0, 0.91, 0], [0, 1.024, 0], 0.72 * d, leg ? boot : 0x222f3d);
  return p.mesh(c);
}

function chain(group: T.Group, material: T.Material, leg: boolean, side: number) {
  const upper = sleeve(false, leg, material),
    lower = sleeve(true, leg, material);
  group.add(upper, lower);
  const pole = new T.Vector3(leg ? 1 : -0.62, leg ? 0 : -0.47, side * (leg ? 0.053 : 0.61));
  const joint = new T.Vector3(),
    axis = new T.Vector3();
  const a = leg ? 0.44 : 0.331,
    b = leg ? 0.425 : 0.302;
  function align(mesh: T.Mesh, start: T.Vector3, end: T.Vector3) {
    mesh.position.copy(start);
    mesh.scale.y = axis.subVectors(end, start).length();
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
  }

  return (start: T.Vector3, end: T.Vector3) => {
    const d = axis.subVectors(end, start).length();
    axis.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const bend = Math.sqrt(Math.max(0.0001, a * a - along * along));
    joint
      .copy(pole)
      .addScaledVector(axis, -pole.dot(axis))
      .normalize()
      .multiplyScalar(bend)
      .addScaledVector(axis, along)
      .add(start);
    align(upper, start, joint);
    align(lower, joint, end);
  };
}

export function rig(group: T.Group, wood: T.MeshStandardMaterial) {
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    map: wood.map,
    side: T.DoubleSide,
    roughness: 0.62,
  });
  const torso = operator().mesh(cloth);
  const shaft = oar().mesh(wood);
  shaft.position.set(...pivot);
  group.add(torso, shaft);
  const sides = [-1, 1].map((side) => {
    const foot = new T.Vector3(-0.159 + side * 0.065, 0.441, -2.324 + side * 0.205);
    const shoe = new Parts();
    shoe.oval([foot.x + 0.053, 0.414, foot.z], [0.142, 0.061, 0.059], boot);
    shoe.oval([foot.x + 0.047, 0.359, foot.z], [0.143, 0.019, 0.061], 0x151717);
    shoe.post([foot.x, 0.393, foot.z], [foot.x, 0.558, foot.z], 0.056, boot, 0.077);
    group.add(shoe.mesh(cloth));
    return { side, foot, arm: chain(group, cloth, false, side), leg: chain(group, cloth, true, side) };
  });
  const from = new T.Vector3(),
    to = new T.Vector3(),
    axis = new T.Vector3(),
    blade = new T.Vector3();
  return (phase: number, effort: number) => {
    const push = effort * Math.sin(phase);
    const reach = effort * Math.sin(phase - 0.19);
    const plane = 0.521 + 0.026 * Math.sin(phase * 2 + 0.57) * effort;
    const azimuth = -0.162 + 0.247 * push;
    axis.set(Math.sin(azimuth) * Math.cos(plane), Math.sin(plane), Math.cos(azimuth) * Math.cos(plane));
    shaft.quaternion.setFromUnitVectors(up, axis);
    shaft.rotateY(Math.atan2(axis.x, axis.z) + 0.75 * Math.tanh(3 * Math.cos(phase)) * effort);
    torso.position.set(
      -0.142 + 0.098 * reach,
      1.218 - 0.027 * reach * reach - 0.047 * (1 - effort),
      -2.326 + 0.037 * push,
    );
    torso.rotation.set(
      0.056 * reach,
      -0.16 + 0.135 * push,
      -0.254 - 0.139 * reach - 0.103 * (1 - effort),
      "YZX",
    );
    for (const { side, foot, leg, arm } of sides) {
      from
        .set(0, -0.012, 0.103 * side)
        .applyQuaternion(torso.quaternion)
        .add(torso.position);
      leg(from, foot);
      from
        .set(0.026, 0.449, 0.189 * side)
        .applyQuaternion(torso.quaternion)
        .add(torso.position);
      to.set(-0.017, side < 0 ? 0.777 : 1.102, 0)
        .applyQuaternion(shaft.quaternion)
        .add(shaft.position);
      arm(from, to);
    }
    // Resolve the oar/water intersection from the final rocking hull transform.
    blade.copy(axis).applyQuaternion(group.quaternion);
    from.copy(shaft.position).applyQuaternion(group.quaternion).add(group.position);
    return blade.multiplyScalar(-from.y / blade.y).add(from);
  };
}

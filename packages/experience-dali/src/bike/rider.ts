import * as T from "three";
import { Model, type Finishes } from "./model.ts";
import { axle, throwLength } from "./frame.ts";
import { ease } from "../world.ts";

const flax = 0xe1d4b8,
  denim = 0x2d4356,
  skin = 0xb86d47,
  knuckle = 0xcc805d;
const up = new T.Vector3(0, 1, 0);

// A two-segment solution in the plane of the pole and joint targets.
// Each mesh is authored on +Y, so the hand and shoe can stay in their own
// contact frames even when the elbow or knee swings out to the side.
function joint(parent: T.Group, s: Finishes, leg: boolean, d: number) {
  const top = new Model(),
    base = new Model();
  const length = leg ? 0.436 : 0.326;
  const reach = leg ? 0.425 : 0.303;
  const waist = leg ? 0.088 : 0.067,
    wrist = leg ? 0.049 : 0.035,
    middle = leg ? 0.065 : 0.055;
  top.skin(
    [
      [-0.034, 0, 0],
      [-0.021, waist * 0.86, waist * 0.74],
      [0.028, waist, waist],
      [0.16, waist * 0.93, waist * 0.91],
      [length * 0.68, waist * 0.9, waist * 0.85],
      [length - 0.022, middle * 1.07, middle],
      [length, middle, middle],
      [length + 0.03, middle * 0.87, middle * 0.8],
      [length + 0.06, 0, 0],
    ],
    leg ? denim : flax,
    0.035,
    14,
  );
  base.skin(
    [
      [-0.038, 0, 0],
      [-0.022, middle * 0.97, middle * 0.91],
      [0, middle, middle],
      [0.043, middle * 1.1, middle],
      [0.072, middle * 0.96, middle * 0.97],
      [0.121, middle * 1.05, middle * 1.03],
      [reach * 0.63, wrist * 1.42, wrist * 1.46],
      [reach - 0.058, wrist * 1.3, wrist * 1.39],
      [reach - 0.051, wrist * 1.41, wrist * 1.51],
      [reach - 0.041, wrist * 1.25, wrist * 1.27],
      [reach - 0.029, wrist * 1.32, wrist * 1.29],
      [reach - 0.025, wrist * 1.22, wrist * 1.21],
    ],
    leg ? denim : flax,
    leg ? 0.035 : 0.05,
    16,
  );
  base.rod([0, reach - 0.035, 0], [0, reach, 0], wrist * 1.16, leg ? 0x426280 : 0xc8bda3, wrist * 1.05, 16);
  if (!leg) {
    base.ring([0, reach - 0.005, 0], wrist * 1.068, 0.0016, 0x677e93, "y", 18);
    base.ball([0, reach - 0.016, d * wrist * 1.1], [0.006, 0.006, 0.002], 0xeae0d9, 8);
    base.ball([0, reach, 0], [0.03, 0.036, 0.034], skin, 14);
  }
  const a = top.mesh(s.fabric, parent),
    b = base.mesh(s.fabric, parent);
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    pivot = new T.Vector3();
  function orient(mesh: T.Mesh, start: T.Vector3, end: T.Vector3, len: number) {
    axis.subVectors(end, start);
    mesh.position.copy(start);
    mesh.scale.y = axis.length() / len;
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  return (root: T.Vector3, goal: T.Vector3) => {
    axis.subVectors(goal, root);
    const distance = axis.length();
    axis.normalize();
    const t = 0.5 * (distance + (length * length - reach * reach) / distance);
    pole.set(leg ? 1 : -0.34, leg ? 0 : -1, d * (leg ? 0.13 : 0.53));
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    pivot
      .copy(root)
      .addScaledVector(axis, t)
      .addScaledVector(pole, Math.sqrt(Math.max(0, length * length - t * t)));
    orient(a, root, pivot, length);
    orient(b, pivot, goal, reach);
  };
}

function hand(fork: T.Group, s: Finishes, d: number) {
  const palm = new Model(),
    fingers = new Model();
  palm.ball([-0.026, 0.027, 0], [0.061, 0.022, 0.048], skin, 18);
  palm.ball([-0.055, 0.023, 0], [0.039, 0.025, 0.037], skin, 14);
  palm.ball([-0.027, 0.008, -0.029 * d], [0.032, 0.022, 0.021], knuckle, 14);
  palm.curve(
    [
      [-0.03, 0.015, -0.026 * d],
      [-0.024, -0.006, -0.046 * d],
      [0.004, -0.024, -0.048 * d],
      [0.022, -0.021, -0.039 * d],
    ],
    0.011,
    skin,
    12,
    8,
  );
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.021 * d,
      x = 0.011 - 0.0015 * i;
    const r = 0.011 - i * 0.00055;
    palm.ball([x, 0.026, z], [0.02, 0.014, r * 1.11], knuckle, 12);
    if (i >= 2) {
      palm.curve(
        [
          [x, 0.026, z],
          [0.027, 0.011, z],
          [0.025, -0.012, z],
          [0.01, -0.025, z],
        ],
        r,
        knuckle,
        10,
        9,
      );
      palm.ball([0.01, -0.025, z], [r, r, r], skin, 10);
    } else {
      fingers.curve(
        [
          [0, 0, z],
          [0.032, -0.003, z],
          [0.062, -0.022, z],
          [0.069, -0.041, z],
          [0.063, -0.055, z],
        ],
        r,
        knuckle,
        15,
        9,
      );
      fingers.ball([0.063, -0.055, z], [r, r, r], skin);
      fingers.ball([0.072, -0.044, z], [0.003, 0.007, 0.006], 0xd99375);
    }
  }
  const group = new T.Group();
  fork.add(group);
  group.position.set(0.36, 1.15, 0.25 * d);
  group.rotation.y = -0.31 * d;
  palm.mesh(s.skin, group);
  const digits = fingers.mesh(s.skin, group, [0.01, 0.026, 0]);
  return { group, digits };
}

export function rider(parent: T.Group, fork: T.Group, s: Finishes) {
  const body = new T.Group();
  parent.add(body);
  const jacket = new Model();
  jacket.ball([-0.246, 1.046, 0], [0.124, 0.101, 0.17], denim, 20);
  jacket.skin(
    [
      [1.055, 0.098, 0.152, -0.237],
      [1.071, 0.122, 0.181, -0.231],
      [1.089, 0.123, 0.179, -0.226],
      [1.108, 0.117, 0.168, -0.225],
      [1.127, 0.129, 0.173, -0.226],
      [1.158, 0.116, 0.166, -0.222],
      [1.235, 0.102, 0.153, -0.218],
      [1.322, 0.11, 0.169, -0.215],
      [1.387, 0.116, 0.203, -0.2],
      [1.428, 0.103, 0.229, -0.198],
      [1.454, 0.094, 0.215, -0.207],
      [1.468, 0.086, 0.174, -0.213],
      [1.481, 0.079, 0.132, -0.216],
      [1.509, 0.067, 0.08, -0.251],
      [1.515, 0, 0, -0.256],
    ],
    flax,
    0.023,
    28,
  );
  for (const d of [-1, 1]) {
    jacket.ball([-0.189, 1.41, d * 0.191], [0.079, 0.081, 0.082], flax, 18);
    jacket.curve(
      [
        [-0.133, 1.069, d * 0.034],
        [-0.126, 1.242, d * 0.034],
        [-0.093, 1.405, d * 0.032],
        [-0.123, 1.458, d * 0.033],
      ],
      0.0023,
      0x9b8d76,
    );
  }
  jacket.mesh(s.fabric, body, [-0.067, -0.028, 0]);
  const sides = [-1, 1].map((d) => {
    const ankle = new T.Vector3(),
      hip = new T.Vector3(),
      shoulder = new T.Vector3(),
      wrist = new T.Vector3();
    const arm = joint(body, s, false, d),
      leg = joint(body, s, true, d);
    const { group, digits } = hand(fork, s, d);
    const foot = new Model();
    foot.ball([-0.047, 0.049, 0], [0.138, 0.043, 0.049], 0x785139, 18);
    foot.ball([-0.052, 0.024, 0], [0.14, 0.018, 0.051], 0xd7cbad, 18);
    foot.ball([-0.11, 0.065, 0], [0.07, 0.036, 0.044], 0x6f4934, 15);
    for (let i = 0; i < 5; i++) {
      const x = -0.009 - i * 0.013;
      foot.rod([x, 0.084, -0.023], [x + 0.006, 0.083, 0.023], 0.0027, 0xcdbfa3);
    }
    const shoe = foot.mesh(s.fabric, body);
    return (angle: number, turn: number, brake: number, amount: number) => {
      const reach = ease(0.78, 1, amount);
      group.visible = reach > 0;
      group.position.x = 0.36 - (1 - reach) * 0.14;
      group.position.y = 1.15 + (1 - reach) * 0.065;
      digits.rotation.z = -0.31 * brake;
      shoulder.set(-0.252 + 0.021 * brake, 1.409, 0.194 * d);
      wrist.set(-0.089, 0.027, 0).applyQuaternion(group.quaternion).add(group.position);
      wrist.x -= 0.382;
      wrist.applyAxisAngle(up, -turn);
      wrist.x += 0.382;
      arm(shoulder, wrist);
      hip.set(-0.247, 1.016, 0.119 * d);
      shoe.position.set(
        axle[0] - Math.sin(angle) * throwLength * d,
        axle[1] - Math.cos(angle) * throwLength * d,
        0.142 * d,
      );
      ankle.copy(shoe.position);
      ankle.x -= 0.109;
      ankle.y += 0.089;
      leg(hip, ankle);
    };
  });
  return (angle: number, turn: number, brake: number, amount: number) => {
    body.visible = amount > 0.78;
    for (const pose of sides) pose(angle, turn, brake, amount);
  };
}

import * as T from "three";
import { grip, radius, roadster } from "./bike.ts";
import { Model, tau, type Surfaces } from "./model.ts";
import type { World } from "../world";

const skin = 0xc88a61,
  sunburn = 0xb57552,
  hair = 0x201c1a,
  shirt = 0xe0e2df,
  cuffs = 0xc5cecc;
const pants = 0x303745,
  shoes = 0x291f1d;
const V = T.Vector3,
  down = new V(0, -1, 0);

function face() {
  const h = new Model();
  // The head turns around a point below the ears. The chin, bridge and
  // crown sit forward of the neck. The rear hairline dips at the nape.
  h.skin(
    [
      [-0.078, 0.005, 0.013, 0.065],
      [-0.068, 0.037, 0.043, 0.051],
      [-0.048, 0.061, 0.058, 0.03],
      [-0.035, 0.074, 0.067, 0.022],
      [0.01, 0.088, 0.082, 0.011],
      [0.044, 0.092, 0.081, 0.006],
      [0.056, 0.094, 0.08, 0.005],
      [0.092, 0.093, 0.077, 0.004],
      [0.137, 0.071, 0.07],
      [0.163, 0.01, 0.01],
    ],
    skin,
    0,
    28,
  );
  h.skin(
    [
      [-0.022, 0.005, 0.023, -0.079],
      [-0.007, 0.032, 0.067, -0.06],
      [0.046, 0.051, 0.082, -0.047],
      [0.087, 0.094, 0.084, -0.016],
      [0.108, 0.105, 0.081, -0.004],
      [0.134, 0.099, 0.079],
      [0.168, 0.068, 0.062, 0.01],
      [0.178, 0, 0, 0.011],
    ],
    hair,
    0,
    28,
  );
  for (let i = 0; i < 16; i++) {
    const z = 0.066 - i * 0.008;
    h.curve(
      [
        [0.08, 0.088 + 0.017 * Math.cos(z * 23), z],
        [0.096, 0.132, 0.63 * z],
        [0.049, 0.165, 0.66 * z - 0.006],
        [-0.066, 0.14, 0.63 * z - 0.01],
      ],
      0.005,
      i % 3 ? hair : 0x382e27,
      8,
    );
  }
  h.skin(
    [
      [-0.002, 0.008, 0.007, 0.1],
      [0.007, 0.015, 0.014, 0.106],
      [0.019, 0.012, 0.011, 0.103],
      [0.052, 0.008, 0.009, 0.096],
    ],
    sunburn,
  );
  for (const s of [-1, 1]) {
    h.ball([-0.013, 0.013, 0.08 * s], [0.017, 0.031, 0.014], skin);
    h.ball([-0.01, 0.013, 0.09 * s], [0.012, 0.023, 0.007], sunburn);
    h.ball([-0.005, 0.011, 0.095 * s], [0.009, 0.011, 0.003], skin);
    h.ball([0.016, 0.055, 0.077 * s], [0.032, 0.041, 0.01], hair);
    h.curve(
      [
        [0.006, 0.025, 0.078 * s],
        [0.031, 0.074, 0.074 * s],
        [0.064, 0.096, 0.047 * s],
      ],
      0.008,
      0x382e27,
    );
    h.ball([0.093, 0.006, 0.013 * s], [0.015, 0.008, 0.009], skin);
    h.ball([0.104, 0.003, 0.01 * s], [0.005, 0.003, 0.004], 0x6a4130);
    h.curve(
      [
        [0.101, 0.054, 0.012 * s],
        [0.092, 0.058, 0.034 * s],
        [0.078, 0.052, 0.049 * s],
      ],
      0.004,
      0x37261c,
    );
    h.ball([0.091, 0.036, 0.031 * s], [0.004, 0.004, 0.015], 0x402b22);
    h.ball([0.095, 0.036, 0.03 * s], [0.003, 0.004, 0.005], 0x130f0f);
    h.ball([0.098, 0.037, 0.031 * s], [0.001, 0.001, 0.001], 0xe2e1d6, 5);
    // Thin wire spectacles, hinge and arms.
    h.ring([0.111, 0.03, 0.033 * s], 0.026, 0.0016, 0x5b5140, "x", 22);
    h.curve(
      [
        [0.11, 0.038, 0.058 * s],
        [0.068, 0.041, 0.077 * s],
        [-0.024, 0.041, 0.087 * s],
        [-0.029, 0.028, 0.087 * s],
      ],
      0.0018,
      0x493b31,
    );
  }
  h.rod([0.111, 0.036, -0.01], [0.111, 0.036, 0.01], 0.002, 0x5b5140);
  h.ball([0.096, -0.022, 0], [0.004, 0.005, 0.023], 0x884933);
  h.curve(
    [
      [0.091, -0.02, -0.022],
      [0.102, -0.024, 0],
      [0.091, -0.02, 0.022],
    ],
    0.0016,
    0x5a3026,
  );
  return h;
}

function torso() {
  const body = new Model();
  body.ball([-0.013, 0.007, 0], [0.131, 0.128, 0.171], pants, 16);
  body.skin(
    [
      [0.025, 0.136, 0.169],
      [0.044, 0.144, 0.168],
      [0.075, 0.14, 0.164],
      [0.093, 0.121, 0.158],
    ],
    shoes,
  );
  body.box([0.139, 0.059, 0], [0.014, 0.036, 0.054], 0x928677);
  body.skin(
    [
      [0.07, 0.139, 0.151],
      [0.105, 0.157, 0.177],
      [0.135, 0.153, 0.178],
      [0.171, 0.141, 0.169],
      [0.234, 0.147, 0.183],
      [0.321, 0.146, 0.19],
      [0.389, 0.145, 0.204],
      [0.443, 0.13, 0.212],
      [0.492, 0.103, 0.193],
      [0.522, 0.094, 0.128],
      [0.54, 0.077, 0.092],
    ],
    shirt,
    0.018,
    36,
  );
  for (let i = 0; i < 5; i++) {
    const y = 0.148 + 0.069 * i,
      x = i < 4 ? 0.151 : 0.137;
    body.ball([x + 0.007, y, 0], [0.004, 0.006, 0.006], 0xb7b7ac, 7);
  }
  body.curve(
    [
      [0.15, 0.105, 0],
      [0.146, 0.179, 0],
      [0.154, 0.32, 0],
      [0.137, 0.424, 0],
      [0.116, 0.48, 0],
    ],
    0.007,
    cuffs,
  );
  body.box([0.128, 0.33, -0.102], [0.006, 0.11, 0.088], 0xd1d8d5, 0.49);
  body.box([0.132, 0.379, -0.102], [0.007, 0.012, 0.088], cuffs, 0.49);
  body.rod([0.133, 0.361, -0.09], [0.134, 0.403, -0.09], 0.005, 0x3d444c);
  body.rod([0.134, 0.395, -0.09], [0.134, 0.401, -0.09], 0.0055, 0xc6b37d);
  body.rod([-0.014, 0.465, 0], [0.03, 0.64, 0], 0.067, sunburn, 0.059);
  body.skin(
    [
      [0.47, 0.099, 0.086],
      [0.505, 0.101, 0.099],
      [0.57, 0.079, 0.081],
      [0.574, 0.071, 0.074],
    ],
    cuffs,
  );
  for (const s of [-1, 1]) {
    body.curve(
      [
        [0.123, 0.465, s * 0.014],
        [0.11, 0.508, s * 0.032],
        [0.068, 0.564, s * 0.043],
      ],
      0.007,
      0xf3f2e8,
    );
    body.skin(
      [
        [0.425, 0.002, 0.002, 0.132, s * 0.083],
        [0.495, 0.014, 0.039, 0.102, s * 0.069],
        [0.515, 0.017, 0.046, 0.091, s * 0.067],
        [0.565, 0.012, 0.035, 0.071, s * 0.046],
      ],
      0xf3f2e8,
    );
  }
  return body;
}

function limb(leg: boolean, upper: boolean) {
  const m = new Model();
  // Joint-local length runs from y=0 to y=-1.
  if (leg) {
    if (upper)
      m.skin(
        [
          [-1.145, 0.02, 0.018],
          [-1.036, 0.078, 0.069],
          [-0.96, 0.087, 0.076],
          [-0.82, 0.087, 0.075],
          [-0.69, 0.088, 0.074],
          [-0.43, 0.096, 0.083],
          [-0.167, 0.106, 0.088],
          [0.04, 0.11, 0.09],
          [0.18, 0.055, 0.045],
        ],
        pants,
        0.037,
      );
    else
      m.skin(
        [
          [-1.041, 0.048, 0.04],
          [-0.976, 0.084, 0.069],
          [-0.923, 0.085, 0.07],
          [-0.886, 0.074, 0.064],
          [-0.851, 0.081, 0.067],
          [-0.76, 0.074, 0.069],
          [-0.53, 0.075, 0.067],
          [-0.35, 0.079, 0.066],
          [-0.278, 0.08, 0.071],
          [-0.138, 0.082, 0.071],
          [-0.06, 0.078, 0.069],
          [0.02, 0.082, 0.07],
          [0.17, 0.015, 0.01],
        ],
        pants,
        0.05,
      );
  } else if (upper) {
    m.skin(
      [
        [-1.122, 0.01, 0.01],
        [-1.052, 0.039, 0.04],
        [-0.92, 0.044, 0.041],
        [-0.79, 0.045, 0.042],
        [-0.54, 0.051, 0.051],
        [-0.34, 0.051, 0.051],
      ],
      skin,
    );
    m.skin(
      [
        [-0.75, 0.053, 0.049],
        [-0.746, 0.082, 0.079],
        [-0.59, 0.081, 0.077],
        [-0.44, 0.073, 0.074],
        [-0.215, 0.077, 0.079],
        [0, 0.077, 0.073],
        [0.13, 0.063, 0.06],
        [0.224, 0.025, 0.025],
        [0.24, 0, 0],
      ],
      shirt,
      0.033,
    );
    m.skin(
      [
        [-0.748, 0.083, 0.08],
        [-0.699, 0.083, 0.08],
      ],
      cuffs,
      0.031,
    );
  } else {
    m.skin(
      [
        [-1, 0.025, 0.024],
        [-0.889, 0.029, 0.03],
        [-0.74, 0.033, 0.033],
        [-0.54, 0.039, 0.036],
        [-0.32, 0.046, 0.043],
        [-0.19, 0.048, 0.046],
        [0, 0.041, 0.04],
        [0.095, 0.023, 0.024],
        [0.111, 0, 0],
      ],
      skin,
    );
  }
  return m;
}

function fist(side: number) {
  const m = new Model();
  m.ball([-0.012, 0.019, 0], [0.05, 0.027, 0.04], skin);
  m.ball([-0.019, -0.002, 0.027 * side], [0.017, 0.022, 0.029], sunburn);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.019;
    m.curve(
      [
        [x, 0.023, -0.002],
        [x, 0.011, -0.026 * side],
        [x, -0.009, -0.024 * side],
        [x - 0.005, -0.022, -0.004 * side],
      ],
      0.009,
      skin,
    );
  }
  m.rod([-0.048, 0.021, 0], [-0.025, 0.014, 0], 0.023, skin);
  return m;
}

function shoe() {
  const foot = new Model();
  foot.skin(
    [
      [-0.079, 0.132, 0.052, 0.062],
      [-0.056, 0.134, 0.054, 0.062],
      [-0.052, 0.126, 0.049, 0.062],
    ],
    0x191916,
  );
  foot.skin(
    [
      [-0.058, 0.13, 0.052, 0.062],
      [-0.03, 0.129, 0.052, 0.062],
      [-0.011, 0.111, 0.049, 0.042],
      [0.019, 0.059, 0.043, 0.008],
      [0.048, 0.041, 0.037],
    ],
    shoes,
  );
  for (let i = 0; i < 4; i++)
    foot.rod(
      [0.069 + 0.009 * i, 0.018 - 0.005 * i, -0.024],
      [0.069 + 0.009 * i, 0.018 - 0.005 * i, 0.024],
      0.003,
      0x453a34,
    );
  return foot;
}

function chain(parent: T.Object3D, s: Surfaces, side: number, leg: boolean) {
  const upper = limb(leg, true).mesh(s.cloth, parent);
  const lower = limb(leg, false).mesh(s.cloth, parent);
  const joint = new V(),
    axis = new V();
  const a = leg ? 0.448 : 0.332,
    b = leg ? 0.423 : 0.311;
  const align = (mesh: T.Mesh, start: T.Vector3, end: T.Vector3) => {
    mesh.position.copy(start);
    mesh.scale.y = axis.subVectors(end, start).length();
    mesh.quaternion.setFromUnitVectors(down, axis.normalize());
  };
  // Analytic two-bone solution with independent knee and elbow pole vectors.
  return (start: T.Vector3, end: T.Vector3) => {
    const distance = axis.subVectors(end, start).length();
    axis.normalize();
    const along = (a * a - b * b + distance * distance) / (2 * distance);
    joint.set(
      leg ? 1 : side < 0 ? -0.58 + 2.33 * T.MathUtils.smoothstep(axis.z, 0.03, 0.32) : -0.57,
      leg ? 0 : -0.92,
      side * (leg ? 0.053 : 0.48),
    );
    joint
      .addScaledVector(axis, -axis.dot(joint))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0.00004, a * a - along * along)))
      .addScaledVector(axis, along)
      .add(start);
    align(upper, start, joint);
    align(lower, joint, end);
  };
}

function briefcase() {
  const m = new Model();
  m.box([0, 0, 0], [0.385, 0.102, 0.237], 0x533526);
  m.box([0, 0.051, 0], [0.381, 0.013, 0.228], 0x694332);
  m.box([0, 0.035, 0.118], [0.367, 0.048, 0.011], 0x452c21);
  for (const x of [-0.111, 0.111]) {
    m.box([x, 0.056, 0], [0.025, 0.012, 0.232], 0x513220);
    m.box([x, 0.014, 0.126], [0.027, 0.03, 0.006], 0xba9557);
  }
  m.curve(
    [
      [-0.067, 0.001, -0.113],
      [-0.059, 0.009, -0.151],
      [0.058, 0.009, -0.151],
      [0.068, 0.001, -0.113],
    ],
    0.011,
    0x372319,
  );
  return m;
}

// Integral of a unit speed step with cubic acceleration over a..b.
function ramp(t: number, a: number, b: number) {
  const u = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return Math.max(0, t - b) + (b - a) * u * u * u * (1 - 0.5 * u);
}

export function bikePosition(t: number) {
  const x = t - 10.5 - 0.84 * ramp(t, 12.9, 13.65) + 0.84 * ramp(t, 14.12, 14.93) - ramp(t, 15.68, 16.62);
  return Math.min(x, 4.6);
}

export function homecoming(w: World, s: Surfaces) {
  const man = new T.Group(),
    bicycle = roadster(s);
  man.name = "Father";
  bicycle.group.name = "Homebound bicycle";
  bicycle.wheel.name = "Front wheel";
  bicycle.rear.name = "Rear wheel";
  bicycle.prop.name = "Kickstand";
  const body = torso().mesh(s.cloth, man);
  const head = face().mesh(s.cloth, man);
  head.name = "Head";
  const lips = new Model();
  lips.ball([0.094, -0.027, 0], [0.004, 0.005, 0.019], 0x8b5038);
  const lip = lips.mesh(s.cloth, head);
  const caseMesh = briefcase().mesh(s.lacquer, w.scene);
  caseMesh.name = "Briefcase";
  w.scene.add(man, bicycle.group);
  const contacts = bicycle.group.children.filter((part) => part.name === "Tire");
  const barriers = [-0.56, 0, 0.56].map((offset) => {
    const p = { x: 0, z: 0, radius: 0.136 };
    w.obstacles.push(p);
    return { offset, p };
  });
  const pedestrian = { x: 0, z: 0, radius: 0.21 };
  w.obstacles.push(pedestrian);
  const arms = [-1, 1].map((side) => ({
    shadow: s.contact(man, [0, 0.005, 0], 0.55, 0.26),
    side,
    arm: chain(man, s, side, false),
    leg: chain(man, s, side, true),
    shoe: shoe().mesh(s.lacquer, man),
    hand: fist(side).mesh(s.cloth, man),
    target: new V(...grip(side)),
  }));
  for (const { side, hand, shoe } of arms) {
    hand.name = side > 0 ? "Right hand" : "Left hand";
    shoe.name = side > 0 ? "Right shoe" : "Left shoe";
  }
  const a = new V(),
    b = new V(),
    c = new V(),
    carry = new V();
  const stride = 1.13;
  return (t: number) => {
    const step = (lo: number, hi: number) => T.MathUtils.smoothstep(t, lo, hi);
    const x = bikePosition(t);
    bicycle.group.visible = t >= 2.5;
    man.visible = caseMesh.visible = t >= 2.5 && t <= 23.5;
    const release = step(17, 17.73),
      turn = step(17.23, 18.21),
      lift = step(18.35, 19.22);
    const leave = ramp(t, 19.16, 19.94);
    const back = 0.25 * turn;
    const distance = x - back + leave;
    const z = -55.04 - 0.045 * step(16.42, 17.38) - 0.24 * lift;
    const moving =
      1 - 0.7 * step(12.91, 13.63) + 0.7 * step(14.13, 14.95) - step(15.65, 16.59) + step(19.16, 19.92);
    const kick = step(16.62, 17.21);
    const lean = step(17.1, 17.68);
    const wheelAngle = -(x + 8) / radius;
    bicycle.wheel.rotation.z = bicycle.rear.rotation.z = wheelAngle;
    bicycle.group.position.set(x, 0, -54.64);
    bicycle.group.rotation.x = -0.105 * lean;
    bicycle.prop.rotation.z = -1.34 * (1 - kick);
    man.position.set(distance - 0.036, 0, z);
    for (const { offset, p } of barriers) {
      p.x = bicycle.group.visible ? x + offset : -20;
      p.z = -54.64;
    }
    pedestrian.x = man.visible ? man.position.x : -20;
    pedestrian.z = z;
    for (const patch of contacts) patch.rotation.x = -bicycle.group.rotation.x;
    const position = { x: man.position.x, z };
    if (!man.visible) return position;
    const phase = (distance + 8) / stride,
      sway = Math.cos(tau * (phase - 0.255));
    const reaching = turn - lift;
    const roll = 0.012 * sway * moving;
    const nod = step(13.37, 14.1) - step(14.85, 15.6);
    const footUp = step(16.21, 16.62) - step(17.17, 17.62);
    const leftShift = step(17.65, 18.17);
    const stepOut = step(18.34, 18.89);
    const stepForward = step(18.94, 19.48);
    body.position.set(
      0,
      0.897 + 0.017 * moving * Math.cos(2 * tau * (phase - 0.25)) - 0.027 * reaching - 0.019 * footUp,
      -0.028 * sway * moving - 0.021 * footUp + 0.03 * reaching,
    );
    body.rotation.set(
      0.08 * (1 - lift) + 0.19 * reaching + roll,
      -0.27 * (1 - lift) - 0.88 * reaching + 0.043 * moving * sway,
      -0.125 + 0.075 * nod + 0.1 * lift - 0.033 * sway * moving,
      "YZX",
    );
    head.position.set(0.025, 0.635, 0).applyQuaternion(body.quaternion).add(body.position);
    head.rotation.set(
      0.016 * sway,
      -0.086 * (1 - lift) + 0.21 * nod - 1.39 * reaching,
      0.018 * Math.sin(phase * 2 * tau) +
        0.706 * nod -
        0.12 * (step(14.29, 14.54) - step(14.54, 14.89)) -
        0.45 * reaching,
    );
    lip.position.y = -0.007 * (step(14.33, 14.47) - step(14.54, 14.82));
    caseMesh.position.set(-0.566, 0.828, 0).applyQuaternion(bicycle.group.quaternion).add(bicycle.group.position);
    caseMesh.position.lerp(carry.set(-0.081 + 0.062 * moving * sway, 0.64, 0.238).add(man.position), lift);
    caseMesh.position.y += 0.22 * Math.sin(Math.PI * lift);
    caseMesh.rotation.x = bicycle.group.rotation.x * (1 - lift) + 1.57 * lift;
    caseMesh.rotation.z = 0.08 * sway * lift * moving;
    for (const part of arms) {
      const { side, shoe, hand, target, arm, leg } = part;
      const u = T.MathUtils.euclideanModulo(phase + (side === 1 ? 0.5 : 0), 1);
      const swing = T.MathUtils.smoothstep(u, 0.536, 1);
      const swingHeight = Math.sin(Math.PI * swing) * moving;

      // Subtract root travel during contact. Each foot holds its world
      // location until toe-off and advances one full stride in swing.
      shoe.position.set((0.268 + swing - u) * stride, 0.079 + swingHeight * 0.104, 0.087 * side);
      shoe.rotation.z = -0.29 * swingHeight * Math.cos(Math.PI * swing);
      if (t > 16.21 && t < 19.48) {
        const planted = (11 - (side === 1 ? 0.5 : 0) + 0.268) * stride - 8 - 0.036;
        const parked = step(17.17, 17.62) - stepOut;
        const shift = leftShift - stepForward;
        const height = side === 1 ? Math.sin(Math.PI * stepOut) : Math.sin(Math.PI * shift);
        // Support the body on the left leg while depressing the stand.
        // Two shorter steps turn him towards the rack to lift the case.
        shoe.position.set(
          planted + (side === 1 ? 0.093 * parked : -0.241 * shift) - man.position.x,
          0.079 + 0.071 * height,
          -55.04 + 0.087 * side - (side === 1 ? 0.045 * parked + 0.285 * stepOut : 0.285 * leftShift) - z,
        );
        shoe.rotation.z = 0;
        shoe.rotation.y = side === 1 ? -0.48 * parked : -0.65 * shift;
        if (side === 1)
          shoe.position.lerp(
            c.set(4.6 - 0.47 + 0.11 * kick - man.position.x, 0.304 - 0.219 * kick, -54.874 - z),
            footUp,
          );
      } else shoe.rotation.y = 0;
      part.shadow.position.set(shoe.position.x + 0.06, 0.005, shoe.position.z);
      part.shadow.scale.z = 0.26 + 2 * swingHeight * 0.08;
      part.shadow.visible = footUp < 0.5 || side === -1;
      a.set(0, -0.008, side * 0.086)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      leg(a, shoe.position);
      hand.position
        .copy(target)
        .applyQuaternion(bicycle.group.quaternion)
        .add(bicycle.group.position)
        .sub(man.position);
      b.set(0.04 + 0.181 * sway * moving, 0.773, 0.217 * side);
      if (side === 1) {
        b.set(0, 0.012, -0.151).applyQuaternion(caseMesh.quaternion).add(caseMesh.position).sub(man.position);
      }
      const letGo = side === 1 ? step(17.24, 18.31) : release;
      hand.position.lerp(b, letGo);
      hand.position.y += 0.123 * Math.sin(Math.PI * letGo);
      hand.rotation.x = (side === 1 ? lift : release) * 1.5;
      a.set(0.005, 0.446, side * 0.182)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      b.copy(hand.position);
      b.y += 0.027;
      b.z -= 0.023 * (1 - lift);
      arm(a, b);
    }
    return position;
  };
}

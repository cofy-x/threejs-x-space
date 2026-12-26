import * as T from "three";
import { Parts, type V } from "../cab/parts";
import { cut, portrait, skin, weave } from "../human";
import { half, type Face } from "./frame";

const cloth = weave(),
  trouser = 0x34333b,
  shoe = 0x211d1b;
const bone = 0xe6ddc5;

function arm(p: Parts, a: V, b: V, color: number) {
  const to = (t: number): V => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
  p.rod(a, to(0.7), 0.079, color, 0.064, 12);
  p.rod(to(0.61), to(0.69), 0.068, 0x9caba1, 0.068, 12);
  p.rod(to(0.67), b, 0.051, skin, 0.045, 10);
  p.oval(b, [0.045, 0.046, 0.044], skin, 8);
  p.oval(a, [0.074, 0.081, 0.078], color, 9);
}

function palm(p: Parts, x: number, y: number, z: number) {
  p.oval([x, y, z], [0.039, 0.021, 0.059], skin, 8);
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 0.016;
    p.rod(
      [x + dx, y, z + 0.025],
      [x + dx * 1.2, y - 0.012, z + 0.083 - 0.196 * Math.abs(dx)],
      0.008,
      skin,
      0.006,
      5,
    );
  }
  p.rod([x + 0.028, y, z], [x + 0.052, y - 0.014, z + 0.036], 0.012, skin, 0.009);
}

function shirt(p: Parts, color: number, base: number, lean: number) {
  const shape = cut(
    [
      [-0.06, 0.149, 0.105, -0.009],
      [0.011, 0.172, 0.126, 0],
      [0.034, 0.163, 0.117, 0.01],
      [0.052, 0.17, 0.121, 0.012],
      [0.129, 0.154, 0.106, 0.023],
      [0.17, 0.153, 0.119, 0.025],
      [0.239, 0.166, 0.112, 0.029],
      [0.294, 0.176, 0.121, 0.019],
      [0.371, 0.182, 0.119, 0.021],
      [0.424, 0.205, 0.105, 0.02],
      [0.46, 0.199, 0.088, 0.023],
      [0.481, 0.15, 0.076, 0.029],
      [0.502, 0.086, 0.069, 0.038],
      [0.51, 0.051, 0.057, 0.04],
    ],
    0.0037,
    32,
  );
  shape.rotateX(lean).translate(0, base, 0);
  p.add(shape, color);
  const at = (x: number, y: number, z: number): V => [
    x,
    base + y * Math.cos(lean) - z * Math.sin(lean),
    y * Math.sin(lean) + z * Math.cos(lean),
  ];
  p.rod(at(0, 0.44, 0.018), at(0, 0.588, 0.046), 0.066, skin, 0.05, 14);
  p.add(
    cut(
      [
        [0.47, 0.113, 0.096, 0.027],
        [0.5, 0.086, 0.086, 0.036],
        [0.522, 0.076, 0.074, 0.046],
      ],
      0.001,
    )
      .rotateX(lean)
      .translate(0, base, 0),
    color,
  );
  for (const s of [-1, 1]) {
    p.line(
      [
        at(s * 0.08, 0.49, -0.004),
        at(s * 0.094, 0.478, 0.058),
        at(s * 0.065, 0.436, 0.132),
        at(s * 0.014, 0.477, 0.124),
      ],
      0.006,
      0x9eaca0,
      7,
    );
    p.line(
      [at(s * 0.177, 0.458, -0.024), at(s * 0.153, 0.394, -0.073), at(s * 0.135, 0.317, -0.062)],
      0.002,
      0x485554,
      5,
    );
  }
  p.line([at(0, 0.46, 0.13), at(0, 0.35, 0.146), at(0, 0.25, 0.145), at(0, 0.14, 0.14)], 0.004, 0x7e8374, 8);
  for (let i = 0; i < 4; i++) p.oval(at(0, 0.22 + 0.068 * i, 0.148), [0.006, 0.006, 0.003], bone, 6);
}

function mount(f: Face, u: number, d: number, yaw: number) {
  const body = new T.Group();
  body.position.set(...f.pos(u, 0, d));
  body.rotation.y = f.yaw + yaw;
  body.userData.noReflection = true;
  f.w.scene.add(body);
  return body;
}

export function patron(f: Face, u: number, d: number, dir: number, color: number) {
  const style = u > 0 ? 0 : dir > 0 ? 1 : 2;
  const body = mount(f, u, d, dir * half);
  const p = new Parts(cloth);
  shirt(p, color, 0.54, 0.207);
  p.oval([0, 0.538, -0.032], [0.171, 0.105, 0.132], trouser);
  const head = portrait(cloth, style, style === 0);
  body.add(head);
  head.position.set(0, 1.171, 0.206);
  head.scale.setScalar(1.045);
  const eating = new T.Group();
  eating.position.set(-0.202, 0.828, 0.18);
  body.add(eating);
  const hand = new Parts(cloth);
  hand.rod([0, 0, 0], [0.101, 0.03, 0.207], 0.043, skin, 0.026, 10);
  hand.oval([0.107, 0.036, 0.22], [0.033, 0.033, 0.046], skin, 8);
  for (let j = 0; j < 4; j++)
    hand.rod([0.096 + j * 0.009, 0.051, 0.2], [0.105 + j * 0.011, 0.038, 0.246], 0.009, skin, 0.007, 6);
  hand.rod([0.124, 0.044, 0.213], [0.127, 0.065, 0.239], 0.012, skin);
  for (const s of [-1, 1]) {
    hand.rod([0.055, 0.121, 0.155 + s * 0.011], [0.21, 0.037, 0.312 + s * 0.003], 0.0047, 0x613021, 0.0025);
    const hip: V = [s * 0.091, 0.524, 0.027],
      knee: V = [s * 0.105, 0.481, 0.374],
      heel: V = [s * 0.11, 0.134, 0.303];
    p.rod(hip, knee, 0.089, trouser, 0.073);
    p.oval(knee, [0.073, 0.074, 0.074], trouser, 8);
    p.rod(knee, heel, 0.067, trouser, 0.048);
    p.oval([s * 0.11, 0.095, 0.365], [0.061, 0.056, 0.128], shoe, 8);
    arm(p, [s * 0.183, 0.957, 0.106], [s * 0.202, 0.828, 0.18], color);
  }
  p.rod([0.202, 0.828, 0.18], [0.14, 0.818, 0.364], 0.044, skin, 0.028, 10);
  palm(p, 0.133, 0.814, 0.408);
  p.rod([0.143, 0.825, 0.34], [0.138, 0.821, 0.362], 0.034, 0x453b33);
  p.oval([0.153, 0.846, 0.348], [0.02, 0.011, 0.021], 0xceab7c, 8);
  p.finish(body);
  hand.finish(eating);
  f.w.updates.push((t, s) => {
    body.visible = s < 28;
    if (!body.visible) return;
    const bite = T.MathUtils.smoothstep(Math.cos(t * 1.28 + u * 2.91), -0.41, 0.94);
    eating.rotation.x = -0.048 - 0.921 * bite;
    head.rotation.set(
      0.31 - 0.098 * bite + 0.026 * Math.sin(t * 2.73),
      -0.292 * dir + 0.082 * Math.sin(t + u),
      0.016 * Math.sin(t),
    );
    head.position.y = 1.157 - 0.017 * bite;
    head.position.z = 0.196 + 0.023 * bite;
  });
}

export function cleaner(f: Face) {
  const body = mount(f, 3.083, -1.914, -0.08);
  const p = new Parts(cloth);
  const cream = 0xe7dac1,
    teal = 0x255351;
  shirt(p, cream, 0.89, 0.34);
  p.add(
    cut(
      [
        [0.6, 0.202, 0.144, 0.032],
        [0.71, 0.194, 0.136, 0.027],
        [0.849, 0.183, 0.132, 0.015],
        [0.954, 0.185, 0.145, 0.026],
        [0.986, 0.174, 0.149, 0.035],
      ],
      0.003,
    ),
    teal,
  );
  p.add(
    cut([
      [0.969, 0.179, 0.148, 0.036],
      [0.99, 0.177, 0.15, 0.036],
    ]),
    0x1d3937,
  );
  p.box([0, 1.074, 0.206], [0.224, 0.341, 0.049], teal, 0.02, 0.397);
  p.box([0, 1.167, 0.266], [0.121, 0.049, 0.004], bone, 0, 0.397);
  p.box([0, 1.17, 0.27], [0.093, 0.012, 0.004], 0x914924, 0, 0.397);
  for (const side of [-1, 1]) {
    const a = side;
    p.line(
      [
        [a * 0.108, 0.975, 0.194],
        [a * 0.106, 1.208, 0.257],
        [a * 0.113, 1.346, 0.243],
        [a * 0.096, 1.367, 0.157],
        [a * 0.12, 1.31, 0.085],
      ],
      0.012,
      teal,
      11,
    );
    const foot = a * 0.113;
    p.rod([a * 0.096, 0.839, 0.007], [foot, 0.101, 0.074 * a], 0.089, trouser, 0.064);
    p.oval([foot, 0.099, 0.057 + 0.074 * a], [0.073, 0.058, 0.14], shoe, 8);
    arm(p, [a * 0.194, 1.273, 0.151], [a * 0.216, 1.054, 0.334], cream);
  }
  p.rod([0.216, 1.054, 0.334], [0.253, 0.818, 0.574], 0.045, skin, 0.028);
  palm(p, 0.253, 0.813, 0.591);
  p.finish(body);
  const head = portrait(cloth, 2);
  head.position.set(0, 1.473, 0.271);
  head.scale.setScalar(1.065);
  const elbow = new T.Group(),
    hand = new T.Group();
  elbow.position.set(-0.216, 1.054, 0.334);
  body.add(head, elbow, hand);
  const reach = new Parts(cloth);
  reach.rod([0, 0, 0], [0, 1, 0], 0.047, skin, 0.027, 10);
  reach.finish(elbow);
  const glove = new Parts(cloth);
  palm(glove, 0, 0, 0.025);
  glove.box([0, -0.03, 0.029], [0.162, 0.034, 0.156], 0xbbb8a5, 0.014);
  glove.box([0.026, -0.024, 0.057], [0.158, 0.031, 0.134], 0xd4d4b8, 0.011, 0, 0.31);
  glove.finish(hand);
  const up = new T.Vector3(0, 1, 0),
    v = new T.Vector3();
  f.w.updates.push((time, s) => {
    body.visible = s < 28;
    if (!body.visible) return;
    const stroke = Math.sin(time * 3.02);
    hand.position.set(-0.127 + 0.136 * stroke, 0.831, 0.56 + 0.043 * Math.sin(time * 6.04));
    hand.rotation.y = stroke * 0.28;
    head.rotation.set(0.434 + 0.03 * Math.cos(time * 3.02), -0.12 + 0.149 * stroke, -0.035);
    head.position.x = 0.013 * stroke;
    v.subVectors(hand.position, elbow.position);
    elbow.scale.y = v.length();
    elbow.quaternion.setFromUnitVectors(up, v.normalize());
  });
}

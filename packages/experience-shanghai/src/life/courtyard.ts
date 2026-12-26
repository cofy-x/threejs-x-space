import * as T from "three";
import type { World, Point } from "../world";
import { Model, tau, type Surfaces } from "./model.ts";

const cane = 0xc19255,
  dark = 0x926435,
  twine = 0x634323,
  ivory = 0xeee4c8,
  indigo = 0x27465e,
  wood = 0x86553a;

function recliningChair() {
  const m = new Model();
  for (const sign of [-1, 1]) {
    const x = 0.265 * sign;
    m.curve(
      [
        [x, 0.01, 0.245],
        [x, 0.31, 0.21],
        [x, 0.584, 0.175],
        [x, 0.616, 0.113],
        [x, 0.608, -0.21],
        [x, 0.599, -0.365],
      ],
      0.022,
      cane,
      19,
      8,
    );
    m.curve(
      [
        [x, 0, -0.337],
        [x, 0.184, -0.266],
        [x, 0.385, -0.178],
        [x, 0.52, -0.297],
        [x, 0.704, -0.412],
        [x, 1.025, -0.527],
      ],
      0.023,
      cane,
      18,
      8,
    );
    m.curve(
      [
        [x, 0.175, -0.296],
        [x, 0.14, -0.097],
        [x, 0.153, 0.131],
        [x, 0.182, 0.231],
      ],
      0.017,
      dark,
    );
    m.curve(
      [
        [x, 0.355, -0.224],
        [x, 0.352, 0.09],
        [x, 0.392, 0.296],
        [x, 0.27, 0.536],
        [x, 0.163, 0.596],
      ],
      0.021,
      cane,
    );
    m.rod([x, 0.232, 0.217], [x, 0.166, 0.588], 0.015, cane);
    m.rod([x, 0.285, 0.214], [x, 0.609, -0.373], 0.013, dark);
    for (let i = 0; i < 6; i++) {
      m.ring([x, 0.344 + i * 0.007, 0.209], 0.024, 0.0037, twine, "y", 10);
      m.ring([x, 0.58 + i * 0.007, -0.34 - i * 0.004], 0.025, 0.0037, twine, "y", 10);
      m.ring([x, 0.068 + i * 0.008, 0.236], 0.023, 0.0036, dark, "y", 10);
    }
  }
  for (const [y, z] of [
    [0.937, -0.5],
    [0.345, -0.234],
    [0.119, -0.289],
    [0.154, 0.228],
    [0.149, 0.584],
  ] as const) {
    m.rod([-0.275, y, z], [0.275, y, z], 0.019, dark);
  }
  for (let i = 0; i < 43; i++) {
    const u = i / 42;
    const y =
      u < 0.45
        ? 1.008 - 1.43 * u
        : u < 0.78
          ? 0.371 + 0.029 * Math.cos(u * 15)
          : 0.387 - 0.218 * ((u - 0.78) / 0.22);
    const z = u < 0.45 ? -0.527 + 0.706 * u : u < 0.78 ? -0.207 + 1.55 * (u - 0.45) : 0.305 + 1.365 * (u - 0.78);
    const a = u < 0.45 ? 0.46 : u < 0.78 ? 1.57 : 0.925;
    m.box([0, y, z], [0.498, 0.035, 0.014], i % 4 === 1 ? 0xc69859 : i % 5 === 3 ? 0xad7842 : 0xd0a466, 0, 0, -a);
    if (i % 9 === 1) m.box([0.031 * Math.cos(i), y + 0.008, z + 0.009], [0.005, 0.031, 0.011], dark, 0, 0, -a);
  }
  return m;
}

function tea(p: Model, x: number, y: number, z: number) {
  p.rod([x, y, z], [x, y + 0.112, z], 0.047, ivory);
  p.ring([x, y + 0.112, z], 0.0475, 0.0034, indigo, "y");
  p.ring([x, y + 0.008, z], 0.046, 0.0025, indigo, "y");
  p.rod([x, y + 0.111, z], [x, y + 0.113, z], 0.043, 0x71452a);
  p.curve(
    [
      [x + 0.04, y + 0.091, z],
      [x + 0.08, y + 0.093, z],
      [x + 0.076, y + 0.036, z],
      [x + 0.04, y + 0.023, z],
    ],
    0.008,
    ivory,
  );
  for (let i = 0; i < 5; i++)
    p.ball(
      [x + 0.01 * Math.cos((i * tau) / 5), y + 0.061 + 0.011 * Math.sin((i * tau) / 5), z + 0.046],
      [0.008, 0.008, 0.003],
      0xb94439,
      5,
    );
  p.curve(
    [
      [x - 0.005, y + 0.051, z + 0.046],
      [x - 0.013, y + 0.045, z + 0.044],
      [x - 0.007, y + 0.027, z + 0.046],
    ],
    0.0017,
    0x567647,
    6,
  );
}

function palm(p: Model, x: number, y: number, z: number) {
  p.ball([x, y, z], [0.119, 0.006, 0.13], 0xd6ac68, 18);
  p.rod([x, y + 0.004, z + 0.257], [x, y + 0.004, z + 0.048], 0.009, dark, 0.003);
  for (let i = -15; i <= 15; i++) {
    const a = i * 0.157;
    const dx = 0.114 * Math.sin(a),
      dz = -0.126 * Math.cos(a);
    p.rod([x, y + 0.007, z + 0.117], [x + dx, y + 0.004, z + dz], 0.0023, i % 3 ? 0xede0ac : 0xad7e3f, 0.001);
  }
  p.curve(
    Array.from({ length: 29 }, (_, i) => [
      x + 0.119 * Math.sin((tau * i) / 28),
      y,
      z - 0.129 * Math.cos((tau * i) / 28),
    ]),
    0.004,
    dark,
    40,
  );
}

function radio(s: Surfaces, table: T.Object3D) {
  const r = new Model(),
    trim = new Model();
  r.box([0, 0.092, 0], [0.26, 0.168, 0.095], 0x6b4933);
  for (let i = 0; i < 14; i++) r.box([0.02, 0.047 + i * 0.008, -0.048], [0.121, 0.003, 0.002], 0x38281f);
  for (const side of [-1, 1]) {
    for (const y of [0.022, 0.16]) trim.ball([side * 0.117, y, -0.048], [0.004, 0.004, 0.002], 0x877769, 6);
    for (let i = 0; i < 7; i++) r.box([0.131 * side, 0.083 + i * 0.009, 0], [0.002, 0.003, 0.045], 0x38281f);
  }
  r.box([0, 0.094, 0.049], [0.245, 0.149, 0.009], 0x342c25);
  for (let i = 0; i < 17; i++) {
    r.box([-0.043, 0.025 + 0.0085 * i, 0.055], [0.137, 0.004, 0.004], 0xa89372);
    if (i % 4 === 0) r.box([0.069, 0.138 - 0.006 * i, 0.057], [0.072, 0.001, 0.004], 0xc9b984);
  }
  for (let i = 0; i < 23; i++)
    r.box([0.036 + 0.003 * i, 0.12, 0.058], [0.001, i % 4 ? 0.005 : 0.013, 0.004], 0xd7ca99);
  trim.box([0.072, 0.113, 0.06], [0.002, 0.057, 0.005], 0xd2462e);
  for (const x of [-0.107, 0.107]) {
    r.box([x, 0.006, 0], [0.032, 0.012, 0.071], 0x27231e);
    trim.rod([x, 0.17, 0], [x, 0.217, 0], 0.005, 0xa59a8b);
  }
  r.box([0, 0.219, 0], [0.226, 0.013, 0.018], 0x372a20);
  for (const x of [0.054, 0.096]) {
    trim.rod([x, 0.048, 0.054], [x, 0.048, 0.066], 0.017, 0xafab9f);
    r.rod([x, 0.048, 0.063], [x, 0.048, 0.075], 0.014, 0x352e29);
  }
  trim.rod([-0.09, 0.176, -0.035], [0.185, 0.492, -0.041], 0.003, 0xbdc4bb, 0.0014);
  trim.ball([0.185, 0.492, -0.041], [0.004, 0.004, 0.004], 0xb6b1a1, 6);
  const casing = r.mesh(s.lacquer, table, [0.144, 0.603, 0.188]);
  casing.rotation.y = -1.93;
  trim.mesh(s.metal, casing);
  const signal = new T.Mesh(new T.SphereGeometry(0.004, 8, 5), new T.MeshStandardMaterial({ color: 0x803522 }));
  signal.position.set(0.032, 0.154, 0.059);
  casing.add(signal);
  const switchPlate = new Model();
  switchPlate.box([0, 0, 0], [0.024, 0.01, 0.024], ivory);
  const toggle = switchPlate.mesh(s.lacquer, casing, [0.091, 0.18, -0.021]);
  return (on: boolean) => {
    signal.material.emissive.setHex(on ? 0xff7134 : 0x120300);
    toggle.position.y = on ? 0.176 : 0.183;
  };
}

function watermelon(m: Model, x: number, z: number, yaw: number) {
  // A wedge standing on the curved rind. Vary slice angle, seed count and hue.
  const at = (a: number, r: number, b: number): Point => [
    x + Math.cos(yaw) * Math.sin(a) * r + Math.sin(yaw) * b,
    0.76 - r * Math.cos(a),
    z - Math.sin(yaw) * Math.sin(a) * r + Math.cos(yaw) * b,
  ];
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.069;
    m.box(at(a, 0.132, 0), [0.01, 0.008, 0.038], i % 5 ? 0x46632a : 0x6b822e, yaw, a);
    m.box(at(a, 0.122, 0), [0.009, 0.013, 0.038], 0xe1dd9a, yaw, a);
    m.box(at(a, 0.058, 0), [0.009, 0.118, 0.038], 0xe34c41, yaw, a);
    if (i % 2) {
      for (const s of [-1, 1])
        m.ball(at(a, 0.079 + 0.024 * Math.sin(i * 2), s * 0.019), [0.002, 0.004, 0.002], 0x34261e, 5);
    }
  }
}

function supper(w: World, s: Surfaces) {
  const table = new T.Group();
  table.position.set(-0.2, 0, -82.6);
  w.scene.add(table);
  w.block(-0.2, -82.6, 0.403);
  s.contact(table, [0, 0.005, 0], 1.39, 1.31);
  const t = new Model(),
    dishes = new Model();
  for (let i = -4; i <= 4; i++) t.box([0, 0.578, 0.071 * i], [0.719, 0.046, 0.07], i % 2 ? 0x8c603d : 0x895439);
  for (const side of [-1, 1]) {
    t.box([0.271 * side, 0.521, 0], [0.041, 0.074, 0.557], wood);
    t.box([0, 0.521, 0.267 * side], [0.558, 0.074, 0.038], wood);
    for (const dir of [-1, 1])
      t.rod(
        [side * 0.223, 0, dir * 0.218],
        [-side * 0.25, 0.552, dir * 0.218 + side * 0.04],
        0.026,
        wood,
        0.025,
        4,
      );
    t.rod([side * 0.179, 0.059, -0.22], [side * 0.179, 0.059, 0.22], 0.018, wood);
    dishes.rod([0, 0.29, 0.17 * side], [0, 0.29, 0.277 * side], 0.014, 0x79675a);
  }
  dishes.rod([0.115, 0.603, -0.102], [0.115, 0.621, -0.102], 0.127, ivory, 0.159);
  dishes.rod([0.115, 0.621, -0.102], [0.115, 0.625, -0.102], 0.158, ivory);
  dishes.ring([0.115, 0.625, -0.102], 0.16, 0.004, indigo, "y", 42);
  watermelon(dishes, 0.122, -0.184, 0.11);
  watermelon(dishes, 0.092, -0.127, 0.32);
  watermelon(dishes, 0.138, -0.056, -0.26);
  tea(dishes, -0.251, 0.603, -0.167);
  palm(t, -0.187, 0.617, 0.058);
  t.mesh(s.wood, table);
  dishes.mesh(s.lacquer, table);
  const glass = new Model();
  glass.skin(
    [
      [0, 0.031, 0.031],
      [0.013, 0.035, 0.035],
      [0.139, 0.039, 0.039],
      [0.14, 0.036, 0.036],
      [0.015, 0.031, 0.031],
    ],
    0xbce2d9,
  );
  glass.ring([0, 0.14, 0], 0.037, 0.003, 0xfbfffb, "y");
  glass.rod([0, 0.012, 0], [0, 0.074, 0], 0.033, 0xbfc9b9);
  glass.mesh(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.17,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    table,
    [-0.078, 0.602, -0.205],
  );
  return radio(s, table);
}

function stool(m: Model) {
  for (let i = 0; i < 5; i++)
    m.box([0, 0.334, 0.066 * (i - 2)], [0.399, 0.037, 0.064], i % 2 ? 0x89532f : 0x98623e);
  for (const side of [-1, 1]) {
    m.box([0, 0.285, 0.128 * side], [0.347, 0.053, 0.026], wood);
    for (const sign of [-1, 1])
      m.rod([0.157 * side, 0, sign * 0.124], [0.136 * side, 0.319, sign * 0.119], 0.021, 0x75462e, 0.028, 4);
    m.rod([0.148 * side, 0.109, 0.12], [0.148 * side, 0.109, -0.12], 0.015, wood);
  }
}

function flask() {
  const m = new Model();
  m.skin(
    [
      [0, 0.065, 0.065],
      [0.013, 0.076, 0.076],
      [0.03, 0.07, 0.07],
      [0.292, 0.07, 0.07],
      [0.317, 0.062, 0.062],
      [0.348, 0.04, 0.04],
    ],
    0xbb482c,
  );
  m.rod([0, 0.345, 0], [0, 0.398, 0], 0.044, 0xdeb980);
  m.rod([0, 0.398, 0], [0, 0.402, 0], 0.024, 0x7c6545);
  m.curve(
    [
      [0.055, 0.108, 0],
      [0.115, 0.123, 0],
      [0.104, 0.293, 0],
      [0.043, 0.308, 0],
    ],
    0.012,
    0xb0663e,
  );
  for (const h of [0.024, 0.042, 0.279, 0.297]) m.ring([0, h, 0], 0.07, 0.003, 0xc69d6a, "y");
  for (let i = 0; i < 7; i++)
    m.ball(
      [0.021 * Math.sin((tau * i) / 7), 0.175 + 0.022 * Math.cos((tau * i) / 7), 0.066],
      [0.015, 0.012, 0.005],
      0xf2cd81,
      6,
    );
  return m;
}

export function furnishings(w: World, s: Surfaces) {
  const chair = recliningChair().mesh(s.wood, w.scene, [-0.92, 0, -83]);
  chair.rotation.y = 0.112;
  s.contact(chair, [0, 0.005, -0.041], 1.33, 1.61);
  function recliner(x: number, z: number, angle: number) {
    const copy = chair.clone();
    copy.position.set(x, 0, z);
    copy.rotation.y = angle;
    w.scene.add(copy);
    for (let i = -1; i <= 1; i++)
      w.block(x + 0.343 * i * Math.sin(angle), z + 0.343 * i * Math.cos(angle), 0.291);
  }
  recliner(-1.282, -3.35, 2.8);
  recliner(-4.735, -52.8, 0.94);
  for (let i = -1; i <= 1; i++) w.block(-0.92, -83 + 0.349 * i, 0.29);
  const seat = new Model();
  stool(seat);
  palm(seat, -0.028, 0.357, 0.013);
  const low = seat.mesh(s.wood, w.scene, [-1.073, 0, -4.404]);
  low.rotation.y = 0.18;
  const cup = new Model();
  tea(cup, 0.129, 0.356, -0.114);
  cup.mesh(s.lacquer, low);
  w.block(-1.073, -4.404, 0.25);
  flask().mesh(s.lacquer, w.scene, [-1.426, 0, -4.34]);
  flask().mesh(s.lacquer, w.scene, [-0.41, 0, -82.958]);
  for (const [x, z, yaw] of [
    [-7.62, -32.62, 2.64],
    [-4.12, -53.33, 0.91],
    [2.89, -88.7, -0.481],
  ] as const) {
    const copy = low.clone();
    copy.position.set(x, 0, z);
    copy.rotation.y = yaw;
    w.scene.add(copy);
    w.block(x, z, 0.249);
  }
  return supper(w, s);
}

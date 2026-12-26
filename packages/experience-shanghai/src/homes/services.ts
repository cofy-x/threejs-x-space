import * as T from "three";
import type { Frame } from "./frame";

function broom(f: Frame) {
  const umber = 0xb18956;
  f.rod([0.16, 0.18, 0.278], [-0.068, 1.41, 0.129], 0.019, umber);
  for (let i = -9; i <= 9; i++) {
    const div = i / 9;
    f.rod(
      [0.126 + div * 0.039, 0.298, 0.25],
      [0.206 + div * 0.142, 0.023 + 0.011 * Math.sin(i), 0.311 + 0.015 * Math.sin(2 * i)],
      0.008,
      i % 3 === 0 ? 0x866539 : 0xbb955f,
      0.012,
    );
  }
  for (let j = 0; j < 3; j++)
    f.rod([0.076, 0.264 - 0.019 * j, 0.271], [0.198, 0.26 - 0.019 * j, 0.276], 0.008, 0x825234);
  f.box(-0.115, 0.04, 0.265, 0.263, 0.039, 0.314, 0x486559);
  f.box(-0.115, 0.104, 0.121, 0.264, 0.136, 0.019, 0x354a3c);
  f.rod([-0.115, 0.145, 0.12], [-0.177, 0.749, 0.055], 0.012, 0x383a32);
  const [x, , z] = f.at(0.045, 0, 0.236);
  f.w.block(x, z, 0.174);
}

function stove(f: Frame) {
  f.post(0, 0, 0.28, 0.153, 0.365, 0x584639, 0.174);
  f.post(0, 0.361, 0.28, 0.185, 0.037, 0x2e302d);
  f.post(0, 0.396, 0.28, 0.156, 0.011, 0x1f1d19);
  f.box(0, 0.106, 0.443, 0.135, 0.106, 0.021, 0x28241d);
  f.post(0, 0.409, 0.28, 0.136, 0.171, 0x878a83);
  f.post(0, 0.574, 0.28, 0.148, 0.03, 0x606463, 0.1);
  f.post(0, 0.601, 0.28, 0.037, 0.036, 0x312624);
  f.rod([0.101, 0.444, 0.28], [0.219, 0.61, 0.28], 0.049, 0x696e67, 0.027);
  for (let i = -4; i < 4; i++) {
    const at = (q: number): [number, number, number] => [
      0.135 * Math.sin(q * 0.393),
      0.536 + 0.19 * Math.cos(q * 0.393),
      0.28,
    ];
    f.rod(at(i), at(i + 1), 0.013, 0x392f25);
  }
  f.post(-0.301, 0.002, 0.24, 0.119, 0.247, 0x996737, 0.135);
  for (let j = 0; j < 4; j++) f.post(-0.301, 0.061 * j + 0.01, 0.24, 0.126 + j * 0.005, 0.016, 0x69503a);
  f.post(-0.301, 0.248, 0.24, 0.115, 0.004, 0x322821);
  const [x, , z] = f.at(-0.112, 0, 0.274);
  f.w.block(x, z, 0.246);
}

function wash(f: Frame) {
  const metal = 0x686458;
  f.rod([-0.44, 0.663, 0.077], [0.614, 0.663, 0.077], 0.017, metal);
  f.rod([-0.44, 0.64, 0.077], [-0.44, 2.846, 0.077], 0.015, metal);
  f.post(0.594, 0.095, 0.077, 0.018, 0.869, metal);
  f.rod([0.594, 0.943, 0.077], [0.594, 0.943, 0.311], 0.023, f.m.iron);
  f.post(0.594, 0.893, 0.311, 0.022, 0.051, f.m.iron);
  f.post(0.594, 0.961, 0.242, 0.013, 0.043, f.m.iron);
  f.rod([0.542, 1.006, 0.242], [0.646, 1.006, 0.242], 0.012, metal);
  for (const dx of [-0.441, 0.594]) {
    for (const y of [0.7, 0.573]) f.box(dx, y, 0.05, 0.088, 0.021, 0.087, 0x64513f);
  }
  f.post(0.579, 0.003, 0.312, 0.125, 0.314, 0x487e79, 0.157);
  f.post(0.579, 0.309, 0.312, 0.162, 0.014, 0x315c58);
  f.post(0.579, 0.324, 0.312, 0.145, 0.004, 0x354649);
  f.box(0.012, 0.079, 0.344, 0.631, 0.134, 0.372, 0x8d806d);
  f.post(-0.035, 0.149, 0.348, 0.163, 0.113, 0xe2dbc0, 0.217);
  f.post(-0.035, 0.261, 0.348, 0.221, 0.012, 0x285074);
  f.post(-0.035, 0.273, 0.348, 0.214, 0.004, 0xc7c9b7);
  f.box(-0.258, 0.317, 0.151, 0.258, 0.623, 0.047, 0xb59865, 0.073, -0.318);
  for (let i = 0; i < 14; i++) {
    f.box(-0.258, 0.131 + 0.03 * i, 0.243 - 0.01 * i, 0.211, 0.01, 0.027, 0xc7a575, 0.073, -0.318);
  }
  for (const u of [-0.213, 0.191, 0.587]) {
    const [x, , z] = f.at(u, 0, 0.312);
    f.w.block(x, z, 0.23);
  }
}

function vent(f: Frame) {
  const color = 0xaba68c;
  f.box(0, 2.19, 0.248, 0.377, 0.377, 0.114, color);
  f.rod([0, 2.19, 0.288], [0, 2.19, 0.317], 0.164, 0x2c302b);
  const group = f.group(0, 2.19, 0.337);
  const geometry = new T.SphereGeometry(0.078, 8, 5);
  const material = new T.MeshStandardMaterial({ color: 0xb1b09c });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const part = new T.Mesh(geometry, material);
    part.position.set(0.071 * Math.cos(angle), 0.071 * Math.sin(angle), 0);
    part.scale.set(1, 0.536, 0.17);
    part.rotation.set(0.363, 0, angle, "ZXY");
    part.castShadow = part.receiveShadow = true;
    part.userData.dynamic = true;
    group.add(part);
  }
  f.tick.push((time) => {
    group.rotation.z = 5.91 * time;
  });
  f.ball(0, 2.19, 0.357, 0.091, 0.091, 0.047, 0x808575);
  f.ring(0, 2.19, 0.364, 0.178, 0.009, color, 20);
  for (let j = -3; j <= 3; j++) {
    const h = Math.sqrt(0.178 * 0.178 - (0.046 * j) ** 2);
    f.rod([j * 0.046, 2.19 - h, 0.38], [j * 0.046, 2.19 + h, 0.38], 0.005, 0x6e7369);
  }
}

export function services(root: Frame) {
  const side = (x: number, s: number) => root.face(x, -s, (-Math.sign(x) * Math.PI) / 2);
  broom(side(-2.45, 5.521));
  broom(side(-8, 40.931));
  broom(side(6, 60.101));
  broom(side(-1.7, 64.284));
  stove(side(-6.05, 33.18));
  stove(side(3.3, 87.791));
  wash(side(3, 32.663));
  wash(side(-6, 57.394));
  wash(side(4.8, 63.821));
  vent(side(-2.45, 8.875));
  vent(side(-8, 41.955));
  vent(side(3.3, 82.925));
}

import type { World } from "../world";
import { Model, tau, type Surfaces } from "./model.ts";

const blue = 0x376787,
  cane = 0xba894e,
  amber = 0x926233,
  dark = 0x352f28,
  iron = 0x9a9589,
  cream = 0xe9e1c6;

// The narrow pole bed doubles as a table. Cut cane slats sit inside the
// stout border, held by three cross rails and a pair of woven bindings.
function summerBed() {
  const m = new Model();
  for (const d of [-1, 1]) {
    const x = 0.354 * d;
    m.rod([x, 0.409, -0.921], [x, 0.409, 0.921], 0.034, cane);
    m.rod([x, 0.145, -0.787], [x, 0.145, 0.787], 0.021, amber);
    for (const sign of [-1, 1]) {
      const z = 0.78 * sign;
      m.rod([x, 0.003, z], [x, 0.405, z], 0.039, cane);
      m.rod([x * 0.95, 0.362, z], [x * 0.95, 0.148, z * 0.65], 0.016, amber);
      m.ring([x, 0.142, z], 0.04, 0.006, dark, "y", 10);
      for (let j = 0; j < 3; j++) m.ring([x, 0.327 + j * 0.012, z], 0.04, 0.005, amber, "y", 10);
    }
    for (let i = 0; i < 7; i++) m.ring([x, 0.409, -0.8 + i * 0.251], 0.034, 0.004, amber);
  }
  for (const z of [-0.88, 0, 0.88]) {
    m.rod([-0.366, 0.375, z], [0.366, 0.375, z], 0.022, amber);
    if (z !== 0) m.rod([-0.35, 0.41, z], [0.35, 0.41, z], 0.031, cane);
  }
  for (let i = 0; i < 62; i++)
    m.box(
      [0, 0.41, (i - 30.5) * 0.0272],
      [0.665, 0.019, 0.0255],
      i % 6 === 0 ? 0xb68041 : i % 4 === 1 ? 0xcb9856 : 0xd6a568,
    );
  for (const x of [-0.292, -0.112, 0.112, 0.292]) m.box([x, 0.419, 0], [0.005, 0.003, 1.695], amber);
  // Narrow, rolled summer pillow and an unbuttoned cotton cover.
  m.rod([-0.267, 0.504, -0.658], [0.265, 0.504, -0.658], 0.086, 0xb07438, 0.086, 20);
  for (let j = 0; j < 17; j++) {
    const a = (j * tau) / 17;
    m.rod(
      [-0.267, 0.504 + 0.086 * Math.cos(a), -0.658 + 0.086 * Math.sin(a)],
      [0.265, 0.504 + 0.086 * Math.cos(a), -0.658 + 0.086 * Math.sin(a)],
      0.003,
      0x83522a,
    );
  }
  for (const x of [-0.246, 0.246]) m.ring([x, 0.504, -0.658], 0.088, 0.012, 0xbf5741, "x");
  m.box([0.06, 0.435, -0.379], [0.36, 0.03, 0.211], 0xdad5b7, 0.062);
  m.box([0.045, 0.461, -0.366], [0.351, 0.027, 0.21], 0xf1e6d1, 0.104);
  for (const x of [0.01, 0.164]) {
    m.ball([x + 0.328, 0.012, 0.162], [0.067, 0.014, 0.127], 0x483c33);
    m.ball([x + 0.328, 0.025, 0.162], [0.065, 0.011, 0.125], 0x947855);
    m.curve(
      [
        [x + 0.265, 0.024, 0.115],
        [x + 0.322, 0.078, 0.096],
        [x + 0.39, 0.024, 0.121],
      ],
      0.013,
      0x443628,
    );
  }
  return m;
}

function washtub() {
  const m = new Model();
  for (const d of [-1, 1]) {
    for (const dir of [-1, 1])
      m.rod([0.154 * d, 0, 0.145 * dir], [0.126 * d, 0.403, 0.127 * dir], 0.023, amber, 0.027, 5);
    m.rod([0.149 * d, 0.157, -0.14], [0.149 * d, 0.157, 0.14], 0.013, amber);
  }
  m.box([0, 0.409, 0], [0.369, 0.038, 0.347], 0x876039);
  m.skin(
    [
      [0.429, 0.131, 0.131],
      [0.45, 0.147, 0.147],
      [0.559, 0.218, 0.218],
      [0.565, 0.215, 0.215],
      [0.46, 0.136, 0.136],
    ],
    cream,
    0,
    32,
  );
  m.ring([0, 0.562, 0], 0.219, 0.008, blue, "y", 34);
  m.ring([0, 0.523, 0], 0.195, 0.004, blue, "y", 34);
  m.rod([0, 0.469, 0], [0, 0.49, 0], 0.164, 0xa3ada1);
  m.box([0, 0.581, 0.007], [0.167, 0.02, 0.592], 0xb6874e, 0, 0, -0.014);
  for (let i = 0; i < 22; i++)
    m.box([0, 0.592, -0.24 + 0.019 * i], [0.148, 0.011, 0.014], i % 2 === 0 ? 0xc6975e : 0xc9995f);
  m.box([-0.017, 0.597, 0.238], [0.083, 0.013, 0.029], 0x876137);
  m.box([0.019, 0.617, 0.136], [0.085, 0.041, 0.068], 0xd5ba73, 0.177);
  // A strip of wet cloth hangs over the rim.
  for (let i = 0; i < 10; i++) {
    const x = 0.216 + 0.006 * Math.sin(i * 0.95),
      z = (i - 4.5) * 0.015;
    m.curve(
      [
        [0.117, 0.494, z],
        [x - 0.041, 0.573, z],
        [x, 0.581, z],
        [x + 0.014, 0.461, z],
        [x + 0.018, 0.318 + 0.017 * Math.sin(i * 0.6), z],
      ],
      0.011,
      i === 2 || i === 7 ? 0x43546f : 0x99b0bc,
      10,
    );
  }
  return m;
}

function bucket(color: number) {
  const m = new Model();
  m.skin(
    [
      [0.002, 0.101, 0.101],
      [0.286, 0.143, 0.143],
      [0.296, 0.141, 0.141],
      [0.295, 0.134, 0.134],
      [0.063, 0.097, 0.097],
    ],
    color,
    0,
    22,
  );
  m.ring([0, 0.292, 0], 0.142, 0.007, color, "y");
  m.rod([0, 0.103, 0], [0, 0.11, 0], 0.109, 0x424640);
  m.curve(
    [
      [-0.143, 0.262, 0],
      [-0.13, 0.398, 0],
      [0, 0.434, 0],
      [0.13, 0.398, 0],
      [0.143, 0.262, 0],
    ],
    0.004,
    iron,
    16,
  );
  m.rod([-0.047, 0.431, 0], [0.047, 0.431, 0], 0.011, dark);
  return m;
}

function broom() {
  const m = new Model();
  m.rod([0, 0.129, 0], [-0.157, 1.343, 0.071], 0.016, cane);
  for (let i = -11; i <= 11; i++) {
    const x = 0.013 * Math.sin(i * 2.4);
    m.rod(
      [x, 0.017 + 0.004 * Math.sin(i), i * 0.013],
      [-0.036, 0.379, i * 0.0024],
      0.009,
      i % 3 ? 0xac883f : 0x886232,
      0.003,
    );
  }
  for (let i = 0; i < 5; i++)
    m.box([-0.017, 0.194 + i * 0.02, 0], [0.061, 0.01, 0.196 - 0.018 * i], i < 3 ? 0x88572d : 0x633717);
  return m;
}

function lunchBasket() {
  const m = new Model();
  for (let i = 0; i < 12; i++)
    m.ring([0, 0.012 + i * 0.013, 0], 0.129 + 0.004 * i, 0.007, i % 3 ? cane : amber, "y", 18);
  for (let i = 0; i < 18; i++) {
    const x = Math.sin((i * tau) / 18),
      z = Math.cos((i * tau) / 18);
    m.rod([x * 0.13, 0.004, z * 0.13], [x * 0.175, 0.158, z * 0.175], 0.005, amber);
  }
  m.curve(
    [
      [-0.171, 0.119, 0],
      [-0.158, 0.23, 0],
      [0, 0.325, 0],
      [0.158, 0.23, 0],
      [0.171, 0.119, 0],
    ],
    0.009,
    cane,
    15,
  );
  m.rod([0, 0.051, 0], [0, 0.077, 0], 0.141, 0x5a4128);
  for (let i = 0; i < 6; i++)
    m.ball(
      [0.09 * Math.sin(i * 2), 0.113 + i * 0.006, 0.088 * Math.cos(i * 2)],
      [0.051, 0.052, 0.051],
      i % 2 ? 0xe75330 : 0x698443,
      8,
    );
  for (let i = 0; i < 6; i++)
    m.rod(
      [0.006, 0.101, 0.01 * i],
      [0.146 + 0.011 * i, 0.306, 0.058 * i],
      0.017,
      i % 2 ? 0x41834d : 0x779257,
      0.008,
    );
  return m;
}

function tricycle() {
  const m = new Model(),
    red = 0xaa3a26;
  for (const side of [-1, 1]) {
    const z = side * 0.191;
    m.ring([-0.218, 0.112, z], 0.095, 0.017, dark);
    m.rod([-0.218, 0.112, z - 0.02], [-0.218, 0.112, z + 0.02], 0.079, cream);
    m.rod([-0.218, 0.112, z - 0.024], [-0.218, 0.112, z + 0.024], 0.048, red);
    m.rod([-0.218, 0.112, z], [0, 0.219, 0], 0.012, red);
    m.rod([0.245, 0.154, side * 0.033], [0.153, 0.418, side * 0.023], 0.013, red);
    m.rod([0.245, 0.154, side * 0.041], [0.245 + side * 0.069, 0.154, side * 0.048], 0.008, iron);
    m.box([0.245 + side * 0.069, 0.154, side * 0.081], [0.045, 0.018, 0.07], dark);
    m.curve(
      [
        [0.135, 0.474, 0],
        [0.126, 0.49, 0.131 * side],
        [0.066, 0.49, 0.16 * side],
      ],
      0.012,
      iron,
    );
    m.rod([0.106, 0.49, 0.14 * side], [0.04, 0.49, 0.166 * side], 0.016, cream);
  }
  m.rod([-0.218, 0.112, -0.192], [-0.218, 0.112, 0.192], 0.011, iron);
  m.box([-0.218, 0.15, 0], [0.11, 0.025, 0.306], red);
  m.ring([0.245, 0.154, 0], 0.135, 0.019, dark);
  m.ring([0.245, 0.154, 0], 0.116, 0.009, iron);
  for (let i = 0; i < 12; i++)
    m.rod(
      [0.245, 0.154, 0],
      [0.245 + 0.116 * Math.cos((i * tau) / 12), 0.154 + 0.116 * Math.sin((i * tau) / 12), 0],
      0.003,
      iron,
    );
  m.rod([0.245, 0.154, -0.046], [0.245, 0.154, 0.046], 0.016, red);
  m.curve(
    [
      [-0.219, 0.114, 0],
      [-0.112, 0.221, 0],
      [0.06, 0.254, 0],
      [0.188, 0.344, 0],
    ],
    0.022,
    red,
  );
  m.rod([0.18, 0.318, 0], [0.136, 0.474, 0], 0.019, iron);
  m.rod([-0.083, 0.224, 0], [-0.083, 0.302, 0], 0.015, iron);
  m.ball([-0.08, 0.308, 0], [0.108, 0.032, 0.094], 0x4c3925);
  return m;
}

export function outside(w: World, s: Surfaces) {
  function put(m: Model, x: number, z: number, yaw: number, r: number, paint = s.wood) {
    const part = m.mesh(paint, w.scene, [x, 0, z]);
    part.rotation.y = yaw;
    w.block(x, z, r);
    s.contact(part, [0, 0.006, 0], r * 3.32, r * 3.32);
    return part;
  }
  const bed = put(summerBed(), -1.65, -12.665, 0.061, 0.372);
  for (const dz of [-0.62, 0.62]) {
    w.block(-1.65, -12.665 + dz, 0.372);
    s.contact(bed, [0, 0.005, dz], 1.64, 1.373);
  }
  lunchBasket().mesh(s.wood, bed, [-0.067, 0.422, 0.43]);
  put(washtub(), -1.839, -8.667, 0.092, 0.25);
  put(bucket(0xb63627), -1.467, -8.198, 1.3, 0.146, s.lacquer);
  put(broom(), -2.188, -9.36, 0.12, 0.112);
  put(tricycle(), 1.653, -13.64, 1.03, 0.286, s.lacquer);
  put(lunchBasket(), -1.33, -22.07, 1.04, 0.17);
  put(broom(), -1.719, -22.34, -0.465, 0.103);
  put(bucket(blue), 1.977, -23.188, 0.237, 0.147, s.lacquer);
  put(bucket(0x925846), -6.42, -36.25, -0.465, 0.139, s.lacquer);
  put(lunchBasket(), -7.683, -36.88, 0.18, 0.173);
  put(washtub(), 4.969, -52.923, 2.792, 0.252);
  put(bucket(0x42868d), 4.427, -52.785, 1.9, 0.14, s.lacquer);
  put(broom(), 5.758, -53.162, Math.PI, 0.11);
  put(tricycle(), 3.47, -58.18, 2.494, 0.341, s.lacquer);
  put(bucket(0xab3325), -4.827, -58.961, 0.47, 0.147, s.lacquer);
  put(lunchBasket(), -4.24, -52.07, 0.92, 0.174);
  put(washtub(), -1.036, -65.79, 0.21, 0.254);
  put(broom(), -1.427, -66.29, -0.181, 0.106);
  put(bucket(0x32718c), 2.79, -86.734, 0.48, 0.143, s.lacquer);
}

import { contactPlane } from "./contacts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Point, World } from "../world";
import { painted } from "./craft";

export function vessel(w: World, at: Point, section: [number, number][], finish: T.Material) {
  const shape = section.map(([x, y]) => new T.Vector2(x, y));
  const m = new T.Mesh(new T.LatheGeometry(shape, 40), finish);
  m.castShadow = m.receiveShadow = true;
  m.position.set(...at);
  w.scene.add(m);
  return m;
}

// A pinch along the top joins the two sides of a plump crescent. Fold amplitude
// increases near the seam. The back wrapper is the smoother of the two.
function dumpling(seed: number) {
  const around = 20,
    across = 32;
  const g = new T.PlaneGeometry(1, 1, across, around);
  const p = g.getAttribute("position");
  const phase = seed * 2.15;
  for (let i = 0; i < p.count; i++) {
    const t = (2 * (i % (across + 1))) / across - 1,
      a = (Math.floor(i / (across + 1)) * Math.PI * 2) / around;
    const v = 0.5 + 0.5 * Math.cos(a);
    const center = Math.sqrt(1 - t * t);
    const fold = Math.sin(phase + t * (19.5 + 2.4 * Math.cos(phase)) + 0.71 * v);
    const width = 0.019 * (1 + 0.12 * Math.cos(seed));
    const ridge = Math.pow(v, 4);
    const x = t * 0.044 + ridge * 0.0014 * fold;
    const y =
      0.003 +
      (0.009 + 0.026 * center) * v +
      0.007 * t * t +
      0.002 * ridge * Math.sin(phase + t * 14);
    const pinch = 1 - 0.65 * Math.pow(v, 2.5);
    const z =
      0.029 * t * t +
      width * Math.sin(a) * pinch * center +
      0.005 * ridge * fold * center +
      0.002 * v * Math.sin(phase);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function plate(w: World, x: number, y: number, z: number, seed: number) {
  const map = painted(512, 128, (c) => {
    c.fillStyle = "#eee8da";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#3b6592";
    for (const [v, h] of [
      [34, 2],
      [39, 1],
      [73, 2],
      [81, 1],
    ] as const)
      c.fillRect(0, v, 512, h);
    for (let i = 0; i < 32; i++) {
      c.beginPath();
      c.ellipse(i * 16 + 8, 55, 4, 7, 0.48, 0, 6.284);
      c.fill();
    }
  });
  const glaze = new T.MeshStandardMaterial({ map, roughness: 0.21 });
  vessel(
    w,
    [x, y, z],
    [
      [0.001, 0],
      [0.084, 0.001],
      [0.104, 0.008],
      [0.151, 0.028],
      [0.153, 0.031],
      [0.15, 0.033],
      [0.1, 0.013],
      [0.074, 0.009],
      [0.001, 0.009],
    ],
    glaze,
  );
  const pile: T.BufferGeometry[] = [];
  for (let i = 0; i < 15; i++) {
    const a = (i * 2 * Math.PI) / (i < 9 ? 9 : 5) + seed;
    const radius = (i < 9 ? 0.101 : i < 14 ? 0.051 : 0) + 0.003 * Math.sin(33 * i);
    const d = dumpling(seed + i);
    d.scale(1 + 0.061 * Math.sin(14 * i), 1 + 0.09 * Math.cos(9 * i), 1);
    d.rotateX(-0.24 + 0.23 * Math.sin(i * 16 + seed));
    d.rotateZ(0.12 * Math.cos(i * 9 + seed));
    d.rotateY(-a + Math.PI / 2 + 0.3 * Math.cos(i * 17));
    d.translate(
      x + radius * Math.cos(a),
      y + (i < 9 ? 0.014 : i < 14 ? 0.029 : 0.044),
      z + radius * Math.sin(a),
    );
    pile.push(d);
  }
  const m = new T.Mesh(
    mergeGeometries(pile),
    new T.MeshStandardMaterial({ color: 0xf8e8c5, roughness: 0.33, side: T.DoubleSide }),
  );
  m.receiveShadow = m.castShadow = true;
  w.scene.add(m);
  w.smoke([x, y + 0.069, z], "steam", 0.46);
}

export function mug(w: World, x: number, y: number, z: number, hot = false) {
  w.rod([x, y, z], [x, y + 0.104, z], 0.047, 0xede8dc);
  w.rod([x, y + 0.096, z], [x, y + 0.102, z], 0.048, 0x8c2117);
  w.rod([x, y + 0.104, z], [x, y + 0.106, z], 0.043, 0x825738);
  w.rod([x + 0.04, y + 0.084, z], [x + 0.073, y + 0.084, z], 0.006, 0xd7d8c8);
  w.rod([x + 0.04, y + 0.021, z], [x + 0.073, y + 0.021, z], 0.006, 0xd7d8c8);
  w.rod([x + 0.073, y + 0.021, z], [x + 0.073, y + 0.084, z], 0.006, 0xd7d8c8);
  for (let i = 0; i < 5; i++)
    w.ball(
      [x + 0.009 * Math.sin(i * 1.257), y + 0.062 + 0.009 * Math.cos(i * 1.257), z + 0.045],
      [0.016, 0.016, 0.009],
      0xa42c23,
    );
  if (hot) w.smoke([x, y + 0.102, z], "steam", 0.31);
}

export function thermos(w: World, x: number, y: number, z: number) {
  const mat = w.mat("paint", 0x963d2a);
  w.rod([x, y, z], [x, y + 0.304, z], 0.081, mat);
  w.rod([x, y + 0.298, z], [x, y + 0.354, z], 0.081, mat, 0.042);
  w.rod([x, y + 0.343, z], [x, y + 0.406, z], 0.049, 0xada89d);
  w.rod([x, y + 0.377, z], [x, y + 0.413, z], 0.031, 0xb89361);
  for (const h of [0.008, 0.051, 0.247, 0.293])
    w.rod([x, y + h, z], [x, y + h + 0.007, z], 0.084, 0xc69e59);
  for (let i = 0; i < 23; i++)
    w.rod([x, y + 0.063 + 0.008 * i, z], [x, y + 0.067 + 0.008 * i, z], 0.082, 0xb8864a);
  w.rod([x + 0.075, y + 0.089, z], [x + 0.125, y + 0.109, z], 0.012, mat);
  w.rod([x + 0.075, y + 0.292, z], [x + 0.125, y + 0.282, z], 0.012, mat);
  w.rod([x + 0.125, y + 0.109, z], [x + 0.125, y + 0.282, z], 0.012, mat);
}

export function dinner(w: World) {
  const x = 18.1,
    z = -101.35,
    y = 1.022,
    wood = w.mat("wood", 0x905029),
    dark = w.mat("wood", 0x623928);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      w.box([x + s * 0.607, 0.622, z + t * 0.357], [0.074, 0.744, 0.074], dark);
    }
    w.box([x, 0.891, z + s * 0.358], [1.25, 0.118, 0.041], wood);
    w.box([x + s * 0.611, 0.891, z], [0.041, 0.118, 0.715], wood);
    w.box([x, 0.409, z + s * 0.356], [1.25, 0.032, 0.027], dark);
  }
  w.box([x, 0.992, z], [1.472, 0.058, 0.91], wood);
  w.box([x, 0.962, z], [1.449, 0.022, 0.882], dark);
  w.wall(x, z, 1.47, 0.91);
  const shadow = contactPlane(w, x, y + 0.0001, z, 1.471, 0.908);
  shadow(x - 0.316, z - 0.026, 0.213, 0.189);
  shadow(x + 0.235, z - 0.028, 0.218, 0.196);
  shadow(x - 0.049, z + 0.064, 0.104, 0.101);
  shadow(x + 0.3, z + 0.28, 0.104, 0.101);
  shadow(x - 0.597, z + 0.262, 0.109, 0.094);
  shadow(x + 0.529, z - 0.222, 0.109, 0.094);
  shadow(x - 0.63, z - 0.312, 0.162, 0.154);

  for (const u of [-0.316, 0.235]) plate(w, x + u, y, z + 0.032 * Math.cos(13 * u), u * 7);
  for (const [u, v, a] of [
    [0.48, 0.17, 0.01],
    [-0.118, -0.21, 0.56],
    [-0.499, -0.256, -0.13],
    [0.075, 0.258, 0.12],
  ] as const) {
    const px = x + u,
      pz = z + v;
    for (const t of [-1, 1])
      w.rod(
        [px + 0.009 * t - 0.11 * Math.sin(a), y + 0.004, pz - 0.11 * Math.cos(a)],
        [px + 0.009 * t + 0.11 * Math.sin(a), y + 0.004, pz + 0.11 * Math.cos(a)],
        0.0029,
        dark,
        0.0043,
      );
  }
  const porcelain = new T.MeshStandardMaterial({ color: 0xe7e4db, roughness: 0.19 });
  for (const [u, v] of [
    [-0.049, 0.064],
    [0.3, 0.28],
  ] as const) {
    const px = x + u,
      pz = z + v;
    vessel(
      w,
      [px, y, pz],
      [
        [0, 0],
        [0.046, 0],
        [0.073, 0.039],
        [0.069, 0.041],
        [0.04, 0.003],
        [0, 0.003],
      ],
      porcelain,
    );
    w.rod([px, y + 0.029, pz], [px, y + 0.031, pz], 0.063, 0x381915);
    if (v > 0.1)
      for (let i = 0; i < 38; i++) {
        const a = i * 2.396,
          r = Math.sqrt(i) * 0.007;
        w.ball(
          [px + r * Math.cos(a), y + 0.033 + 0.011 * Math.cos(i * 0.3), pz + r * Math.sin(a)],
          [0.015, 0.013, 0.018],
          0xe6d49b,
        );
      }
  }
  mug(w, x - 0.597, y, z + 0.262, true);
  mug(w, x + 0.529, y, z - 0.222, true);
  thermos(w, x - 0.63, y, z - 0.312);
}

export function stove(w: World) {
  const x = 15.55,
    z = -102.62;
  const steel = w.mat("metal", 0x464447),
    silver = w.mat("metal", 0xbcb5a9);
  w.wall(x, z, 0.854, 0.83);
  w.box([x, 0.257, z], [0.957, 0.015, 0.992], 0x49413e);
  w.rod([x, 0.294, z], [x, 0.878, z], 0.239, steel);
  for (const h of [0.281, 0.38, 0.734, 0.846]) w.rod([x, h, z], [x, h + 0.027, z], 0.259, 0x25211f);
  w.box([x, 0.493, z + 0.246], [0.251, 0.179, 0.077], steel);
  w.box([x, 0.493, z + 0.289], [0.203, 0.133, 0.018], 0x130e0c);
  const flame = new T.MeshBasicMaterial({ color: new T.Color(4.5, 0.372, 0.048) });
  for (let i = -2; i <= 2; i++) w.box([x + i * 0.033, 0.492, z + 0.3], [0.018, 0.093, 0.01], flame);
  w.glow([x, 0.501, z + 0.32], 0xff4e08, 0.891, 0.36);
  w.lights.push({ position: [x, 0.5, z + 0.37], color: 0xff620c, intensity: 0.8, radius: 1.2 });
  w.rod([x, 0.876, z], [x, 0.899, z], 0.291, 0x221d18);
  w.rod([x, 0.895, z - 0.207], [x, 5.328, z - 0.207], 0.074, steel);
  for (let j = 0; j < 7; j++)
    w.rod([x, 1.56 + 0.6 * j, z - 0.207], [x, 1.591 + 0.6 * j, z - 0.207], 0.079, 0x211f20);
  w.rod([x, 5.3, z - 0.207], [x, 5.432, z - 0.207], 0.084, steel);
  w.rod([x, 5.44, z - 0.207], [x, 5.481, z - 0.207], 0.148, steel, 0.014);
  w.smoke([x, 5.434, z - 0.207], "chimney", 0.86);
  vessel(
    w,
    [x, 0.9, z + 0.021],
    [
      [0.002, 0],
      [0.115, 0.008],
      [0.148, 0.049],
      [0.151, 0.131],
      [0.137, 0.178],
      [0.098, 0.213],
      [0.087, 0.235],
      [0, 0.235],
    ],
    silver,
  );
  w.rod([x, 1.133, z + 0.021], [x, 1.145, z + 0.021], 0.107, silver, 0.068);
  w.rod([x, 1.145, z + 0.021], [x, 1.177, z + 0.021], 0.027, 0x271e16);
  w.rod([x + 0.126, 1.002, z + 0.038], [x + 0.219, 1.139, z + 0.038], 0.045, silver, 0.019);
  w.rod([x + 0.212, 1.131, z + 0.038], [x + 0.245, 1.157, z + 0.038], 0.022, silver);
  w.smoke([x + 0.248, 1.157, z + 0.038], "steam", 0.72);
  for (let j = 0; j < 18; j++) {
    const a = (j * Math.PI) / 18,
      b = ((j + 1) * Math.PI) / 18;
    w.rod(
      [x + 0.137 * Math.cos(a), 1.053 + 0.222 * Math.sin(a), z + 0.021],
      [x + 0.137 * Math.cos(b), 1.053 + 0.222 * Math.sin(b), z + 0.021],
      0.009,
      j >= 5 && j < 13 ? 0x211912 : silver,
    );
  }
  for (let i = 0; i < 3; i++)
    w.rod(
      [15.102, 0.26, z + 0.48 + i * 0.076],
      [15.104, 0.991, z + 0.274 + i * 0.121],
      0.009,
      steel,
    );
  w.rod([15.21, 0.254, -101.95], [15.21, 0.523, -101.95], 0.111, steel, 0.147);
  for (let i = 0; i < 8; i++)
    w.ball(
      [15.21 + 0.077 * Math.cos(i), 0.493 + 0.04 * Math.cos(3 * i), -101.95 + 0.064 * Math.sin(i)],
      [0.079, 0.071, 0.062],
      0x211f21,
    );
}

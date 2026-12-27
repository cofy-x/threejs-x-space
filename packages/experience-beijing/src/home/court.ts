import { utilities } from "./repairs";
import * as T from "three";
import { Bay, lamp, painted, roof } from "./craft";
import type { Paint, World } from "../world";

// Expose the main lights through the broad glass panes. Narrow upper transoms
// retain the original lattice above the replacement casements.
function windowFrame(f: Bay, x: number, y: number, w: number, h: number, m: Paint, main = false) {
  const divisions = main ? 4 : 3;
  for (let j = 0; j <= divisions; j++) {
    const u = x + (j / divisions - 0.5) * w;
    f.box(u, y, 0, 0.071, h + 0.07, 0.126, m);
    if (j < divisions)
      for (let i = 1; i < 4; i++)
        f.box(u + (w * i) / (4 * divisions), y + h * 0.39, 0.01, 0.022, h * 0.219, 0.042, m);
  }
  for (const v of [-0.5, 0.275, 0.49]) f.box(x, y + h * v, 0, w, 0.071, 0.135, m);
  for (const v of [0.344, 0.419]) f.box(x, y + h * v, 0, w, 0.018, 0.041, m);
  if (!main) f.box(x, y - 0.085, 0, w, 0.031, 0.079, m);
  f.box(x, y - 0.5 * h - 0.055, 0, w + 0.19, 0.069, 0.36, f.w.mat("stone", 0x928d7f));
  if (!main)
    f.box(x, y - 0.5 * h - 0.009, 0.148, w + 0.172, 0.025, 0.085, f.w.mat("snow", 0xe4e8ed));
  for (const t of [-1, 1]) {
    f.box(x + t * 0.043, y - 0.29, 0, 0.027, 0.175, 0.176, 0x6c5635);
    f.box(x + t * 0.043, y - 0.29, -0.095, 0.019, 0.106, 0.016, 0xb7985e);
  }
}

function fadedGlass(warm: boolean) {
  const map = painted(384, 256, (c) => {
    const g = c.createRadialGradient(warm ? 119 : 240, 86, 2, 170, 88, 211);
    g.addColorStop(0, warm ? "#ffe4aa" : "#92a1af");
    g.addColorStop(0.51, warm ? "#ce8547" : "#5b6164");
    g.addColorStop(0.91, warm ? "#71412b" : "#323639");
    g.addColorStop(1, warm ? "#663828" : "#2a3033");
    c.fillStyle = g;
    c.fillRect(0, 0, 384, 256);
    c.filter = "blur(8px)";
    c.fillStyle = "rgba(19,17,17,.62)";
    c.fillRect(0, 194, 310, 62);
    c.fillRect(289, -9, 106, 274);
    for (let i = 0; i < 6; i++) {
      const x = i * 32,
        h = 18 + 12 * Math.sin(i * 7.8);
      c.fillRect(x, 194 - h, 26, h);
    }
    c.filter = "none";
    for (let i = 0; i < 2400; i++) {
      const u = i * 1.398,
        v = i * 3.634;
      c.fillStyle = i % 3 ? "#dfd8bd17" : "#6254491c";
      c.fillRect(192 + 190 * Math.cos(u), 128 + 127 * Math.sin(v), 1.6, 2 + 1.7 * Math.cos(i));
    }
  });
  return new T.MeshBasicMaterial({
    map,
    color: new T.Color(warm ? 1.72 : 0.56, warm ? 1.56 : 0.64, warm ? 1.37 : 0.74),
  });
}

function outbuilding(
  f: Bay,
  width: number,
  depth: number,
  index: number,
  glass: [T.Material, T.Material],
) {
  const { w } = f;
  const brick = w.mat("brick", index === 0 ? 0x878680 : 0x837e75);
  const m = w.mat("paint", index === 0 ? 0x70402f : 0x37483d),
    dark = w.mat("wood", 0x472920);
  const h = index === 2 ? 2.58 : 2.78;
  f.box(0, h * 0.5, -depth * 0.5, width, h, depth, brick);
  f.box(0, 0.214, 0.02, width, 0.413, 0.18, w.mat("stone", 0x716b64));
  f.box(0, h - 0.04, 0.205, width, 0.148, 0.379, dark);
  f.box(0, h + 0.102, 0, width, 0.137, 0.235, m);
  const [x, , z] = f.p(0, 0, -depth * 0.5 + 0.15);
  roof(new Bay(w, x, z, f.yaw), width + 0.241, depth + 1.2, h + 0.321);
  for (let i = -1; i <= 1; i++) {
    const u = (i * width) / 3;
    if (i === 0) {
      f.box(0, 1.16, 0.054, 1.39, 2.34, 0.128, dark);
      for (const s of [-1, 1]) {
        f.box(s * 0.319, 1.14, 0.125, 0.627, 2.23, 0.048, m);
        f.box(s * 0.319, 0.601, 0.171, 0.502, 0.86, 0.048, dark);
        f.box(s * 0.319, 1.581, 0.171, 0.502, 0.85, 0.041, glass[index % 2 === 1 ? 1 : 0]);
        for (const j of [-1, 0, 1])
          f.box(s * 0.319 + j * 0.126, 1.581, 0.213, 0.02, 0.86, 0.053, dark);
        for (const j of [-1, 1])
          f.box(s * 0.319, 1.581 + j * 0.21, 0.214, 0.512, 0.023, 0.046, dark);
        f.rod([s * 0.093, 1.066, 0.181], [s * 0.093, 1.066, 0.233], 0.029, 0xaf855f);
        f.box(s * 0.666, 1.203, 0.161, 0.11, 2.386, 0.15, m);
      }
      f.box(0, 0.049, 0.298, 1.612, 0.098, 0.706, w.mat("stone", 0x87837c));
      continue;
    }
    const lit = i < 0 !== (index === 1) || index === 0;
    const [wx, , wz] = f.p(u, 0, 0.135);
    const bay = new Bay(w, wx, wz, f.yaw);
    const ww = width / 3 - 0.661;
    f.box(u, 1.614, 0.045, ww + 0.12, 1.362, 0.103, dark);
    f.box(u, 1.614, 0.102, ww, 1.287, 0.034, glass[lit ? 0 : 1]);
    windowFrame(bay, 0, 1.614, ww, 1.3, m);
    if (lit) {
      w.lights.push({
        position: f.p(u, 1.614, 0.42),
        color: 0xffae5c,
        intensity: 1.65,
        radius: 3.4,
      });
      w.glow(f.p(u, 1.5, 0.264), 0xffad4a, 2.2, 0.13);
    }
  }
  for (const s of [-1, 1]) {
    for (const u of [width / 2 - 0.13, width / 6]) {
      const [postX, , postZ] = f.p(s * u, 0, 0.386);
      w.block(postX, postZ, 0.113);
      f.rod([s * u, 0.114, 0.386], [s * u, h, 0.386], 0.083, m);
      f.rod([s * u, 0, 0.386], [s * u, 0.243, 0.386], 0.149, 0x87847d, 0.125);
      f.box(s * u, h - 0.126, 0.355, 0.247, 0.102, 0.353, dark);
      f.box(s * u, h - 0.045, 0.33, 0.346, 0.084, 0.44, m);
    }
  }
}

function house(w: World) {
  const wall = w.mat("brick", 0x837e75),
    m = w.mat("paint", 0x6f3627),
    dark = w.mat("wood", 0x472920);
  const stone = w.mat("stone", 0x918f86);
  const green = w.mat("plaster", 0x8eae9d),
    cream = w.mat("plaster", 0xdfd5bf);
  const f = new Bay(w, 20, -98);
  f.box(0, 0.108, -2.405, 10.958, 0.249, 7.21, stone);
  f.box(0, 0.078, 1.347, 2.6, 0.134, 0.393, stone);
  f.box(0, 0.214, 0.551, 10.9, 0.07, 1.284, stone);
  for (let i = 0; i < 12; i++) f.box((i - 5.5) * 0.905, 0.246, 0.558, 0.897, 0.009, 1.263, stone);
  for (let i = 0; i < 44; i++) {
    const wood = w.mat("wood", i % 3 === 0 ? 0x97694b : 0x875943);
    f.box((i - 21.5) * 0.243, 0.232, -3.04, 0.241, 0.036, 5.921, wood);
  }
  f.box(0, 1.707, -5.9, 10.8, 3.418, 0.242, wall);
  f.box(0, 1.82, -5.736, 10.507, 2.98, 0.105, cream);
  f.box(0, 0.965, -5.661, 10.507, 1.432, 0.058, green);
  f.box(0, 1.694, -5.646, 10.5, 0.042, 0.06, 0x537568);
  f.box(0, 0.313, -5.618, 10.5, 0.131, 0.051, dark);
  for (const s of [-1, 1]) {
    const u = 2.63 * s;
    f.box(s * 5.291, 1.707, -3, 0.248, 3.418, 6, wall);
    f.box(s * 5.136, 1.75, -3, 0.105, 3.198, 5.883, cream);
    f.box(s * 5.061, 0.965, -3, 0.056, 1.432, 5.882, green);
    f.box(s * 5.046, 1.694, -3, 0.06, 0.042, 5.882, 0x537568);
    f.box(s * 5.017, 0.313, -3, 0.055, 0.131, 5.882, dark);
    f.box(s * 0.893, 1.715, 0, 0.357, 3.41, 0.243, wall);
    f.box(s * 4.772, 1.715, 0, 1.16, 3.41, 0.248, wall);
    f.box(u, 0.63, 0, 3.132, 1.11, 0.243, wall);
    f.box(u, 0.663, -0.139, 3.132, 0.81, 0.047, green);
    f.box(u, 3.083, 0, 3.132, 0.65, 0.243, wall);
    windowFrame(f, u, 1.965, 3.12, 1.57, m, true);
    f.box(0.745 * s, 1.427, 0.006, 0.124, 2.413, 0.276, dark);
    for (const post of [1.223, 5.054]) {
      const x = post * s;
      f.rod([x, 0.252, 0.87], [x, 0.458, 0.87], 0.172, stone, 0.145);
      f.rod([x, 0.434, 0.87], [x, 3.004, 0.87], 0.109, m);
      f.box(x, 2.831, 0.87, 0.311, 0.108, 0.244, dark);
      f.box(x, 2.909, 0.87, 0.571, 0.108, 0.269, m);
      f.box(x, 3.014, 0.493, 0.242, 0.134, 1.349, dark);
      w.block(20 + x, -97.13, 0.153);
    }
  }
  f.box(0, 2.538, 0.027, 1.61, 0.106, 0.282, dark);
  f.box(0, 2.932, 0, 1.51, 0.768, 0.225, wall);
  f.box(0, 2.549, 0.134, 1.654, 0.029, 0.061, 0x37221d);
  f.box(0, 2.493, 0.197, 1.61, 0.067, 0.067, dark);
  f.box(0, 3.19, 0.867, 10.8, 0.231, 0.228, dark);
  f.box(0, 2.995, 0.856, 10.8, 0.067, 0.198, m);
  f.box(0, 3.362, -2.824, 10.804, 0.121, 6.038, cream);
  for (let i = 0; i < 6; i++) f.box((i - 2.5) * 1.89, 3.209, -2.867, 0.139, 0.212, 5.97, dark);
  roof(new Bay(w, 20, -100.55), 11.112, 8.124, 3.579, 0.401);
  lamp(w, 20, 2.826, -97.35, 3.35, 0.135, 3.71);
  for (const x of [17.37, 22.63])
    w.lights.push({
      position: [x - 0.285, 1.898, -97.56],
      color: 0xffac5b,
      intensity: 2.04,
      radius: 4.16,
    });
}

function storage(w: World) {
  const s = w.mat("snow", 0xf4f5f4),
    dark = w.mat("wood", 0x472920),
    bamboo = w.mat("wood", 0x97694b);
  for (const [x, z, r, y] of [
    [15.68, -95.67, 0.334, 0.65],
    [15.97, -95.01, 0.166, 0.233],
    [15.61, -94.723, 0.166, 0.183],
    [24.41, -95.494, 0.27, 0.489],
    [24.59, -94.716, 0.186, 0.241],
    [24.62, -92.223, 0.204, 0.337],
  ] as const) {
    const large = r > 0.21;
    const mat = w.mat("paint", large ? 0x48372e : 0x91563e);
    w.rod([x, 0.015, z], [x, y * 0.78, z], r * 0.61, mat, r);
    w.rod([x, y * 0.78, z], [x, y, z], r, mat, r * (large ? 0.77 : 0.96));
    w.rod([x, y - 0.039, z], [x, y, z], r * (large ? 0.854 : 1.1), mat);
    if (large) {
      for (let i = -2; i <= 2; i++)
        w.box(
          [x + r * i * 0.351, y + 0.019, z],
          [r * 0.346, 0.031, r * (1.71 - 0.116 * i * i)],
          bamboo,
        );
      w.ball([x, y + 0.044, z], [r * 1.68, 0.043, r * 1.632], s);
    } else {
      w.rod([x, y, z], [x, y + 0.016, z], r * 0.916, s);
      for (let i = 0; i < 7; i++) {
        const a = 2.37 * i,
          u = x + r * 0.89 * Math.sin(a),
          v = z + r * 0.89 * Math.cos(a),
          h = y + 0.264 + 0.112 * Math.cos(a);
        w.rod([x, y, z], [u, h, v], 0.005, 0x62432c, 0.002);
        w.rod([u, h, v], [u + 0.033, h + 0.052, v + 0.044], 0.005, 0x9d7642, 0.002);
      }
    }
    w.block(x, z, r);
  }
  // Bound twigs, a basin, and a little stool on the veranda.
  w.rod([23.65, 0.444, -97.476], [23.969, 1.829, -97.728], 0.017, bamboo);
  for (let i = 0; i < 38; i++)
    w.rod(
      [23.551 + 0.113 * Math.sin(i * 1.21), 0.251, -97.452 + 0.064 * Math.cos(i * 2.37)],
      [23.68, 0.678, -97.515],
      0.007,
      0xb39558,
      0.003,
    );
  w.rod([23.628, 0.534, -97.505], [23.65, 0.567, -97.511], 0.061, 0x803427);
  w.box([16.91, 0.593, -97.552], [0.563, 0.076, 0.392], bamboo);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      w.rod(
        [16.91 + a * 0.227, 0.22, -97.552 + b * 0.161],
        [16.91 + a * 0.192, 0.565, -97.552 + b * 0.129],
        0.023,
        dark,
      );
  w.rod([16.91, 0.636, -97.552], [16.91, 0.752, -97.552], 0.154, 0xd7dacc, 0.24);
  w.rod([16.91, 0.75, -97.552], [16.91, 0.764, -97.552], 0.233, 0x31566a);
  w.rod([16.91, 0.764, -97.552], [16.91, 0.768, -97.552], 0.215, 0xacaeaa);
  w.wall(16.91, -97.55, 0.57, 0.408);
  for (let i = 0; i < 18; i++) {
    const x = 15.53 + 0.12 * (i % 3),
      y = 0.061 + 0.104 * Math.floor(i / 3),
      z = -89.62 + 0.055 * Math.sin(i);
    w.rod([x, y, z - 0.55], [x, y, z], 0.058, dark);
    w.rod([x, y, z], [x, y, z + 0.013], 0.049, bamboo);
    if (i > 14) w.rod([x, y + 0.039, z - 0.55], [x, y + 0.039, z], 0.037, s);
  }
  w.wall(15.657, -89.88, 0.396, 0.613);
  for (let j = 0; j < 6; j++) {
    const x = [15.676, 15.919, 16.112, 23.731, 23.995, 24.25][j] ?? 24.25;
    w.rod([x, 3.089, -97.14], [x, 2.162, -97.14], 0.005, 0x947552);
    const corn = j > 3,
      garlic = j === 2;
    for (let i = 0; i < (corn ? 5 : garlic ? 12 : 34); i++) {
      const a = 2.375 * i,
        p = x + 0.047 * Math.sin(a),
        q = -97.14 + 0.047 * Math.cos(a);
      const y = 2.863 - i * (corn ? 0.118 : garlic ? 0.047 : 0.019);
      if (corn) {
        w.rod([p, y, q], [p, y - 0.178, q], 0.032, i % 2 ? 0xe39225 : 0xd57d1c, 0.016);
        w.rod([p, y + 0.09, q], [p, y, q], 0.019, 0xaf8543, 0.009);
      } else if (garlic) w.ball([p, y, q], [0.065, 0.06, 0.065], 0xe6d6bb);
      else {
        const px = p + 0.031 * Math.sin(a),
          pz = q + 0.031 * Math.cos(a),
          red = i % 2 ? 0x982416 : 0xd13410;
        w.rod([x, y + 0.048, -97.14], [p, y, q], 0.005, 0x745933);
        w.rod([p, y, q], [px, y - 0.041, pz], 0.017, red, 0.013);
        w.rod(
          [px, y - 0.041, pz],
          [px + 0.02 * Math.cos(a), y - 0.104, pz - 0.02 * Math.sin(a)],
          0.013,
          red,
          0.002,
        );
      }
    }
  }
}

export function courtyard(w: World) {
  house(w);
  const glass: [T.Material, T.Material] = [fadedGlass(true), fadedGlass(false)];
  outbuilding(new Bay(w, 14.7, -92.42, Math.PI / 2), 9.59, 3.68, 0, glass);
  outbuilding(new Bay(w, 25.3, -92.42, -Math.PI / 2), 9.59, 3.68, 1, glass);
  outbuilding(new Bay(w, 15.35, -87.8, Math.PI), 8.7, 3.8, 2, glass);
  w.box([20.91, 1.334, -84.073], [2.5, 2.669, 0.311], w.mat("brick", 0x837e75));
  roof(new Bay(w, 20.91, -84.073), 2.576, 0.762, 2.758, 0.32);
  w.box([26.44, 1.274, -85.861], [0.411, 2.548, 3.662], w.mat("brick", 0x837e75));
  w.box([26.44, 2.556, -85.861], [0.566, 0.092, 3.685], w.mat("snow", 0xf4f5f4));
  w.box([27.039, 1.734, -97.6], [4.156, 3.476, 1.395], w.mat("brick", 0x837e75));
  w.box([13.063, 1.734, -97.6], [4.156, 3.476, 1.395], w.mat("brick", 0x837e75));
  storage(w);
  utilities(w);
  // Kitchen chimney and television aerial.
  w.box([13.25, 3.933, -94.68], [0.438, 2.115, 0.438], w.mat("brick", 0x867665));
  w.box([13.25, 4.957, -94.68], [0.526, 0.148, 0.526], 0x52504d);
  w.box([13.25, 5.03, -94.68], [0.544, 0.03, 0.548], w.mat("snow", 0xe4e8ed));
  w.smoke([13.25, 5.05, -94.68], "chimney");
  w.smoke([14.95, 2.24, -95.29], "steam", 1.6);
  w.rod([23.986, 3.584, -99.722], [23.986, 6.908, -99.722], 0.023, 0x575456);
  w.rod([22.79, 6.817, -99.42], [24.71, 6.817, -99.936], 0.018, 0x656366);
  for (let i = 0; i < 8; i++) {
    const x = 22.86 + 0.251 * i,
      z = -99.434 - 0.067 * i;
    w.rod([x + 0.105, 6.831, z + 0.421], [x - 0.105, 6.831, z - 0.421], 0.009, 0x817e78);
  }
}

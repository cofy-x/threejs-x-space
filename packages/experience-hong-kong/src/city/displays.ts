import { type Face, brass, iron, steel } from "./frame";

// Keep the aisles relatively dark. Lit glass counters and hanging displays
// interrupt the silhouettes as seen from the opposite side of the street.
function cookshop(f: Face, width: number, noodles: boolean) {
  const { w } = f;
  const n = noodles ? 5 : 7;
  f.box(0, 1.01, -0.65, width - 0.82, 0.218, 0.975, brass);
  f.box(0, 2.162, -0.48, width - 0.92, 0.206, 0.199, steel);
  for (let j = 0; j < n; j++) {
    const u = ((j - (n - 1) / 2) * (width - 2)) / n;
    const v = 0.044 * Math.cos(5 * j);
    if (noodles && j % 2 === 0) {
      for (let k = 0; k < 5; k++) f.oval(u, 1.108 + k * 0.031, -0.266, 0.21, 0.092, 0.222, 0xefe2cb);
      f.rod([u + 0.16, 1.105, -0.332], [u + 0.16, 1.322, -0.332], 0.072, 0x5d3d2c);
      for (let k = 0; k < 6; k++)
        f.rod([u + 0.16, 1.18, -0.332], [u + 0.15 + 0.023 * (k - 3), 1.461 + v, -0.332], 0.009, 0xb09b77);
    } else {
      f.rod([u, 2.152, -0.487], [u, 1.893, -0.487], 0.009, steel);
      f.oval(u, 1.712 + v, -0.487, 0.231, 0.556, 0.222, 0x9b4422, 0.147);
      f.oval(u - 0.087, 1.602 + v, -0.508, 0.146, 0.336, 0.199, 0x662b15, 0.232);
    }
  }
  for (let k = 0; k < 4; k++) f.label(0.34 * width - k * 0.327, 2.196, 0.117, 0.297, 0.488, 48 + k, 0.951);
  for (const a of [-1, 1]) {
    const x = a * 0.247 * width;
    f.rod([x, 2.36, -0.986], [x, 2.773, -0.986], 0.016, iron);
    w.form(w.sphere, f.pos(x, 2.301, -0.986), [0.321, 0.28, 0.334], 0xff7137, w.lit, 0, 0, 0, 1.14);
    f.box(x, 2.162, -0.98, 0.218, 0.047, 0.217, brass);
  }
  f.label(-0.217 * width, 1.683, 0.101, 0.53, 0.703, 32, 0.912);
}

function lobby(f: Face, width: number, cinema: boolean) {
  f.box(0, 1.33, -1.27, width - 0.7, 2.678, 0.156, 0x502321);
  const n = cinema ? 5 : 2;
  for (let j = 0; j < n; j++) {
    const u = ((j - (n - 1) / 2) * (width - 1.1)) / n;
    f.box(u, 1.617, -1.134, 1.148, 1.615, 0.174, brass);
    f.label(u, 1.617, -1.04, 1.075, 1.52, 40 + ((j * 3 + 2) % 8), cinema ? 1.317 : 0.872);
    f.rod([u - 0.483, 2.477, -1], [u + 0.483, 2.477, -1], 0.028, 0xffcd7c, 2.93);
  }
  if (cinema) {
    f.box(0, 2.715, 0.482, width - 0.5, 0.277, 1.012, 0x652816);
    for (let i = 0; i < 36; i++)
      f.box(
        (i / 35 - 0.5) * (width - 0.66),
        2.713,
        0.991,
        0.071,
        0.089,
        0.082,
        0xffdb97,
        f.w.lit,
        0,
        0,
        0,
        2,
      );
  } else {
    f.box(0, 1.241, -0.441, 1.91, 2.686, 0.077, 0x352826);
    for (let i = -1; i <= 1; i++) f.box(i * 0.774, 1.12, -0.337, 0.053, 2.547, 0.043, brass);
    f.label(0, 1.677, -0.367, 0.62, 0.37, 54, 0.928);
    for (const a of [-1, 1]) f.box(a * 0.161, 1.241, -0.316, 0.02, 0.407, 0.052, brass);
  }
}

function watches(f: Face, width: number) {
  const { w } = f;
  f.box(0, 1.689, -0.965, width - 0.899, 1.429, 0.177, 0x432418);
  for (let i = 0; i < 8; i++) {
    const u = ((i - 3.5) * (width - 1.616)) / 8;
    const y = 1.733 + 0.21 * Math.sin(2 * i);
    f.oval(u, y, -0.794, 0.573, 0.573, 0.282, brass);
    w.form(w.sphere, f.pos(u, y, -0.695), [0.483, 0.483, 0.129], 0xf4ebcf, w.lit, 0, 0, 0, 0.854);
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6;
      f.box(
        u + 0.201 * Math.cos(a),
        y + 0.201 * Math.sin(a),
        -0.61,
        0.035,
        0.013,
        0.018,
        iron,
        w.paint,
        0,
        0,
        a,
      );
    }
    f.rod([u, y, -0.609], [u - 0.048, y - 0.163, -0.609], 0.013, iron);
    f.rod([u, y, -0.608], [u - 0.126, y + 0.053, -0.608], 0.016, iron);
  }
}

export function display(f: Face, width: number, id: number) {
  const { w } = f;
  if (id === 3 || id === 8) return cookshop(f, width, id === 3);
  if (id === 2 || id === 15) return lobby(f, width, id === 15);
  if (id === 5) return watches(f, width);
  const vinyl = id === 9;
  if (id === 7) {
    // The barber's red vinyl chair backs sit between the viewer and each mirror.
    for (const k of [-1, 0, 1]) {
      const u = k * width * 0.252;
      f.box(u, 1.65, -1.342, 1.34, 1.285, 0.103, brass);
      f.box(u, 1.65, -1.281, 1.235, 1.184, 0.056, 0x638482);
      f.box(u, 1.646, -1.242, 0.753, 1.1, 0.026, 0x9dbbbc, w.lit, 0, 0, 0, 0.385);
      f.rod([u - 0.583, 2.328, -1.176], [u + 0.583, 2.328, -1.176], 0.033, 0xffe9ae, 2.16);
      f.box(u, 1.142, -0.402, 0.566, 0.483, 0.154, 0x8d2016, w.paint, 0, -0.084);
      f.box(u, 1.394, -0.405, 0.273, 0.119, 0.169, 0x8b2a17);
      f.box(u, 1.03, -0.29, 0.512, 0.077, 0.043, steel);
      for (const side of [-1, 1]) f.box(u + side * 0.344, 1.054, -0.528, 0.078, 0.094, 0.422, steel);
    }
    for (let k = 0; k < 9; k++)
      f.rod(
        [width * 0.407, 1.34 + k * 0.105, 0.219],
        [width * 0.407, 1.446 + k * 0.105, 0.219],
        0.072,
        [0xed3326, 0xf6f2cf, 0x25619a][k % 3] ?? brass,
        1.294,
      );
  }
  const stock =
    id === 1
      ? [0x51ad9d, 0xc24a38, 0xe7e8db, 0x2f6993, 0xe7d8a3]
      : id === 6
        ? [0x8a3028, 0x8a9d35, 0x356daa, 0xee8b43]
        : [0x90421a, 0x752515, 0xab7a4a];
  const n = vinyl ? 13 : Math.round(width * 2.76);
  for (const [row, y] of [1.02, 1.51, 2.039].entries()) {
    if (id !== 7 || row === 0) f.box(0, y, -0.921, width - 0.675, 0.054, 0.52, steel);
    for (let j = 0; j < n; j++) {
      const h = 0.139 + w.random() * 0.287;
      const c = stock[Math.floor(w.random() * stock.length)] ?? 0xffddae;
      const u = (width - 1.43) * (j / (n - 1) - 0.5);
      if (id === 7) {
        if (row !== 0 || j % 6 > 1) continue;
        f.rod([u, y, -0.912], [u, y + h * 0.56, -0.912], 0.051, c);
        f.rod([u, y + h * 0.56, -0.912], [u, y + h * 0.56 + 0.069, -0.912], 0.024, steel);
      } else if (vinyl) {
        f.box(u, y + 0.229, -0.921, 0.427, 0.437, 0.138, iron);
        f.label(u, y + 0.217, -0.846, 0.411, 0.411, 40 + ((j * 5 + row) % 8), 0.83);
      } else if (id === 10) {
        // Gold necklaces on alternating lacquer and velvet busts.
        if (j % 2 !== row % 2) continue;
        const form = (j + row) % 3 ? 0x3a171e : 0xede2c9;
        const neck = y + 0.3 + h * 0.19;
        f.box(u, y + 0.073, -0.948, 0.33, 0.11, 0.212, 0x50221d);
        f.oval(u, y + 0.196, -0.909, 0.308, 0.242, 0.175, form);
        f.rod([u, y + 0.196, -0.909], [u, neck, -0.909], 0.078, form);
        for (const sign of [-1, 1]) {
          f.rod(
            [u + 0.079 * sign, neck - 0.038, -0.863],
            [u + 0.1 * sign, y + 0.238, -0.833],
            0.007,
            0xffce58,
            1.3,
          );
          f.rod([u + 0.1 * sign, y + 0.238, -0.833], [u, y + 0.148, -0.809], 0.007, 0xffc343, 1.8);
        }
        f.box(u, y + 0.141, -0.802, 0.032, 0.032, 0.017, 0xffdf8e, w.lit, 0, 0, 0.785, 1.7);
        f.box(u + 0.06, y + 0.062, -0.825, 0.062, 0.025, 0.044, 0xfdeaca);
      } else if (id === 1 || id === 6) {
        f.box(u, y + h / 2, -0.93, 0.106 + w.random() * 0.161, h, 0.264, c);
        f.box(u, y + 0.074, -0.794, 0.093, 0.066, 0.027, 0xf0ddc4, w.lit, 0, 0, 0, 0.56);
      } else {
        f.rod([u, y, -0.934], [u, y + h, -0.934], 0.079, c);
        f.rod([u, y + h, -0.934], [u, y + h + 0.041, -0.934], 0.048, brass);
      }
    }
  }
  if (id === 1 || id === 6 || id === 9) f.label(width * 0.314, 1.652, 0.105, 0.514, 0.691, 55, 0.667);
  if (id === 13) f.label(-width * 0.173, 1.657, 0.105, 0.525, 0.706, 39, 0.887);
}

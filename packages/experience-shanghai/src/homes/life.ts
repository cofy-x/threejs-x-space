import * as T from "three";
import type { Paint } from "../world";
import type { Frame } from "./frame";

export function pendant(f: Frame, x: number, y: number, z: number, top: number, power: number) {
  f.post(x, y + 0.045, z, 0.009, top - y, 0x41362b);
  f.post(x, y + 0.011, z, 0.044, 0.082, 0x695743);
  f.post(x, y + 0.021, z, 0.137, 0.051, 0x62766c, 0.048);
  f.ball(x, y - 0.03, z, 0.082, 0.105, 0.082, f.m.bulb);
  f.w.glow(f.at(x, y - 0.048, z), 0xffb967, 0.92, power);
}

function steam(f: Frame, x: number, y: number, z: number) {
  const size = 64;
  const rgba = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size) - 31.5, Math.floor(i / size) - 31.5) / 32;
    rgba.set([255, 253, 243, Math.round(254 * Math.max(0, 1 - r) ** 2)], 4 * i);
  }
  const tex = new T.DataTexture(rgba, size, size);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  for (let i = 0; i < 8; i++) {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    f.w.scene.add(puff);
    f.tick.push((time) => {
      const q = (i / 8 + time * 0.44) % 1;
      puff.position.set(
        ...f.at(
          x + q * 0.119 + 0.079 * Math.sin(4 * time + i),
          y + 0.925 * q,
          z + 0.066 * Math.sin(time + i * 2),
        ),
      );
      puff.scale.setScalar(0.235 + 0.44 * q);
      puff.material.opacity = 0.193 * Math.sin(Math.PI * q);
    });
  }
}

function thermos(f: Frame, x: number, y: number, z: number, color: Paint) {
  f.post(x, y, z, 0.074, 0.022, 0x523520);
  f.post(x, y + 0.021, z, 0.071, 0.277, color);
  f.post(x, y + 0.296, z, 0.071, 0.057, color, 0.042);
  f.post(x, y + 0.347, z, 0.049, 0.052, f.m.iron);
  f.post(x, y + 0.394, z, 0.029, 0.016, 0x967049);
  f.rod([x + 0.06, y + 0.101, z], [x + 0.119, y + 0.116, z], 0.011, color);
  f.rod([x + 0.119, y + 0.116, z], [x + 0.119, y + 0.269, z], 0.011, color);
  f.rod([x + 0.06, y + 0.287, z], [x + 0.119, y + 0.269, z], 0.011, color);
}

function table(f: Frame, w: number, d: number) {
  for (const j of [-1, 1])
    for (const k of [-1, 1])
      f.box(j * (w / 2 - 0.06), 0.349, k * (d / 2 - 0.058), 0.063, 0.698, 0.062, f.m.timber);
  f.box(0, 0.651, 0, w - 0.117, 0.122, d - 0.1, f.m.timber);
  f.box(0, 0.741, 0, w, 0.061, d, f.m.timber);
  for (const i of [-1, 1]) {
    const x = i * 0.192;
    f.post(x, 0.773, 0, 0.038, 0.012, 0xf5e6c4);
    f.post(x, 0.785, 0, 0.042, 0.065, 0xdad9c0, 0.079);
    f.post(x, 0.848, 0, 0.079, 0.006, 0x3c6162);
    for (const a of [0, 0.018])
      f.rod([x - 0.151, 0.777, -0.068 + a], [x - 0.14, 0.78, 0.166 + a], 0.004, 0x73432a);
  }
  thermos(f, w / 2 - 0.136, 0.773, -0.122, 0xba4630);
}

function television(f: Frame) {
  const { timber } = f.m;
  f.box(0, 0.471, 0, 1.38, 0.792, 0.52, timber);
  f.box(0, 0.877, 0, 1.44, 0.058, 0.57, timber);
  for (const x of [-0.423, 0, 0.423])
    for (let j = 0; j < 3; j++) {
      const y = 0.212 + j * 0.25;
      f.box(x, y, 0.287, 0.413, 0.221, 0.036, 0x865539);
      f.ball(x, y, 0.326, 0.047, 0.037, 0.038, 0x9b7147);
    }
  f.box(0, 1.171, 0, 0.674, 0.515, 0.492, 0x302823);
  f.box(-0.063, 1.177, 0.251, 0.514, 0.447, 0.036, 0x211d18);
  f.box(-0.063, 1.177, 0.272, 0.465, 0.385, 0.019, 0x4b4942);
  f.ball(-0.063, 1.177, 0.278, 0.467, 0.39, 0.072, 0x535751);
  for (const y of [1.24, 1.35]) f.ball(0.255, y, 0.258, 0.071, 0.069, 0.041, 0x695844);
  for (let i = 0; i < 13; i++) f.box(0.259, 0.979 + i * 0.016, 0.249, 0.076, 0.007, 0.009, 0x161310);
  for (const s of [-1, 1]) f.rod([0, 1.43, 0], [s * 0.287, 1.918, 0.05], 0.005, 0x171514);
  for (const x of [-0.56, 0.56]) f.box(x, 0.046, 0, 0.079, 0.092, 0.477, timber);
  thermos(f, 0.51, 0.91, 0.088, 0xb24029);
}

function sink(f: Frame) {
  const { stone, iron } = f.m;
  for (const x of [-0.444, 0.444]) f.box(x, 0.369, 0, 0.113, 0.738, 0.539, stone);
  f.box(0, 0.725, 0, 1.05, 0.134, 0.583, stone);
  for (const z of [-0.264, 0.264]) f.box(0, 0.835, z, 1.08, 0.152, 0.067, stone);
  for (const x of [-0.498, 0.498]) f.box(x, 0.835, 0, 0.084, 0.152, 0.586, stone);
  f.post(0.06, 0.064, -0.32, 0.024, 1.1, iron);
  f.rod([0.06, 1.143, -0.321], [0.06, 1.143, -0.04], 0.026, iron);
  f.post(0.06, 1.077, -0.04, 0.023, 0.074, iron);
  f.post(0.06, 1.167, -0.125, 0.017, 0.04, iron);
  f.rod([0.004, 1.212, -0.125], [0.116, 1.212, -0.125], 0.016, iron);
  f.post(0.055, 0.797, 0.017, 0.142, 0.108, 0xe8dfc8, 0.189);
  f.post(0.055, 0.904, 0.017, 0.193, 0.012, 0x327377);
  f.post(0.055, 0.915, 0.017, 0.187, 0.003, 0xbac5b9);
  f.box(-0.274, 0.913, 0, 0.19, 0.039, 0.54, 0xaa7648, 0, 0.236);
  for (let j = 0; j < 13; j++)
    f.box(-0.274, 0.991 - j * 0.008, -0.232 + j * 0.031, 0.163, 0.014, 0.013, 0xc28957);
  f.box(0.32, 0.928, 0.073, 0.111, 0.043, 0.069, 0xe6c277);
  f.box(0.06, 1.471, -0.31, 0.437, 0.109, 0.026, f.m.advice);
  f.post(0.292, 0.009, 0.389, 0.126, 0.321, 0x9f3229, 0.155);
  f.post(0.292, 0.327, 0.389, 0.161, 0.017, 0xc24a39);
  f.post(0.292, 0.343, 0.389, 0.147, 0.003, 0x62463a);
  f.rod([-0.263, 0.075, 0.123], [-0.392, 0.66, 0.048], 0.023, 0x7d5c3c);
}

function stove(f: Frame) {
  f.box(0, 0.398, 0, 1.127, 0.776, 0.542, 0x997452);
  for (const x of [-0.276, 0.276]) {
    f.box(x, 0.425, 0.286, 0.513, 0.674, 0.054, f.m.timber);
    f.ball(x * 0.4, 0.638, 0.329, 0.031, 0.031, 0.038, 0x90603e);
  }
  f.box(0, 0.808, 0, 1.179, 0.076, 0.616, 0xb2ad98);
  f.box(0, 0.88, 0, 0.94, 0.073, 0.482, 0x4e4a3c);
  for (const x of [-0.242, 0.242]) f.post(x, 0.916, 0, 0.152, 0.032, 0x282723);
  f.ball(-0.242, 0.977, 0, 0.391, 0.113, 0.391, 0x1f1d1a);
  f.post(-0.242, 0.979, 0, 0.195, 0.047, 0x23211a);
  f.rod([-0.242, 1.013, 0.181], [-0.242, 1.058, 0.378], 0.023, 0x644729);
  f.rod([-0.242, 1.023, 0], [-0.05, 1.203, 0.185], 0.009, f.m.iron);
  for (let j = 0; j < 3; j++) {
    f.post(0.242, 0.948 + j * 0.079, 0, 0.147, 0.077, 0xc38f50);
    f.post(0.242, 0.949 + j * 0.079, 0, 0.149, 0.014, 0x8e663b);
  }
  f.post(0.242, 1.184, 0, 0.148, 0.033, 0xac7c42, 0.104);
  f.post(0.242, 1.217, 0, 0.029, 0.025, 0x85582a);
  steam(f, 0.242, 1.219, 0);
  f.box(0, 1.524, -0.215, 1.238, 0.047, 0.21, f.m.timber);
  for (let j = 0; j < 7; j++) {
    const x = -0.491 + j * 0.115;
    const col = j % 3 === 1 ? 0x7f492d : j % 3 === 2 ? 0xded4bf : 0x314632;
    const height = 0.163 + (j % 3) * 0.027;
    f.post(x, 1.548, -0.215, 0.04, height, col);
    f.post(x, 1.577, -0.215, 0.041, 0.081, 0xcda25d);
    f.post(x, 1.548 + height, -0.215, 0.019, 0.063, col);
    f.post(x, 1.603 + height, -0.215, 0.024, 0.019, 0xa73220);
  }
}

function fan(f: Frame) {
  f.post(0, 2.447, 0, 0.014, 0.536, 0x776247);
  f.post(0, 2.335, 0, 0.112, 0.127, 0x72634e);
  const hub = f.group(0, 2.383, 0);
  const material = new T.MeshStandardMaterial({ color: 0x6b6556 });
  const geometry = new T.BoxGeometry(0.123, 0.022, 0.453);
  for (let j = 0; j < 3; j++) {
    const blade = new T.Mesh(geometry, material);
    blade.rotation.y = (j * 2 * Math.PI) / 3;
    blade.position.set(Math.sin(blade.rotation.y) * 0.287, 0, Math.cos(blade.rotation.y) * 0.287);
    blade.userData.dynamic = true;
    blade.receiveShadow = blade.castShadow = true;
    hub.add(blade);
  }
  f.tick.push((t) => {
    hub.rotation.y = 2.8 * t;
  });
}

function stair(f: Frame) {
  const { timber } = f.m;
  for (let j = 0; j < 15; j++) {
    f.box(0, 0.2 * j + 0.187, -j * 0.202, 0.798, 0.066, 0.243, timber);
    if (j % 2 === 0) f.box(-0.387, 0.2 * j + 0.606, -j * 0.202, 0.047, 0.879, 0.048, timber);
  }
  for (const x of [-0.383, 0.383]) f.rod([x, 0.032, 0.049], [x, 2.992, -2.941], 0.087, timber);
  f.rod([-0.39, 0.96, 0.042], [-0.39, 3.816, -2.88], 0.041, timber);
}

export function kitchen(f: Frame, court: boolean) {
  if (court) {
    sink(f.face(-0.809, -0.974, Math.PI / 2));
    stove(f.face(0.841, -1.35, -Math.PI / 2));
    for (const side of [-1, 1]) f.box(side * 1.189, 1.515, -0.995, 0.103, 3.03, 2.004, f.m.plaster);
    for (const side of [-1, 1]) f.box(side * 0.86, 1.469, -1.93, 0.103, 2.938, 0.1, f.m.timber);
    f.box(0, 2.587, -1.93, 1.824, 0.12, 0.12, f.m.timber);
    f.box(0, 2.8, -1.93, 1.824, 0.31, 0.063, f.m.glass);
    for (let i = -3; i <= 3; i++) f.box(i * 0.241, 2.811, -1.881, 0.036, 0.383, 0.089, f.m.timber);
    f.box(0, 1.584, -4.434, 4.546, 3.138, 0.153, 0x937d59);
    f.box(-0.496, 1.573, -4.341, 0.425, 0.561, 0.024, f.m.calendar);
    television(f.face(0.373, -3.973, -0.11));
    table(f.face(-0.771, -2.908, 0.61), 1.014, 0.641);
    fan(f.face(0.46, -3.307));
  } else {
    f.box(0, 1.584, -2.072, 4.526, 3.14, 0.164, f.m.plaster);
    stove(f.face(0.028, -1.683));
    sink(f.face(-1.161, -0.753, Math.PI / 2));
    f.box(0.938, 1.638, -1.968, 0.338, 0.446, 0.033, f.m.calendar);
    table(f.face(1.052, -1.478, -Math.PI / 2), 0.894, 0.614);
    fan(f.face(0.356, -0.839));
  }
  pendant(f, -0.182, 2.46, court ? -2.54 : -1.28, 3.12, 0.32);
}

export function landing(f: Frame, back: boolean) {
  if (back) {
    stair(f.face(1.567, -1.617));
    f.box(-0.756, 1.358, -4.363, 1.384, 2.63, 0.126, f.m.dark);
    f.box(-0.756, 1.938, -4.28, 1.212, 0.897, 0.071, f.m.warm);
    for (let j = -2; j <= 2; j++) f.box(-0.756 + 0.231 * j, 1.938, -4.221, 0.044, 0.967, 0.045, f.m.timber);
    return;
  }
  television(f.face(0.987, -3.463, -0.192));
  table(f.face(-0.979, -3.771, 0.191), 1.136, 0.641);
  pendant(f, 0, 2.43, -1.89, 3.17, 0.258);
  f.box(-1.73, 1.012, -2.718, 0.453, 1.897, 0.891, f.m.timber);
}

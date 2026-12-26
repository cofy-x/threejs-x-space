import * as T from "three";
import type { Frame, Inks } from "./frame";
import { light, pot, sashes, wire } from "./frontage";
import type { Point } from "../world";

const bamboo = 0xa87b43;
const steel = 0x7e8480;

function broom(f: Frame, x: number, z: number) {
  f.rod([x, 0.061, z], [x + 0.245, 1.411, z - 0.189], 0.017, bamboo);
  for (let j = -11; j <= 11; j++) {
    f.rod(
      [x + j * 0.013, 0.009, z + 0.029 * Math.cos(j)],
      [x + 0.059, 0.338, z - 0.027],
      0.009,
      j % 2 ? 0x826632 : 0xaa8743,
    );
  }
  f.box(x + 0.038, 0.208, z - 0.021, 0.183, 0.024, 0.066, 0x65392e);
}

function chair(f: Frame) {
  for (const sign of [-1, 1]) {
    const x = sign * 0.208;
    f.post(x, 0.034, 0.206, 0.022, 0.49, bamboo);
    f.rod([x, 0.033, -0.188], [x, 0.971, -0.283], 0.025, bamboo);
    f.rod([x, 0.24, -0.213], [x, 0.24, 0.205], 0.019, bamboo);
    f.rod([x, 0.501, 0.195], [x, 0.527, -0.235], 0.017, bamboo);
    f.rod([-0.207, 0.401, 0.208 * sign], [0.207, 0.401, 0.208 * sign], 0.026, bamboo);
  }
  for (let j = 0; j < 9; j++) f.box(0, 0.422, -0.184 + j * 0.046, 0.427, 0.027, 0.037, j % 2 ? 0xa57b42 : 0xbb9255);
  for (let j = 0; j < 3; j++) f.box(0, 0.693 + j * 0.1, -0.237 - j * 0.01, 0.428, 0.074, 0.032, bamboo);
}

export function court(f: Frame, p: Inks) {
  const { ashlar, brick, stucco } = f.s;
  f.box(0, 0.002, -1.721, 4.631, 0.076, 3.068, ashlar);
  f.box(0, 2.417, -3.216, 4.571, 4.831, 0.245, stucco);
  for (const side of [-1, 1]) f.box(side * 2.138, 2.497, -1.731, 0.181, 5.12, 2.935, brick);
  sashes(f.face(0.183, -3.091), p, 1.677, 2.041, 4, "paper", true);
  light(f.face(-1.534, -3.091), p, 2.328, false, 2.87);
  chair(f.face(-0.184, -1.813, 0.33));
  pot(f, -1.066, -0.922, 0.623, 0.043, true);
  pot(f, -0.603, -2.621, 0.286, 0.043);
  pot(f, 0.471, -2.566, 0.527, 0.043);
  f.post(0.586, 0.045, -1.197, 0.227, 0.601, 0x493828, 0.331);
  f.post(0.586, 0.568, -1.197, 0.357, 0.08, 0x584434, 0.302);
  f.post(0.586, 0.641, -1.197, 0.293, 0.051, 0x594737);
  f.post(0.586, 0.687, -1.197, 0.257, 0.009, 0x1e2726);
  broom(f, -1.561, -2.743);
  f.w.lights.push({ position: f.at(0.041, 3.558, -1.772), color: 0xc4d5eb, intensity: 2.779, radius: 4.91 });
}

// A steel roadster with a chain guard, rain cover, wire basket and rear rack.
export function bicycle(f: Frame) {
  const enamel = 0x253632;
  for (const sign of [-1, 1]) {
    const x = 0.532 * sign;
    f.ring(x, 0.347, 0, 0.323, 0.025, 0x222321, 32);
    f.ring(x, 0.347, 0, 0.297, 0.012, steel, 32);
    f.rod([x, 0.347, -0.061], [x, 0.347, 0.061], 0.026, steel);
    for (let j = 0; j < 24; j++) {
      const t = (j * Math.PI) / 12;
      f.rod(
        [x, 0.347, 0.028 * (j % 2 ? 1 : -1)],
        [x + 0.292 * Math.sin(t), 0.347 + 0.292 * Math.cos(t), 0],
        0.0025,
        steel,
      );
    }
    for (const side of [-1, 1]) {
      f.rod([x, 0.347, 0.051 * side], [sign === 1 ? 0.135 : -0.393, 0.761, 0], 0.015, enamel);
      if (sign === 1) f.rod([x, 0.347, 0.049 * side], [0.068, 0.289, 0.029 * side], 0.013, enamel);
      f.rod([x, 0.347, 0.042 * side], [x + 0.083 * sign, 0.724, 0.088 * side], 0.009, steel);
    }
    const edge = (j: number): Point => [
      x + 0.362 * Math.cos((j * Math.PI) / 16),
      0.347 + 0.362 * Math.sin((j * Math.PI) / 16),
      0,
    ];
    for (let j = 1; j < 15; j++) f.rod(edge(j), edge(j + 1), 0.021, 0x656962);
    f.block(x, 0, 0.163);
  }
  f.rod([0.068, 0.289, 0], [0.157, 0.821, 0], 0.021, enamel);
  f.rod([0.068, 0.289, 0], [-0.376, 0.743, 0], 0.022, enamel);
  f.rod([0.131, 0.737, 0], [-0.376, 0.743, 0], 0.019, enamel);
  f.rod([-0.402, 0.682, 0], [-0.319, 1.028, 0], 0.021, steel);
  f.rod([0.068, 0.289, -0.092], [0.068, 0.289, 0.092], 0.093, steel);
  f.rod([0.068, 0.289, 0.097], [0.507, 0.342, 0.097], 0.052, 0x6a6d62);
  f.box(0.613, 0.733, 0, 0.405, 0.021, 0.186, enamel);
  for (const s of [-1, 1]) {
    f.rod([0.068, 0.289, s * 0.096], [0.068 - s * 0.116, 0.289 + s * 0.089, s * 0.096], 0.011, steel);
    f.box(0.068 - s * 0.116, 0.289 + s * 0.089, s * 0.142, 0.081, 0.018, 0.107, 0x262822);
    f.rod([-0.319, 1.028, 0], [-0.273, 1.081, 0.191 * s], 0.016, steel);
    f.rod([-0.273, 1.081, 0.191 * s], [-0.132, 1.075, 0.245 * s], 0.021, 0x282521);
    for (let i = 0; i < 6; i++) {
      const h = 0.731 + 0.05 * i;
      f.box(-0.628, h, 0.152 * s, 0.252, 0.008, 0.008, 0x55594d);
      f.box(-0.628 + 0.126 * s, h, 0, 0.008, 0.008, 0.297, 0x55594d);
      f.box(-0.628 + 0.126 * s, 0.859, i * 0.059 - 0.146, 0.006, 0.25, 0.006, steel);
      f.box(-0.748 + i * 0.051, 0.859, 0.152 * s, 0.006, 0.25, 0.006, steel);
    }
  }
  f.box(-0.628, 0.731, 0, 0.252, 0.021, 0.315, 0x525b52);
  f.w.ball(f.at(0.171, 0.853, 0), [0.286, 0.109, 0.211], 0x999d94);
  f.w.ball(f.at(0.179, 0.794, 0), [0.184, 0.051, 0.144], 0x656a5e);
  wire(f, [-0.149, 1.063, 0.242], [-0.412, 0.74, 0.021], 0.087, 0.005);
  f.block(0, 0, 0.223);
}

function steam(f: Frame) {
  const w = 96;
  const bytes = new Uint8Array(w * w * 4);
  for (let j = 0; j < w * w; j++) {
    const x = (j % w) / w - 0.5,
      y = Math.floor(j / w) / w - 0.5;
    const density = Math.max(0, 1 - 4 * (x * x + y * y)) ** 2;
    const r =
      0.64 + 0.15 * Math.cos(13 * x + 14 * y) + 0.16 * Math.cos(31 * x - 11 * y) + 0.05 * Math.sin(63 * x + 56 * y);
    bytes.set([255, 250, 238, density * r * 255], 4 * j);
  }
  const map = new T.DataTexture(bytes, w, w);
  map.needsUpdate = true;
  map.magFilter = map.minFilter = T.LinearFilter;
  const puffs = Array.from({ length: 14 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    f.w.scene.add(sprite);
    return sprite;
  });
  return (time: number) => {
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      if (!p) continue;
      const age = (time * 0.467 + i * 0.618) % 1;
      const x = 0.55 + 0.144 * Math.sin(time + i) + 0.178 * age;
      const z = 0.735 + 0.137 * Math.sin(i * 3.9) + 0.256 * age;
      p.position.set(...f.at(x, 1.19 + age * 1.341, z));
      p.material.opacity = 0.302 * Math.sin(Math.PI * age ** 0.519) * (1 - age);
      p.material.rotation = i + time * 0.249;
      p.scale.setScalar(0.275 + age * 0.885);
    }
  };
}

function steamer(f: Frame, x: number, z: number, n: number) {
  for (let j = 0; j < n; j++) {
    const y = 0.787 + j * 0.105;
    f.post(x, y, z, 0.218, 0.104, j % 2 ? 0xc49e62 : 0xb68d50);
    for (let k = 0; k < 8; k++) {
      const a = j + k * 0.785;
      f.post(x + 0.217 * Math.cos(a), y + 0.019, z + 0.217 * Math.sin(a), 0.0035, 0.061, 0x855935);
    }
    for (const dy of [0.011, 0.087]) f.post(x, y + dy, z, 0.222, 0.011, 0x785732);
  }
  const y = 0.787 + n * 0.105;
  f.post(x, y, z, 0.222, 0.037, bamboo);
  for (let j = -4; j <= 4; j++) {
    const span = 0.418 * Math.sqrt(1 - (j * 0.202) ** 2);
    f.box(x + j * 0.043, y + 0.041, z, 0.041, 0.016, span, j % 2 ? 0x99754c : 0xbd9957);
  }
  f.box(x, y + 0.075, z, 0.102, 0.061, 0.034, bamboo);
}

function stool(f: Frame, x: number, z: number, color: number) {
  f.box(x, 0.362, z, 0.316, 0.046, 0.291, color);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      f.rod([x + a * 0.14, 0, z + b * 0.118], [x + a * 0.104, 0.349, z + b * 0.099], 0.024, color, 0.042);
    }
  f.block(x, z, 0.187);
}

export function breakfast(f: Frame, p: Inks) {
  const { wood, darkWood, ashlar, brick } = f.s;
  f.box(0, 0.024, -1.89, 4.13, 0.107, 3.77, ashlar);
  f.box(0, 1.401, -3.776, 4.152, 2.831, 0.202, brick);
  f.box(0, 2.396, -0.043, 4.214, 0.438, 0.211, darkWood);
  f.box(0, 2.317, 1.398, 1.533, 0.318, 0.075, p.shop);
  for (const sign of [-1, 1]) {
    const x = 2.024 * sign;
    f.box(x, 1.23, 0, 0.151, 2.46, 0.269, darkWood);
    f.box(x, 2.257, 0.581, 0.11, 0.112, 1.478, darkWood);
    f.rod([x, 1.806, 0.088], [x, 2.246, 0.916], 0.043, darkWood);
    for (let j = 0; j < (sign === 1 ? 2 : 1); j++) {
      const u = sign * (1.737 - 0.47 * j);
      f.box(u, 1.151, -0.054, 0.458, 2.121, 0.101, wood);
      for (const y of [0.68, 1.334, 2.061]) f.box(u, y, 0.005, 0.449, 0.079, 0.036, darkWood);
    }
    f.box(sign * 1.741, 2.501, -1.866, 0.064, 0.092, 3.528, darkWood);
  }
  for (let j = 0; j < 6; j++) f.box(-1.376 + j * 0.064, 1.151, -0.162, 0.052, 2.121, 0.693, wood, -0.061);
  for (let j = 0; j < 38; j++)
    f.box(-2.016 + j * 0.109, 2.305, 0.643, 0.109, 0.047, 1.489, j % 2 ? 0x707366 : 0x626350);
  f.box(0, 2.227, 1.387, 4.181, 0.158, 0.032, 0x595b51);
  for (let i = 0; i < 7; i++) f.w.drips.push(f.at(-1.981 + 0.592 * i, 2.146, 1.411));
  f.box(-0.093, 2.489, -0.909, 0.958, 0.061, 0.141, p.lamp);
  f.w.lights.push({
    position: f.at(0, 2.381, -0.793),
    color: 0xffb25e,
    intensity: 17.6,
    radius: 6.21,
    direction: [0, -1, 0],
  });
  light(f.face(-1.45, 0.181), p, 1.844, true, 2.714);
  f.box(2.464, 1.764, 0.034, 0.226, 0.146, 0.008, p.quay);

  f.box(0.043, 0.458, -2.843, 3.914, 0.849, 0.764, 0x685341);
  for (let i = 0; i < 3; i++) {
    const h = 1.141 + i * 0.494;
    f.box(0.057, h, -3.336, 3.761, 0.061, 0.614, darkWood);
    for (let k = 0; k < 8; k++) {
      const x = -1.524 + 0.439 * k;
      if ((i + k) % 3 === 0) f.post(x, h + 0.032, -3.203, 0.096, 0.302, i % 2 ? 0xa04833 : 0xc0a677);
      else
        for (let n = 0; n < 4; n++)
          f.post(x, h + 0.034 + n * 0.038, -3.201, 0.071, 0.066, n % 2 ? 0xcac5ab : 0xb9c0b8, 0.121);
    }
  }
  f.box(-0.141, 0.432, -0.562, 2.49, 0.821, 0.706, wood);
  f.box(-0.141, 0.833, -0.562, 2.625, 0.078, 0.801, ashlar);
  f.post(-0.734, 0.874, -0.375, 0.195, 0.388, steel);
  f.post(-0.734, 1.259, -0.375, 0.211, 0.058, 0xa09f96, 0.048);
  f.post(-0.734, 1.305, -0.375, 0.044, 0.044, 0x231d19);
  f.post(-0.307, 0.875, -0.348, 0.079, 0.168, 0xc6b797);
  for (let i = 0; i < 11; i++)
    f.rod(
      [-0.309, 1.026, -0.345],
      [-0.314 + 0.083 * Math.sin(i), 1.192, -0.348 + 0.069 * Math.cos(i)],
      0.007,
      bamboo,
    );

  f.box(0.289, 0.748, 0.723, 1.598, 0.069, 0.688, wood);
  for (const side of [-1, 1]) {
    const x = 0.289 + 0.655 * side;
    for (const sign of [-1, 1]) f.rod([x, 0, 0.72 + sign * 0.254], [x, 0.735, 0.72 - sign * 0.262], 0.039, wood);
    f.block(x, 0.718, 0.354);
    f.block(0.289 + side * 0.22, 0.718, 0.364);
  }
  steamer(f, 0.55, 0.735, 4);
  steamer(f, 0.041, 0.735, 2);
  f.post(-0.307, 0.781, 0.642, 0.09, 0.215, 0x939687);
  f.rod([-0.335, 0.891, 0.648], [-0.469, 0.985, 0.651], 0.034, steel, 0.019);
  f.ring(-0.31, 0.987, 0.647, 0.079, 0.013, 0x2c2b27);
  stool(f, -0.864, 0.68, 0x813626);
  stool(f, 1.445, 0.389, 0x365455);
  broom(f, 2.501, 0.227);
  pot(f, -2.529, 0.269, 0.39);
  return steam(f);
}

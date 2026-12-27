import * as T from "three";
import type { World } from "../world";
import { type Front, frontage, lettering, noise } from "./frame";
import { chimney, eave } from "./roofs";
import { steel, paper as newsprint } from "./patina";
import { cabbage } from "./stores";

function mist() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const p = c.getContext("2d");
  if (!p) throw new Error("Canvas 2D unavailable");
  const rng = noise(239);
  const data = p.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const x = (i % 256) - 127,
      y = Math.floor(i / 256) - 128;
    const d = Math.hypot(x, y + 0.14 * x * Math.cos(y * 0.15));
    const frost = T.MathUtils.smoothstep(d + 28 * rng(), 84, 170);
    data.data.set([192, 190, 163, 22 + 136 * frost + 16 * rng()], 4 * i);
  }
  p.putImageData(data, 0, 0);
  p.fillStyle = "rgba(255,252,242,.24)";
  for (let i = 0; i < 437; i++) p.fillRect(rng() * 256, rng() * 256, 0.6 + rng() * 1.4, 0.7 + rng() ** 5 * 22);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.25,
    transparent: true,
    depthWrite: false,
    emissiveMap: map,
    emissive: 0x7a5531,
  });
}

function shop(f: Front, width: number, food: boolean) {
  const { w, box, rod, at, block } = f;
  const half = width / 2;
  const rng = noise(food ? 19 : 55);
  const wood = w.mat("wood", 0x805b3d);
  const rail = w.mat("paint", food ? 0x694636 : 0x3d554f);
  const wall = w.mat("brick", 0x7f7976);
  const paper = w.mat("fabric", 0xcfb999);
  const snow = w.mat("snow", 0xe6ecf3);
  const stock = [0x8c3624, 0xc8b676, 0x586a58, 0x87574a, 0xb68052, 0x98502f];
  box(0, 1.54, -2.73, width, 3.12, 0.196, w.mat("plaster", 0xbaa786));
  box(0, 0.055, -1.25, width, 0.108, 2.65, 0x544733);
  box(0, 2.945, -1.25, width, 0.24, 2.85, 0x514236);
  for (const s of [-1, 1]) {
    box(s * (half - 0.12), 1.51, -1.35, 0.24, 3.09, 3.06, wall);
    box(s * (half - 0.13), 1.6, 0.071, 0.31, 3.07, 0.31, wall);
    box(s * (half - 0.13), 0.294, 0.103, 0.371, 0.602, 0.351, 0x635d59);
    box(s * (half - 0.41), 1.264, 0.029, 0.123, 2.512, 0.198, rail);
  }
  box(0, 2.56, 0.032, width - 0.4, 0.59, 0.237, 0x422e24);
  box(
    0,
    2.579,
    0.178,
    width - 0.62,
    0.497,
    0.081,
    food ? lettering("早点铺", "#c3ae78", "#842a1a") : lettering("东四副食店", "#cfbb87", "#952c1c"),
  );
  for (const y of [2.312, 2.85]) box(0, y, 0.18, width - 0.48, 0.079, 0.113, rail);
  box(0, 2.917, 0.141, width - 0.41, 0.096, 0.37, wood);
  box(0, 2.967, 0.244, width - 0.47, 0.044, 0.19, snow);
  if (!food) {
    const spot = at(-1.24, 2.77, 0.413);
    rod([-1.24, 2.982, 0.24], [-1.24, 2.879, 0.419], 0.024, 0x30231d);
    rod([-1.24, 2.807, 0.419], [-1.24, 2.887, 0.419], 0.142, rail, 0.034);
    w.ball(spot, [0.093, 0.108, 0.093], new T.MeshBasicMaterial({ color: new T.Color(4.6, 2.11, 0.71) }));
    w.glow(spot, 0xffab5e, 1.33, 0.29);
    w.lights.push({ position: at(-1.24, 2.691, 0.466), color: 0xffb65d, intensity: 0.85, radius: 3.2 });
  }
  eave(f, width, 3.08, 1.76, 0.612, 0.377);
  chimney(f, width * 0.278, 4.62, -1.12, food, food);
  block(0, 0.014, width, 0.128);
  const haze = mist();
  const hd = -half + 1.464;
  const win = half - 0.39 - hd;
  box(hd - 0.499, 1.164, 0.015, 1.036, 2.322, 0.103, rail);
  box(hd - 0.499, 1.536, 0.081, 0.846, 1.321, 0.059, w.mat("fabric", 0x685e43));
  for (let i = 0; i < 6; i++) box(hd - 0.833 + i * 0.137, 1.541, 0.118, 0.06, 1.326, 0.021, 0x58503e);
  box(hd - 0.547, 0.461, 0.076, 0.765, 0.551, 0.057, w.mat("paint", 0x685342));
  rod([hd - 0.101, 0.924, 0.092], [hd - 0.101, 1.113, 0.11], 0.021, 0x866e51);
  const middle = hd + win * 0.5;
  box(middle, 0.341, -0.01, win, 0.686, 0.167, wall);
  box(middle, 0.736, 0.029, win, 0.113, 0.228, rail);
  box(middle, 0.792, 0.12, win, 0.027, 0.068, snow);
  const panes = Math.ceil(win / 0.67);
  for (let i = 0; i < panes; i++) {
    const u = hd + (win * i) / panes;
    box(u, 1.53, 0.034, 0.063, 1.582, 0.093, rail);
    box(u + (0.5 * win) / panes, 1.53, 0.021, win / panes, 1.54, 0.009, haze);
  }
  box(middle, 1.973, 0.048, win, 0.053, 0.098, rail);
  box(middle, 2.269, 0.026, win, 0.086, 0.156, rail);
  const light = at(0.31, 2.249, -1.238);
  const bulb = new T.MeshBasicMaterial({ color: new T.Color(4.11, 2.46, 1.18) });
  rod([0.31, 2.871, -1.238], [0.31, 2.314, -1.238], 0.008, 0x1b1a19);
  rod([0.31, 2.29, -1.238], [0.31, 2.363, -1.238], 0.155, 0x6c5342, 0.043);
  w.ball(light, [0.109, 0.144, 0.109], bulb);
  w.lights.push({ position: light, color: 0xffb662, intensity: 4.72, radius: 4.737 });
  w.glow(light, 0xffb24b, 1.426, 0.41);
  if (!food) {
    rod([-1.4, 2.48, -2.036], [0.129, 2.48, -2.036], 0.023, new T.MeshBasicMaterial({ color: 0xf1f3d7 }));
    w.lights.push({ position: at(-0.66, 2.34, -2.05), color: 0xf7deb1, intensity: 1.68, radius: 3.42 });
  }
  box(0, 0.57, -2.276, width - 0.71, 0.963, 0.54, wood);
  for (let j = 0; j < 4; j++) {
    const y = 0.823 + j * 0.373;
    box(0, y, -2.243, width - 0.74, 0.042, 0.479, wood);
    for (let u = -half + 0.519; u < half - 0.44; u += 0.185 + rng() * 0.07) {
      const color = stock[Math.floor(rng() * stock.length)] ?? 0x7f6d5b;
      const h = 0.131 + rng() * 0.167;
      if (j % 2 === 0 || food) {
        rod([u, y + 0.026, -2.115], [u, y + h, -2.115], 0.065, food ? 0xbca98a : color);
        rod([u, y + h, -2.115], [u, y + h + 0.041, -2.115], 0.056, 0x715842, 0.023);
        rod([u, y + 0.051, -2.115], [u, y + 0.123, -2.115], 0.067, food ? 0x5d4534 : 0xc2b39b);
      } else {
        box(u, y + h * 0.5, -2.132, 0.146, h, 0.152, color);
        box(u, y + h * 0.59, -2.051, 0.113, 0.071, 0.009, 0xd7c59e);
      }
    }
  }
  for (let j = -1; j <= 1; j++) box(j * (half - 0.387), 1.531, -2.251, 0.067, 1.63, 0.482, wood);
  box(middle, 0.51, -0.536, win, 0.821, 0.569, wood);
  box(middle, 0.943, -0.538, win, 0.046, 0.602, 0xc3bfad);
  for (let i = 0; i < 5; i++) {
    const u = hd + 0.219 + i * 0.215;
    const h = 1.09 + rng() * 0.104;
    rod([u, 0.964, -0.419], [u, h, -0.419], 0.067, food ? 0xb89c68 : (stock[i] ?? 0x866348));
    rod([u, h, -0.419], [u, h + 0.032, -0.419], 0.069, 0xc5bba4);
    if (!food) box(u, 1.021, -0.342, 0.091, 0.056, 0.013, paper);
  }
  if (food) {
    for (let j = 0; j < 4; j++) {
      rod([hd + 1.49, 0.981 + j * 0.131, -0.516], [hd + 1.49, 1.105 + j * 0.131, -0.516], 0.226, 0x92623a);
      rod([hd + 1.49, 1.078 + j * 0.131, -0.516], [hd + 1.49, 1.103 + j * 0.131, -0.516], 0.229, 0xb78049);
    }
    box(hd + 0.25, 1.52, 0.108, 0.229, 0.91, 0.027, lettering("豆浆油条", "#c9b990", "#593224", true));
  } else {
    box(hd + 0.76, 0.909, 0.078, 0.28, 0.103, 0.017, lettering("白糖", "#d9c799", "#7c4937"));
    box(hd + 1.71, 0.909, 0.078, 0.28, 0.103, 0.017, lettering("茶叶", "#d9c799", "#7c4937"));
    // Counter scale, graduated dial and enamel pan.
    const u = half - 0.919;
    box(u, 1.003, -0.589, 0.371, 0.083, 0.35, 0x35483b);
    rod([u, 1.02, -0.611], [u, 1.331, -0.611], 0.137, 0x475943, 0.078);
    rod([u, 1.171, -0.52], [u, 1.171, -0.372], 0.153, 0x474944);
    rod([u, 1.171, -0.37], [u, 1.171, -0.36], 0.136, 0xe6dbc4);
    for (let i = -8; i <= 8; i++) {
      const a = i * 0.263;
      rod(
        [u + 0.097 * Math.sin(a), 1.171 + 0.097 * Math.cos(a), -0.354],
        [u + 0.123 * Math.sin(a), 1.171 + 0.123 * Math.cos(a), -0.354],
        0.003,
        0x38352c,
      );
    }
    rod([u, 1.146, -0.353], [u - 0.042, 1.276, -0.353], 0.006, 0xa32a19);
    rod([u, 1.346, -0.61], [u, 1.405, -0.61], 0.108, 0xabaaa0, 0.214);
    box(hd + 0.26, 1.512, 0.111, 0.192, 0.743, 0.019, lettering("凭票供应", "#dac492", "#843224", true));
    for (const k of [0, 1]) {
      const x = hd + 1.44 + k * 0.192;
      rod([x, 0.971, -0.576], [x, 1.347, -0.576], 0.081, k ? 0x687766 : 0xb9482a);
      rod([x, 1.34, -0.576], [x, 1.404, -0.576], 0.084, 0x9b8b62, 0.053);
      rod([x, 1.396, -0.576], [x, 1.436, -0.576], 0.055, 0x675a45);
    }
  }
}

function barrel(w: World) {
  const f = frontage(w, -1.65, -63, 0);
  const { at, box, rod } = f;
  const rng = noise(49281);
  const drum = new T.Mesh(new T.CylinderGeometry(0.306, 0.292, 0.858, 36), steel());
  drum.position.set(...at(0, 0.475, 0));
  w.scene.add(drum);
  const black = w.mat("metal", 0x342c29);
  w.block(-1.65, -63, 0.33);

  rod([0, 0.061, 0], [0, 0.174, 0], 0.299, black);
  rod([0, 0.76, 0], [0, 0.914, 0], 0.311, black);
  for (const y of [0.051, 0.262, 0.608, 0.824, 0.921]) {
    rod([0, y - 0.018, 0], [0, y + 0.015, 0], 0.318, black);
    rod([0, y + 0.014, 0], [0, y + 0.025, 0], 0.319, 0x463b36);
  }
  const coal = new T.MeshBasicMaterial({ color: new T.Color(2.1, 0.192, 0.012) });
  const heat = new T.MeshBasicMaterial({ color: new T.Color(4.61, 0.82, 0.083) });
  box(0, 0.249, 0.297, 0.246, 0.214, 0.035, 0x1a1613);
  box(0, 0.237, 0.319, 0.186, 0.105, 0.016, coal);
  for (let j = -3; j <= 3; j++) box(j * 0.028, 0.239, 0.335, 0.017, 0.133, 0.016, 0x2b2119);
  rod([0, 0.907, 0], [0, 0.943, 0], 0.294, 0x191613);
  rod([0.108, 0.938, 0], [0.108, 0.948, 0], 0.157, coal);
  for (let j = -3; j <= 3; j++) {
    const span = Math.sqrt(0.023 - j * j * 0.0016);
    rod([0.108 + 0.04 * j, 0.95, -span], [0.108 + 0.04 * j, 0.95, span], 0.007, 0x251e1a);
  }
  for (let j = 0; j < 39; j++) {
    const a = j * 2.38;
    const r = 0.126 * Math.sqrt(rng());
    w.ball(
      at(0.11 + Math.cos(a) * r, 0.948, Math.sin(a) * r),
      [0.054, 0.024, 0.056],
      j % 7 === 1 ? heat : j % 3 ? 0x39241a : 0x1e1511,
    );
  }
  const lid = new T.Group();
  lid.position.set(...at(0.108, 0.959, 0));
  const cover = new T.Mesh(new T.CylinderGeometry(0.171, 0.17, 0.021, 24), black);
  const handle = new T.Mesh(new T.BoxGeometry(0.098, 0.018, 0.016), black);
  handle.position.y = 0.079;
  lid.add(cover, handle);
  for (const s of [-1, 1]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.07, 6), black);
    leg.position.set(s * 0.042, 0.042, 0);
    lid.add(leg);
  }
  w.scene.add(lid);
  const lamp = { position: at(0.11, 1.062, 0.076), intensity: 0, color: 0xff7720, radius: 2.26 };
  w.lights.push(lamp);
  w.lights.push({ position: at(0, 0.24, 0.391), intensity: 0.21, color: 0xff7219, radius: 1.42 });
  w.glow(at(0, 0.237, 0.36), 0xff6c16, 0.537, 0.23);
  const plume = w.smoke(at(-0.066, 1.067, -0.036), "steam", 1.16);
  w.smoke(at(0.119, 1.122, 0.112), "steam", 0.52);
  // Blistered potatoes are individually deformed in local space.
  for (let i = 0; i < 6; i++) {
    const g = new T.SphereGeometry(1, 18, 12);
    const p = g.getAttribute("position"),
      colors: number[] = [];
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j);
      const k = 1 + 0.16 * Math.sin(5 * x + i) + 0.07 * Math.sin(z * 12) + 0.04 * rng();
      p.setXYZ(j, x * 0.082, y * 0.039 * k + 0.023 * x * x, z * 0.04 * k);
      const tone = new T.Color(rng() < 0.15 ? 0x4c2510 : i % 2 ? 0xa44821 : 0x91492a);
      tone.multiplyScalar(0.59 + 0.76 * rng());
      colors.push(tone.r, tone.g, tone.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const food = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.51 }));
    food.position.set(
      ...at(-0.159 - 0.032 * Math.cos(i), 0.986 + 0.051 * Math.floor(i / 4), -0.138 + (i % 4) * 0.088),
    );
    food.rotation.y = (rng() - 0.5) * 0.419;
    w.scene.add(food);
  }
  for (const s of [-1, 1])
    for (const q of [-1, 1]) box(0.672 + s * 0.199, 0.342, -0.093 + q * 0.156, 0.044, 0.669, 0.044, 0x70513a);
  f.block(0.678, -0.094, 0.533, 0.473);
  box(0.678, 0.671, -0.097, 0.537, 0.053, 0.477, w.mat("wood", 0x9b714b));
  box(0.678, 0.726, -0.1, 0.296, 0.05, 0.218, w.mat("fabric", 0xd8b883));
  box(0.669, 0.752, -0.1, 0.231, 0.012, 0.161, newsprint());
  for (let i = 0; i < 4; i++) {
    box(
      0.562 - i * 0.018,
      0.723 + i * 0.008,
      0.041,
      0.143,
      0.008,
      0.104,
      w.mat("fabric", 0xbc9565),
      0,
      0.024 * i,
    );
  }
  box(0.666, 0.581, 0.152, 0.431, 0.154, 0.032, lettering("烤白薯", "#b48550", "#532d1b"));
  rod([0.811, 0.686, -0.2], [0.811, 0.938, -0.2], 0.069, 0xa67d53, 0.078);
  for (let i = 0; i < 4; i++) {
    const d = (i - 1.5) * 0.071;
    rod([0.811, 0.791, -0.2], [0.811 + d, 1.32, -0.18], 0.004, 0xb3956d);
    for (let j = 0; j < 6; j++)
      w.ball(at(0.811 + d * (0.51 + j * 0.098), 1.096 + j * 0.039, -0.18), [0.039, 0.044, 0.042], 0xad2415);
  }
  return (time: number) => {
    const t = time % 9;
    const lift = T.MathUtils.smoothstep(t, 1, 1.8) - T.MathUtils.smoothstep(t, 3.8, 4.6);
    lid.position.y = 0.967 + lift * 0.232;
    lid.rotation.z = 0.13 * lift;
    lamp.intensity = (0.011 + lift * 0.642) * (0.91 + 0.049 * Math.sin(time * 24) + 0.09 * Math.sin(time * 10));
    plume.strength = 0.63 + lift * 0.67;
  };
}

export function market(w: World) {
  shop(frontage(w, 0, -70.02, 0), 4.694, false);
  shop(frontage(w, -2.31, -63.21, Math.PI / 2), 5.14, true);
  const bed = frontage(w, 1.59, -65.85, 0);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) cabbage(bed, (i - 1.5) * 0.218, 0.81, (j - 1.5) * 0.241, i * 4 + j);
  return barrel(w);
}

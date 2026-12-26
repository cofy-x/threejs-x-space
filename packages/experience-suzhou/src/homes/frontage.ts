import type { Frame, Inks } from "./frame";
import type { Point } from "../world";
import type { Roofs } from "./roof";

export function sashes(
  f: Frame,
  p: Inks,
  y: number,
  width: number,
  count: number,
  type: "dark" | "lit" | "paper",
  open = false,
  height = 1.27,
) {
  const { wood, darkWood } = f.s;
  const step = width / count;
  f.box(0, y, 0.03, width + 0.05, height + 0.08, 0.076, 0x1a1512);
  for (let j = 0; j < count; j++) {
    const u = -width / 2 + j * step;
    const angle = open && j === 1 ? -0.77 : 0;
    const frame = f.face(u, 0.076, angle);
    if (angle && y < 2) {
      frame.block(step * 0.5, 0.03, 0.048);
      frame.block(step * 0.93, 0.03, 0.048);
    }
    frame.box(step / 2, y, 0, step - 0.012, height, 0.055, wood);
    frame.box(step / 2, y, 0.03, step - 0.081, height - 0.115, 0.016, p[type]);
    frame.box(step / 2, y - height / 2 + 0.115, 0.049, step - 0.051, 0.021, 0.029, darkWood);
    frame.box(step / 2, y + height / 2 - 0.113, 0.049, step - 0.051, 0.021, 0.024, darkWood);
    if (step > 0.38) frame.box(step / 2, y, 0.046, 0.021, height - 0.075, 0.028, darkWood);
  }
  for (const sign of [-1, 1]) {
    f.box(0, y + sign * (height / 2 + 0.037), 0.088, width + 0.19, 0.084, 0.17, darkWood);
    f.box(sign * (width / 2 + 0.034), y, 0.081, 0.073, height + 0.06, 0.134, darkWood);
  }
  if (type === "lit") {
    f.w.lights.push({ position: f.at(0, y, 0.36), color: 0xffb565, intensity: 0.81, radius: 2.65 });
    f.w.glow(f.at(0, y, 0.21), 0xffb040, 2.1, 0.15);
  }
}

export function light(f: Frame, p: Inks, height: number, paper = false, power = 4.8) {
  const { iron, darkWood } = f.s;
  f.box(0, height + 0.38, 0.23, 0.074, 0.08, 0.54, paper ? darkWood : iron);
  f.rod([0, height + 0.08, 0], [0, height + 0.36, 0.29], 0.021, iron);
  f.post(0, height, 0.43, 0.017, 0.38, iron);
  if (paper) {
    if (height < 2) f.block(0, 0.43, 0.187);
    f.w.ball(f.at(0, height, 0.43), [0.363, 0.472, 0.363], p.silk);
    for (const sign of [-1, 1]) f.post(0, height + sign * 0.201 - 0.033, 0.43, 0.11, 0.068, darkWood);
    for (let i = -3; i <= 3; i++)
      f.post(0, height + 0.049 * i, 0.43, 0.187 * Math.sqrt(1 - (i * 0.21) ** 2), 0.004, 0x702111);
    for (const s of [-1, 0, 1]) f.post(s * 0.021, height - 0.39, 0.43, 0.009, 0.158, 0xa4512b);
  } else {
    f.post(0, height - 0.068, 0.43, 0.086, 0.198, p.lamp, 0.111);
    f.post(0, height + 0.125, 0.43, 0.202, 0.118, iron, 0.043);
    f.post(0, height - 0.102, 0.43, 0.095, 0.046, iron);
    for (const side of [-1, 1]) f.post(side * 0.098, height - 0.079, 0.43, 0.009, 0.207, iron);
  }
  const at = f.at(0, height - 0.062, 0.43);
  f.w.glow(at, paper ? 0xff742e : 0xffb15c, 2.48, paper ? 0.32 : 0.46);
  f.w.lights.push({
    position: f.at(0, height - 0.18, 0.48),
    color: paper ? 0xff853c : 0xffb766,
    intensity: power,
    radius: 5.2,
    direction: [0, -1, 0],
  });
}

export function gate(f: Frame, p: Inks, roofs: Roofs, open = false) {
  const { wood, stone, darkWood, ashlar } = f.s;
  for (const sign of [-1, 1]) {
    f.box(0.816 * sign, 1.16, 0.05, 0.166, 2.33, 0.21, stone);
    f.box(0.713 * sign, 1.19, 0.043, 0.079, 2.14, 0.133, darkWood);
    f.box(0.831 * sign, 0.176, 0.083, 0.245, 0.352, 0.314, ashlar);
    f.box(0.83 * sign, 0.376, 0.065, 0.24, 0.055, 0.26, stone);
    const leaf = f.face(0.68 * sign, 0.032, open ? (sign > 0 ? -1.43 : 1.04) : 0);
    const mid = -sign * 0.339;
    leaf.box(mid, 1.169, 0, 0.677, 2.096, 0.05, darkWood);
    for (let i = 0; i < 6; i++) leaf.box(-sign * (i + 0.5) * 0.113, 1.169, 0.027, 0.109, 2.062, 0.035, wood);
    for (const y of [0.372, 1.797]) {
      leaf.box(mid, y, 0.058, 0.647, 0.092, 0.049, darkWood);
      for (const u of [0.083, 0.234, 0.495]) leaf.post(-sign * u, y - 0.012, 0.09, 0.012, 0.024, 0x84663a);
    }
    const u = -sign * 0.548;
    leaf.rod([u, 1.153, 0.037], [u, 1.153, 0.079], 0.079, 0x65492b);
    leaf.ring(u, 1.086, 0.103, 0.069, 0.011, 0x947448);
    leaf.rod([u, 1.154, 0.068], [u, 1.154, 0.122], 0.018, 0x574325);
  }
  f.box(0, 2.32, 0.039, 1.96, 0.2, 0.241, stone);
  f.box(0, 2.476, 0.079, 2.04, 0.103, 0.28, darkWood);
  f.box(0, 0.058, 0.044, 1.528, 0.116, 0.341, ashlar);
  f.box(0, 0.028, 0.227, 1.931, 0.058, 0.19, stone);
  f.box(-1.132, 1.87, 0.036, 0.229, 0.146, 0.008, open ? p.address : p.quay);
  roofs.roof(f.face(0, 0.11), 2.17, 2.62, 0.18, 0.356, 2);
}

export function pot(f: Frame, x: number, z: number, h = 0.32, y = 0, blue = false) {
  const r = h * 0.64;
  const clay = blue ? 0xc1c5af : 0x88513c;
  f.post(x, y, z, r * 0.62, h * 0.92, clay, r);
  f.post(x, y + h * 0.883, z, r * 1.074, h * 0.117, clay);
  f.post(x, y + h * 0.992, z, r * 0.884, 0.006, 0x291c14);
  if (blue) {
    for (const t of [0.22, 0.72, 0.86]) f.post(x, y + h * t, z, r * (0.65 + 0.412 * t), 0.014, 0x263f57);
  }
  f.w.pots.push(f.at(x, y + h, z));
  if (z > 0 && y === 0) f.block(x, z, r);
}

export function drain(f: Frame, height: number) {
  const pipe = 0x88877a;
  f.post(0, 0.13, 0.096, 0.055, height - 0.145, pipe);
  f.rod([0, 0.135, 0.096], [0, 0.086, 0.202], 0.054, pipe);
  for (let y = 0.32; y < height - 0.2; y += 1.41) {
    f.post(0, y, 0.096, 0.065, 0.056, 0x686c66);
    f.box(0, y, 0.04, 0.18, 0.043, 0.066, f.s.iron);
  }
  f.w.drips.push(f.at(0, 0.089, 0.208));
}

export function wire(f: Frame, a: Point, b: Point, sag: number, r = 0.011) {
  const pt = (t: number): Point => [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]) - 4 * sag * t * (1 - t),
    a[2] + t * (b[2] - a[2]),
  ];
  for (let j = 0; j < 8; j++) f.rod(pt(j / 8), pt((j + 1) / 8), r, 0x272622);
}

export function meter(f: Frame) {
  f.block(0, 0.116, 0.154);
  f.box(0, 1.405, 0.104, 0.362, 0.491, 0.169, 0x71766d);
  f.box(0, 1.414, 0.183, 0.322, 0.43, 0.036, 0x939688);
  f.box(0, 1.507, 0.206, 0.212, 0.134, 0.021, 0x2b362f);
  f.box(0, 1.521, 0.226, 0.147, 0.05, 0.014, 0x707463);
  for (let j = 0; j < 6; j++) f.box(-0.057, 1.25 + j * 0.018, 0.203, 0.112, 0.007, 0.011, 0x585952);
  f.box(0, 1.655, 0.108, 0.418, 0.036, 0.251, 0x52574f);
  f.post(0.105, 1.664, 0.077, 0.02, 1.32, 0x878879);
  f.post(-0.038, 0, 0.065, 0.016, 1.222, 0x52554d);
}

export function blind(f: Frame, x: number, y: number, b: number, drop: number) {
  f.rod([x - b / 2, y, 0.177], [x + b / 2, y, 0.177], 0.047, f.s.wood);
  f.box(x, y - drop / 2, 0.179, b, drop, 0.018, 0x896a43);
  for (let i = 0; i < drop / 0.04; i++) f.box(x, y - 0.04 * i, 0.194, b, 0.027, 0.018, i % 2 ? 0xa47f50 : 0x98734b);
  f.rod([x - b / 2, y - drop, 0.191], [x + b / 2, y - drop, 0.191], 0.072, 0xb39058);
  for (const sign of [-1, 1]) f.post(x + sign * b * 0.32, y - drop, 0.249, 0.009, drop, 0x4a3d2c);
}

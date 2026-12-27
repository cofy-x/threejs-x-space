import type { Mason } from "./build.ts";

const bone = 0xfffcef,
  timber = 0x82472d,
  shade = 0x4f2f23,
  ink = 0x3a4144;
const feet = 0x77746b;

export function roof(m: Mason, w: number, h: number, r: number, z: number, lift = 0.16, fine = true) {
  const slope = r > 0.9 ? 0.44 : 0.36;
  const angle = Math.atan(slope);
  const top = h + r * slope;
  const count = Math.round(w / 0.168),
    step = w / count;
  for (const side of [-1, 1]) {
    const k = side * r;
    m.box(0, h + r * slope * 0.5 - 0.064, z + k * 0.5, w, 0.115, Math.hypot(1, slope) * r, 0x515659, 2, angle * side);
    m.box(0, h - 0.12, z + k - side * 0.11, w - 0.05, 0.121, 0.17, shade);
    m.box(0, h - 0.175, z + k - side * 0.21, w - 0.21, 0.09, 0.19, timber);
    for (let i = 0; i < count && side > 0; i++) {
      const x = (i + 0.5) * step - w / 2;
      const d = side * 0.02 * m.random();
      const end = h + lift * ((2 * x) / w) ** 10;
      const c = m.random() < 0.5 ? 0x575d61 : 0x454a4d;
      if (end > h + 0.022) {
        m.box(x, (h + end) * 0.5 - 0.02, z + k * 0.47, step + 0.002, end - h + 0.07, r * 1.12, c, 2, angle * side);
      }
      m.barrel(x, top, end, z, z + k + d, c, fine);
      if (!fine) continue;
      if (i % 2 === 0) m.box(x, h - 0.15, z + k - 0.25, 0.079, 0.095, 0.33, 0xa66540, 2, angle);
    }
    if (fine && side > 0 && r > 1)
      for (let j = 0.25; j < r; j += 0.31) {
        m.box(0, top - j * slope - 0.006, z + j * side, w - 0.055, 0.025, 0.054, 0x393e3f);
      }
  }
  m.box(0, top + 0.07, z, w + 0.11, 0.174, 0.21, ink);
  m.box(0, top + 0.157, z, w + 0.15, 0.036, 0.24, 0x7c7770);
  for (const side of [-1, 1]) {
    const x = w * 0.5 * side;
    for (const face of [-1, 1]) {
      m.box(
        x,
        (top + h) * 0.5 + lift * 0.5 - 0.043,
        z + face * r * 0.5,
        0.095,
        0.169 + lift,
        Math.hypot(1, slope) * r + 0.07,
        ink,
        2,
        angle * face,
      );
      m.box(
        x,
        (top + h) * 0.5 + lift + 0.062,
        z + face * r * 0.5,
        0.123,
        0.044,
        Math.hypot(1, slope) * r + 0.09,
        0x76777a,
        2,
        angle * face,
      );
    }
    if (lift > 0.08) {
      m.box(x - side * 0.15, top + 0.225, z, 0.64, 0.1, 0.178, ink, 2, 0, side * 0.33);
      m.rod([x + side * 0.12, top + 0.31, z], [x + side * 0.22, top + 0.5, z], 0.11, ink, 0.034);
      m.box(x - side * 0.07, top + 0.088, z, 0.19, 0.362, 0.255, ink);
    }
  }
}

function base(m: Mason, x: number, z: number, w: number, stilt: number) {
  m.box(x, 0.32 - stilt * 0.5, z, w, 0.64 + stilt, 0.38, feet);
  for (let j = 0; j < 3 + Math.ceil(stilt / 0.22); j++) {
    let u = -w * 0.5;
    while (u < w * 0.5 - 0.006) {
      const span = Math.min(0.29 + m.random() * 0.5, w * 0.5 - u);
      const p = m.random();
      const c = p < 0.25 ? 0x8c8c8a : p < 0.6 ? 0x71716c : p < 0.83 ? 0x999083 : 0x606363;
      m.facing(x + u + span * 0.5, 0.11 + (2 - j) * 0.218, z + 0.169, span - 0.005, 0.206, c);
      u += span;
    }
  }
  m.box(x, 0.686, z, w + 0.022, 0.086, 0.486, 0xa5a19a);
}

export function wall(m: Mason, w: number, h: number, stilt = 0.14, screen = false) {
  m.box(0, h * 0.5, 0, w, h, 0.31, m.random() < 0.72 ? bone : 0xece6d6, 0);
  base(m, 0, 0, w, stilt);
  roof(m, w + 0.061, h + 0.16, 0.375, 0, 0.041, false);
  if (screen) {
    const d = Math.min(2.96, w * 0.67),
      y = (h + 0.65) * 0.5;
    m.box(0, y, 0.17, d + 0.16, h - 0.96, 0.108, 0x717673);
    m.box(0, y, 0.215, d + 0.066, h - 1.046, 0.087, 0xeae1c9);
    const reflected = m.at(0, 0, 0)[0] < 0;
    m.plane(0, y, 0.265, d, h - 1.12, 0xffffff, 0, reflected ? Math.PI : 0, 0, 3);
    for (const side of [-1, 1]) {
      const u = side * (d + w) * 0.25;
      const inset = Math.min(0.374, (w - d) * 0.16);
      m.box(u, y, 0.184, inset + 0.058, h - 0.87, 0.104, ink);
      m.plane(u, y, 0.242, h - 0.937, inset, 0xfffcf1, 0, 0, side * Math.PI * 0.5, 9);
    }
    for (const x of [-1, 1]) m.box(x * (w * 0.5 - 0.19), y, 0.01, 0.31, h - 0.633, 0.51, bone, 0);
  }
}

export function door(m: Mason, x: number, z: number, sign: number, style = 0) {
  const cx = x - sign * 0.529;
  const c = style === 1 ? 0x926744 : style === 2 ? 0x556566 : sign < 0 ? 0x9b5a38 : 0x925332;
  m.box(cx, 1.21, z, 1.055, 2.42, 0.09, shade);
  for (let i = 0; i < 7; i++) {
    const u = cx + (i - 3) * 0.15;
    m.box(u, 1.218, z + 0.043, 0.147, 2.39, 0.052, c, 1);
  }
  for (const y of [0.21, 1.03, 2.19]) {
    m.box(cx, y, z + 0.091, 1.048, 0.109, 0.068, style === 2 ? 0x344346 : 0x67351f, 1);
    if (style === 0)
      for (let j = 0; j < 5; j++)
        m.rod([cx + (j - 2) * 0.197, y, z + 0.128], [cx + (j - 2) * 0.197, y, z + 0.144], 0.019, 0xc6944b);
  }
  for (const side of [-1, 1]) m.box(cx + side * 0.48, 1.21, z + 0.063, 0.084, 2.39, 0.054, 0x622d18, 1);
  const u = cx - sign * 0.307;
  m.box(u, 1.355, z + 0.081, 0.211, 0.211, 0.049, 0x704a26, 2, 0, 0.785);
  m.rod([u, 1.355, z + 0.114], [u, 1.355, z + 0.155], 0.088, 0xb8904d, 0.054);
  m.ring(u, 1.273, z + 0.179, 0.091, style ? 0x846646 : 0xd2a657, 0.105);
}

export function gate(m: Mason, moving = false, style = 0) {
  for (const sign of [-1, 1]) {
    if (!moving) door(m, 1.058 * sign, 0.23, sign, style);
    const u = sign * 1.28;
    m.box(u, 1.36, 0.095, 0.39, 2.72, 0.64, bone, 0);
    m.box(u, 1.36, 0.429, 0.231, 2.553, 0.041, ink);
    m.box(u, 1.36, 0.457, 0.16, 2.36, 0.044, bone, 0);
    m.box(u, 0.224, 0.141, 0.525, 0.453, 0.75, feet);
    m.box(u, 0.475, 0.16, 0.57, 0.08, 0.78, 0xaaa399);
    m.rod([sign * 1.105, 0.02, 0.17], [sign * 1.105, 2.54, 0.17], 0.076, 0x693821);
    m.box(sign * 1.513, 2.66, 0.18, 0.546, 0.173, 0.74, 0x555353);
    for (let k = 0; k < 4; k++) {
      m.box(
        sign * (1.41 + 0.08 * k),
        2.775 + 0.089 * k,
        0.141,
        0.59 - 0.04 * k,
        0.097,
        0.672 + 0.085 * k,
        k % 2 === 0 ? shade : timber,
      );
    }
    if (style !== 1) m.plane(u, 1.484, 0.485, 1.783, 0.16, bone, 0, 0, sign * Math.PI * 0.5, 9);
  }
  m.box(0, 2.795, 0.03, 2.64, 0.853, 0.582, bone, 0);
  m.box(0, 2.43, 0.094, 2.294, 0.153, 0.664, shade);
  m.box(0, 2.786, 0.338, 1.87, 0.506, 0.11, ink);
  m.box(0, 2.786, 0.39, 1.741, 0.402, 0.05, style ? 0xa6a59a : 0xd7b665);
  m.box(0, 2.786, 0.42, 1.692, 0.365, 0.044, 0x374647);
  m.plane(0, 2.786, 0.447, 1.68, 0.36, style === 2 ? 0xc8b085 : 0xffffff, 0, 0, 0, moving || style === 1 ? 8 : 9);
  m.box(0, 3.107, 0.051, 3.596, 0.128, 0.905, timber);
  roof(m, 3.868, 3.275, 0.928, 0, 0.24);
  if (moving) {
    m.box(0, 3.782, 0, 2.529, 0.529, 0.781, bone, 0);
    m.box(0, 3.826, 0.4, 2.405, 0.277, 0.03, ink);
    m.box(0, 3.826, 0.427, 2.367, 0.217, 0.031, 0x9a3e2a);
    m.plane(0, 3.826, 0.446, 2.321, 0.178, 0xe8d6a7, 0, 0, 0, 9);
    roof(m, 3.298, 4.131, 0.686, 0, 0.285);
  }
}

export function windowBay(m: Mason, x: number, y: number, w: number, h: number, fine: boolean, style = 0) {
  const wood = style === 1 ? 0x886246 : style === 2 ? 0x594136 : m.random() < 0.35 ? 0x834e30 : 0x693923;
  m.box(x, y, 0.039, w, h, 0.116, 0x402717);
  m.box(x, y, 0.113, w - 0.13, h - 0.13, 0.055, style === 2 ? 0x1d1e1a : 0x293437);
  const steps = Math.max(3, Math.floor(w / (style ? 0.41 : 0.287)));
  for (let j = 0; j <= steps; j++) {
    const u = x + (j / steps - 0.5) * (w - 0.11);
    m.box(u, y, 0.156, 0.051, h, 0.092, wood, 1);
    if (!fine || !j || style) continue;
    const a = u - ((w - 0.11) * 0.5) / steps;
    for (const sign of [-1, 1])
      for (const d of [-1, 1]) {
        m.box(a + d * 0.051, y + sign * h * 0.337, 0.171, 0.022, 0.164, 0.041, 0x9b5e33, 1, 0, d * sign * 0.62);
      }
  }
  if (style === 1) {
    const side = m.random() > 0.5 ? 1 : -1;
    const u = x + side * w * 0.284;
    for (let k = -1; k <= 1; k++) m.box(u + w * k * 0.143, y, 0.223, w * 0.14, h - 0.096, 0.074, 0x91664a, 1);
    for (const k of [-1, 1]) m.box(u, y + k * h * 0.285, 0.26, w * 0.445, 0.084, 0.056, 0x5e412f, 1);
  }
  for (const k of style === 2 ? [-0.486, 0, 0.486] : [-0.486, -0.262, 0.266, 0.486])
    m.box(x, y + k * h, 0.175, w, 0.054, 0.077, wood);
  m.box(x, y - h * 0.5 - 0.06, 0.157, w + 0.205, 0.139, 0.29, 0x99704f);
}

export function house(m: Mason, w: number, h: number, upper: boolean, fine = true, stilt = 0.13, style = 0) {
  const deep = 2.8,
    bays = Math.max(2, Math.round(w / 2.66));
  m.box(0, h * 0.5 - stilt * 0.5, -deep, w, h + stilt, deep * 2, style === 1 ? 0xf2e5cd : bone, 0);
  if (style === 2 && upper) {
    m.box(0, (h + 2.665) * 0.5, -0.036, w, h - 2.665, 0.109, 0x835d46, 1);
    for (let i = 0; i < 14; i++)
      m.box((i / 14 - 0.5) * w, (h + 2.665) * 0.5, 0.031, 0.032, h - 2.665, 0.048, 0x603e29, 1);
  }
  base(m, 0, -0.088, w, stilt);
  const postH = upper ? h : h - 0.1;
  const eave = upper ? 0.85 : 0.52;
  const gap = w / bays;
  for (let i = 0; i <= bays; i++) {
    const u = i * gap - w / 2;
    const x = u + gap / 2;
    if (i < bays) {
      if (upper) windowBay(m, x, h - 1.15, gap * (style ? 0.58 : 0.8), style ? 1.21 : 1.51, fine, style);
      if (i === 1 && w > 7.4) {
        for (const side of [-1, 1]) door(m, x + side * 1.058, 0.09, side, style);
      } else windowBay(m, x, 1.613, gap * (style === 1 ? 0.534 : 0.666), 1.205, fine, style);
    }
    if (style === 1 && i !== 0 && i !== bays) continue;
    m.rod([u, 0, eave * 0.6], [u, postH, eave * 0.6], 0.102, shade, 0.088, 1);
    m.rod([u, -stilt, eave * 0.6], [u, 0.34, eave * 0.6], 0.161, feet, 0.15);
    if (i < bays && upper && fine && style === 0) {
      for (let j = 0; j < 12; j++) m.box(u + ((j + 0.5) * gap) / 12, 3.089, 0.746, 0.043, 0.702, 0.064, timber, 1);
      m.box(x, 3.422, 0.751, gap, 0.115, 0.12, 0x683822, 1);
      m.box(x, 3.021, 0.746, gap, 0.077, 0.101, timber, 1);
    }
    if (i < bays && style !== 1)
      for (const sign of [-1, 1]) {
        const pos = x + sign * (gap / 2 - 0.259);
        m.box(pos, postH - 0.39, eave * 0.56, 0.113, 0.727, 0.13, timber, 1, 0, sign * 0.792);
      }
  }
  if (upper) {
    m.box(0, 2.665, 0.42, w + 0.19, 0.162, 0.878, shade);
    m.box(0, 2.517, 0.302, w + 0.195, 0.108, 0.464, timber);
  }
  m.box(0, h - 0.062, 0.34, w + 0.23, 0.266, 0.44, shade);
  m.box(0, h + 0.47, -deep, w - 0.091, 1.02, 3.975, bone, 0);
  m.box(0, h + 1.165, -deep, w - 0.091, 0.48, 1.867, bone, 0);
  // Close the gable ends, including the small gap beneath the swept cap.
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      const x = side * (w * 0.5 - 0.081);
      m.box(x, h + 0.815, -deep + face * 1.536, 0.221, 0.841, 3.109, bone, 0, face * 0.41);
      m.box(x + side * 0.104, h + 0.885, -deep + face * 1.579, 0.14, 0.172, 3.257, ink, 2, face * 0.41);
    }
  roof(m, w + 0.49, h + 0.23, deep + eave, -deep, 0.204, fine);
}

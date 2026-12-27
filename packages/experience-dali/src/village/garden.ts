import type { Mason, Point } from "./build.ts";

const clay = 0xb96836;
const cane = 0xc6924e;
const leaf = 0x729037;
const dark = 0x263f0f;

function sprig(m: Mason, x: number, y: number, z: number, r: number, color: number, flower: boolean) {
  const n = flower ? 9 : 11;
  for (let i = 0; i < n; i++) {
    const tilt = m.random() * Math.PI * 2;
    const length = r * (0.54 + m.random() * 0.54);
    const a = x + length * Math.sin(tilt);
    const b = y + (m.random() - 0.42) * r * 1.5;
    const d = z + length * Math.cos(tilt);
    const size = 0.058 + 0.073 * m.random();
    const c = m.random() < 0.7 ? (m.random() < 0.5 ? dark : 0x3c6114) : leaf;
    m.plane(a, b, d, size * 1.75, size * 1.75, c, -m.random() * 1.3, tilt, 0.81, 7);
    if (flower && m.random() > 0.28) {
      const magenta = m.random() > 0.75 ? 0xff6092 : color;
      m.plane(a, b + 0.035, d + 0.041, 0.146, 0.138, magenta, 0.41 * Math.sin(i), tilt, i, 5);
      if (i % 2) m.plane(a - 0.04, b + 0.047, d + 0.046, 0.13, 0.13, color, -0.41, tilt + 1.57, i, 6);
    }
  }
}

// Build forks before draping stems back over the coping.
export function vine(m: Mason, x: number, h: number, z: number, span: number, hero = false) {
  const rng = m.random;
  const count = hero ? 13 : 7;
  const colour = rng() < 0.62 ? 0xff1664 : 0xdb1784;
  for (let i = 0; i < count; i++) {
    let old: Point = [x, 0.02, z];
    const side = i % 2 ? 1 : -1;
    const reach = span * (0.33 + 0.67 * rng());
    const high = h * (0.7 + 0.54 * rng());
    const curl = rng() * 1.5;
    const segments = hero ? 19 : 13;
    for (let j = 1; j <= segments; j++) {
      const t = j / segments;
      const u = x + side * reach * (0.12 * t + 0.88 * t * t) + 0.071 * Math.sin(25 * t + i);
      const y = 0.12 + high * (1 - (1 - t) ** 2) - Math.max(0, 4 * t - 3) * curl;
      const d = z + 0.14 * Math.cos(t * 16 + i) + 0.21 * t;
      const next: Point = [u, y, d];
      m.rod(old, next, 0.032 - 0.029 * t, 0x64432b, 0.028 - 0.026 * t);
      old = next;
      if (t > 0.2) sprig(m, u, y, d, 0.163 + 0.079 * rng(), colour, rng() < 0.8 && t > 0.42);
    }
  }
}

export function pot(m: Mason, x: number, z: number, h: number, color = clay, flower = true) {
  const r = h * 0.586;
  m.rod([x, 0.025, z], [x, h, z], r * 0.66, color, r);
  m.rod([x, h - 0.051, z], [x, h + 0.012, z], r * 1.09, color, r * 1.09);
  m.rod([x, h + 0.013, z], [x, h + 0.023, z], r * 0.954, 0x4e3522);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const radius = 0.17 + m.random() * 0.47;
    const y = h * (1.46 + m.random() * 0.79);
    const u = x + Math.sin(a) * radius * h;
    const d = z + Math.cos(a) * radius * h;
    m.rod([x, h, z], [u, y, d], 0.007, dark, 0.003);
    for (let j = 0; j < 4; j++) {
      const k = 0.235 + j * 0.179;
      const b = a + j * 1.3;
      m.plane(
        x + (u - x) * k + 0.066 * Math.cos(b),
        h + (y - h) * k,
        z + (d - z) * k + 0.066 * Math.sin(b),
        0.084,
        0.152,
        j === 0 ? dark : leaf,
        0.78,
        b,
        0.754,
        4,
      );
    }
    if (flower) sprig(m, u, y, d, 0.064, 0xff4e6b, true);
  }
}

export function seat(m: Mason, x: number, z: number, sign: number) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const u = x + a * 0.203,
        d = z + b * 0.206;
      const back = sign * a === 1;
      m.rod([u, 0, d], [u + (back ? sign * 0.086 : 0), back ? 0.834 : 0.565, d], 0.024, cane);
      if (back) m.rod([u, 0.555, d], [u - sign * 0.438, 0.555, d], 0.023, cane);
    }
  for (let j = -5; j <= 5; j++)
    m.rod([x - 0.238, 0.391, z + j * 0.039], [x + 0.238, 0.391, z + j * 0.039], 0.019, cane);
  for (let j = 0; j < 4; j++) {
    const u = x + sign * (0.238 + 0.015 * j);
    m.rod([u, 0.611 + j * 0.064, z - 0.2], [u, 0.611 + j * 0.064, z + 0.2], 0.022, cane);
  }
  m.rod([x - 0.22, 0.096, z - 0.2], [x + 0.22, 0.096, z - 0.2], 0.018, cane);
}

export function tea(m: Mason, x: number, z: number) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) m.box(x + 0.346 * a, 0.3, z + 0.238 * b, 0.081, 0.605, 0.081, 0x623720, 1);
  for (let i = -2; i <= 2; i++) m.box(x, 0.626, z + i * 0.126, 0.958, 0.062, 0.122, 0x955635, 1);
  m.oval(x, 0.73, z, 0.111, 0.089, 0.11, 0x864027);
  m.rod([x, 0.81, z], [x, 0.834, z], 0.075, 0x773720, 0.049);
  m.oval(x, 0.846, z, 0.021, 0.019, 0.021, 0x95503c);
  m.rod([x + 0.063, 0.699, z], [x + 0.154, 0.805, z], 0.033, 0x864027, 0.021);
  m.ring(x - 0.106, 0.736, z, 0.054, 0x864027);
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * 0.209,
      d = z + 0.18;
    m.rod([u, 0.66, d], [u, 0.728, d], 0.033, 0xe9e8db, 0.049);
    m.rod([u, 0.729, d], [u, 0.73, d], 0.038, 0x936029);
  }
  seat(m, x - 0.818, z - 0.03, -1);
  seat(m, x + 0.868, z + 0.194, 1);
}

export function basket(m: Mason, x: number, z: number, large = false) {
  const k = large ? 1.45 : 1;
  const r = 0.207 * k;
  m.rod([x, 0, z], [x, 0.322 * k, z], r * 0.72, 0xab7a43, r);
  m.rod([x, 0.321 * k, z], [x, 0.325 * k, z], r * 0.945, 0x694223);
  for (let i = 0; i < 9; i++) m.ring(x, (0.037 + i * 0.036) * k, z, r * (0.741 + 0.033 * i), cane, Math.PI / 2);
  for (let i = 0; i < 23; i++) {
    const theta = i * 2.4,
      dist = 0.17 * Math.sqrt(i / 23) * k;
    m.oval(
      x + dist * Math.cos(theta),
      k * (0.343 + 0.106 * (1 - i / 23)),
      z + dist * Math.sin(theta),
      0.031 * k,
      0.097 * k,
      0.033 * k,
      large ? 0xf6a822 : 0xe44818,
      theta,
      Math.sin(theta),
    );
  }
}

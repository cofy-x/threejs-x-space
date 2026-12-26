import type { Point } from "../world";
import { type Facade, black, iron, ivory, rust, wood, zinc } from "./facade";

export function bicycle(f: Facade) {
  const enamel = 0x4e8370;
  const tire = 0x242327;
  const hub = 0.338;
  const tau = Math.PI * 2;
  // Lean the entire frame and wheels against the wall together.
  const p = (x: number, y: number, z = 0): Point => [x, y, 0.46 + z - 0.122 * y];
  for (const s of [-1, 1]) {
    const x = s * 0.529;
    f.shade(x, 0, 0.46, 0.462, 0.159);
    const rim = (r: number, a: number) => p(x + r * Math.cos(a), hub + r * Math.sin(a));
    for (let i = 0; i < 36; i++) {
      const a = (i * tau) / 36,
        b = ((i + 1) * tau) / 36;
      f.rod(rim(0.317, a - 0.008), rim(0.317, b + 0.008), 0.022, tire);
      f.rod(rim(0.292, a - 0.006), rim(0.292, b + 0.006), 0.011, zinc);
      if (i < 18) f.rod(rim(0.362, a - 0.006), rim(0.362, b + 0.006), 0.015, zinc);
      if (i % 3) f.rod(p(x, hub, i % 2 ? -0.032 : 0.032), rim(0.291, a), 0.0024, zinc);
    }
    f.rod(p(x, hub, -0.066), p(x, hub, 0.066), 0.029, zinc);
    f.rod(p(x, hub, 0.041), rim(0.362, 0.32), 0.005, iron);
    for (const side of [-1, 1]) {
      const axle = p(x, hub, 0.046 * side);
      if (s > 0) {
        f.rod(axle, p(0.157, 0.703), 0.014, enamel);
        f.rod(axle, p(0.056, 0.301, 0.036 * side), 0.016, enamel);
        f.rod(axle, p(0.637, 0.747, 0.054 * side), 0.007, zinc);
      } else {
        f.line([axle, p(-0.466, 0.482, 0.044 * side), p(-0.356, 0.773)], 0.015, enamel);
        f.rod(axle, p(-0.649, 0.743, 0.042 * side), 0.007, zinc);
      }
    }
  }
  f.rod(p(0.056, 0.301), p(0.192, 0.791), 0.025, enamel);
  f.rod(p(0.19, 0.777), p(0.219, 0.879), 0.018, zinc);
  f.rod(p(-0.356, 0.767), p(-0.313, 0.893), 0.028, enamel);
  f.rod(p(-0.313, 0.892), p(-0.279, 1.072), 0.017, zinc);
  f.rod(p(-0.356, 0.767), p(0.056, 0.301), 0.027, enamel);
  f.rod(p(-0.318, 0.851), p(0.121, 0.523), 0.019, enamel);
  f.rod(p(0.056, 0.301, -0.071), p(0.056, 0.301, 0.071), 0.095, zinc);
  f.rod(p(0.056, 0.214, 0.044), p(0.523, 0.308, 0.044), 0.005, black);
  f.rod(p(0.056, 0.354, 0.059), p(0.538, 0.353, 0.059), 0.046, 0x81786e);
  f.ball(...p(0.222, 0.884), 0.238, 0.088, 0.172, 0x482f25);
  f.ball(...p(0.119, 0.875), 0.145, 0.064, 0.074, 0x402821);
  for (const s of [-1, 1]) {
    f.rod(p(0.056, 0.301, 0.077 * s), p(0.056 + 0.091 * s, 0.301 - 0.13 * s, 0.087 * s), 0.012, zinc);
    f.box(...p(0.056 + 0.091 * s, 0.301 - 0.13 * s, 0.121 * s), 0.069, 0.026, 0.098, black);
    f.rod(p(0.188, 0.737, 0.053 * s), p(0.763, 0.737, 0.053 * s), 0.0075, zinc);
    f.line([p(-0.279, 1.067), p(-0.291, 1.112, 0.177 * s), p(-0.089, 1.137, 0.259 * s)], 0.014, zinc);
    f.rod(p(-0.186, 1.126, 0.217 * s), p(-0.069, 1.142, 0.266 * s), 0.019, black);
    f.line(
      [p(-0.17, 1.112, 0.217 * s), p(-0.386, 0.956, 0.173 * s), p(-0.434, 0.839, 0.091 * s), p(-0.397, 0.71)],
      0.004,
      black,
    );
    f.rod(p(-0.31, 0.95), p(-0.461, 0.932, 0.098 * s), 0.009, iron);
  }
  for (let j = 0; j < 7; j++)
    f.rod(p(0.29 + j * 0.075, 0.738, -0.056), p(0.29 + j * 0.075, 0.738, 0.056), 0.006, zinc);
  // Tapered bicycle basket, stand and rear reflector.
  const mesh = (a: number, b: number, h: number) =>
    p(-0.615 + a * (0.112 + h * 0.038), 0.741 + h * 0.267, b * (0.124 + h * 0.047));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) {
      f.rod(mesh(-1, s, i / 4), mesh(1, s, i / 4), 0.004, iron);
      f.rod(mesh(s, -1, i / 4), mesh(s, 1, i / 4), 0.004, iron);
    }
    for (let i = -4; i <= 4; i++) {
      f.rod(mesh(i / 4, s, 0), mesh(i / 4, s, 1), 0.0034, iron);
      f.rod(mesh(s, i / 4, 0), mesh(s, i / 4, 1), 0.0034, iron);
    }
  }
  f.box(...p(-0.615, 0.746), 0.229, 0.011, 0.246, iron);
  f.rod(p(0.238, 0.31), p(0.416, 0, 0.124), 0.009, zinc);
  f.box(...p(0.886, 0.406), 0.056, 0.069, 0.041, 0xaa321d);
  for (let i = -2; i <= 2; i++) f.block(i * 0.355, 0.39, 0.178);
}

export function washstand(f: Facade, x: number) {
  f.shade(x, 0, 0.312, 0.807, 0.685, 0.36);
  f.shade(x + 0.442, 0, 0.217, 0.568, 0.556);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      f.rod([x + 0.162 * a, 0, 0.312 + 0.16 * b], [x + 0.139 * a, 0.47, 0.312 + 0.14 * b], 0.019, wood);
    }
    f.rod([x + 0.148 * a, 0.181, 0.164], [x + 0.148 * a, 0.181, 0.464], 0.011, rust);
  }
  for (let i = -2; i <= 2; i++) f.box(x, 0.48, 0.312 + i * 0.077, 0.413, 0.026, 0.074, wood);
  f.rod([x, 0.492, 0.312], [x, 0.643, 0.312], 0.15, ivory, 0.231);
  f.rod([x, 0.642, 0.312], [x, 0.662, 0.312], 0.237, 0x375f75);
  f.rod([x, 0.662, 0.312], [x, 0.664, 0.312], 0.22, 0xa8b5b4);
  f.rod([x + 0.442, 0, 0.217], [x + 0.442, 0.32, 0.217], 0.131, 0x37757c, 0.168);
  f.rod([x + 0.442, 0.32, 0.217], [x + 0.442, 0.332, 0.217], 0.175, 0x485e6e);
  f.rod([x + 0.442, 0.332, 0.217], [x + 0.442, 0.333, 0.217], 0.154, 0x231f21);
  f.line(
    [
      [x + 0.273, 0.282, 0.217],
      [x + 0.349, 0.481, 0.217],
      [x + 0.514, 0.481, 0.217],
      [x + 0.619, 0.282, 0.217],
    ],
    0.007,
    iron,
  );
  f.block(x, 0.312, 0.251);
  f.block(x + 0.443, 0.217, 0.178);
}

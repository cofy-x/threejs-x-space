import type { Point } from "../world";
import { Parts } from "./timber.ts";

const tau = Math.PI * 2;
const halfLength = 3.32;
const dark = 0x42291c,
  tar = 0x211d18,
  rope = 0xb99c70,
  trim = 0x8d512e;
const planks = [0x754523, 0x815135, 0x83452a, 0x965938, 0x784328, 0x845133];

function breadth(t: number) {
  return 0.846 - (0.16 + 0.022 * t) * t * t - (0.137 + 0.075 * t) * t ** 6;
}

function sheer(t: number) {
  return 0.468 + 0.112 * t * t + 0.059 * t ** 5;
}

function plank(t: number, v: number, side: number, outset = 0): Point {
  return [
    side * (breadth(t) * (0.68 + 0.42 * v - 0.1 * v * v) + outset),
    -0.248 + v * (sheer(t) + 0.248) + 0.202 * (1 - v) * t * t,
    t * (halfLength - 0.34 * (1 - v) * Math.abs(t)),
  ];
}

function hullShell(h: Parts) {
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      h.patch(36, 1, planks[j] as number, (u, v) => plank(u * 2 - 1, (j + v) / 6, side));
      h.patch(36, 1, dark, (u, v) => plank(u * 2 - 1, (j + v * 0.079) / 6, side, 0.002));
    }
    h.patch(36, 1, 0x301f17, (u, v) => plank(u * 2 - 1, v, side, -0.038));
    h.patch(36, 1, tar, (u, v) => plank(u * 2 - 1, 0.75 + 0.093 * v, side, 0.011));
    h.patch(36, 1, trim, (u, v) => plank(u * 2 - 1, 0.847 + 0.024 * v, side, 0.012));
    h.patch(36, 1, 0x332d20, (u, v) =>
      plank(u * 2 - 1, 0.34 + 0.026 * v - 0.236 * Math.abs(2 * u - 1) ** 2, side, 0.004),
    );
    h.patch(36, 1, dark, (u, v) => plank(u * 2 - 1, 0.938 + 0.062 * v, side, 0.013));
    h.patch(36, 1, 0xa56c44, (u, v) => plank(u * 2 - 1, 1, side, 0.027 - 0.107 * v));
    for (let j = 0; j <= 18; j++) {
      const t = j / 9 - 1;
      for (const v of [0.8, 0.92]) h.oval(plank(t, v, side, 0.014), [0.007, 0.011, 0.011], 0x40392f);
      h.post(plank(t, 0.37, side, -0.052), plank(t, 0.99, side, -0.052), 0.032, dark);
    }
    for (let j = 0; j < 6; j++) {
      h.patch(1, 1, planks[j] as number, (u, v) => plank(side, (j + v) / 6, 2 * u - 1));
      h.patch(1, 1, dark, (u, v) => {
        const p = plank(side, (j + v * 0.09) / 6, 2 * u - 1);
        p[2] += 0.004 * side;
        return p;
      });
    }
    h.block([0, sheer(side), halfLength * side], [breadth(side) * 2 + 0.08, 0.064, 0.065], dark);
  }

  // Narrow transverse deck planks laid over a dark interior, with a low
  // central passenger well and a raised working platform aft.
  h.block([0, 0.048, 0], [1.1, 0.124, 4.5], tar);
  for (let i = -22; i <= 22; i++) {
    const z = i * 0.144;
    const high = Math.abs(i) > 10;
    const y = high ? 0.342 : 0.143;
    const width = breadth(z / halfLength) * 1.85 - 0.042;
    h.block([0, y - 0.03, z], [width, 0.06, 0.141], high ? (planks[Math.abs(i * 5) % 6] as number) : dark);
    if (high)
      for (const side of [-1, 1]) h.oval([side * (width * 0.5 - 0.08), y, z], [0.008, 0.005, 0.008], tar);
  }
  for (const side of [-1, 1]) {
    h.block([0, 0.222, side * 1.555], [1.45, 0.24, 0.082], dark);
    for (const z of [-1.2, -0.05, 1.22]) h.block([side * 0.526, 0.261, z], [0.087, 0.245, 0.084], dark);
    for (let i = 0; i < 3; i++)
      h.block([side * (0.373 + 0.121 * i), 0.405, 0], [0.116, 0.047, 2.93], 0x713d22);
    h.block([side * 0.691, 0.581, 0], [0.058, 0.19, 2.95], dark);
  }
}

function canopy(h: Parts) {
  const roof = (u: number, z: number): Point => [u * 0.876, 1.71 - 0.194 * u * u + 0.018 * z * z, z];
  for (const side of [-1, 1]) {
    for (const z of [-1.44, -0.45, 0.42, 1.44]) {
      const x = side * 0.707;
      h.block([x, 0.976, z], [0.066, 1.098, 0.076], dark);
      h.block([x, 0.87, z], [0.074, 0.043, 0.079], trim);
      h.post([x, 1.224, z], [x, 1.487, z - Math.sign(z) * 0.244], 0.026, 0x663d28);
    }
    h.block([side * 0.712, 0.763, 0], [0.052, 0.067, 2.98], 0x804222);
    h.block([side * 0.75, 1.48, 0], [0.131, 0.084, 3.18], dark);
    // Short shutter panels leave the end seats and the bow open.
    for (let i = -5; i <= 5; i++)
      h.block([0.738 * side, 1.107, i * 0.075], [0.035, 0.67, 0.072], planks[(i + 6) % 6] as number);
    h.block([0.761 * side, 1.37, 0], [0.036, 0.04, 0.88], dark);
    h.block([0.761 * side, 0.866, 0], [0.036, 0.04, 0.88], dark);
    for (const z of [-0.93, 0.94]) {
      h.hoop([0.891 * side, 0.354, z], 0.185, 0.042, 0x201f1c, Math.PI / 2);
      h.cord(
        [
          [0.745 * side, 0.771, z],
          [0.89 * side, 0.59, z],
          [0.921 * side, 0.55, z],
          [0.878 * side, 0.497, z],
          [0.802 * side, 0.54, z],
          [0.745 * side, 0.771, z - 0.042],
        ],
        0.012,
        rope,
      );
    }
    h.cord(
      Array.from({ length: 21 }, (_, i) => roof(i * 0.1 - 1, 1.584 * side)),
      0.041,
      dark,
    );
    h.cord(
      Array.from({ length: 15 }, (_, i) => roof(side, (i - 7) * 0.23)),
      0.032,
      dark,
    );
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.38;
    h.cord(
      Array.from({ length: 19 }, (_, j) => roof(j / 9 - 1, z)),
      0.026,
      0x775133,
    );
  }
  h.patch(32, 8, 0x5b462e, (u, v) => roof(u * 2 - 1, 3.19 * (v - 0.5)));
  // Bamboo mat fastened to bent hoops along both eaves.
  const reeds = [0x95734b, 0x886442, 0xa38863, 0xa17b52, 0x906b49];
  for (let j = 0; j < 110; j++) {
    h.patch(18, 2, reeds[(j * j + 3 * j + Math.floor(j / 4)) % 5] as number, (u, v) => {
      const p = roof(2 * u - 1, (j + v - 55) * 0.029);
      p[1] += 0.003 + 0.006 * Math.sin(Math.PI * v);
      return p;
    });
  }
  for (const u of [-0.93, -0.54, -0.09, 0.09, 0.54, 0.93]) {
    h.cord(
      Array.from({ length: 13 }, (_, i) => {
        const p = roof(u, (i - 6) * 0.266);
        p[1] += 0.016;
        return p;
      }),
      0.014,
      dark,
    );
  }
}

export const pivot: Point = [0.448, 0.91, -3.125];

export function buildHull() {
  const h = new Parts();
  hullShell(h);
  canopy(h);
  h.post([0.453, 0.342, -3.124], pivot, 0.059, 0x62381e, 0.038);
  h.post([0.454, 0.442, -2.764], [0.447, 0.825, -3.125], 0.026, dark);
  for (let i = 0; i < 5; i++)
    h.post([0.4, 0.882 + 0.011 * i, -3.125], [0.492, 0.882 + 0.011 * i, -3.125], 0.011, rope);
  h.block([0, 0.381, 2.946], [0.12, 0.178, 0.123], tar);
  h.post([-0.16, 0.458, 2.946], [0.16, 0.458, 2.946], 0.037, trim);
  h.cord(
    Array.from({ length: 99 }, (_, i) => {
      const angle = (i * tau) / 14,
        r = 0.153 + i * 0.00188 + 0.011 * Math.sin(3 * angle) + 0.006 * Math.cos(1.1 * angle);
      return [r * Math.cos(angle) - 0.08, 0.357 + i * 0.000072, 2.234 + r * 0.76 * Math.sin(angle)];
    }),
    0.012,
    rope,
  );
  h.cord(
    [
      [0.219, 0.366, 2.234],
      [0.159, 0.36, 2.768],
      [0.081, 0.38, 2.977],
      [-0.069, 0.38, 2.998],
      [-0.071, 0.388, 2.867],
      [0.09, 0.382, 2.901],
      [0.242, 0.357, 2.744],
    ],
    0.012,
    rope,
  );
  // Galvanized pail with a small wire handle and dark water in it.
  h.post([-0.422, 0.345, -1.823], [-0.422, 0.578, -1.823], 0.103, 0x596161, 0.133);
  h.post([-0.422, 0.577, -1.823], [-0.422, 0.584, -1.823], 0.136, 0x949b96);
  h.post([-0.422, 0.583, -1.823], [-0.422, 0.585, -1.823], 0.124, 0x24332f);
  h.cord(
    [
      [-0.556, 0.567, -1.823],
      [-0.513, 0.664, -1.817],
      [-0.425, 0.697, -1.812],
      [-0.321, 0.656, -1.815],
      [-0.29, 0.571, -1.823],
    ],
    0.005,
    0x545a59,
  );
  return h;
}

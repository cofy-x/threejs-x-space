import { Color } from "three";
import { bicycle, washstand } from "./courtyard";
import { moped } from "./moped";
import { floorAt } from "../route";
import { type Facade, black, iron, ivory, wood, zinc } from "./facade";
import type { Shades } from "./shades";
import { condenser, drain, gas, meter, wires } from "./utilities";

const bars = [0x436461, 0x344c5b, 0x62392e, 0x586259, 0x795a49];
const roofs = [0x7b483d, 0x52777a, 0x728787, 0x8c9388, 0x596856];

function level(f: Facade, u: number) {
  const [x, , z] = f.point(u, 0, 0);
  return floorAt(x, z) - f.face.y;
}

function glazing(f: Facade, x: number, y: number, w: number, h: number, z: number, lit: boolean, frame: number) {
  const n = lit ? 3 + Math.floor(f.random() * 5) : Math.floor(f.random() * 3);
  if (lit && y < 3 && n !== 5) {
    f.world.lights.push({ position: f.point(x, y, z + 0.301), color: 0xffc585, intensity: 1.95, radius: 4.1 });
  }
  const tint = n === 5 ? new Color(0.6, 0.87, 1.29) : new Color(1.22, 0.85, 0.55);
  if (lit) tint.multiplyScalar((0.38 + f.random() * 0.92) * (y > 8 ? 0.45 : 1));
  else tint.setRGB(0.33, 0.51, 0.65);
  f.box(x, y, z + 0.016, w + 0.112, h + 0.102, 0.047, 0x312e2d);
  f.decal(`room${n}`, x, y, z + 0.044, w, h, 0, 0, tint);
  for (const s of [-1, 1]) {
    f.box(x + s * (w / 2 + 0.016), y, z + 0.063, 0.046, h + 0.043, 0.052, frame);
    f.box(x, y + s * (h / 2 + 0.016), z + 0.066, w + 0.067, 0.049, 0.058, frame);
  }
  const panes = w > 1.58 ? 3 : 2;
  for (let i = 1; i < panes; i++) {
    f.box(x + w * (i / panes - 0.5), y, z + 0.071, 0.037, h, 0.047, frame);
  }
  f.box(x, y + h * 0.253, z + 0.062, w, 0.038, 0.04, frame);
}

function windowBay(f: Facade, x: number, y: number, w: number, lit: boolean, cage: boolean, upper = false) {
  const h = upper ? 1.54 : 1.298;
  const frame = f.pick([0xb5ac98, zinc, wood, 0x726557]);
  const rail = f.pick(bars);
  glazing(f, x, y, w, h, 0, lit, frame);
  const d = cage ? 0.244 : 0.147;
  f.box(x, y - h / 2 - 0.094, d / 2, w + 0.225, 0.095, d, 0x8e8778);
  if (!cage) return;
  const count = Math.round(w / 0.116);
  for (let i = 0; i <= count; i++) {
    const u = x + (i / count - 0.5) * (w + 0.098);
    f.box(u, y, d - 0.012, 0.017, h + 0.153, 0.017, rail);
  }
  for (const dy of [-h / 2 - 0.055, -0.193, 0.18, h / 2 + 0.079]) {
    f.box(x, y + dy, d, w + 0.122, 0.024, 0.021, rail);
    for (const s of [-1, 1]) f.box(x + s * (w / 2 + 0.05), y + dy, d / 2, 0.023, 0.024, d, rail);
  }
  if (!upper) {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < count; i += 2) {
        const u = x + ((i + 1) / count - 0.5) * (w + 0.098);
        f.line(
          [
            [u - 0.12, y, d],
            [u, y + s * 0.172, d],
            [u + 0.12, y, d],
          ],
          0.007,
          rail,
        );
      }
    }
  }
}

function balcony(f: Facade, x: number, floor: number, w: number, lit: boolean) {
  const d = 0.554 + f.random() * 0.217;
  const outer = f.pick([0x928875, 0x917257, 0x787974]);
  f.box(x, floor + 0.49, d / 2, w, 0.917, d, outer);
  f.box(x, floor + 0.058, d / 2, w + 0.13, 0.147, d + 0.094, 0x79736b);
  f.box(x, floor + 0.926, d / 2, w + 0.073, 0.079, d + 0.046, zinc);
  f.box(x, floor + 1.748, d / 2, w, 1.602, d, 0x303239);
  for (const s of [-1, 1]) {
    f.box(x + s * (w / 2 - 0.019), floor + 1.755, d / 2, 0.045, 1.62, d, outer);
    f.box(x + s * 0.298 * w, floor + 0.496, d, 0.041, 0.834, 0.05, iron);
  }
  glazing(f, x, floor + 1.765, w - 0.178, 1.549, d - 0.022, lit, f.pick([zinc, ivory, 0x706357]));
}

function door(f: Facade, x: number, n: number, trim: number) {
  const y = level(f, x);
  f.box(x, y + 1.149, 0.031, 1.174, 2.302, 0.094, black);
  f.box(x, y + 1.155, 0.082, 1.017, 2.126, 0.022, trim);
  f.box(x, y + 0.047, 0.099, 1.242, 0.11, 0.236, 0x877964);
  for (const s of [-1, 1]) {
    f.box(x + s * 0.559, y + 1.151, 0.08, 0.081, 2.302, 0.117, trim);
    for (const h of [0.447, 0.904]) {
      f.box(x + s * 0.246, y + h, 0.109, 0.453, 0.394, 0.033, 0x332a24);
      f.box(x + s * 0.246, y + h, 0.122, 0.412, 0.353, 0.037, trim);
      f.box(x + s * 0.246, y + h, 0.143, 0.384, 0.321, 0.008, trim);
    }
  }
  f.box(x, y + 2.291, 0.072, 1.241, 0.105, 0.164, iron);
  f.box(x, y + 1.68, 0.107, 0.912, 0.992, 0.044, 0x1d2423);
  f.decal("room2", x, y + 1.68, 0.134, 0.875, 0.952, 0, 0, new Color(0.7, 0.69, 0.59));
  for (let i = -4; i <= 4; i++) f.box(x + 0.099 * i, y + 1.68, 0.157, 0.014, 0.975, 0.017, trim);
  for (const h of [1.202, 1.733, 2.139]) f.box(x, y + h, 0.156, 0.939, 0.023, 0.02, trim);
  f.box(x + 0.434, y + 1.034, 0.168, 0.069, 0.179, 0.033, zinc);
  f.rod([x + 0.443, y + 1.072, 0.181], [x + 0.443, y + 1.072, 0.23], 0.022, iron);
  f.rod([x + 0.311, y + 1.071, 0.231], [x + 0.452, y + 1.071, 0.231], 0.017, zinc);
  f.box(x - 0.784, y + 1.923, 0.02, 0.267, 0.207, 0.042, iron);
  f.decal(`no${n}`, x - 0.784, y + 1.923, 0.044, 0.258, 0.197);
  if (n === 47 || n === 21) f.decal("seal", x, y + 1.544, 0.173, 0.296, 0.296, 0, 0.7854);
  if (n === 39 || n === 18) f.decal("spring", x, y + 2.294, 0.158, 0.266, 0.131);
  if (n === 47 || n === 21) {
    f.box(x, y + 2.343, 0.192, 0.268, 0.079, 0.119, iron);
    f.ball(x, y + 2.273, 0.197, 0.114, 0.104, 0.111, f.lamp);
    f.world.glow(f.point(x, y + 2.228, 0.232), 0xffb561, 0.68, 0.364);
    f.world.lights.push({ position: f.point(x, y + 2.242, 0.287), color: 0xffb164, intensity: 2.1, radius: 4.1 });
  }
}

function notices(f: Facade, x: number, y: number) {
  f.box(x, y, 0.035, 1.321, 0.968, 0.075, 0x52433c);
  f.box(x, y, 0.08, 1.252, 0.902, 0.021, 0x375652);
  f.box(x, y + 0.49, 0.09, 1.432, 0.055, 0.228, 0x646357);
  f.decal("paper", x - 0.388, y + 0.081, 0.095, 0.36, 0.526, 0, -0.032);
  f.decal("paper", x + 0.017, y - 0.036, 0.096, 0.406, 0.608, 0, 0.064);
  f.decal("advert", x + 0.41, y + 0.137, 0.098, 0.241, 0.361, 0, -0.034);
  f.decal("advert", x + 0.372, y - 0.179, 0.101, 0.172, 0.236, 0, 0.116);
}

function shutter(f: Facade) {
  f.box(0, 1.17, 0.033, 2.312, 2.351, 0.083, iron);
  for (let i = 0; i < 31; i++) f.box(0, 0.047 + i * 0.074, 0.089, 2.225, 0.067, 0.035, i % 4 ? 0x68726a : 0x5c6564);
  f.box(0, 2.39, 0.137, 2.483, 0.242, 0.29, 0x3f4d4b);
  f.decal("advert", -0.73, 1.59, 0.109, 0.206, 0.317, 0, -0.138);
  f.decal("paper", -0.404, 1.48, 0.109, 0.284, 0.414, 0, 0.067);
}

export function homes(f: Facade, shades: Shades) {
  const { id, width, height } = f.face;
  const b = width / 2;
  const bayCount = Math.max(1, Math.round(width / 2.817));
  const bay = (width - 0.455) / bayCount;
  const awning = f.pick(roofs);
  for (let floor = 3; floor + 2.638 < height; floor += 3) {
    for (let i = 0; i < bayCount; i++) {
      const x = (i + 0.5 - bayCount / 2) * bay;
      const w = Math.min(bay * 0.693, 2.04);
      const active = f.random() > 0.56;
      const lit = active && !(id === "cross" && floor === 6);
      if (f.random() < 0.27) {
        balcony(f, x, floor, bay * 0.867, lit);
        shades.awning(f, x, floor + 2.79, bay * 0.886, 0.856, awning);
      } else {
        windowBay(f, x, floor + 1.597, w, lit, floor === 3 && f.random() > 0.63, true);
        if (f.random() > 0.61) shades.awning(f, x, floor + 2.627, w + 0.328, 0.593, awning);
        if (f.random() > 0.741) condenser(f, x - 0.177, floor + 0.444);
        if (floor === 3 && f.random() < 0.325) shades.washing(f, x, floor + 2.013, w + 0.274, 0.913);
      }
    }
  }
  if (id !== "uphill" && id !== "noodles") drain(f, b - 0.18, level(f, b - 0.18));

  // Ground floors follow the actual landings. All offsets below are in
  // metres relative to the middle of the corresponding wall.
  switch (id) {
    case "uphill":
      windowBay(f, 0, 1.533, 1.557, false, true);
      break;
    case "entry":
      door(f, 0.879, 47, 0x6c322a);
      windowBay(f, -1.175, 1.505, 1.437, true, true);
      gas(f, -0.301, 0);
      meter(f, 1.886, 1.484);
      shades.awning(f, 0.894, 2.741, 1.963, 0.892, 0x496b62);
      wires(f, 3.172, 2.462, 2.24);
      break;
    case "east":
      windowBay(f, 1.596, 1.654, 1.871, false, true);
      windowBay(f, -2.751, 1.612 + level(f, -2.751), 1.53, true, true);
      f.decal("paper", -0.816, 1.186, 0.007, 0.317, 0.442, 0, -0.06);
      f.decal("advert", -1.15, 0.938, 0.009, 0.199, 0.32, 0, 0.133);
      gas(f, 0.231, 0);
      condenser(f, -0.629, 2.47);
      drain(f, -1.732, level(f, -1.732));
      shades.awning(f, 1.629, 2.579, 2.293, 0.613, 0x8b775d);
      shades.washing(f, -2.558, 2.877, 2.391, 0.864);
      wires(f, 3.656, 2.468, -2.181, 5);
      break;
    case "noodles":
      shades.awning(f, -0.042, 3.481, 4.856, 1.34, 0x864538);
      break;
    case "post":
      windowBay(f, -2.213, 1.57 + level(f, -2.213), 1.419, false, true);
      door(f, 2.338, 43, 0x405953);
      notices(f, 0.726, 1.518 + level(f, 0.726));
      gas(f, -0.682, level(f, -0.682));
      wires(f, 4.86, 2.465, 1.609);
      break;
    case "shutters":
      windowBay(f, -0.201, 1.772, 1.842, true, true);
      gas(f, 1.153, level(f, 1.153));
      break;
    case "cross":
      washstand(f, 1.076);
      door(f, -1.709, 39, 0x3e5250);
      windowBay(f, 1.403, 1.436, 1.943, true, true);
      meter(f, -0.422, 1.49);
      shades.awning(f, -0.095, 2.611, 5.774, 1.137, 0x684338);
      shades.washing(f, 1.015, 3.496, 2.564, 0.738);
      wires(f, 3.163, 3.015, 3.73, 3);
      break;
    case "opposite":
      windowBay(f, -1.801, 1.454, 1.719, false, false);
      windowBay(f, 1.539, 1.49, 1.651, false, true);
      condenser(f, -0.068, 1.63);
      f.block(-0.068, 0.182, 0.269);
      break;
    case "gallery":
      windowBay(f, 2.01, 1.673 + level(f, 2.01), 1.712, true, false);
      windowBay(f, -0.618, 1.512, 1.36, false, true);
      meter(f, -2.486, 1.521 + level(f, -2.486));
      gas(f, -1.732, level(f, -1.732));
      condenser(f, -2.336, 1.563);
      shades.awning(f, 1.941, 2.693 + level(f, 2), 2.652, 0.795, awning);
      wires(f, 3.944, 2.775, 1.89);
      break;
    case "blue":
      windowBay(f, -1.397, level(f, -1.397) + 1.675, 1.764, false, true);
      door(f, 1.917, 32, 0x41575f);
      shades.awning(f, 1.846, 2.691 + level(f, 1.846), 1.966, 0.961, 0x4c7178);
      break;
    case "court":
      windowBay(f, 0, 1.727, 1.577, true, true);
      break;
    case "kiosk":
      shutter(f);
      shades.awning(f, 0, 2.55, 2.87, 0.975, 0x953f32);
      break;
    case "brick":
      door(f, -0.827, 21, 0x6f3327);
      windowBay(f, 1.331, 1.539, 1.599, true, false);
      gas(f, 0.188, 0);
      shades.awning(f, -0.068, 2.685, 4.477, 0.73, 0x57564e);
      wires(f, 3.259, 4.01, 2.81, 3);
      break;
    case "arcade":
      bicycle(f);
      moped(f);
      notices(f, -0.702, 1.557);
      meter(f, 0.957, 1.728);
      condenser(f, -1.155, 2.611);
      break;
    case "passage":
      windowBay(f, 1.521, 1.523, 1.32, false, true);
      gas(f, -0.791, level(f, -0.791));
      break;
    case "iron":
      windowBay(f, 1.179, 1.488 + level(f, 1.179), 1.57, true, true);
      windowBay(f, -1.658, 1.812 + level(f, -1.658), 1.267, false, false);
      meter(f, -0.314, 1.514);
      wires(f, 4.104, 2.121, 2.548);
      break;
    case "stairs":
      windowBay(f, 0.993, 1.618 + level(f, 0.993), 1.377, false, true);
      gas(f, -1.916, level(f, -1.916));
      f.decal("paper", -0.766, 1.274, 0.009, 0.293, 0.418, 0, -0.052);
      break;
    case "tunnel":
      windowBay(f, 0.503, 1.296, 1.533, false, true);
      gas(f, 1.804, 0);
      f.decal("advert", -1.27, 1.414, 0.008, 0.176, 0.268, 0, 0.09);
      break;
    case "terrace":
      shades.washing(f, 1.38, 5.041, 2.408, 0.984);
      gas(f, 2.622, 0);
      f.box(2.832, 3.014, 0.082, 0.37, 0.246, 0.126, iron);
      f.decal("label", 2.832, 3.057, 0.149, 0.122, 0.055);
      f.line(
        [
          [2.622, 2.53, 0.023],
          [2.622, 2.706, 0.047],
          [2.829, 2.763, 0.047],
          [2.829, 2.906, 0.057],
        ],
        0.016,
        black,
      );
      washstand(f, -1.215);
      door(f, 1.393, 18, 0x66453e);
      windowBay(f, -1.443, 1.449, 1.778, true, true);
      condenser(f, -1.884, 2.575);
      meter(f, -0.058, 1.431);
      shades.awning(f, 1.151, 2.6, 2.127, 1.172, 0x4a6b6d);
      break;
  }
}

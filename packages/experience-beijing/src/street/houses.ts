import * as T from "three";
import type { Front } from "./frame";
import { frontage, lettering, noise } from "./frame";
import { runoff } from "./patina";
import { aerial, cable, chimney, eave } from "./roofs";

function glass(seed: number, cool: boolean) {
  const rng = noise(seed);
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const g = ctx.createRadialGradient(150 + 90 * rng(), 65, 10, 196, 46, 256);
  g.addColorStop(0, cool ? "#9ca29c" : "#ffe5ae");
  g.addColorStop(0.43, cool ? "#767875" : "#eda453");
  g.addColorStop(1, cool ? "#2e333a" : "#774328");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 384, 256);
  ctx.filter = "blur(9px)";
  ctx.fillStyle = "rgba(36,24,19,.66)";
  for (let i = 0; i < 15; i++) ctx.fillRect(rng() * 387, 174 + rng() * 79, 9 + rng() * 39, 82);
  if (seed % 2) {
    const x = 60 + 230 * rng();
    ctx.beginPath();
    ctx.ellipse(x, 134, 22, 32, -0.17, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 5, 220, 48, 59, -0.16, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(50,20,14,.38)";
  ctx.fillRect(-15, -15, 50, 299);
  ctx.fillRect(310, -15, 99, 299);
  ctx.filter = "none";
  ctx.fillStyle = "rgba(247,231,179,.27)";
  for (let i = 0; i < 3100; i++) {
    const d = rng() ** 3;
    ctx.fillRect(rng() * 384, rng() * 256, 0.2 + 1.1 * d, 0.8 + d * d * 9);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const tint = cool ? 0.22 : 0.88 + rng() * 0.69;
  return new T.MeshStandardMaterial({
    map: tex,
    color: 0x877675,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: tint,
    roughness: 0.3,
  });
}

export function fittings() {
  return {
    paper: [
      lettering("春回大地千山秀", "#a23020", "#3d1e1b", true),
      lettering("日暖神州万物荣", "#a23020", "#3d1e1b", true),
    ],
    grime: runoff(),
    fortune: lettering("福", "#a32c1a", "#321b16"),
    warning: lettering("注意防火", "#d5c7a5", "#87372a"),
    glass: [glass(41, false), glass(58, false), glass(29, true), glass(50, true)],
  };
}

type Fittings = ReturnType<typeof fittings>;
function windowBay(f: Front, set: Fittings, u: number, y: number, width: number, height: number, k: number) {
  const { w, at, box } = f;
  const trim = w.mat("paint", k % 2 === 0 ? 0x3e4e47 : 0x644233);
  box(u, y, 0.019, width + 0.13, height + 0.14, 0.042, 0x262322);
  box(u, y, 0.054, width, height, 0.04, set.glass[k] ?? 0x382f22);
  for (const side of [-1, 1]) {
    box(u + (side * width) / 2, y, 0.102, 0.064, height + 0.13, 0.154, trim);
    box(u, y + side * (height / 2 + 0.012), 0.105, width, 0.071, 0.148, trim);
  }
  box(u, y - height / 2 - 0.092, 0.105, width + 0.24, 0.086, 0.23, w.mat("stone", 0x8a8375));
  box(u, y - height / 2 - 0.042, 0.19, width + 0.17, 0.022, 0.086, w.mat("snow", 0xe2e7ed));
  const n = width > 1.2 ? 8 : 4;
  for (let j = 1; j < n; j++) {
    const heavy = j === n / 2;
    box(u + (j / n - 0.5) * width, y, 0.111, heavy ? 0.063 : 0.024, height, 0.061, trim);
  }
  for (const frac of [-0.29, 0.11, 0.27, 0.394])
    box(u, y + frac * height, 0.098, width, frac === 0.11 ? 0.055 : 0.021, 0.041, trim);
  if (k < 2) {
    const point = at(u, y, 0.23);
    w.glow(point, 0xffaf63, width * 1.7, 0.082);
    w.lights.push({ position: point, color: 0xffae58, intensity: 0.82, radius: 2.7 });
  }
}

function wicket(f: Front, set: Fittings, number: number, ajar: boolean) {
  const { w, box, rod, at } = f;
  const red = number % 3 === 0 ? 0x3c534a : number % 4 === 0 ? 0x694330 : 0x90332a;
  const door = w.mat("paint", red);
  const surround = w.mat("paint", 0x552e24);
  const iron = w.mat("metal", 0x6c5340);
  const post = w.mat("wood", 0x4c3327);
  const stone = w.mat("stone", 0x87817a);
  // A shallow passage, seen through a crack between two planked leaves.
  box(0, 1.38, -2.48, 2.49, 2.76, 0.24, w.mat("brick", 0x686865));
  box(0, 0.048, -1.22, 2.42, 0.087, 2.56, stone);
  if (ajar) {
    // This doorway looks through to a lit rear window and a dormant planter.
    // Both sit behind the gate, so their parallax follows the observer.
    for (const s of [-1, 1]) box(s * 0.97, 1.331, -1.391, 0.18, 2.651, 1.841, w.mat("brick", 0x71685d));
    box(0, 1.419, -2.316, 1.12, 1.37, 0.114, 0x543725);
    box(0, 1.419, -2.236, 0.988, 1.182, 0.062, set.glass[1] ?? 0x77592a);
    for (let j = -2; j <= 2; j++) box(0.214 * j, 1.419, -2.18, 0.036, 1.211, 0.057, surround);
    for (let j = -1; j <= 1; j++) box(0, 1.51 + 0.349 * j, -2.18, 1.111, 0.039, 0.066, surround);
    box(0, 0.769, -2.132, 1.171, 0.043, 0.223, stone);
    box(0, 0.806, -2.132, 1.182, 0.038, 0.215, w.mat("snow", 0xe1e9ee));
    box(0, 0.101, -1.234, 1.87, 0.032, 1.492, w.mat("snow", 0xe5edf4));
    rod([0.27, 0.086, -1.43], [0.27, 0.369, -1.43], 0.109, 0x67402b, 0.155);
    rod([0.27, 0.351, -1.43], [0.27, 0.396, -1.43], 0.167, 0x7f4b33);
    rod([0.27, 0.387, -1.43], [0.27, 0.434, -1.43], 0.167, 0xe6ebef, 0.133);
    rod([0.27, 0.377, -1.43], [0.13, 0.692, -1.41], 0.011, 0x4b3923, 0.004);
    w.lights.push({ position: at(0.023, 1.39, -1.89), color: 0xffb150, intensity: 0.63, radius: 2.76 });
  } else box(0, 1.26, -0.23, 1.67, 2.32, 0.03, 0x251b16);
  box(0, 2.47, 0.038, 1.78, 0.49, 0.36, surround);
  box(0, 2.38, 0.27, 1.97, 0.176, 0.19, post);
  box(0, 2.56, 0.27, 2.11, 0.085, 0.24, 0x76503d);
  box(0, 2.71, 0.277, 2.23, 0.158, 0.23, post);
  box(0, 0.133, 0.21, 1.92, 0.236, 0.62, stone);
  box(0, 0.063, 0.537, 2.04, 0.114, 0.202, stone);
  box(0, 0.284, 0.088, 1.56, 0.109, 0.151, post);
  f.block(0, 0.28, 1.98, 0.52);
  const leafWidth = ajar ? 0.665 : 0.754;
  for (const s of [-1, 1]) {
    box(s * 0.786, 1.31, 0.088, 0.145, 2.31, 0.222, surround);
    rod([s * 0.936, 0.42, 0.27], [s * 0.936, 2.66, 0.27], 0.096, post);
    box(s * 0.936, 0.261, 0.28, 0.25, 0.49, 0.253, stone);
    box(s * 0.936, 0.528, 0.287, 0.248, 0.046, 0.25, stone);
    box(s * 0.915, 2.34, 0.294, 0.32, 0.139, 0.38, surround);
    box(s * 0.879, 2.43, 0.35, 0.37, 0.073, 0.365, post);
    box(s * 0.93, 2.12, 0.305, 0.125, 0.56, 0.17, post, 0.246);
    rod([s * 0.309, 2.359, 0.337], [s * 0.309, 2.359, 0.443], 0.065, 0x8d4934);
    rod([s * 0.309, 2.359, 0.445], [s * 0.309, 2.359, 0.453], 0.045, 0x422b23);
    box(s * 0.687, 0.315, 0.331, 0.192, 0.26, 0.35, stone);
    rod([s * 0.752, 0.488, 0.363], [s * 0.623, 0.488, 0.363], 0.144, stone);
    box(s * 0.692, 0.605, 0.358, 0.138, 0.041, 0.15, 0xe1e6ed);
    box(s * 0.819, 0.268, 0.423, 0.213, 0.024, 0.141, 0xe8eef1);
    for (let j = 0; j < 6; j++) {
      const x = s * (0.762 - ((j + 0.5) * leafWidth) / 6);
      box(x, 1.284, 0.042, leafWidth / 6 - 0.004, 1.984, 0.104, door);
    }
    for (const h of [0.43, 1.98]) box(s * 0.4, h, 0.103, 0.697, 0.06, 0.031, door);
    for (const h of [0.453, 1.26, 1.966]) {
      box(s * 0.665, h, 0.122, 0.14, 0.073, 0.017, iron);
      rod([s * 0.704, h - 0.061, 0.136], [s * 0.704, h + 0.06, 0.136], 0.021, iron);
    }
    const q = s * (0.132 + (ajar ? 0.084 : 0));
    rod([q, 1.32, 0.089], [q, 1.32, 0.131], 0.087, iron);
    rod([q, 1.32, 0.129], [q, 1.32, 0.172], 0.026, 0x987049);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        b = ((j + 1) * Math.PI) / 6;
      rod(
        [q + 0.073 * Math.cos(a), 1.248 + 0.073 * Math.sin(a), 0.168],
        [q + 0.073 * Math.cos(b), 1.248 + 0.073 * Math.sin(b), 0.168],
        0.009,
        0x96714a,
      );
    }
    if (number % 3 === 1)
      box(s * 0.791, 1.418, 0.204, 0.124, 1.191, 0.006, set.paper[s > 0 ? 0 : 1] ?? 0x9e3325);
  }
  if (number % 4 === 3) box(0.368, 1.559, 0.111, 0.271, 0.271, 0.006, set.fortune, 0, 0.785);
  box(1.469, 1.98, 0.053, 0.302, 0.194, 0.042, lettering(String(number), "#263b4c", "#f1e8d4"));
  if (number % 3 !== 0) {
    const point = at(-0.57, 2.21, 0.39);
    w.ball(point, [0.081, 0.098, 0.082], new T.MeshBasicMaterial({ color: new T.Color(4.8, 2.5, 0.66) }));
    w.glow(point, 0xffb555, 1.26, 0.33);
    w.lights.push({ position: at(-0.57, 2.078, 0.438), color: 0xffb760, intensity: 0.94, radius: 2.65 });
    rod([-0.57, 2.245, 0.39], [-0.57, 2.381, 0.39], 0.02, 0x292323);
    rod([-0.57, 2.237, 0.39], [-0.57, 2.301, 0.39], 0.124, 0x403a2e, 0.032);
  }
  eave(f, 2.51, 2.823, 0.81, 0.672, 0.419);
}

export type Section = "gate" | "house" | "wall" | "workshop" | "blank";
export function building(f: Front, set: Fittings, width: number, height: number, style: Section, id: number) {
  const { w, box, at } = f;
  const gate = style === "gate";
  const rear = style === "wall" || gate;
  const brick = w.mat("brick", [0x8a8680, 0x72706e, 0x8c8884, 0x747679, 0x7e7b74][id % 5] ?? 0x777777);
  const stone = w.mat("stone", 0x716d67);
  const rng = noise(id * 7853 + 13);
  const length = rear ? 0.51 : 3.72;
  const half = width * 0.5;
  const opening = gate ? 0.85 : 0;
  for (const s of [-1, 1]) {
    const x = (half + opening) * 0.5 * s;
    const span = half - opening;
    box(x, height * 0.5, -length * 0.5, span, height, length, brick);
    box(x, 0.232, 0.019, span, 0.464, 0.042, w.mat("brick", 0x615f5d));
    box(x, 0.446, 0.046, span, 0.083, 0.083, stone);
    box(x, 0.101, 0.045, span, 0.224, 0.104, stone);
    box(x, height - 0.163, 0.02, span, 0.071, 0.112, brick);
    box(x, height - 0.062, 0.015, span, 0.13, 0.213, brick);
  }
  if (gate) {
    wicket(f, set, id, id % 5 === 0);
    for (const s of [-1, 1]) {
      const span = half - 1.14;
      if (span < 0.11) continue;
      const [x, , z] = at(s * (1.14 + span * 0.5), 0, 0);
      // New local axes keep all batches and roof masks at the same origin.
      eave(frontage(w, x, z, f.yaw), span + 0.022, height + 0.005, 0.412, 0.184, 0.34);
      box(s * 1.064, 1.385, -0.066, 0.394, 2.77, 0.534, w.mat("brick", 0x85817b));
    }
  } else {
    eave(f, width - 0.034, height + 0.026, rear ? 0.424 : 2.245, rear ? 0.194 : 0.421, rear ? 0.352 : 0.39);
  }
  if (rear) {
    const y = 3.06 + rng() * 0.84;
    box(0, y / 2, -4.51, width + 0.035, y, 3.81, w.mat("brick", 0x74716d));
    box(0, y + 0.381, -3.43, width, 0.161, 2.66, 0x4c4843, 0.38);
    box(0, y + 0.483, -3.43, width, 0.057, 2.676, w.mat("snow", 0xe6ecf6), 0.38);
    box(0, y + 1.02, -4.61, width, 0.169, 0.195, 0x655d52);
    box(0, y + 1.118, -4.61, width, 0.048, 0.201, 0xe0e8f2);
    if (id % 3 !== 0) chimney(f, width * 0.26 - 1.23, y + 1.78, -3.68, id % 4 === 0, id % 2 === 0);
    if (id % 4 === 0) aerial(f, -0.42, y + 2.77, -3.09);
  } else {
    if (style === "house") {
      windowBay(f, set, -width * 0.193, 1.716, Math.min(2.02, width * 0.42), 1.192, id % 4);
      if (width > 4.44) windowBay(f, set, width * 0.253, 1.892, 1.273, 0.816, (id + 1) % 4);
    } else if (style === "workshop") {
      const n = Math.floor(width / 1.65);
      for (let i = 0; i < n; i++)
        windowBay(f, set, (i - (n - 1) / 2) * 1.31, 2.071, 0.86, 0.59, i % 2 === 0 ? 2 : 1);
    }
    if (id % 3 !== 0) chimney(f, -width * 0.24, height + 1.6, -1.376, id % 4 < 2, id % 3 === 1);
    if (id % 4 === 1) aerial(f, 0.75, height + 2.68, -1.929);
  }
  if (!gate || width > 3.64) {
    const side = id % 2 === 0 ? 1 : -1;
    const u = side * (half - 0.23);
    box(u, height / 2, 0.051, 0.069, height - 0.07, 0.091, 0x625e59);
    if (id % 3 !== 0) {
      box(u, 1.346, 0.139, 0.325, 0.419, 0.18, w.mat("paint", id % 3 === 1 ? 0x355249 : 0x766355));
      box(u, 1.378, 0.232, 0.271, 0.271, 0.03, 0x63594b);
      box(u, 1.436, 0.253, 0.169, 0.034, 0.05, 0x231d19);
      box(u, 1.566, 0.16, 0.374, 0.043, 0.223, 0x4a463c, 0.18);
      box(u, 1.594, 0.162, 0.375, 0.024, 0.219, w.mat("snow", 0xe5eaf0), 0.18);
    }
    if (!gate) {
      cable(w, at(-half, height - 0.19, 0.203), at(half, height - 0.25, 0.201), 0.117 + rng() * 0.23, 0.012);
      if (id % 4 === 0) box(u - side * 0.54, 1.174, 0.01, 0.384, 0.114, 0.014, set.warning);
    }
  }
  if (!gate) {
    box(0, height * 0.5, 0.027, width - 0.025, height, 0.003, set.grime);
    // Repair patches use the same world-space bed joints as the original wall.
    for (let j = 0; j < 6; j++) {
      const i = Math.floor(rng() * 6);
      const x = (rng() - 0.5) * (width - 1.08);
      const y = 0.472 + i * 0.085;
      box(x, y + 0.085, 0.005, 0.32 + rng() * 0.61, 0.162, 0.018, w.mat("brick", j % 2 ? 0x968a7d : 0x5e6164));
    }
  }
}

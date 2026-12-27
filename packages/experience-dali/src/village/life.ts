import * as T from "three";
import { ease } from "../world.ts";
import type { Mason } from "./build.ts";

type Batch = (name: string, x: number, z: number, r: number) => T.Mesh;
type Block = (x: number, z: number, w: number, d: number, yaw?: number) => void;

// A low seated figure tying plants. The pivot is the shoulder, so her
// hand can reach over the foliage without moving her feet through the step.
export function gardener(m: Mason, batch: Batch, block: Block) {
  const x = 2.59,
    z = -6.19;
  const coat = 0x47657b;
  const trouser = 0x272733;
  const hair = 0x302827;
  const shawl = 0x284974;
  const skin = 0xda976d;
  const yaw = -2.66;
  block(x, z, 0.65, 0.81, yaw);
  m.place(x, 13.039, z, yaw);
  m.box(0, 0.298, 0, 0.419, 0.049, 0.286, 0xb57f49);
  for (const side of [-1, 1]) {
    for (const j of [-1, 1]) m.box(0.159 * side, 0.138, 0.094 * j, 0.052, 0.276, 0.051, 0x795336, 1);
    const u = side * 0.108;
    const knee = u * 1.389;
    m.rod([u, 0.411, 0], [knee, 0.479, 0.269], 0.099, trouser, 0.077);
    m.oval(knee, 0.477, 0.273, 0.079, 0.081, 0.079, trouser);
    m.rod([knee, 0.479, 0.263], [knee, 0.088, 0.23], 0.08, trouser, 0.058);
    m.rod([knee, 0.131, 0.23], [knee, 0.06, 0.234], 0.056, 0xe0d8c9);
    m.oval(knee, 0.049, 0.283, 0.061, 0.047, 0.107, 0x272227);
    m.oval(knee, 0.016, 0.283, 0.062, 0.013, 0.113, 0x917255);
  }
  m.oval(0, 0.451, 0, 0.202, 0.147, 0.149, coat);
  m.rod([0, 0.449, 0], [0, 0.799, 0.104], 0.174, coat, 0.141);
  m.oval(0, 0.779, 0.084, 0.211, 0.124, 0.127, coat, 0, 0.28);
  m.oval(0, 0.622, -0.041, 0.184, 0.254, 0.085, shawl, 0, 0.28);
  m.rod([0, 0.856, 0.13], [0, 0.967, 0.173], 0.062, skin);
  m.oval(0, 0.99, 0.18, 0.089, 0.122, 0.104, skin, 0, 0.5);
  m.oval(0, 1.031, 0.147, 0.106, 0.104, 0.111, hair, 0, 0.44);
  m.oval(0, 1.074, 0.059, 0.073, 0.066, 0.066, 0x4b4443);
  m.rod([-0.094, 1.066, 0.054], [0.086, 1.125, 0.054], 0.004, 0xab8b50);
  for (const side of [-1, 1]) {
    m.oval(side * 0.089, 0.996, 0.17, 0.012, 0.026, 0.015, skin);
    m.oval(side * 0.086, 0.968, 0.168, 0.006, 0.01, 0.006, 0xe4c673);
    m.oval(side * 0.034, 0.967, 0.264, 0.014, 0.005, 0.004, 0x563a30);
  }
  m.oval(0, 0.944, 0.274, 0.014, 0.023, 0.012, skin);
  m.rod([-0.161, 0.79, 0.121], [-0.212, 0.554, 0.162], 0.067, coat, 0.061);
  m.rod([-0.21, 0.565, 0.153], [-0.157, 0.532, 0.293], 0.06, 0xbfc7cf, 0.045);
  m.oval(-0.157, 0.534, 0.313, 0.033, 0.022, 0.066, skin);
  const shoulder = m.at(0.163, 0.791, 0.122);
  batch("Tending the pots", x, z, 21);
  m.place(0, 0, 0);
  m.oval(0, 0, 0, 0.066, 0.069, 0.063, coat);
  m.rod([0, 0, 0], [0.044, -0.224, 0.116], 0.069, coat, 0.051);
  m.oval(0.044, -0.224, 0.116, 0.061, 0.058, 0.063, 0xbfc7cf);
  m.rod([0.044, -0.224, 0.116], [0.038, -0.171, 0.294], 0.061, 0xbfc7cf, 0.049);
  m.rod([0.038, -0.171, 0.294], [0.023, -0.154, 0.373], 0.035, skin, 0.022);
  m.oval(0.018, -0.151, 0.397, 0.029, 0.034, 0.044, skin);
  for (let j = 0; j < 4; j++) m.rod([0.02, -0.169 + 0.009 * j, 0.421], [0.016, -0.159 + 0.009 * j, 0.459], 0.006, skin);
  const hand = batch("Hand", x, z, 21);
  hand.position.set(...shoulder);
  return (t: number) => {
    hand.rotation.set(
      0.11 + 0.34 * Math.sin(1.4 * t) * (0.5 + 0.5 * Math.cos(t * 0.53)),
      yaw + 0.122 * Math.cos(t * 1.13),
      0,
      "YXZ",
    );
  };
}

export function villageDog(m: Mason, batch: Batch, block: Block, x: number, y: number, z: number, yaw: number) {
  const ocher = 0xc68445,
    ivory = 0xefd7b5,
    dark = 0x271d18;
  m.place(x, y, z, yaw);
  block(x, z, 0.46, 1.06, yaw);
  m.oval(0, 0.149, -0.035, 0.159, 0.154, 0.328, ocher);
  m.oval(0, 0.164, 0.103, 0.139, 0.172, 0.154, ivory);
  for (const side of [-1, 1]) {
    m.oval(side * 0.083, 0.081, 0.136, 0.053, 0.067, 0.123, ocher);
    m.oval(side * 0.081, 0.044, 0.229, 0.051, 0.036, 0.155, ivory);
    m.oval(side * 0.082, 0.042, 0.351, 0.049, 0.037, 0.061, ivory);
    m.oval(side * 0.119, 0.115, -0.178, 0.068, 0.106, 0.126, ocher);
    m.oval(side * 0.121, 0.046, -0.076, 0.05, 0.043, 0.132, ivory);
  }
  m.oval(0.108, 0.102, -0.307, 0.167, 0.058, 0.063, ocher, 0.107);
  m.oval(0.204, 0.141, -0.219, 0.056, 0.068, 0.109, ivory);
  batch("Yard dog", x, z, 23);
  m.place(0, 0, 0);
  m.rod([0, 0, 0], [0, 0.024, 0.116], 0.104, ocher, 0.085);
  m.oval(0, 0.038, 0.117, 0.112, 0.111, 0.11, ocher);
  m.oval(0, 0.012, 0.188, 0.081, 0.063, 0.096, ivory);
  m.oval(0, 0.033, 0.261, 0.037, 0.025, 0.031, dark);
  for (const side of [-1, 1]) {
    m.rod([side * 0.071, 0.102, 0.114], [side * 0.105, 0.207, 0.068], 0.051, ocher, 0.006);
    m.rod([side * 0.073, 0.12, 0.124], [side * 0.102, 0.19, 0.086], 0.033, 0x9f5b3a, 0.007);
    m.oval(side * 0.058, 0.078, 0.204, 0.014, 0.011, 0.009, dark);
    m.oval(side * 0.056, 0.081, 0.213, 0.004, 0.003, 0.002, ivory);
  }
  const head = batch("Dog listening", x, z, 23);
  let lift = 0,
    interest = 0,
    close = false;
  return (dt: number, px: number, pz: number) => {
    const distance = Math.hypot(px - x, pz - z);
    if (!close && distance < 3.5) {
      interest = 3.92;
      close = true;
    }
    if (distance > 6) close = false;
    interest = Math.max(0, interest - dt);
    lift += (ease(0.04, 1.43, interest) - lift) * -Math.expm1(-4 * dt);
    head.position.set(x + Math.sin(yaw) * 0.124, y + 0.176 + 0.096 * lift, z + Math.cos(yaw) * 0.124);
    head.rotation.set(0.366 - 0.568 * lift, yaw + 0.491 * lift, 0.051 - 0.13 * lift, "YXZ");
  };
}

// Soft contact darkening below the courtyard planters, furniture and bamboo.
// A shared radial texture costs one alpha draw regardless of footprint count.
export function contacts(scene: T.Scene) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (!g) throw Error("Canvas 2D unavailable");
  const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, "rgba(31,21,10,.77)");
  shade.addColorStop(0.41, "rgba(49,31,21,.39)");
  shade.addColorStop(1, "rgba(49,31,21,0)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  const marks = new T.InstancedMesh(new T.PlaneGeometry(), mat, 48);
  const obj = new T.Object3D();
  let n = 0;
  function patch(x: number, z: number, w: number, d: number) {
    obj.position.set(x, 13.043, z);
    obj.rotation.x = -Math.PI / 2;
    obj.scale.set(w, d, 1);
    obj.updateMatrix();
    marks.setMatrixAt(n++, obj.matrix);
  }
  for (const sign of [-1, 1]) {
    patch(3.914 * sign, -7.45, 7.32, 1.6);
    patch(5.982 * sign, -1.12, 2.44, 15.14);
    patch(1.251 * sign, -7.506, 0.877, 0.968);
    for (let j = 0; j < 5; j++) patch(sign * (1.76 + j * 0.62), -7.02, 0.831, 0.788);
    for (const [x, z, w, a] of [
      [-2.63, 0.62, 1.77, 0.61],
      [2.86, -2.3, 1.93, 0.35],
    ] as const) {
      patch(x + sign * w * Math.cos(a), z - sign * w * Math.sin(a), 0.547, 0.547);
    }
  }
  patch(-4.61, -0.484, 1.655, 1.383);
  patch(-4.349, -4.178, 3.41, 2.061);
  patch(4.43, 0.38, 2.867, 2.867);
  patch(2.59, -6.19, 1.286, 1.121);
  patch(0, -7.899, 2.81, 1.48);
  marks.count = n;
  scene.add(marks);
  return marks;
}

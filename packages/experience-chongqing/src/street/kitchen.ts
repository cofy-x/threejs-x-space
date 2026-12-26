import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from "three";
import { type Facade, black, halfPi, iron, ivory, rust, scarlet, wood, zinc } from "./facade";

function stool(f: Facade, x: number, z: number, color: number, extra = 0) {
  if (extra === 0) f.shade(x, 0, z, 0.627, 0.597, 0.32);
  f.box(x, 0.395 + extra, z, 0.276, 0.056, 0.266, color);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      if (extra === 0) f.shade(x + a * 0.142, 0, z + b * 0.132, 0.122, 0.122);
      f.rod([x + a * 0.142, extra, z + b * 0.132], [x + a * 0.11, 0.38 + extra, z + b * 0.104], 0.014, color, 0.03);
    }
    f.box(x, 0.13 + extra, z + a * 0.127, 0.26, 0.034, 0.023, color);
    f.box(x + a * 0.129, 0.143 + extra, z, 0.024, 0.034, 0.256, color);
  }
}

function bowls(f: Facade, x: number, top: number, z: number, count: number) {
  if (top < 0.96) f.shade(x, top, z, 0.283, 0.25);
  for (let i = 0; i < count; i++) {
    const y = top + 0.032 * i;
    f.rod([x, y, z], [x, y + 0.094, z], 0.052, ivory, 0.124);
    f.rod([x, y + 0.082, z], [x, y + 0.09, z], 0.12, 0x264966);
    f.rod([x, y + 0.095, z], [x, y + 0.099, z], 0.119, 0xb4a591);
  }
}

function sauces(f: Facade, x: number, y: number, z: number) {
  for (const i of [-1, 0, 1]) {
    const u = x + i * 0.115,
      h = i === 0 ? 0.097 : 0.14;
    f.shade(u, y, z, 0.185, 0.178);
    f.rod([u, y, z], [u, y + h, z], 0.047, i === 0 ? 0x9f4020 : 0x502c1b);
    f.rod([u, y + h * 0.21, z], [u, y + h * 0.7, z], 0.048, i < 0 ? ivory : scarlet);
    f.rod([u, y + h, z], [u, y + h + 0.036, z], 0.047, i ? black : ivory, i ? 0.019 : 0.044);
    if (i) f.rod([u, y + h + 0.03, z], [u, y + h + 0.086, z], 0.019, scarlet);
  }
  f.shade(x + 0.238, y, z, 0.173, 0.182);
  f.rod([x + 0.238, y, z], [x + 0.238, y + 0.125, z], 0.047, 0xc0331c);
  for (let i = 0; i < 14; i++) {
    const a = (f.random() - 0.5) * 0.064,
      b = (f.random() - 0.5) * 0.064;
    f.rod(
      [x + 0.238, y + 0.036, z],
      [x + 0.238 + a * 1.6, y + 0.264 + a, z + b * 1.6],
      0.0045,
      i % 2 ? wood : 0xd8a869,
    );
  }
}

function table(f: Facade, x: number, z: number) {
  f.shade(x, 0, z, 1.54, 1.117, 0.368);
  f.box(x, 0.717, z, 0.92, 0.051, 0.6, 0xa8774d);
  f.box(x, 0.688, z, 0.89, 0.024, 0.585, iron);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const u = x + 0.39 * s + 0.018 * d;
      f.shade(u, 0, z + d * 0.258, 0.116, 0.138);
      f.rod([u, 0, z + d * 0.258], [u, 0.685, z - d * 0.246], 0.014, zinc);
    }
    f.rod([x - 0.385, 0.158, z + s * 0.14], [x + 0.385, 0.158, z + s * 0.14], 0.013, zinc);
  }
  sauces(f, x - 0.128, 0.743, z - 0.185);
  stool(f, x - 0.632, z, scarlet);
  stool(f, x + 0.656, z + 0.077, 0x237784);
  for (let i = -2; i <= 2; i++) f.block(x + i * 0.32, z, 0.255);
}

// Model steam with soft HDR particles. Their angular size follows the
// perspective projection and the pan remains the emitter when viewed obliquely.
function steam(f: Facade, x: number, y: number, z: number) {
  const count = 105;
  const base = f.point(x, y, z);
  const geometry = new BufferGeometry();
  const coords = new Float32Array(count * 3);
  geometry.setAttribute("position", new Float32BufferAttribute(coords, 3));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      uniform float clock;
      varying float opacity;
      void main() {
        float i = float(gl_VertexID);
        float t = fract(clock * (.41 + .07 * sin(i * 37.)) + i * .618);
        vec3 p = position + vec3(.082 * sin(i * 1.7), t * 1.12, .075 * cos(i * 2.96));
        p.x += .132 * t * sin(6. * t + 3. * i + clock) - .086 * t;
        p.z += .093 * t * cos(t * 8. + 1.2 * i) + .12 * t;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((73. + 146. * t) / max(.1, -mv.z), 1., 172.);
        opacity = smoothstep(0., .15, t) * (1. - t) * .034;
      }
    `,
    fragmentShader: `
      varying float opacity;
      void main() {
        vec2 d = gl_PointCoord - .5;
        float density = max(0., 1. - 4. * dot(d, d));
        gl_FragColor = vec4(1.45, 1.1, .76, opacity * density * density);
      }
    `,
  });
  const vapor = new Points(geometry, material);
  vapor.name = "Noodle pot steam";
  vapor.position.set(...base);
  vapor.frustumCulled = false;
  f.world.scene.add(vapor);
  const clock = material.uniforms.clock;
  if (clock)
    f.updates.push((time) => {
      clock.value = time;
    });
}

function counter(f: Facade) {
  // The cook's counter and stack of blue-rimmed serving bowls.
  f.box(-1.18, 0.427, -0.186, 1.93, 0.853, 0.678, 0x877669);
  f.box(-1.18, 0.865, -0.181, 1.96, 0.06, 0.698, 0xc8bdab);
  for (let i = 0; i < 3; i++) {
    const x = -1.81 + i * 0.62;
    f.box(x, 0.461, 0.16, 0.606, 0.703, 0.019, 0x968f81);
    f.box(x, 0.718, 0.19, 0.156, 0.028, 0.044, iron);
  }
  bowls(f, -1.925, 0.895, -0.047, 8);
  bowls(f, -1.649, 0.895, -0.15, 5);
  for (let i = 0; i < 5; i++) {
    const x = -1.36 + 0.204 * i;
    f.rod([x, 0.896, -0.38], [x, 1.004, -0.38], 0.078, ivory, 0.094);
    f.rod([x, 1.004, -0.38], [x, 1.007, -0.38], 0.09, i % 2 ? 0xa23118 : 0x65421b);
    f.rod([x, 1.007, -0.38], [x + 0.024, 1.122, -0.411], 0.008, wood);
  }
  const x = -0.826,
    z = -0.034;
  f.rod([x, 0.89, z], [x, 1.164, z], 0.18, zinc, 0.196);
  f.rod([x, 1.164, z], [x, 1.18, z], 0.201, ivory);
  f.rod([x, 1.18, z], [x, 1.181, z], 0.182, 0xaa8750);
  for (const s of [-1, 1]) f.box(x + s * 0.214, 1.068, z, 0.075, 0.025, 0.081, iron);
  f.rod([x + 0.063, 1.18, z], [x + 0.176, 1.582, z - 0.091], 0.013, wood);
  steam(f, x, 1.18, z);
  sauces(f, -1.362, 0.895, 0.052);
  // A round insulated stock drum on the floor.
  f.shade(-1.94, 0, 0.502, 0.795, 0.795);
  f.rod([-1.94, 0, 0.502], [-1.94, 0.614, 0.502], 0.216, 0xabb3a7);
  for (const y of [0.04, 0.55, 0.611]) f.rod([-1.94, y, 0.502], [-1.94, y + 0.032, 0.502], 0.225, scarlet);
  f.box(-1.94, 0.67, 0.502, 0.112, 0.055, 0.026, iron);
  f.block(-1.94, 0.502, 0.225);
}

function lighting(f: Facade) {
  for (const x of [-1.1, 1.1]) {
    const z = x < 0 ? -0.65 : 0.22;
    f.rod([x, 2.57, z], [x, 2.28, z], 0.009, black);
    f.rod([x, 2.262, z], [x, 2.34, z], 0.029, iron);
    f.rod([x, 2.18, z], [x, 2.292, z], 0.18, 0x516b55, 0.048);
    f.rod([x, 2.166, z], [x, 2.181, z], 0.178, ivory);
    f.ball(x, 2.137, z, 0.102, 0.108, 0.102, f.lamp);
    f.world.glow(f.point(x, 2.112, z), 0xffb164, 0.81, 0.37);
  }
}

export function kitchen(f: Facade) {
  f.box(0, -0.026, -0.786, 4.412, 0.124, 1.605, 0x76706a);
  f.box(0, 2.595, -0.7, 4.462, 0.063, 1.817, 0x908670);
  f.box(0, 1.3, -1.567, 4.402, 2.6, 0.04, 0xc9c3ab);
  for (const s of [-1, 1]) {
    f.box(s * 2.193, 1.3, -0.78, 0.042, 2.6, 1.572, 0x9c8b73);
    f.box(s * 2.181, 1.3, 0.019, 0.109, 2.6, 0.183, 0x592a21);
    f.decal("tiles", s * 2.163, 0.746, -0.772, 1.531, 1.5, -s * halfPi);
    f.box(s * 2.163, 1.5, -0.775, 0.037, 0.07, 1.548, 0x375956);
  }
  for (let i = -1; i <= 1; i++) f.decal("tiles", i * 1.46, 0.746, -1.535, 1.46, 1.5);
  f.box(0, 1.5, -1.515, 4.38, 0.063, 0.029, 0x375956);
  f.box(0.031, 1.745, -1.495, 1.16, 1.24, 0.052, wood);
  f.decal("menu", 0.031, 1.745, -1.46, 1.09, 1.168);
  // Tall storage cupboard, sliding glass door rails and a set of shelves.
  f.box(1.758, 1.018, -1.247, 0.725, 1.964, 0.568, 0xe1d9be);
  f.box(1.758, 1.192, -0.954, 0.651, 1.421, 0.027, 0x304148);
  for (let i = 0; i < 4; i++) {
    const y = 0.485 + 0.321 * i;
    f.box(1.758, y, -0.916, 0.635, 0.025, 0.067, zinc);
    for (let k = 0; k < 6; k++) {
      const x = 1.503 + 0.101 * k;
      f.rod([x, y + 0.014, -0.91], [x, y + 0.217, -0.91], 0.041, f.pick([0x2c5444, 0x8d301c, 0x453322]));
      f.rod([x, y + 0.087, -0.91], [x, y + 0.147, -0.91], 0.042, f.pick([ivory, scarlet, 0xe5b854]));
      f.rod([x, y + 0.218, -0.91], [x, y + 0.252, -0.91], 0.023, zinc);
    }
  }
  f.box(1.758, 1.179, -0.859, 0.025, 1.432, 0.026, zinc);
  for (const y of [1.143, 1.673]) {
    f.box(-1.39, y, -1.404, 1.404, 0.053, 0.287, wood);
    for (let i = 0; i < 5; i++) bowls(f, -1.92 + i * 0.266, y + 0.028, -1.391, 2 + Math.floor(f.random() * 6));
  }
  f.box(-1.378, 0.526, -1.343, 1.385, 1.011, 0.388, 0x767069);
  f.box(0.962, 1.794, -1.5, 0.47, 0.738, 0.038, wood);
  f.decal("paper", 0.962, 1.794, -1.472, 0.437, 0.692);
  counter(f);
  lighting(f);
  table(f, -0.672, 0.766);
  table(f, 1.169, 0.614);
  bowls(f, 1.394, 0.744, 0.693, 1);
  for (let i = 0; i < 4; i++) stool(f, 1.938, -0.25, i === 1 ? 0x267a95 : scarlet, i * 0.055 + 0.036);
  f.box(0, 2.883, 0.15, 4.642, 0.762, 0.277, iron);
  f.decal("fascia", 0, 2.883, 0.295, 4.578, 0.731, 0, 0, new Color(1.56, 1.28, 0.95));
  // The projecting sign can be read all the way from the upper landing.
  for (const y of [2.228, 3.357]) f.box(2.106, y, 0.711, 0.043, 0.061, 1.413, rust);
  f.box(2.106, 2.794, 1.179, 0.122, 1.119, 0.427, 0x942524);
  for (const s of [-1, 1]) {
    f.decal("blade", 2.106 + s * 0.063, 2.794, 1.179, 0.395, 1.086, s * halfPi, 0, new Color(2.4, 1.71, 0.988));
  }
  f.world.glow(f.point(2.19, 2.795, 1.179), 0xff9853, 1.27, 0.095);
}

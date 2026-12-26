import * as T from "three";
import { Face, half, iron, steel, brass, type Street, type Point } from "./frame";
import { compressor } from "./block";

function clutter(f: Face, u: number, ground: number, mode: number) {
  const ochre = 0x87603e;
  if (mode === 0) {
    f.box(u, ground + 0.244, 0.187, 0.556, 0.489, 0.38, ochre);
    f.box(u, ground + 0.245, 0.382, 0.084, 0.492, 0.013, 0xbfa973);
    f.box(u, ground + 0.239, 0.393, 0.126, 0.097, 0.009, 0xe7ddc9);
    f.box(u + 0.058, ground + 0.643, 0.175, 0.44, 0.31, 0.32, 0xa58a5b, f.w.paint, 0.174);
  } else if (mode === 1) {
    f.rod([u, ground, 0.19], [u, ground + 0.75, 0.19], 0.215, 0x345041);
    f.rod([u, ground + 0.714, 0.19], [u, ground + 0.816, 0.19], 0.234, iron);
    f.box(u, ground + 0.826, 0.192, 0.16, 0.025, 0.04, 0x182021);
    f.oval(u - 0.367, ground + 0.147, 0.197, 0.43, 0.319, 0.328, 0x20201c);
    f.oval(u - 0.351, ground + 0.304, 0.18, 0.11, 0.119, 0.103, 0x141611);
  } else {
    for (let j = 0; j < mode; j++) {
      const y = ground + j * 0.289;
      const ink = j % 2 ? 0x295347 : 0x89432a;
      f.box(u, y + 0.034, 0.169, 0.569, 0.068, 0.336, ink);
      f.box(u, y + 0.279, 0.169, 0.569, 0.038, 0.336, ink);
      for (let i = -4; i <= 4; i++) f.box(u + i * 0.067, y + 0.151, 0.321, 0.033, 0.232, 0.031, ink);
      for (const side of [-1, 1]) f.box(u + 0.27 * side, y + 0.145, 0.173, 0.032, 0.237, 0.31, ink);
      for (let i = -2; i <= 2; i++) {
        f.rod([u + i * 0.095, y + 0.046, 0.245], [u + i * 0.095, y + 0.22, 0.245], 0.044, 0x2e3120);
        f.rod([u + i * 0.095, y + 0.22, 0.245], [u + i * 0.095, y + 0.336, 0.245], 0.022, 0x294328);
        f.rod([u + i * 0.095, y + 0.108, 0.245], [u + i * 0.095, y + 0.173, 0.245], 0.045, 0x923928);
      }
    }
  }
}

function services(f: Face, width: number, id: number) {
  const { w } = f;
  const warm = id % 2 === 0;
  const height = id === 0 ? 29 : 23;
  f.box(
    0,
    height / 2 - 1,
    -0.159,
    width,
    height,
    0.329,
    warm ? 0x887458 : 0x707c73,
    id % 3 ? w.stone : w.tile,
  );
  f.box(0, 0.515, -0.048, width, 3.291, 0.153, 0x55665a, w.tile);
  f.box(0, 2.116, 0.017, width, 0.08, 0.114, brass, w.paint, 0, 0, -0.065 * f.side);
  for (let i = 0; i < width * 0.49; i++) {
    const u = (i + 0.45) * 2 - width / 2;
    const y = -0.065 * u * f.side;
    const v = 2.91 + w.random() * 0.796;
    compressor(f, u, v, 0.054, true);
    compressor(f, u + 0.32, v + 2.864, 0.063, false);
    f.box(u + 0.329, v + 1.691, 0.042, 1.235, 1.451, 0.085, iron);
    f.box(u + 0.329, v + 1.691, 0.089, 1.083, 1.311, 0.03, 0xffcc82, w.lit, 0, 0, 0, i % 3 ? 0.021 : 0.294);
    for (let j = -2; j <= 2; j++) f.box(u + 0.329 + j * 0.212, v + 1.691, 0.133, 0.027, 1.451, 0.044, steel);
    for (const off of [-0.075, 0.118]) {
      const p = u - 0.572 + off;
      f.rod(
        [p, y - 0.3, 0.114],
        [p, height - 1, 0.114],
        off < 0 ? 0.058 : 0.034,
        i % 2 ? 0x684636 : 0x68796c,
      );
      f.rod([p, y + 0.422, 0.114], [p, y + 0.243, 0.232], 0.068, iron);
      f.rod([p, y + 0.243, 0.232], [p, y + 0.064, 0.232], 0.069, iron);
      for (let j = 1; j < 9; j++) f.box(p, j * 1.389, 0.093, 0.142, 0.032, 0.184, iron);
    }
    if ((i + id) % 4 === 2) {
      const tap = u - 0.43;
      f.rod([tap, y + 1, 0.125], [tap, y + 1, 0.277], 0.025, brass);
      for (let k = 0; k < 8; k++) {
        const pt = (a: number): Point => [tap + 0.087 * Math.cos(a), y + 1 + 0.087 * Math.sin(a), 0.286];
        f.rod(pt((k * Math.PI) / 4), pt(((k + 1) * Math.PI) / 4), 0.012, 0xaa3e27);
        if (k % 2 === 0) f.rod([tap, y + 1, 0.273], pt((k * Math.PI) / 4), 0.009, 0x863623);
      }
      for (const h of [0.91, 1.09])
        f.rod([tap - 0.024, y + h - 0.029, 0.114], [tap - 0.024, y + h + 0.029, 0.114], 0.05, brass);
    }
    if ((i + id) % 4 === 1) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 2; k++) {
          const a = u - 0.246 + j * 0.237,
            b = 1.384 + k * 0.31 + y;
          f.box(a, b, 0.092, 0.234, 0.303, 0.174, 0x69635b);
          f.box(a, b + 0.041, 0.199, 0.138, 0.079, 0.049, iron);
          f.box(a, b - 0.066, 0.193, 0.071, 0.029, 0.039, 0xd8c591);
          for (let digit = -2; digit <= 2; digit++)
            f.box(
              a + digit * 0.022,
              b + 0.041,
              0.225,
              0.014,
              0.026,
              0.007,
              digit === 2 ? 0xe05734 : 0xc0b898,
            );
          if (k === 1) f.rod([a, 1.68 + y, 0.111], [a, v, 0.111], 0.017, 0x4c3b31);
        }
    }
    if ((i + id) % 5 === 0 && (i + id) % 4 !== 1)
      f.label(u, y + 1.357, 0.045, 0.419, 0.533, id % 2 ? 37 : 53, 0.192);
    if ((i + id) % 3 !== 1) clutter(f, u - 0.074, y, (i + id) % 4);
    for (let j = 0; j < 3; j++)
      w.cable(
        f.pos(u - 0.9, v - 0.457 + j * 0.05, 0.255),
        f.pos(u + 1.1, 2.732 + j * 0.053, 0.18),
        0.206 + w.random() * 0.353,
        0.013,
      );
  }
}

function animal(f: Face, u: number, y: number) {
  const fur = 0x5a3927;
  f.oval(u, y + 0.146, 0.228, 0.364, 0.26, 0.223, fur);
  f.oval(u + 0.085, y + 0.161, 0.262, 0.201, 0.215, 0.174, 0xd9bb8a);
  f.oval(u + 0.103, y + 0.281, 0.251, 0.178, 0.158, 0.17, fur);
  f.oval(u + 0.108, y + 0.241, 0.306, 0.123, 0.08, 0.095, 0xceb999);
  for (const a of [-1, 1]) {
    f.oval(u + 0.107 + a * 0.055, y + 0.037, 0.332, 0.053, 0.058, 0.088, 0xd5cbaa);
    f.oval(u + 0.107 + a * 0.067, y + 0.337, 0.248, 0.056, 0.144, 0.056, fur, -a * 0.29);
    f.oval(u + 0.107 + a * 0.042, y + 0.282, 0.328, 0.034, 0.018, 0.017, 0xa5ae61);
    f.oval(u + 0.107 + a * 0.042, y + 0.282, 0.337, 0.007, 0.016, 0.004, iron);
    for (const k of [-1, 1])
      f.rod(
        [u + 0.107 + a * 0.025, y + 0.238, 0.339],
        [u + 0.107 + a * 0.136, y + 0.236 + k * 0.016, 0.365],
        0.001,
        0xad9c85,
      );
  }
  f.oval(u + 0.108, y + 0.253, 0.355, 0.022, 0.012, 0.008, iron);
}

function exhaust(f: Face) {
  const mist = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float clock;
      varying float opacity;
      void main() {
        float life=fract(position.x+clock*.43);
        vec3 p=vec3((position.y-.5)*(.36+life)+sin(clock*1.4+position.z*3.)*life*.22,
          life*1.24,life*(.72+position.z*.63));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(368.*(.19+life)/(-mv.z),3.,131.);
        opacity=.115*sin(life*3.14159);
      }
    `,
      fragmentShader: `
      varying float opacity;
      void main() {
        float puff=1.-smoothstep(.0,.49,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.62,.71,.69,puff*opacity);
      }
    `,
      uniforms: { clock: { value: 0 } },
    }),
  );
  mist.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 66 }, () => f.w.random()),
      3,
    ),
  );
  mist.position.set(...f.pos(4.1, 2.342, 0.243));
  mist.rotation.y = f.yaw;
  f.w.scene.add(mist);
  f.w.updates.push((t, s) => {
    mist.visible = Math.abs(s - 35) < 21;
    if (mist.material.uniforms.clock) mist.material.uniforms.clock.value = t;
  });
}

export function alley(w: Street) {
  w.reach = 36;
  const kitchen = new Face(w, -15.2, 32, half);
  services(kitchen, 22.4, 0);
  services(new Face(w, -12.8, 32, -half), 17.6, 1);
  for (const [id, side] of [1, -1].entries()) {
    const s = id ? 42 : 22;
    const f = new Face(w, -11.1, s - side * 1.2, side === 1 ? Math.PI : 0);
    services(f, 8.2, 2 + id);
    services(new Face(w, -9.9, s + side * 1.2, id ? Math.PI : 0), 5.8, 4 + id);
    f.rod([-0.79, 2.56, 0.24], [0.79, 2.56, 0.24], 0.035, 0xb7ffe9, 2.34);
    f.light(0, 2.426, 0.372, 0x9acfc5, 6.8);
    f.light(-3 * side, 2.45, 0.676, id ? 0x5189ff : 0xff5734, 7.3);
    f.box(-3.438 * side, 1.928, 0.191, 0.952, 0.492, 0.047, 0x213330);
    f.label(-3.438 * side, 1.928, 0.221, 0.93, 0.46, 34, 1.26);
    for (const d of [-2, -1, 1, 3]) {
      const p = f.pos(d, 3.4 + w.random() * 1.99, 0.041);
      const q = f.pos(d + 0.47, 3.7, 0.041 + 2.27);
      w.cable(p, q, 0.717);
    }
  }
  for (let j = -3; j <= 3; j++) {
    const u = j * 2.53;
    const a: Point = kitchen.pos(u, 3.252 - u * 0.055, 0.216);
    for (let k = 0; k < 3; k++)
      w.cable(a, kitchen.pos(u + k * 0.495, 3.801 + 1.448 * w.random(), 2.325), 0.446 + 0.218 * w.random());
  }
  kitchen.box(-5, 2.083, 0.079, 1.46, 0.284, 0.155, steel);
  kitchen.rod([-5.662, 2.041, 0.177], [-4.362, 2.041, 0.177], 0.036, 0xc4f1ea, 2.9);
  kitchen.light(-5, 2.029, 0.383, 0xbcebf0, 7.8);
  kitchen.box(3.5, 0.723, 0.18, 1.296, 2.063, 0.171, iron);
  kitchen.box(3.48, 0.753, 0.28, 1.161, 1.952, 0.077, 0xffc175, w.lit, 0, 0, 0, 1.76);
  kitchen.box(3.274, 0.725, 0.353, 0.865, 2.03, 0.049, 0x765036, w.paint, -0.114);
  kitchen.box(3.3, 1.234, 0.387, 0.47, 0.486, 0.061, 0xffbe6a, w.lit, 0, 0, 0, 0.657);
  kitchen.oval(3.605, 0.716, 0.452, 0.072, 0.072, 0.081, brass);
  kitchen.light(3.943, 1.006, 0.448, 0xffae58, 8.62);
  kitchen.box(4.1, 2.338, 0.153, 0.962, 0.789, 0.258, steel);
  for (let k = 0; k < 10; k++) kitchen.box(4.1, 2.023 + k * 0.068, 0.306, 0.934, 0.056, 0.031, iron);
  kitchen.box(1.5, 2.81, 0.907, 3.87, 0.091, 1.816, 0x4a534d, w.paint, 0, 0.19);
  animal(kitchen, 1.6, -0.096);
  exhaust(kitchen);
  w.reach = 170;
}

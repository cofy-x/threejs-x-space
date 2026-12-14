import * as T from "three";
import { TOWER, type XYZ } from "../layout.ts";
import type { Frame } from "../types";
import { BOTH, N, TAU, type Workshop, conduit, corona, gear, group, smooth } from "./workshop.ts";

const lensHeight = 7.62;
const gallery = 6.69;
const radius = (y: number) => 1.014 - y * 0.059;
function around(angle: number, y: number, r = radius(y)): XYZ {
  return [Math.sin(angle) * r, y, Math.cos(angle) * r];
}

function masonry(shop: Workshop, root: T.Group) {
  const body = shop.batch(root);
  const details = shop.fine(root);
  body.drum("granite", [0, 0.135, 0], 1.157, 0.27, "y", 32, 1.096);
  body.drum("cream", [0, 0.289, 0], 1.101, 0.112, "y", 32, 1.079);
  body.drum("granite", [0, 3.37, 0], 0.989, 6.19, "y", 48, 0.631);
  const step = 6.14 / 28;
  for (let i = 0; i < 28; i++) {
    const y = 0.348 + step * (i + 0.5);
    const count = i < 14 ? 17 : 14;
    const pitch = TAU / count;
    const stripe = (i >= 7 && i < 13) || (i >= 20 && i < 25);
    for (let j = 0; j < count; j++) {
      const a = (j + (i % 2) * 0.5) * pitch;
      const r = radius(y) + 0.008 + 0.003 * Math.sin(i + j * 11);
      const stone = new T.CylinderGeometry(r - 0.006, r + 0.006, step - 0.007, 3, 1, true, a, pitch - 0.011);
      const uv = stone.getAttribute("uv");
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) + j, uv.getY(k) + i);
      body.add(stripe ? "signal" : "cream", stone, [0, y, 0], [1, 1, 1], [0, 0, 0], [r * pitch, step]);
    }
  }
  // Recessed oak door and white stone voussoirs on the southwest face.
  const entry = group(root, "Watchman's door", around(-1.01, 0.829, 1.018));
  entry.rotation.y = -1.01;
  entry.scale.set(1.12, 1.16, 1);
  const door = shop.batch(entry);
  door.drum("granite", [0, 0.337, 0], 0.427, 0.133, "z", 24);
  for (let j = -4; j <= 4; j++) {
    const a = j * Math.PI / 9;
    door.box("cream", [0.38 * Math.sin(a), 0.337 + 0.38 * Math.cos(a), 0.036],
      [0.126, 0.103, 0.091], [0, 0, -a]);
  }
  door.box("granite", [0, -0.658, 0.098], [0.922, 0.113, 0.399]);
  door.box("cream", [0, -0.573, 0.099], [0.859, 0.075, 0.253]);
  door.box("cream", [0, -0.146, 0], [0.842, 0.976, 0.144]);
  door.drum("timber", [0, 0.314, 0.079], 0.31, 0.067, "z");
  door.box("timber", [0, -0.117, 0.079], [0.624, 0.868, 0.069]);
  door.drum("brass", [0, 0.301, 0.131], 0.126, 0.045, "z", 18);
  const pilot = shop.materials.glow("#ffb666", 0.4);
  door.drum(pilot, [0, 0.301, 0.153], 0.086, 0.038, "z");
  door.box("iron", [0, 0.301, 0.175], [0.185, 0.014, 0.015]);
  door.box("iron", [0, 0.301, 0.175], [0.014, 0.185, 0.015]);
  door.box("brass", [0, 0.042, 0.131], [0.252, 0.072, 0.042]);
  door.box("dark", [0, 0.042, 0.153], [0.189, 0.024, 0.016]);
  door.drum("gold", [0.193, -0.122, 0.159], 0.051, 0.089, "z", 12);
  for (const side of BOTH) {
    door.box("iron", [-0.181, side * 0.321 - 0.12, 0.13], [0.341, 0.048, 0.028]);
    door.drum("bronze", [-0.289, side * 0.321 - 0.12, 0.146], 0.026, 0.115, "y", 8);
  }

  const windows: T.MeshStandardMaterial[] = [pilot];
  for (let level = 0; level < 5; level++) {
    const bulb = shop.materials.glow("#ffad50", 0);
    windows.push(bulb);
    for (let j = 0; j < 3; j++) {
      if (!level && !j) continue;
      const y = 1.083 + level * 1.136;
      const a = -0.808 + j * TAU / 3 + 0.156 * Math.sin(level * 2.5);
      const turn: XYZ = [0, a, 0];
      const r = radius(y);
      body.box("iron", around(a, y, r), [0.311, 0.602, 0.118], turn);
      body.box(bulb, around(a, y + 0.017, r + 0.062), [0.207, 0.512, 0.021], turn);
      body.box("cream", around(a, y - 0.327, r + 0.057), [0.373, 0.072, 0.149], turn);
      body.box("brass", around(a, y + 0.311, r + 0.052), [0.335, 0.046, 0.146], turn);
      details.box("iron", around(a, y - 0.018, r + 0.083), [0.232, 0.023, 0.026], turn);
      details.box("iron", around(a, y, r + 0.084), [0.021, 0.516, 0.028], turn);
    }
  }
  return windows;
}

function catwalks(shop: Workshop, root: T.Group) {
  const build = shop.batch(root), close = shop.fine(root);
  const top: XYZ[] = [], rail: XYZ[] = [];
  const steps = 52;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = gallery * t;
    const a = 0.582 + 1.389 * TAU * t;
    const r = radius(y);
    const rim = around(a, y, r + 0.336);
    const cap = around(a, y + 0.541, r + 0.336);
    const mid = around(a, y + 0.283, r + 0.336);
    top.push(cap);
    rail.push(mid);
    build.box("iron", around(a, y, r + 0.159), [0.187 * (r + 0.24), 0.057, 0.381], [0, a, 0]);
    if (i % 2 === 0) {
      build.bar("iron", rim, cap, 0.014, 5);
      close.drum("gold", cap, 0.023, 0.061, "y", 6);
      close.bar("bronze", around(a, y - 0.26, r), rim, 0.019, 5);
    }
  }
  build.tube("brass", top, 0.024, steps * 2);
  close.tube("iron", rail, 0.013, steps * 2, 4);
  build.drum("granite", [0, 6.415, 0], 0.662, 0.282, "y", 36, 0.902);
  build.drum("cream", [0, 6.572, 0], 0.949, 0.153, "y", 36, 1.062);
  build.drum("iron", [0, gallery - 0.043, 0], 1.152, 0.114, "y", 36);
  build.rim("brass", [0, gallery - 0.034, 0], 1.154, 0.024, "y", 44);
  for (const y of [0.248, 0.51]) {
    build.rim("iron", [0, gallery + y, 0], 1.108, y < 0.3 ? 0.014 : 0.022, "y", 40);
  }
  for (let i = 0; i < 24; i++) {
    const a = TAU * i / 24;
    build.bar("iron", around(a, gallery, 1.108), around(a, gallery + 0.53, 1.108), 0.015, 5);
    if (i % 2 === 0) {
      close.drum("gold", around(a, gallery + 0.529, 1.108), 0.033, 0.055, "y", 6);
      build.bar("iron", around(a, 6.061, 0.627), around(a, 6.631, 1.091), 0.029, 5);
    }
  }
}

function lantern(shop: Workshop, root: T.Group, lens: T.Group) {
  const fixed = shop.batch(root);
  fixed.drum("jade", [0, 6.838, 0], 0.738, 0.316, "y", 24);
  fixed.drum("brass", [0, 7.011, 0], 0.765, 0.07, "y", 24);
  const pane = shop.materials.get("glass").clone();
  pane.opacity = 0.231;
  fixed.add(pane, new T.CylinderGeometry(0.686, 0.686, 1.247, 12, 1, true), [0, lensHeight, 0]);
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    fixed.bar("iron", around(a, 6.916, 0.697), around(a, 8.296, 0.697), 0.031, 8);
    fixed.drum("gold", around(a, 7.131, 0.697), 0.042, 0.183, "y", 8);
    fixed.drum("gold", around(a, 8.184, 0.697), 0.046, 0.124, "y", 8);
  }
  fixed.drum("iron", [0, 8.302, 0], 0.823, 0.175, "y", 24);
  fixed.rim("gold", [0, 8.229, 0], 0.827, 0.039, "y", 32);
  const roof = [[0.91, 8.351], [0.862, 8.43], [0.794, 8.455], [0.684, 8.636],
    [0.524, 8.753], [0.284, 8.859], [0.135, 8.972], [0.063, 9.052]] as const;
  fixed.add("roof", new T.LatheGeometry(roof.map(([r, y]) => new T.Vector2(r, y)), 40),
    [0, 0, 0], [1, 1, 1], [0, 0, 0], [3.6, 1.1]);
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    fixed.tube("brass", roof.map(([r, y]) => around(a, y, r + 0.012)), 0.012, 10, 4);
  }
  fixed.drum("bronze", [0, 9.088, 0], 0.122, 0.208, "y", 12, 0.079);
  fixed.add("gold", new T.SphereGeometry(0.084, 12, 8), [0, 9.17, 0]);
  fixed.drum("gold", [0, 9.271, 0], 0.039, 0.188, "y", 8, 0.007);

  const frame = shop.batch(lens);
  const prisms = shop.fine(lens, 18.8);
  const flame = shop.materials.glow("#ffe9a6", 0);
  const ribs = shop.materials.glow("#ffbf54", 0);
  ribs.metalness = 0.24;
  ribs.roughness = 0.153;
  frame.drum(flame, [0, 0, 0], 0.313, 0.842, "y", 28);
  for (let i = -5; i <= 5; i++) {
    prisms.rim(ribs, [0, i * 0.076, 0], 0.322 - i ** 2 * 0.00068, 0.032, "y", 26, 5);
  }
  for (const side of BOTH) {
    frame.drum("dark", [0, 0.507 * side, 0], 0.197, 0.221, "y", 20);
    frame.drum("brass", [0, 0.447 * side, 0], 0.435, 0.063, "y", 24);
    frame.drum("gold", [-0.019, 0, side * 0.374], 0.022, 0.842, "y", 8);
  }
  frame.add("brass", new T.SphereGeometry(0.503, 24, 6, 0, TAU, 0.774, N - 0.774),
    [-0.268, 0, 0], [1, 0.582, 1], [0, 0, N]);
  frame.rim("gold", [-0.268, 0, 0], 0.502, 0.023, "x");
  frame.rim("brass", [-0.477, 0, 0], 0.355, 0.014, "x");
  return { flame, ribs };
}

function shaft(lens: T.Group) {
  const energy = { value: 0 }, clock = { value: 0 };
  const volume = new T.CylinderGeometry(3.88, 0.26, 45, 42, 1, true);
  volume.rotateZ(-N);
  volume.translate(22.5, 0, 0);
  const beam = new T.Mesh(volume, new T.ShaderMaterial({
    uniforms: { energy, clock },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec3 viewRay;
      varying vec3 outward;
      varying vec3 local;
      void main() {
        vec4 v = modelViewMatrix * vec4(position, 1.);
        viewRay = -v.xyz;
        outward = normalMatrix * normal;
        local = position;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying vec3 viewRay;
      varying vec3 outward;
      varying vec3 local;
      uniform float energy;
      uniform float clock;
      void main() {
        float cap = clamp(dot(normalize(viewRay), normalize(outward)), 0., 1.);
        // MSAA can sample just beyond the near rim on grazing views.
        float x = clamp(local.x / 45., 0., 1.);
        float height = local.y / (.26 + 3.62 * x);
        float ribs = .944 + .034 * sin(height * 50. + x * 1.31) + .022 * sin(height * 71.);
        float drift = .961 + .039 * sin(.39 * local.x + 1.4 * clock + height * 5.);
        float scatter = cap * cap + .153 * pow(cap, 10.);
        float attenuation = (1. - smoothstep(.12, 1., x)) * (1. - .48 * sqrt(x));
        vec3 sun = mix(vec3(2.84, 1.54, .415), vec3(1.65, .75, .31), x);
        gl_FragColor = vec4(sun * ribs * drift, energy * scatter * attenuation);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  beam.name = "Light through mist";
  beam.renderOrder = 3;
  lens.add(beam);
  return (level: number, t: number, pitch: number) => {
    beam.rotation.z = pitch;
    energy.value = level * 0.49;
    beam.visible = level > 0;
    clock.value = t;
  };
}

export function createLighthouse(shop: Workshop, parent: T.Group) {
  const tower = group(parent, "Cape of Last Light", TOWER);
  const windows = masonry(shop, tower);
  catwalks(shop, tower);
  const lens = group(tower, "Fresnel assembly", [0, lensHeight, 0]);
  const { flame, ribs } = lantern(shop, tower, lens);
  const beam = shaft(lens);
  const light = new T.PointLight("#ffb348", 0, 8.5, 2);
  lens.add(light);
  const halo = corona(tower, "#ffc867");
  const center = new T.Vector3(TOWER[0], TOWER[1] + lensHeight, TOWER[2]);
  const path: XYZ[] = [[-0.621, 0.163, 1.316], [-0.282, 0.172, 1.246],
    [0.085, 0.259, 1.206], [0.23, 0.475, 1.051], [0.217, 2.137, 0.941],
    [0.163, 5.883, 0.718], [0.15, 6.455, 0.723], [0.06, 6.709, 0.538], [0, lensHeight, 0]];
  const riser = shop.batch(tower);
  riser.tube("bronze", path, 0.032, 64);
  const pipe = new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v)));
  for (let i = 0; i < 10; i++) {
    const p = pipe.getPointAt(0.19 + i * 0.066);
    riser.drum("brass", [p.x, p.y, p.z], 0.062, 0.077, "y", 8);
  }
  const energy = conduit(tower, path, 0.035);
  const base = group(tower, "Drive shaft", around(-0.108, 0.672, 1.054));
  base.rotation.y = -0.108;
  const bracket = shop.batch(base);
  bracket.box("iron", [0, 0.04, -0.123], [0.486, 0.83, 0.164]);
  for (const side of BOTH) {
    bracket.drum("bronze", [side * 0.205, 0.604, 0], 0.033, 1.106, "y", 8);
    bracket.drum("brass", [side * 0.205, 0.459, 0], 0.053, 0.169, "y", 8);
  }
  bracket.box("brass", [0, 1.14, -0.017], [0.491, 0.079, 0.083]);
  bracket.drum("bronze", [0, 0, 0], 0.058, 0.17, "z", 8);
  bracket.drum("brass", [0, 0.33, 0], 0.043, 0.17, "z", 8);
  const master = gear(shop, base, [0, 0, 0], 0.22, 24, 0.074);
  const shaftGear = gear(shop, base, [0, 0.33, 0], 0.11, 12, 0.074);
  const idle = new T.Color("#29363b"), lit = new T.Color("#f4c16c");
  let linger = 0;
  return {
    lens,
    update(f: Frame) {
      const t = f.finale;
      const heat = smooth(t, 3.67, 5.69);
      const flare = Math.exp(-5.4 * (t - 5.785) ** 2);
      const beamPower = smooth(t, 5.48, 6.56);
      energy(smooth(t, 0.196, 4.27));
      for (const [i, bulb] of windows.entries()) {
        const on = smooth(t, 0.447 + i * 0.617, 0.97 + i * 0.617);
        bulb.color.copy(idle).lerp(lit, on);
        bulb.emissiveIntensity = (i ? 0.017 : 0.51) + on * 2.19;
      }
      linger = t >= 18 && !f.reduced ? linger + f.dt : 0;
      master.rotation.z = (Math.max(t - 0.08, 0) + linger) * 1.68;
      shaftGear.rotation.z = Math.PI / 12 - master.rotation.z * 2;
      // Scan the approach, catch the mailship and sweep down towards the docks.
      lens.rotation.y = 4.05 - 2.39 * smooth(t, 3.8, 11.85)
        + 0.85 * smooth(t, 11.95, 18) + 0.115 * linger;
      ribs.color.copy(idle).lerp(lit, heat);
      flame.color.copy(idle).lerp(lit, heat);
      ribs.emissiveIntensity = 2.25 * heat + 2.56 * flare;
      flame.emissiveIntensity = 5.98 * heat + 8.6 * flare;
      // Keep the additive bloom just in front of the gallery. Compensate
      // for the shift so it still subtends the angle of the lens.
      const distance = halo.position.subVectors(f.camera.position, center).length();
      const offset = Math.min(1.72, distance * 0.85);
      halo.position.setLength(offset);
      halo.position.y += lensHeight;
      halo.material.opacity = 0.585 * heat + 0.635 * flare;
      halo.scale.setScalar((1.41 + 2.91 * heat + 2.77 * flare) * (1 - offset / Math.max(0.01, distance)));
      light.intensity = heat * 12.7 + 12.15 * flare;
      const pitch = -0.172 * smooth(t, 9.397, 11.479) - 0.086 * smooth(t, 12, 17);
      beam(beamPower, f.reduced ? 0 : f.time, pitch);
    },
  };
}

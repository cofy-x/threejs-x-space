import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { lots, type Lot } from "./architecture/lots";
import { randomStream, sprigs } from "./sprigs";
import { lane, type World } from "./world";

const TAU = Math.PI * 2;
const up = new Vector3(0, 1, 0);

class Growth {
  private readonly points: number[] = [];
  private readonly uv: number[] = [];
  private readonly colors: number[] = [];
  private readonly faces: number[] = [];

  vertex(p: Vector3, u: number, v: number, color: Color) {
    this.points.push(p.x, p.y, p.z);
    this.uv.push(u, v);
    this.colors.push(color.r, color.g, color.b);
    return this.points.length / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number) {
    this.faces.push(a, b, c, a, c, d);
  }

  addTo(world: World, material: MeshStandardMaterial) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.points, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.faces);
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, material);
    mesh.name = material.alphaTest ? "Foliage" : "Garden trunks and boughs";
    world.scene.add(mesh);
  }
}

function grow(lot: Lot, trunk: Growth, leaves: Growth) {
  const z = lot.tree;
  if (z === undefined) return;
  const s = lot.side;
  const rand = randomStream(Math.round(251702 + z * 811));
  const between = (min: number, max: number) => min + rand() * (max - min);
  const pine = [-63, -30.8, -4.45, 10.7, -52.7, -16.3, 19.5].includes(z);
  const distant = z < -34 || z > 15;
  const h = z === -4.45 ? 6.77 : between(5.3, 8.6);
  const x = lane(z) + s * (lot.front < 4.45 ? 3.08 : 3.26);
  const bark = new Color(pine ? 0x938077 : 0x948b78);
  const leafTint = new Color(pine ? 0xb0b9ad : 0xc2ceac);
  const base = new Vector3(x, 0, z);
  const curve = between(0, TAU);

  // Keep the same ring frame along a fork so the tapered bark doesn't twist.
  function limb(path: Vector3[], width: number, endWidth: number, sides: number) {
    let last = -1;
    let tangent = new Vector3(0, 0, 1);
    const tint = new Color();
    let v = 0;
    path.forEach((center, k) => {
      const prev = path[k - 1] ?? center;
      const next = path[k + 1] ?? center;
      const axis = next.clone().sub(prev).normalize();
      const binormal = axis.clone().cross(tangent).normalize();
      tangent = binormal.clone().cross(axis);
      v += prev.distanceTo(center);
      const radius = width + ((endWidth - width) * k) / (path.length - 1);
      let j = 0;
      for (let i = 0; i <= sides; i++) {
        const angle = (i * TAU) / sides;
        const r = radius * (1 + 0.083 * Math.sin(angle * 5 + curve));
        const p = center
          .clone()
          .addScaledVector(tangent, r * Math.cos(angle))
          .addScaledVector(binormal, r * Math.sin(angle));
        tint.copy(bark).multiplyScalar(between(0.64, 1.1));
        j = trunk.vertex(p, (2.3 * i) / sides, 0.8 * v, tint);
        if (last >= 0 && i) trunk.quad(last + i - 1, last + i, j, j - 1);
      }
      last = j - sides;
    });
  }

  function spray(root: Vector3, radial: Vector3, size: number, shade: number) {
    const index = Math.floor(rand() * 3);
    const u = index / 3,
      v = pine ? 0.5 : 0;
    const sideways = new Vector3().crossVectors(up, radial).normalize();
    sideways.applyAxisAngle(radial, between(-0.7, 0.7));
    const shadeLow = leafTint.clone().multiplyScalar(shade * 0.57);
    const shadeHigh = leafTint.clone().multiplyScalar(shade * between(0.88, 1.5));
    // Each spray bends out from a woody tip. Stagger and twist the two
    // halves so that even the lowest branches read well from underneath.
    const joint = root.clone().addScaledVector(radial, 0.53 * size);
    joint.y += size * 0.08;
    const tip = root.clone().addScaledVector(radial, size);
    const shadeMid = shadeLow.clone().lerp(shadeHigh, 0.55);
    const a = leaves.vertex(root.clone().addScaledVector(sideways, -size * 0.42), u, v, shadeLow);
    leaves.vertex(root.clone().addScaledVector(sideways, size * 0.42), u + 1 / 3, v, shadeLow);
    leaves.vertex(joint.clone().addScaledVector(sideways, size * 0.56), u + 1 / 3, v + 0.25, shadeMid);
    leaves.vertex(joint.clone().addScaledVector(sideways, -size * 0.56), u, v + 0.25, shadeMid);
    sideways.applyAxisAngle(radial, between(-0.46, 0.46));
    leaves.vertex(tip.clone().addScaledVector(sideways, -size * 0.5), u, v + 0.5, shadeHigh);
    leaves.vertex(tip.clone().addScaledVector(sideways, size * 0.5), u + 1 / 3, v + 0.5, shadeHigh);
    leaves.quad(a, a + 1, a + 2, a + 3);
    leaves.quad(a + 3, a + 2, a + 5, a + 4);
  }

  function crown(p: Vector3, size: number) {
    const count = distant ? 5 : pine ? 10 : 11;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + rand() * 0.7;
      const dir = new Vector3(
        Math.sin(angle),
        pine ? between(0.07, 0.93) : between(-0.58, 1.2),
        Math.cos(angle)
      ).normalize();
      spray(p, dir, between(0.66, 1.32) * size, between(0.57, 1.15));
    }
  }

  const spine = [base];
  const steps = pine ? 11 : 8;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const bend = (0.13 + 0.18 * t) * Math.sin(i * 1.8 + curve);
    spine.push(new Vector3(x - s * (0.32 * t + bend), t * h, z + 0.24 * Math.sin(i * 1.19) + t * 0.28));
  }
  limb(new CatmullRomCurve3(spine).getPoints(steps * 3), pine ? 0.188 : 0.136, 0.038, distant ? 6 : 10);
  const branches = pine ? 10 : 13;
  for (let j = 0; j < branches; j++) {
    const f = j / branches;
    const k = Math.floor(steps * (0.36 + 0.61 * f));
    const start = spine[k];
    if (!start) continue;
    const a = curve + j * 2.39996;
    const dir = new Vector3(-s * Math.sin(a), 0, Math.cos(a));
    dir.x = s * Math.min(0.265, s * dir.x);
    dir.normalize();
    const reach = (1.68 - 0.89 * f) * between(0.71, 1.15);
    const rise = pine ? between(0.21, 0.68) : between(0.8, 1.88);
    const mid = start.clone().addScaledVector(dir, 0.43 * reach);
    mid.y += rise * (pine ? 0.12 : 0.56);
    mid.z += between(-0.21, 0.21);
    const end = start.clone().addScaledVector(dir, reach);
    end.y += rise;
    // Leave a pocket around the lantern and trim limbs back from the facade.
    end.x = lane(end.z) + s * Math.min(lot.front - 1, (end.x - lane(end.z)) * s);
    if (z === -4.45 && end.z > -3.95 && end.y > 3) end.z -= 1;
    if (z === 2.7 && j === 1) end.set(x - 0.53, 3.61, -0.02);
    if (z === 2.7 && j === 3) end.set(x - 0.67, 4.22, -0.18);
    if (z === -4.45 || z === -10.4 || z === 2.7) {
      end.x = lane(end.z) + s * Math.max(1.8, (end.x - lane(end.z)) * s);
    }
    limb(new CatmullRomCurve3([start, mid, end]).getPoints(4), 0.076 * (1 - 0.62 * f), 0.019, 5);
    for (const side of [-1, 1]) {
      const fork = mid.clone().lerp(end, between(0.21, 0.6));
      const tip = end.clone().add(new Vector3(dir.z * side * 0.48, between(-0.27, 0.46), -dir.x * side * 0.57));
      const joint = fork.clone().lerp(tip, 0.51);
      joint.y -= 0.11;
      limb([fork, joint, tip], 0.026, 0.007, 4);
      crown(tip, pine ? between(0.47, 0.76) : between(0.57, 1.06));
    }
    crown(end, pine ? 0.77 : 0.99);
  }
  const tip = spine[steps];
  if (tip) crown(tip, 1.06);
}

export function buildGarden(world: World) {
  const bark = new MeshStandardMaterial({
    ...world.surfaces.wood,
    roughness: 0.97,
    vertexColors: true,
  });
  const leaves = new MeshStandardMaterial({
    map: sprigs(),
    alphaTest: 0.33,
    side: DoubleSide,
    vertexColors: true,
    roughness: 0.88,
  });
  for (const [min, max] of [
    [-66, -33],
    [-33, -9],
    [-9, 8],
    [8, 34],
  ] as const) {
    const trunk = new Growth(),
      canopy = new Growth();
    for (const lot of lots) {
      if (lot.tree !== undefined && lot.tree >= min && lot.tree < max) grow(lot, trunk, canopy);
    }
    trunk.addTo(world, bark);
    canopy.addTo(world, leaves);
  }
}

import * as T from "three";
import { sun, wind, random, height } from "../world.ts";
import type { Mason } from "./build.ts";

// Stitched flower and diamond resist, puckered twice before adding the dye.
function dye(variant: number) {
  const c = document.createElement("canvas");
  const rand = random(171 + variant);
  const size = 640;
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) throw Error("Canvas 2D unavailable");
  g.strokeStyle = g.fillStyle = "#fff";
  const dot = (x: number, y: number, r: number) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const bloom = (x: number, y: number, r: number, n: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(rand() * 0.06);
    for (let i = 0; i < n; i++) {
      g.rotate((2 * Math.PI) / n);
      g.lineWidth = r * 0.032;
      if (r > 200) {
        g.lineCap = "round";
        g.lineWidth = r * 0.025;
        g.setLineDash([1, 9]);
      }
      g.beginPath();
      g.ellipse(0, r * 0.54, (r * 0.17 * 8) / n, r * 0.27, 0, 0, 7);
      g.stroke();
      g.beginPath();
      g.ellipse(0, r * 0.55, (r * 0.09 * 8) / n, r * 0.19, 0, 0, 7);
      g.fill();
      for (let j = -1; j <= 1; j++) dot(j * r * 0.093, r * (j === 0 ? 0.95 : 0.89), r * (j === 0 ? 0.062 : 0.038));
      dot(0, r * 0.19, r * 0.037);
    }
    dot(0, 0, 0.096 * r);
    g.restore();
  };
  for (let i = 0; i < 4; i++) {
    g.translate(size, 0);
    g.rotate(Math.PI * 0.5);
    for (let x = 5; x < 640; x += 13) {
      dot(x, 8, 3);
      dot(x, 42, 2);
      if (x % 26 === 5) bloom(x, 26, 13, 5);
    }
    g.fillRect(0, 34, 640, 3);
    g.fillRect(0, 2, 640, 2);
  }
  if (variant === 0) {
    bloom(320, 320, 236, 16);
    for (let j = 0; j < 47; j++) {
      const u = (j * Math.PI * 2) / 47;
      dot(320 + Math.cos(u) * 58, 320 + Math.sin(u) * 58, 2.78);
      dot(320 + Math.cos(u) * 34, 320 + Math.sin(u) * 34, 1.56);
      dot(320 + Math.cos(2 * u) * 249, 320 + Math.sin(2 * u) * 249, 3.31);
    }
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      bloom(320 + 249 * Math.sin(a), 320 + 249 * Math.cos(a), 24, 7);
    }
    for (const x of [115, 525]) for (const y of [115, 525]) bloom(x, y, 66, 8);
  } else {
    const cells = variant === 1 ? 4 : 8;
    const spacing = 540 / cells;
    for (let i = 0; i < cells; i++)
      for (let j = 0; j < cells; j++) {
        const x = 50 + spacing * (i + 0.5),
          y = 50 + spacing * (j + 0.5);
        bloom(x, y, spacing * 0.48, variant === 1 ? 9 : 5);
        for (let a = 0; a < 4; a++) {
          g.save();
          g.translate(x, y);
          g.rotate(a * Math.PI * 0.5);
          for (let k = 0; k < 8; k++) dot((k / 16 - 0.5) * spacing, (k * spacing) / 16, spacing * 0.018);
          g.restore();
        }
        if (i && j) bloom(x - spacing * 0.5, y - spacing * 0.5, spacing * 0.19, 4);
      }
  }
  // Small gathered stitches feather the outlines. Fibres between the ties
  // barely take dye, creating a soft halo outside each resist mark.
  const mask = g.getImageData(0, 0, size, size).data;
  const out = g.createImageData(size, size);
  const { cos, sin } = Math;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = x + sin(0.15 * y + 0.07 * x) + 1.25 * sin(0.078 * y) + 1.7 * (rand() - 0.5);
      const b = y + sin(0.09 * x + 0.04 * y) + 1.17 * sin(0.16 * x) + 1.7 * (rand() - 0.5);
      let m = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
          m += (mask[4 * ((Math.round(b) + j) * size + Math.round(a) + i) + 3] ?? 0) / (9 * 255);
      const fiber = sin(2.91 * x) * 4 + cos(3 * y) * 5 + (rand() - 0.5) * 24;
      const wrinkles = sin(0.076 * x + 1.3 * sin(0.017 * y + 0.68 * sin(0.21 * x)));
      const blue =
        16 * sin(0.031 * x + sin(0.04 * y)) * sin(0.047 * y) + 9 * sin(0.017 * (x + y)) + fiber + 11 * wrinkles;
      const p = 4 * (y * size + x);
      const k = Math.min(1, m ** 0.62);
      out.data[p] = 12 + 222 * k + blue * 0.9;
      out.data[p + 1] = 36 + variant * 9 + (209 - variant * 9) * k + blue;
      out.data[p + 2] = 103 + variant * 8 + (135 - variant * 8) * k + blue * 1.3;
      out.data[p + 3] = 255;
    }
  g.putImageData(out, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map: tex,
    side: T.DoubleSide,
    roughness: 0.92,
    emissive: 0x7495cc,
    emissiveMap: tex,
    emissiveIntensity: 0.48,
  });
}

// The Shanghai sheet solver, adapted for rotated racks, sun projection,
// aerodynamic pressure in rack space and a shared moving wind field.
function panel(
  parent: T.Group,
  material: T.MeshStandardMaterial,
  offset: number,
  width: number,
  length: number,
  wet: number,
  porch = false,
) {
  const columns = porch ? 12 : 24,
    rows = porch ? 15 : 23,
    stride = columns + 1;
  const geom = new T.PlaneGeometry(width, length, columns, rows);
  const pos = geom.getAttribute("position") as T.BufferAttribute;
  pos.setUsage(T.DynamicDrawUsage);
  const p = pos.array as Float32Array;
  const links: number[] = [];
  const tints: number[] = [];
  material.vertexColors = true;
  function link(a: number, b: number, rest: number, stiffness: number) {
    const pin = b < stride;
    links.push(3 * a, 3 * b, rest, pin ? stiffness : 0.5 * stiffness, pin ? 0 : 0.5 * stiffness);
  }
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const k = j * stride + i,
        u = i / columns,
        v = j / rows,
        x = width * u;
      const slack = Math.abs(Math.sin(Math.PI * 3 * u));
      const fold = Math.sin(20 * x + 1.4 * v) + 0.42 * Math.cos(28 * x - 0.6 * v);
      pos.setXYZ(
        k,
        x + offset,
        2.54 - length * v - slack * 0.04,
        0.035 + 0.047 * slack * (1 + fold) + v * (0.19 + fold * 0.045),
      );
      const thread = 1 - 0.114 * Math.pow(1 - slack, 3) - 0.095 * Math.abs(fold);
      tints.push(thread, thread, thread);
      if (!j) continue;
      const dx = (width * (1.14 + 0.04 * Math.sin(24 * x))) / columns,
        dy = length / rows;
      link(k, k - stride, dy, 1);
      if (i) {
        link(k, k - 1, dx, 0.81);
        link(k, k - stride - 1, Math.hypot(dx, dy), 0.3);
      }
      if (i < columns) link(k, k - stride + 1, Math.hypot(dx, dy), 0.3);
      if (j >= 2) link(k, k - 2 * stride, dy * 2, 0.51);
      if (i >= 2) link(k, k - 2, dx * 1.96, 0.14);
    }
  geom.computeVertexNormals();
  geom.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const mesh = new T.Mesh(geom, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  const old = p.slice(),
    constraints = new Float32Array(links);
  function projectedLight() {
    const projection = new T.PlaneGeometry(width, length, columns, rows);
    const blue = new T.MeshBasicMaterial({
      map: material.map,
      color: 0x88acee,
      transparent: true,
      opacity: 0.073,
      forceSinglePass: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    parent.add(new T.Mesh(projection, blue));
    return projection.getAttribute("position");
  }
  const q = porch ? null : projectedLight();
  const dir = sun.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -parent.rotation.y);
  const first = 3 * stride;
  let elapsed = 0;
  return (time: number, dt: number) => {
    elapsed += Math.min(dt, 0.1);
    const h = 1 / 60;
    while (elapsed >= h) {
      elapsed -= h;
      const t = time - elapsed;
      const drag = 0.978 - wet * 0.012;
      const yaw = parent.rotation.y;
      const cx = parent.position.x + (offset + width * 0.5) * Math.cos(yaw);
      const cz = parent.position.z - (offset + width * 0.5) * Math.sin(yaw);
      const pressure = ((porch ? 4.8 : 17) * wind(cx, parent.position.y + 1.24, cz, t)) / (1 + 0.77 * wet);
      for (let k = first; k < p.length; k += 3) {
        const a = p[k] as number,
          b = p[k + 1] as number,
          c = p[k + 2] as number;
        const eddy = Math.sin(5 * a + 2.8 * b - 4 * t);
        const flutter = Math.sin(17 * a + 6 * b + 12 * t);
        const force =
          pressure *
          (0.78 + 0.24 * eddy + 0.14 * flutter) *
          Math.max(0.22, Math.abs(geom.getAttribute("normal").getZ(k / 3)));
        p[k] = a + (a - (old[k] as number)) * drag + h * h * (force * 0.1 + eddy * 0.6);
        p[k + 1] = b + (b - (old[k + 1] as number)) * drag + h * h * (-9.81 + force * 0.21);
        p[k + 2] = c + (c - (old[k + 2] as number)) * drag + h * h * (force + 0.84 * flutter + eddy);
        old[k] = a;
        old[k + 1] = b;
        old[k + 2] = c;
      }
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < constraints.length; i += 5) {
          const a = constraints[i] as number,
            b = constraints[i + 1] as number;
          const dx = (p[a] as number) - (p[b] as number),
            dy = (p[a + 1] as number) - (p[b + 1] as number),
            dz = (p[a + 2] as number) - (p[b + 2] as number);
          const stretch = 1 - (constraints[i + 2] as number) / Math.sqrt(dx * dx + dy * dy + dz * dz + 1e-12);
          const wa = (constraints[i + 3] as number) * stretch,
            wb = (constraints[i + 4] as number) * stretch;
          (p[a] as number) -= wa * dx;
          (p[b] as number) += wb * dx;
          (p[a + 1] as number) -= wa * dy;
          (p[b + 1] as number) += wb * dy;
          (p[a + 2] as number) -= wa * dz;
          (p[b + 2] as number) += wb * dz;
        }
        for (let i = first; i < p.length; i += 3) {
          const k = i % first;
          const dx = (p[i] as number) - (p[k] as number),
            dy = (p[i + 1] as number) - (p[k + 1] as number),
            dz = (p[i + 2] as number) - (p[k + 2] as number);
          const reach = ((length * Math.floor(i / first)) / rows) * 1.004;
          const f = reach / Math.sqrt(dx * dx + dy * dy + dz * dz + 1e-12);
          if (f < 1) {
            p[i] = (p[k] as number) + f * dx;
            p[i + 1] = (p[k + 1] as number) + f * dy;
            p[i + 2] = (p[k + 2] as number) + f * dz;
          }
          p[i + 2] = Math.min(porch ? 0.275 : length, Math.max(-0.08, p[i + 2] as number));
          p[i] = Math.min(offset + width + 0.04, Math.max(offset - 0.04, p[i] as number));
        }
      }
    }
    if (q)
      for (let i = 0; i < q.count; i++) {
        const l = pos.getY(i) / dir.y;
        q.setXYZ(i, pos.getX(i) - l * dir.x, 0.049, pos.getZ(i) - l * dir.z);
      }
    if (q) q.needsUpdate = true;
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  };
}

export function laundry(
  scene: T.Scene,
  m: Mason,
  block: (x: number, z: number, w: number, d: number, yaw?: number) => void,
) {
  const mats = [dye(0), dye(1), dye(2)];
  const steps: ((time: number, dt: number) => void)[] = [];
  function rack(x: number, z: number, width: number, yaw: number, reverse: boolean) {
    const group = new T.Group();
    group.position.set(x, 13, z);
    group.rotation.y = yaw;
    scene.add(group);
    m.place(x, 13, z, yaw);
    block(x, z, width, 0.24, yaw);
    m.rod([-width / 2 - 0.14, 2.54, 0], [width / 2 + 0.14, 2.54, 0], 0.029, 0xe2bc72);
    for (const u of [-width / 2, width / 2]) {
      m.rod([u, 0, 0], [u, 2.68, 0], 0.044, 0xd1a666, 0.033);
      for (let j = 1; j <= 8; j++) m.rod([u, j * 0.31, 0], [u, j * 0.31 + 0.016, 0], 0.046, 0x8e6e43);
      m.rod([u, 2.47, 0], [u, 2.59, 0], 0.047, 0x8b673c);
      m.rod([u, 0, 0], [u, 0.16, 0], 0.136, 0x8b8072, 0.1);
    }
    for (let i = 0; i < 2; i++) {
      const w = width * 0.5 - 0.19;
      const a = i === 0 ? -0.055 - w : 0.055;
      for (let k = 0; k <= 3; k++) m.box(a + (k * w) / 3, 2.555, 0.03, 0.025, 0.114, 0.043, 0xb38850);
      steps.push(
        panel(
          group,
          mats[reverse ? i + 1 : 1 - i] as T.MeshStandardMaterial,
          a,
          w,
          2.03 + 0.23 * i + (reverse ? 0.08 : 0),
          reverse ? 0.24 : 0.58,
        ),
      );
    }
    return group;
  }
  const left = rack(-2.63, 0.62, 3.54, 0.61, false);
  const right = rack(2.86, -2.3, 3.86, 0.35, true);
  const workshop = new T.Group();
  workshop.position.set(1.485, height(1.485, -41.2), -41.2);
  workshop.rotation.y = 1.556;
  scene.add(workshop);

  const craft = mats.map((mat, i) => panel(workshop, mat, i * 1.441 - 2.082, 1.303, 1.53 + 0.169 * i, 0.52, true));
  return (time: number, dt: number, x: number, z: number) => {
    const near = z > -18;
    left.visible = right.visible = near;
    if (near) for (const step of steps) step(time, dt);
    workshop.visible = Math.hypot(x - 1.485, z + 41.2) < 26;
    if (workshop.visible) for (const step of craft) step(time, dt);
  };
}

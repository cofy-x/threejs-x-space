import { Color, DynamicDrawUsage, Float32BufferAttribute, Mesh, PlaneGeometry, Sphere, Vector3 } from "three";
import type { World } from "../world";
import type { Surface } from "./material";
import { gust } from "./material.ts";

const height = 2.65;
const pole = -54;
const rows = 30;
const step = 1 / 60;

export function clip(w: World, x: number, y: number, z: number) {
  for (const sign of [-1, 1]) {
    w.box([x, y + 0.022, z + sign * 0.018], [0.015, 0.094, 0.013], 0xbb8d51, 0, -sign * 0.14);
  }
  w.rod([x - 0.012, y + 0.025, z], [x + 0.012, y + 0.025, z], 0.006, 0x665849);
}

// The top row wraps over the bamboo and returns a few centimeters down
// the sunward side. Keep this short, doubled band separate from the solver.
function fold(w: World, cotton: Surface, pos: Float32BufferAttribute, columns: number, tint: Color) {
  const cloth = new PlaneGeometry(1, 1, columns, 7);
  const n = cloth.getAttribute("position").count;
  const colors = new Float32BufferAttribute(new Float32Array(n * 3), 3);
  cloth.setAttribute("color", colors);
  cloth.setAttribute("flex", new Float32BufferAttribute(new Float32Array(n * 2), 2));
  const p = cloth.getAttribute("position");
  for (let i = 0; i <= columns; i++) {
    const x = pos.getX(i);
    const excess = 0.028 + 0.013 * Math.cos(x * 13) + 0.008 * Math.sin(x * 29);
    for (let j = 0; j <= 7; j++) {
      const k = j * (columns + 1) + i;
      const rad = ((Math.min(6, Math.max(1, j)) - 1) * Math.PI) / 5;
      const y = height + 0.025 * Math.sin(rad);
      const z = pole + 0.025 * Math.cos(rad);
      p.setXYZ(k, x, j === 0 ? pos.getY(i) : j === 7 ? height - excess : y, j === 0 ? pos.getZ(i) : z);
      cloth.getAttribute("uv").setXY(k, i / columns, 0.96 + j * 0.005);
      colors.setXYZ(k, tint.r, tint.g, tint.b);
    }
  }
  cloth.computeVertexNormals();
  const mesh = new Mesh(cloth, cotton.material);
  mesh.name = "Cotton return over bamboo";
  cotton.attach(mesh);
  w.scene.add(mesh);
}

function panel(
  w: World,
  cotton: Surface,
  x: number,
  width: number,
  length: number,
  wet: number,
  shelter = 1,
) {
  const columns = 3 * Math.round(width * 5);
  const stride = columns + 1;
  const geometry = new PlaneGeometry(width, length, columns, rows);
  const pos = geometry.getAttribute("position") as Float32BufferAttribute;
  const colors = new Float32BufferAttribute(new Float32Array(3 * pos.count), 3);
  geometry.setAttribute("color", colors);
  geometry.setAttribute("flex", new Float32BufferAttribute(new Float32Array(2 * pos.count), 2));
  const tint = new Color(shelter < 1 ? 0xc6d6d3 : wet > 0.5 ? 0xe8e7df : 0xf5f0df);
  const p = pos.array as Float32Array;
  pos.setUsage(DynamicDrawUsage);
  const horizontal = width / columns;
  const vertical = length / rows;
  const links: number[] = [];
  function link(a: number, b: number, rest: number, stiffness: number) {
    const pinned = b < stride;
    if (a < stride) return;
    links.push(3 * a, 3 * b, rest, pinned ? stiffness : 0.5 * stiffness, pinned ? 0 : 0.5 * stiffness);
  }
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= columns; i++) {
      const u = i / columns;
      const k = j * stride + i;
      const a = u * width;
      const stretch = Math.abs(Math.sin(u * Math.PI * 3));
      const hang = 0.049 * stretch * (0.68 + 0.29 * Math.sin(10.85 * u + wet));
      const crease = Math.sin(a * 21 + Math.sin(a * 7.5) + v * 1.18) + 0.5 * Math.sin(a * 11 - v);
      pos.setXYZ(
        k,
        x + a,
        height - v * length - hang,
        pole + 0.025 + (0.056 * stretch + 0.026 * v) * crease + stretch * 0.079,
      );
      const pucker = 0.5 + 0.5 * Math.cos(3.14 * 2 * 3 * u);
      const occlusion = 1 - 0.13 * pucker * Math.exp(-7 * v) - wet * 0.03 - 0.054 * Math.abs(crease);
      colors.setXYZ(k, tint.r * occlusion, tint.g * occlusion, tint.b * occlusion);
      if (!j) continue;
      const cross = horizontal * (1.116 + 0.063 * Math.cos(a * 6) + 0.028 * Math.sin(31 * a));
      const diagonal = Math.hypot(cross, vertical);
      link(k, k - stride, vertical, 1);
      if (i) {
        link(k, k - 1, cross, 0.83);
        link(k, k - stride - 1, diagonal, 0.23);
      }
      if (i < columns) link(k, k - stride + 1, diagonal, 0.23);
      if (j >= 2) link(k, k - 2 * stride, 2 * vertical, 0.41);
      if (i >= 2) link(k, k - 2, 1.95 * cross, 0.129);
    }
  }
  fold(w, cotton, pos, columns, tint);
  for (const i of [0, 1, 2, 3]) clip(w, x + (i * width) / 3, height, pole);
  const mesh = new Mesh(geometry, cotton.material);
  mesh.name = "Cotton sheet";
  cotton.attach(mesh);
  w.scene.add(mesh);
  geometry.boundingSphere = new Sphere(new Vector3(x + width * 0.5, 1.56, pole + 0.75), 2.55);

  const old = p.slice();
  const constraints = new Float32Array(links);
  const drag = 0.977 - wet * 0.012;
  const first = 3 * stride;
  function advance(t: number, event: number) {
    const push = gust(t - x * 0.28, event < 0 ? event : Math.max(0, event - 0.18 * (x + 1.65)));
    const flutter = 1.2 + 0.74 * Math.sin(t * 1.86 + x);
    const strength = (shelter * (flutter + 20.7 * push)) / (1 + 0.66 * wet);
    const h2 = step * step;
    // Pressure follows the incidence of the wind on the current surface.
    const normals = geometry.getAttribute("normal").array;
    for (let i = first; i < p.length; i += 3) {
      const a = p[i] as number,
        b = p[i + 1] as number,
        c = p[i + 2] as number;
      const eddy = Math.sin(a * 4.6 + 2.81 * b - t * 4.13);
      const flutter = Math.sin(a * 12.3 + b * 7 + t * 10.5);
      const angle = Math.max(0.26, Math.abs(normals[i + 2] as number));
      const pressure = strength * (0.96 + eddy * 0.28 + 0.15 * flutter) * angle;
      p[i] = a + (a - (old[i] as number)) * drag + h2 * (pressure * 0.22 + eddy * 0.61);
      p[i + 1] = b + (b - (old[i + 1] as number)) * drag + h2 * (-9.81 + 0.16 * pressure);
      p[i + 2] = c + (c - (old[i + 2] as number)) * drag + h2 * (pressure + 0.81 * flutter + eddy);
      old[i] = a;
      old[i + 1] = b;
      old[i + 2] = c;
    }
    for (let pass = 0; pass < 4; pass++) {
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
        (p[a + 1] as number) -= wa * dy;
        (p[a + 2] as number) -= wa * dz;
        (p[b] as number) += wb * dx;
        (p[b + 1] as number) += wb * dy;
        (p[b + 2] as number) += wb * dz;
      }
      for (let j = 1; j <= rows; j++) {
        const reach = vertical * j * 1.003;
        for (let k = 0; k < first; k += 3) {
          const i = j * first + k;
          // A long-range strain limit prevents the weight of later rows
          // from stretching the top while keeping the iteration count low.
          const dx = (p[i] as number) - (p[k] as number),
            dy = (p[i + 1] as number) - (p[k + 1] as number),
            dz = (p[i + 2] as number) - (p[k + 2] as number);
          const scale = reach / Math.sqrt(dx * dx + dy * dy + dz * dz + 1e-12);
          if (scale < 1) {
            p[i] = (p[k] as number) + scale * dx;
            p[i + 1] = (p[k + 1] as number) + scale * dy;
            p[i + 2] = (p[k + 2] as number) + scale * dz;
          }
          p[i + 1] = Math.max(0.027, p[i + 1] as number);
          p[i + 2] = Math.max(pole - 0.2, p[i + 2] as number);
          // Avoid the tea table beside the sheltered end of the rack.
          if (shelter < 1 && (p[i] as number) < -3.74 && (p[i + 1] as number) < 0.96) {
            p[i + 2] = Math.min(-53.72, p[i + 2] as number);
          }
        }
      }
    }
  }
  return { p, stride, geometry, advance };
}

type Panel = ReturnType<typeof panel>;

function separate(left: Panel, right: Panel) {
  // Test the opposing hems at the same and adjacent rows.
  for (let j = 1; j <= rows; j++) {
    const a = 3 * ((j + 1) * left.stride - 1);
    for (let k = Math.max(1, j - 2); k <= Math.min(rows, j + 2); k++) {
      const b = 3 * k * right.stride;
      if (
        Math.abs((right.p[b + 1] as number) - (left.p[a + 1] as number)) > 0.081 ||
        Math.abs((right.p[b + 2] as number) - (left.p[a + 2] as number)) > 0.065
      )
        continue;
      const inset = 0.5 * ((left.p[a] as number) + 0.015 - (right.p[b] as number));
      if (inset > 0) {
        (left.p[a] as number) -= inset;
        (right.p[b] as number) += inset;
      }
    }
  }
}

export function sheets(w: World, cotton: Surface) {
  w.rod([-5.02, height, pole], [1.59, height, pole], 0.023, 0xc5a265, 0.019);
  for (const x of [-4.89, 1.49]) {
    w.rod([x, 0, pole], [x, height + 0.102, pole], 0.031, 0x95784f, 0.019);
    w.rod([x, height - 0.025, pole], [x, height + 0.045, pole], 0.034, 0x574632);
    for (let j = 0; j < 7; j++) {
      const y = j * 0.35 + 0.2;
      w.rod([x, y, pole], [x, y + 0.018, pole], 0.034 - j * 0.0018, 0x796343);
    }
    w.block(x, pole, 0.13);
  }
  for (let x = -4.65; x < -3; x += 0.35) w.block(x, pole + 0.13, 0.21);
  const sheltered = panel(w, cotton, -4.63, 1.68, 2.36, 0.98, 0.18);
  const left = panel(w, cotton, -2.9, 1.79, 2.5, 0.69);
  const right = panel(w, cotton, -1.05, 2.23, 2.58, 0.08);
  let elapsed = 0;
  return (t: number, dt: number, event: number) => {
    elapsed += Math.min(0.1, dt);
    if (elapsed < step) return;
    while (elapsed >= step) {
      elapsed -= step;
      sheltered.advance(t - elapsed, event - elapsed);
      left.advance(t - elapsed, event - elapsed);
      right.advance(t - elapsed, event - elapsed);
      separate(sheltered, left);
      separate(left, right);
    }
    for (const sheet of [sheltered, left, right]) {
      sheet.geometry.getAttribute("position").needsUpdate = true;
      sheet.geometry.computeVertexNormals();
    }
  };
}

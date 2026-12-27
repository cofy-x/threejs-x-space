import * as T from "three";
import { random } from "../world.ts";

type Kind = "leaves" | "reed" | "meadow" | "flowers" | "grain";
const { sin, cos, PI } = Math;

// Four silhouettes per texture. Each blade starts at its own stem node.
// A few pixels around the edge keep the neighbours out of the first mip levels.
export function spray(kind: Kind) {
  const canvas = document.createElement("canvas");
  const side = kind === "flowers" ? 512 : 768;
  canvas.width = canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw Error("Unable to draw the foliage");
  const g = context;
  g.scale(side / 1024, side / 1024);
  const rand = random(132);
  function stalk(x: number, y: number, cx: number, cy: number, tx: number, ty: number, w: number, c: string) {
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(cx, cy, tx, ty);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }

  function leaves(form: number) {
    for (let k = 0; k < 15; k++) {
      const dx = (k % 2 ? 1 : -1) * rand() * 213;
      const h = 138 + rand() * Math.sqrt(104000 - dx ** 2);
      const kink = 0.25 + (form % 2) * 0.39;
      stalk(256, 509, 256 + dx * kink, 508 - h * 0.5, 256 + dx, 508 - h, 2.8, "#988871");
      for (let j = 0; j < 53; j++) {
        const t = 0.16 + rand() * 0.84;
        const x = 256 + dx * t * (t + 2 * kink * (1 - t)) + (rand() - 0.5) * 49;
        const y = 508 - h * t + (rand() - 0.5) * 34;
        g.save();
        g.translate(x, y);
        g.rotate((j % 2 ? 1 : -1) * (0.29 + 1.53 * rand()) + dx * 0.003);
        const length = 10 + rand() * 12;
        const w = 6 + rand() * 7.5;
        const c = 153 + rand() * 57 + 42 * t;
        g.fillStyle = `rgb(${c},${c + 4},${c - 17})`;
        g.beginPath();
        g.moveTo(0, length);
        g.quadraticCurveTo(w * 1.37, 0, 1, -length);
        g.quadraticCurveTo(-w, -length * 0.23, 0, length);
        g.fill();
        g.fillStyle = "#fff8ae87";
        g.fillRect(-0.5, -length * 0.6, 1.4, length * 1.45);
        g.restore();
      }
    }
  }
  function daisy(form: number) {
    const petals = form % 2 ? 8 : 5;
    for (let j = 0; j < 12 + 5 * form; j++) {
      const x = 40 + rand() * 428;
      const y = 29 + rand() * 243 + Math.abs(x - 256) * 0.24;
      const base = 256 + (rand() - 0.5) * 260;
      stalk(base, 521, (x + base) * 0.5 + 33, y + 100, x, y, 2.47, "#788449");
      const scale = 4.9 + rand() * 5.6;
      const angle = rand() * 6.28;
      g.fillStyle = rand() < 0.29 ? "#ffbf51" : "#fffaf0";
      for (let k = 0; k < petals; k++) {
        const a = (2 * PI * k) / petals + angle;
        g.beginPath();
        g.ellipse(x + scale * cos(a), y + scale * 0.73 * sin(a), scale * 0.91, scale * 0.5, a, 0, 7);
        g.fill();
      }
      g.fillStyle = "#d98521";
      g.beginPath();
      g.arc(x, y, scale * 0.49, 0, 7);
      g.fill();
    }
  }

  function plume(x: number, y: number, dx: number, length: number, grain: boolean) {
    // The panicle has a curved axis with diverging feathery spikes.
    const c = grain ? "#ffebbc" : "#fff8ec";
    const reach = (grain ? 16 : 27) * (rand() > 0.5 ? 1 : -1);
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      const px = x + dx * t + reach * t * t,
        py = y - t * length;
      const spread = sin(t * PI) ** 0.62;
      const end = px + dx * 0.23 + reach * t * 0.38 + (rand() - 0.5) * (grain ? 24 : 48) * spread;
      const tip = py - length * (0.14 + rand() * 0.2) * spread;
      stalk(px, py, (end + px) * 0.5, py - 3, end, tip, grain ? 3.7 : 2.46, rand() < 0.43 ? c : "#edd4ab");
    }
    stalk(x, y, x + dx * 0.5, y - length * 0.5, x + dx + reach, y - length, 2.2, c);
  }
  function grass(form: number) {
    const reed = kind === "reed",
      grain = kind === "grain";
    const tint = g.createLinearGradient(0, 503, 0, reed ? 138 : 219);
    tint.addColorStop(0, "#776543");
    tint.addColorStop(0.58, grain ? "#e9cb85" : "#e4e4bd");
    tint.addColorStop(1, "#fbfff0");
    const count = reed ? 4 + form : grain ? 43 : 14 + form * 2;
    for (let j = 0; j < count; j++) {
      const base = 256 + (rand() - 0.5) * (reed ? 254 : grain ? 378 : 312);
      const height = reed ? 218 + rand() * 146 : grain ? 295 + rand() * 120 : 181 + rand() ** 1.24 * 253;
      const bend = (rand() - 0.5) * (grain ? 85 : 114);
      if (reed || grain || (form === 2 && j % 4 === 0)) {
        stalk(
          base,
          512,
          base,
          512 - height * 0.5,
          base + bend,
          512 - height,
          grain ? 3.5 : reed ? 5.1 : 2.6,
          grain ? "#efdfab" : "#dbe0ae",
        );
        if (grain || height > 277) plume(base + bend, 513 - height, bend * 0.27, reed ? 117 : 66, !reed);
      }
      const tips = reed ? 7 : grain ? 5 : 7;
      for (let k = 0; k < tips; k++) {
        const t = reed || grain ? 0.03 + ((reed ? 0.686 : 0.84) * (k + rand())) / tips : 0;
        const x = base + bend * t * t;
        const y = 511 - height * t;
        const fan = k % 2 ? 1 : -1;
        const reach = fan * (reed ? 52 + rand() * 78 : grain ? 22 + rand() * 44 : 16 + rand() * 88);
        const h = reed ? 96 + rand() * 63 : grain ? 67 + rand() * 51 : height * (0.79 + 0.34 * rand());
        const droop = reed ? 0.31 + 0.77 * rand() : grain ? 0.1 + 0.73 * rand() : 0.03 + 0.55 * rand();
        const w = reed ? 9 + rand() * 7 : grain ? 7 + rand() * 4 : 3.5 + rand() * 6.6;
        const tx = Math.max(8, Math.min(501, x + reach)),
          ty = y - h * (1 - droop);
        const cx = x + reach * (reed ? 0.34 : 0.014);
        g.beginPath();
        g.moveTo(x - w * 0.25, y);
        g.quadraticCurveTo(cx - w * 0.58, y - h, tx, ty);
        g.quadraticCurveTo(cx + w * 0.55, y - h + w * 0.68, x + w * 0.25, y);
        g.fillStyle = rand() < 0.081 ? "#d6ae73" : tint;
        g.fill();
        if (reed || k === 2) stalk(x, y, cx, y - h + w * 0.3, tx, ty, 1.52, "#fffae98b");
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(512 * (i % 2), 512 * Math.floor(i / 2));
    g.beginPath();
    g.rect(5, 5, 502, 503);
    g.clip();
    if (kind === "leaves") leaves(i);
    else if (kind === "flowers") daisy(i);
    else grass(i);
    g.restore();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// Looking down at the wet margin exposes plants edge-on. Give each sedge
// its own curved ribbons here, with wide bases and pointed, overhanging tips.
export function sedges() {
  const rand = random(619);
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let j = 0; j < 15; j++) {
    const a = j * 2.4,
      dx = cos(a),
      dz = sin(a);
    const root = rand() * 0.21,
      h = 0.35 + rand() * 0.49,
      arc = 0.19 + rand() * 0.46;
    const start = p.length / 3;
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      const r = root + t * t * arc;
      const w = 0.028 * (1 - t * t);
      for (const side of [-1, 1]) {
        p.push(r * dx + w * dz * side, h * (t * 1.75 - t * t * 0.99), r * dz - w * dx * side);
        uv.push((side + 1) * 0.5, t);
      }
      const v = start + i * 2;
      if (i) indices.push(v - 2, v - 1, v);
      if (i > 0 && i < 3) indices.push(v - 1, v + 1, v);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

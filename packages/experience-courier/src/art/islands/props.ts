import * as T from "three";
import type { XYZ } from "../layout.ts";
import { posy } from "./botany.ts";
import {
  BRASS,
  type Batch,
  CREME,
  IRON,
  O,
  OAK,
  PATINA,
  POST,
  type Random,
  TAU,
  WALNUT,
  type XZ,
} from "./workshop.ts";

export function flowerpot(g: Batch, r: Random, [x, y, z]: XYZ, size: number, color?: number) {
  const clay = r.pick([0xa64521, 0xbd532d, 0xa4573d, 0x904824, 0x487567]);
  g.cylinder("tile", clay, [x, y + size * 0.433, z], size * 0.36, size * 0.873, 12, size * 0.538);
  g.cylinder("tile", clay, [x, y + size * 0.792, z], size * 0.579, size * 0.161, 12);
  g.cylinder("rock", 0x483322, [x, y + size * 0.882, z], size * 0.486, 0.029, 11);
  posy(g, r, [x, y + size * 0.844, z], size * 0.956, false, color);
  g.contact([x, y + 0.004, z], size * 0.864, size * 0.824);
}

export function fence(g: Batch, r: Random, path: XZ[], rope = false, height = 0.617) {
  let prev: XZ | null = null;
  for (const [x, z] of path) {
    const h = height * r.between(0.95, 1.026);
    g.box("wood", WALNUT, [x, h * 0.455, z], [0.109, h * 1.062, 0.118], [0, r.between(-0.08, 0.07), 0]);
    g.box("iron", IRON, [x, 0.054, z], [0.145, 0.145, 0.155]);
    g.box("brass", 0xbe8b51, [x, h, z], [0.136, 0.049, 0.141]);
    g.contact([x, 0.004, z], 0.286, 0.258, 0.81);
    if (prev) {
      const [a, b] = prev;
      if (rope) {
        g.tube(
          "rope",
          0x99653d,
          [
            [a, 0.82 * h, b],
            [(x + a) * 0.5, h * 0.54, (z + b) * 0.5],
            [x, 0.82 * h, z],
          ],
          0.033,
          6,
        );
      } else {
        for (const f of [0.33, 0.757]) {
          g.beam("wood", OAK, [a, h * f, b], [x, h * f, z], 0.079, 0.083);
        }
      }
    }
    prev = [x, z];
  }
}

export function lantern(g: Batch, x: number, z: number, height = 1.94) {
  g.cylinder("iron", IRON, [x, 0.162, z], 0.156, 0.387, 10, 0.097);
  g.cylinder("iron", 0x274248, [x, height * 0.47, z], 0.069, height * 0.891, 11, 0.048);
  g.cylinder("brass", BRASS, [x, 0.35, z], 0.116, 0.062, 10);
  g.cylinder("brass", BRASS, [x, height - 0.251, z], 0.101, 0.064, 10);
  g.cylinder("iron", IRON, [x, height - 0.196, z], 0.118, 0.112, 6, 0.151);
  g.cylinder("lamp", 0xffcb72, [x, height, z], 0.137, 0.317, 6, 0.185);
  g.cylinder("iron", IRON, [x, height + 0.225, z], 0.264, 0.134, 6, 0.083);
  g.cylinder("brass", BRASS, [x, height + 0.304, z], 0.081, 0.034, 8, 0.063);
  g.cylinder("iron", IRON, [x, height + 0.361, z], 0.047, 0.093, 7, 0.014);
  for (let i = 0; i < 6; i++) {
    const dx = Math.sin((i * TAU) / 6),
      dz = Math.cos((i * TAU) / 6);
    g.rod(
      "iron",
      IRON,
      [x + dx * 0.14, height - 0.15, z + dz * 0.14],
      [x + dx * 0.189, height + 0.152, z + dz * 0.189],
      0.016,
      5,
    );
  }
  g.contact([x, 0.003, z], 0.321, 0.266);
}

export function crate(g: Batch, r: Random, pos: XYZ, size = 1, angle = 0) {
  g.local(
    pos,
    [0, angle, 0],
    () => {
      for (let j = 0; j < 4; j++) {
        g.box(
          "wood",
          r.pick([0x84502f, 0x9b603a, 0x895035, 0x91512c]),
          [0, j * 0.125 + 0.062, 0],
          [0.657, 0.121, 0.534],
        );
      }
      for (const i of [-1, 1]) {
        g.box("wood", 0xad7643, [i * 0.301, 0.52, 0], [0.074, 0.043, 0.559]);
        for (const j of [-1, 1]) {
          g.box("wood", 0xb16d3c, [i * 0.301, 0.264, j * 0.257], [0.073, 0.542, 0.064]);
          g.box("iron", IRON, [i * 0.301, 0.473, j * 0.258], [0.09, 0.082, 0.076]);
        }
        for (const y of [0.044, 0.473]) {
          g.box("wood", 0xaa6f3d, [0, y, i * 0.278], [0.558, 0.071, 0.061]);
        }
        g.beam("wood", 0xc78a4d, [-0.254, 0.073, i * 0.274], [0.254, 0.448, i * 0.274], 0.064, 0.039);
      }
      g.box("paper", CREME, [0.175, 0.226, 0.281], [0.127, 0.105, 0.008], [0, 0, -0.16]);
      g.contact([0, 0.002, 0], 0.636, 0.526);
    },
    [size, size, size],
  );
}

export function ropeCoil(g: Batch, pos: XYZ, radius: number) {
  for (let i = 0; i < 4; i++) {
    g.hoop(
      "rope",
      i % 2 === 0 ? 0xb08957 : 0xb79967,
      [pos[0], pos[1] + 0.021 + i * 0.004, pos[2]],
      radius * (1 - i * 0.189),
      0.022,
      13,
    );
  }
}

export function pennant(g: Batch, [x, y, z]: XYZ, width = 0.89, h = 0.481, tint = POST) {
  // Face the broad side of the cloth toward the road. Only the hem is fixed.
  const band = (i: number, fy: number): XYZ => {
    const u = i / 8;
    return [
      x + u * width,
      y - fy * h - u * (0.065 + 0.047 * Math.sin(u * 4.61)),
      z + u * 0.152 + 0.046 * Math.sin(u * 8.43),
    ];
  };
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 3; j++) {
      const k = j === 0 ? 0 : j === 1 ? 0.39 : 0.61;
      const l = j === 0 ? 0.39 : j === 1 ? 0.61 : 1;
      const d = i * 0.021;
      g.face(
        "cloth",
        j === 1 ? CREME : tint,
        [band(i, k), band(i, l), band(i + 1, l), band(i + 1, k)],
        [1, 0.92, 0.91, 1],
        [d, d, d + 0.021, d + 0.021],
      );
    }
  }
}

/** Printed enamel makers' marks. Use a deterministic patina at print scale. */
export function sign(
  group: T.Group,
  r: Random,
  at: XYZ,
  width: number,
  height: number,
  text: string,
  angle = 0,
) {
  if (typeof document === "undefined") return;
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = Math.round((512 * height) / width);
  const c = surface.getContext("2d");
  if (!c) return;
  const w = surface.width,
    h = surface.height;
  c.fillStyle = "#18373a";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#eabe6f";
  c.lineWidth = 4;
  c.strokeRect(6, 6, w - 12, h - 12);
  c.lineWidth = 2;
  c.strokeRect(13, 13, w - 26, h - 26);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `bold ${Math.round(h * 0.528)}px Georgia, serif`;
  c.fillStyle = "#ffe6ab";
  c.fillText(text, w / 2, h * 0.535, w - 69);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(w / 2 + s * (w / 2 - 24), h / 2, 5.5, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 550; i++) {
    c.fillStyle = i % 2 ? "#ffd89638" : "#132e3240";
    c.fillRect(r.next() * w, r.next() * h, r.next() * 5, r.next() * 3);
  }
  const tex = new T.CanvasTexture(surface);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const plate = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.184 }),
  );
  plate.receiveShadow = true;
  plate.position.set(...at);
  plate.rotation.y = angle;
  group.add(plate);
}

export function bench(g: Batch, at: XYZ, angle: number) {
  g.local(at, [0, angle, 0], () => {
    for (let j = 0; j < 4; j++) {
      g.box("wood", j % 2 ? 0x87502a : OAK, [0, 0.39, j * 0.118 - 0.172], [1.327, 0.067, 0.104]);
    }
    for (const h of [0.575, 0.719]) {
      g.box("wood", 0x975f36, [0, h, -0.253], [1.318, 0.124, 0.062], [-0.171, 0, 0]);
    }
    for (const x of [-0.48, 0.48]) {
      g.beam("paint", PATINA, [x, -0.04, -0.132], [x, 0.815, -0.316], 0.065, 0.064);
      g.beam("paint", PATINA, [x, -0.04, 0.203], [x, 0.381, 0.122], 0.064, 0.064);
      g.box("iron", IRON, [x, 0.326, 0], [0.068, 0.067, 0.455]);
    }
    g.contact(O, 0.846, 0.545);
  });
}

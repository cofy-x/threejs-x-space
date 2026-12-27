import * as T from "three";
import type { Paint, Point, World } from "../world";

// All sections are authored from the pavement looking at the frontage.
// +z is toward the passer-by, x runs along the brickwork.
export function frontage(w: World, x: number, z: number, yaw: number) {
  const c = Math.round(Math.cos(yaw));
  const s = Math.round(Math.sin(yaw));
  function at(u: number, v: number, d: number): Point {
    return [x + u * c + d * s, v, z + d * c - u * s];
  }
  return {
    w,
    at,
    yaw,
    box(
      u: number,
      v: number,
      d: number,
      width: number,
      height: number,
      depth: number,
      paint: Paint,
      pitch = 0,
      roll = 0,
    ) {
      w.box(at(u, v, d), [width, height, depth], paint, yaw, pitch, roll);
    },
    rod(a: Point, b: Point, radius: number, paint: Paint, end = radius) {
      w.rod(at(...a), at(...b), radius, paint, end);
    },
    roof(u: number, v: number, d: number, width: number, depth: number) {
      const [rx, , rz] = at(u, v, d);
      w.roof(rx, rz, c ? width : depth, c ? depth : width, v);
    },
    block(u: number, d: number, width: number, depth: number) {
      const [rx, , rz] = at(u, 0, d);
      w.wall(rx, rz, c ? width : depth, c ? depth : width);
    },
  };
}

export type Front = ReturnType<typeof frontage>;

export function noise(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Painted household signs and old red paper are part of the scene.
export function lettering(label: string, background: string, paint: string, vertical = false) {
  const c = document.createElement("canvas");
  const letters = Array.from(label);
  c.width = vertical ? 96 : 96 * letters.length;
  c.height = vertical ? 96 * letters.length : 96;
  const p = c.getContext("2d");
  if (!p) throw new Error("Canvas 2D unavailable");
  const rng = noise(label.charCodeAt(0));
  p.fillStyle = background;
  p.fillRect(0, 0, c.width, c.height);
  p.strokeStyle = p.fillStyle = paint;
  p.lineWidth = 2;
  if (!vertical) p.strokeRect(4, 4, c.width - 8, c.height - 8);
  p.textAlign = "center";
  p.textBaseline = "middle";
  p.font = 'bold 75px "Kaiti SC", KaiTi, STKaiti, serif';
  letters.forEach((letter, i) => {
    p.save();
    p.translate((vertical ? 0 : i * 96) + 48, (vertical ? i * 96 : 0) + 49);
    p.rotate((rng() - 0.5) * 0.072);
    p.fillText(letter, 0, 0);
    p.restore();
  });
  for (let i = 0; i < c.width * c.height * 0.073; i++) {
    p.globalAlpha = 0.09 + rng() * 0.28;
    p.fillStyle = rng() < 0.4 ? "#a9976d" : background;
    p.fillRect(rng() * c.width, rng() * c.height, 1 + rng() * 1.5, 1 + rng() * 4);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.82 });
}

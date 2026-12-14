import { CanvasTexture, SRGBColorSpace } from "three";

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// One square of the atlas represents a small forked twig. Pine fascicles
// and broad leaves have different growth habits, densities and silhouettes.
export function sprigs() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot create leaf textures.");
  const ctx = context;
  const rand = randomStream(67815);
  const line = (x: number, y: number, u: number, v: number, w: number, ink: string) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  };

  function needles(x: number, y: number, a: number) {
    for (let i = 0; i < 69; i++) {
      const t = a + (rand() - 0.5) * 3.3;
      const l = 27 + rand() * 47;
      const green = 75 + Math.round(rand() * 92);
      const ink = `rgb(${green * 0.76},${green},${green * 0.58})`;
      const u = x + l * Math.sin(t),
        v = y - l * Math.cos(t);
      line(x, y, u, v, 1.15 + rand() * 1.96, ink);
      line(x, y, u + 3, v - 2, 1.4, ink);
    }
  }

  function leaf(x: number, y: number, a: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    const l = 22 + rand() * 35,
      w = l * (0.12 + rand() * 0.23);
    const g = 89 + Math.round(rand() * 112);
    ctx.fillStyle = `rgb(${g * (0.5 + rand() * 0.36)},${g},${g * (0.21 + rand() * 0.32)})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * 1.6, -l * 0.34, w * 0.54, -l * 0.87, 0, -l);
    ctx.bezierCurveTo(-w * 0.4, -l * 0.86, -w * 1.9, -l * 0.46, 0, 0);
    ctx.fill();
    line(0, 0, 0, -l * 0.93, 1.4, "rgba(232,232,151,.55)");
    ctx.restore();
  }

  for (let type = 0; type < 6; type++) {
    ctx.save();
    ctx.translate((type % 3) * 512, type < 3 ? 0 : 512);
    ctx.beginPath();
    ctx.rect(2, 2, 508, 508);
    ctx.clip();
    const pine = type < 3;
    const count = pine ? 11 + type * 2 : 7 + type;
    const bend = ((type % 3) - 1) * 0.135;
    const stem = (t: number) => 251 + 71 * t * bend + Math.sin(t * 4) * 9;
    for (let k = 0; k < 9; ++k) {
      line(stem(k / 9), 511 - k * 40, stem((k + 1) / 9), 510 - k * 40 - 40, 8 - k * 0.72, "#564631");
    }
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      const a = (i % 2 === 0 ? -1 : 1) * (0.38 + rand() * 0.78);
      const l = (140 + rand() * 115) * (1 - 0.55 * f);
      const root = stem(f * 0.74);
      const joint = 465 - f * 253;
      const x = Math.min(427, Math.max(84, root + Math.sin(a) * l));
      const y = Math.max(83, joint - l * (0.35 + 0.63 * Math.cos(a)));
      const u = root + (x - root) * 0.6,
        v = joint + (y - joint) * 0.42;
      line(root, joint, u, v, 3.7, "#645137");
      line(u, v, x, y, 2.1, "#60563b");
      if (pine) {
        needles(x, y, a * 0.36);
        needles(0.65 * x + 0.35 * u, 0.65 * y + 0.35 * v, a * 0.51);
      } else {
        for (let j = 0; j < 13; j++) {
          const f = j / 12;
          const angle = a + (j % 2 === 0 ? 1 : -1) * (0.44 + rand() * 1.54);
          const rootX = u + (x - u) * f,
            rootY = v + (y - v) * f;
          const size = 14 + rand() * 32;
          const tx = rootX + size * Math.sin(angle),
            ty = rootY - size * Math.cos(angle);
          line(rootX, rootY, tx, ty, 1.6, "#606038");
          leaf(tx, ty, angle + rand() - 0.5);
          if (j % 3) leaf(tx, ty, a + rand() - 0.5);
        }
      }
    }
    ctx.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

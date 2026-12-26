import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { random } from "./material";

function canvas(size: number) {
  const image = document.createElement("canvas");
  image.width = image.height = size;
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("Unable to paint the plane tree.");
  const map = new CanvasTexture(image);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return { ctx, map };
}

export function bark() {
  const size = 512;
  const { ctx, map } = canvas(size);
  map.wrapS = map.wrapT = RepeatWrapping;
  const pixels = ctx.createImageData(size, size);
  const pick = random(9634);
  const noise = new Float32Array(65536);
  for (let i = 0; i < noise.length; i++) noise[i] = pick(-1, 1);
  function sample(x: number, y: number, f: number) {
    const i = Math.floor(x * f),
      j = Math.floor(y * f),
      a = x * f - i,
      b = y * f - j;
    const s = a * a * (3 - 2 * a),
      t = b * b * (3 - 2 * b);
    const u = i & (f - 1),
      v = (i + 1) & (f - 1),
      m = (j & (f - 1)) * 256,
      n = ((j + 1) & (f - 1)) * 256;
    return (
      ((noise[m + u] as number) * (1 - s) + (noise[m + v] as number) * s) * (1 - t) +
      ((noise[n + u] as number) * (1 - s) + (noise[n + v] as number) * s) * t
    );
  }
  const colors = [
    [73, 66, 51],
    [108, 102, 78],
    [144, 136, 107],
    [177, 164, 133],
    [202, 188, 155],
  ];
  for (let p = 0; p < size * size; p++) {
    const x = (p % size) / size,
      y = Math.floor(p / size) / size;
    const a = x + 0.023 * sample(x, y, 16) + 0.004 * sample(x, y, 64);
    const b = y + 0.022 * sample(y, x, 8) + 0.005 * sample(y, x, 64);
    const grain = sample(x, y, 128);
    const n =
      sample(a, b, 8) +
      0.38 * sample(a, b, 16) +
      0.17 * sample(a, b, 32) +
      0.091 * sample(a, b, 64) +
      0.048 * grain;
    const v = 2.45 + 2.36 * n;
    const dye = colors[Math.max(0, Math.min(4, Math.floor(v)))] ?? [116, 112, 91];
    const edge = v - Math.floor(v);
    const weather =
      16 * sample(x, y, 4) + 18 * grain + pick(-13, 13) + (edge < 0.057 ? -35 : edge > 0.94 ? 18 : 0);
    for (let c = 0; c < 3; c++) pixels.data[4 * p + c] = (dye[c] as number) + weather;
    pixels.data[4 * p + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return map;
}

// Two cells on one atlas. A cut-out five-lobed blade and a garden spear leaf.
// Geometry supplies the changing azimuth, camber and independent colour.
export function leaves() {
  const { ctx, map } = canvas(512);
  const pick = random(5112);
  const line = (x: number, y: number, u: number, v: number, w: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  for (const broad of [true, false]) {
    ctx.save();
    ctx.scale(0.5, 1);
    ctx.translate(broad ? 0 : 512, 0);
    line(256, 509, 248, 365, 9, "#cfad61");
    ctx.beginPath();
    ctx.moveTo(252, 418);
    if (broad) {
      const contour: [number, number][] = [
        [204, 436],
        [152, 456],
        [130, 436],
        [73, 433],
        [97, 399],
        [59, 393],
        [24, 366],
        [105, 343],
        [137, 318],
        [91, 312],
        [57, 276],
        [6, 257],
        [49, 231],
        [30, 191],
        [36, 125],
        [88, 168],
        [130, 169],
        [181, 215],
        [160, 141],
        [186, 159],
        [197, 84],
        [220, 98],
        [253, 11],
        [290, 116],
        [322, 89],
        [315, 153],
        [343, 134],
        [334, 221],
        [371, 176],
        [395, 186],
        [449, 131],
        [449, 213],
        [491, 196],
        [478, 243],
        [505, 237],
        [457, 286],
        [386, 312],
        [373, 336],
        [474, 367],
        [439, 385],
        [475, 415],
        [420, 418],
        [393, 448],
        [326, 449],
      ];
      for (const [u, v] of contour) ctx.lineTo(u, v);
    } else {
      ctx.bezierCurveTo(-60, 404, 18, 189, 259, 9);
      ctx.bezierCurveTo(474, 195, 555, 424, 252, 418);
    }
    ctx.closePath();
    const fill = ctx.createLinearGradient(210, 420, 290, 20);
    fill.addColorStop(0, "#b0bb87");
    fill.addColorStop(0.3, "#e4ecc5");
    fill.addColorStop(1, "#fff6c7");
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "#d8ce82";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();
    for (let i = 0; i < 2300; i++) {
      ctx.fillStyle = i % 2 ? "#61623621" : "#f4e99b28";
      ctx.fillRect(pick(0, 512), pick(0, 458), pick(1, 5), pick(1, 4));
    }
    for (const [x, y] of (broad
      ? [
          [36, 125],
          [24, 366],
          [253, 11],
          [449, 131],
          [474, 367],
        ]
      : [[259, 9]]) as [number, number][]) {
      const dx = x - 252,
        dy = y - 414;
      for (let t = 0.16; t < 0.91; t += 0.16) {
        for (const sign of [-1, 1]) {
          line(
            252 + dx * t,
            414 + dy * t,
            252 + dx * (t + 0.17) + sign * dy * (broad ? 0.28 : 0.61),
            414 + dy * (t + 0.17) - sign * dx * 0.28,
            1.77,
            "#ecebb493",
          );
        }
      }
      line(252, 414, x, y, broad ? 4 : 7, "#fff4b7bb");
    }
    ctx.restore();
  }
  return map;
}

// Dried cotton retains thin diagonal creases under the much larger folds
// solved on the CPU. Each short crease tapers away at both ends.
export function cotton() {
  const size = 768;
  const { ctx, map } = canvas(size);
  const pick = random(1996);
  ctx.fillStyle = "#edeae3";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 450; i++) {
    const a = pick(0, size),
      b = pick(0, size);
    const h = pick(13, 121);
    const r = pick(1.5, 10);
    const dir = pick() < 0.5 ? pick(-0.78, 0.78) : pick(0, Math.PI * 2);
    ctx.save();
    ctx.translate(a, b);
    ctx.rotate(dir);
    ctx.scale(r, h);
    const g = ctx.createLinearGradient(-1, 0, 1, 0);
    g.addColorStop(0, "#c4bdba00");
    g.addColorStop(0.39, "#82797248");
    g.addColorStop(0.54, "#fffff59a");
    g.addColorStop(1, "#fffcf400");
    ctx.fillStyle = g;
    ctx.globalAlpha = pick(0.19, 0.64);
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(1.83, pick(-0.28, 0.29), 0, 1);
    ctx.quadraticCurveTo(-1.89, pick(-0.27, 0.36), 0, -1);
    ctx.fill();
    ctx.restore();
  }
  const pixels = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const grain = pick(-4, 4) + (i % 2 ? 3 : -3) + (Math.floor(i / size) % 2 ? 2 : -2);
    for (let k = 0; k < 3; k++) (pixels.data[4 * i + k] as number) += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  return map;
}

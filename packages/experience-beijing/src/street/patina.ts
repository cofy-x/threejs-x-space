import * as T from "three";
import { noise, type Front } from "./frame";

// Bake wear in drum UVs. Oxide runs below the two reinforcing hoops, and
// soot accumulates nearest the charging door and rim.
export function steel() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 384;
  const p = c.getContext("2d");
  if (!p) throw new Error("Canvas 2D unavailable");
  const rng = noise(981);
  const picture = p.createImageData(c.width, c.height);
  const field = Float32Array.from({ length: 256 * 256 }, rng);
  const sample = (i: number, j: number) => field[(i & 255) + ((j & 255) << 8)] ?? 0;
  function grain(u: number, v: number, frequency: number) {
    const x = u * frequency,
      y = v * frequency * 0.5;
    const i = Math.floor(x),
      j = Math.floor(y);
    const dx = x - i,
      dy = y - j;
    const a = sample(i, j) * (1 - dx) + sample(i + 1, j) * dx;
    const b = sample(i, j + 1) * (1 - dx) + sample(i + 1, j + 1) * dx;
    return a + (b - a) * dy;
  }
  const smooth = T.MathUtils.smoothstep;
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < c.width; i++) {
      const u = i / c.width,
        v = j / c.height;
      const drip = grain(u, v * 0.12, 215);
      const texture =
        grain(u, v, 19) * 0.46 + grain(u, v, 78) * 0.29 + grain(u, v, 190) * 0.135 + rng() * 0.115;
      const band = Math.min(Math.abs(v - 0.306), Math.abs(v - 0.71));
      const pitting = smooth(texture + drip * 0.226 + 0.071 * Math.exp(-band * 12), 0.552, 0.691);
      const black = Math.max(0, 0.19 - v, smooth(v, 0.9, 1));
      const base = (31 + 31 * texture + 17 * rng()) * (1 - 0.73 * black);
      const iron = base * (0.53 + pitting * 1.87);
      const shade = 0.98 - 0.68 * smooth(texture + 0.23 - v, 0.53, 0.76);
      picture.data.set(
        [iron * shade, base * (0.84 + 0.32 * pitting) * shade, base * (0.89 - 0.08 * pitting) * shade, 255],
        (j * c.width + i) * 4,
      );
    }
  p.putImageData(picture, 0, 0);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.006, metalness: 0.41, roughness: 0.73 });
}

export function paper(notice = false) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = notice ? 512 : 259;
  const p = c.getContext("2d");
  if (!p) throw new Error("Canvas 2D unavailable");
  const rng = noise(799);
  p.fillStyle = notice ? "#c8bfa3" : "#d0bd94";
  p.fillRect(0, 0, c.width, c.height);
  p.fillStyle = notice ? "#972a20" : "#382f25";
  p.font = 'bold 57px KaiTi, "Kaiti SC", serif';
  p.textAlign = "center";
  p.fillText(notice ? "通　知" : "北京日报", 192, 72);
  p.fillRect(18, 86, 348, 3);
  p.fillStyle = "#514234";
  if (notice) {
    p.textAlign = "left";
    p.font = '28px KaiTi, "Kaiti SC", serif';
    [
      "各位居民：",
      "　　入冬以后，请注意",
      "用火安全，及时清理房",
      "前屋后堆放的杂物。",
      "　　保持胡同整洁，勿",
      "在路边泼水，以免结冰。",
    ].forEach((line, i) => p.fillText(line, 34, 136 + i * 43));
    p.font = '23px KaiTi, "Kaiti SC", serif';
    p.fillText("居民委员会", 218, 427);
    p.fillText("一九九二年十一月", 148, 461);
    p.strokeStyle = "#963829";
    p.lineWidth = 2;
    p.beginPath();
    p.arc(281, 426, 43, 0, Math.PI * 2);
    p.stroke();
    p.fillStyle = "#963829";
    p.fillText("★", 269, 436);
  } else {
    p.font = 'bold 21px KaiTi, "Kaiti SC", serif';
    p.fillText("冬储大白菜陆续上市", 192, 117);
    p.fillRect(20, 131, 63, 51);
    for (let j = 0; j < 21; j++)
      for (let i = 0; i < 4; i++) {
        if (j < 10 && i === 0) continue;
        const x = 21 + 88 * i,
          y = 131 + j * 5.61;
        for (let k = 0; k < 14; k++) p.fillRect(x + k * 5.62, y, 3.98, rng() * 2.7 + 1.1);
      }
  }
  p.fillStyle = "#74603d";
  for (let i = 0; i < 8700; i++) {
    p.globalAlpha = rng() * 0.25;
    p.fillRect(rng() * 384, rng() * c.height, rng() * 2, rng() * 4);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.89 });
}

export function notices(f: Front, material: T.Material) {
  const { box, w } = f;
  box(0, 1.689, 0.044, 0.73, 0.871, 0.086, w.mat("wood", 0x5f4831));
  box(0, 1.688, 0.09, 0.649, 0.792, 0.021, 0x958168);
  box(0.049, 1.716, 0.108, 0.439, 0.551, 0.009, 0xb55136, 0, -0.037);
  box(-0.018, 1.687, 0.117, 0.482, 0.642, 0.008, material, 0, 0.034);
  box(0, 2.135, 0.084, 0.811, 0.042, 0.187, 0x675644, 0.163);
  box(0, 2.164, 0.093, 0.793, 0.022, 0.187, 0xe0e6ee, 0.14);
  for (const x of [-0.219, 0.17])
    for (const y of [1.4, 1.973]) w.ball(f.at(x, y, 0.126), [0.017, 0.017, 0.009], 0x312a23);
}

export function vine(f: Front, height: number, seed: number) {
  const { rod } = f;
  const random = noise(seed);
  rod([0.167, 0.071, 0.057], [0.041, height * 0.61, 0.065], 0.015, 0x513829, 0.012);
  rod([0.041, height * 0.61, 0.065], [-0.059, height * 0.741, 0.083], 0.012, 0x513829);
  rod([-0.059, height * 0.741, 0.083], [0, height, 0.146], 0.012, 0x513829);
  for (const side of [-1, 1]) {
    let u = 0,
      y = height;
    for (let j = 0; j < 18; j++) {
      const x = u + side * (0.042 + 0.107 * random());
      const h = y + 0.1 * (random() - 0.52);
      rod([u, y, 0.147], [x, h, 0.147], 0.011, 0x4d3b2b, 0.009);
      if (random() < 0.38) rod([u, y + 0.012, 0.147], [x, h + 0.012, 0.147], 0.006, 0xd8dfe8);
      if (random() < 0.7) {
        let a = x,
          b = h;
        const length = 2 + random() * 6;
        for (let i = 0; i < length; i++) {
          const dx = a + (random() - 0.42) * 0.101;
          const dy = b - 0.026 - random() * 0.126;
          rod([a, b, 0.138], [dx, dy, 0.138], 0.005, 0x5a422e, 0.003);
          if (random() < 0.62)
            rod([dx, dy, 0.138], [dx + 0.127 * (random() - 0.5), dy - 0.076, 0.158], 0.002, 0x715138);
          a = dx;
          b = dy;
        }
      }
      u = x;
      y = h;
    }
  }
}

// Old repointing and dirty meltwater collect below caps and near the base.
// One shared sheet, stretched and cropped by the varying lengths of wall.
export function runoff() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const p = c.getContext("2d");
  if (!p) throw new Error("Canvas 2D unavailable");
  const rng = noise(7041);
  for (let i = 0; i < 135; i++) {
    const x = rng() * 512;
    const y = rng() < 0.38 ? 0 : 256;
    const r = 8 + rng() ** 2 * 51;
    const wash = p.createRadialGradient(x, y, 0, x, y, r);
    wash.addColorStop(0, "rgba(32,19,7,.32)");
    wash.addColorStop(1, "rgba(52,34,17,0)");
    p.fillStyle = wash;
    p.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 169; i++) {
    const length = 14 + rng() ** 3 * 148;
    const shade = p.createLinearGradient(0, 0, 0, length);
    shade.addColorStop(0, "rgba(28,25,23,.45)");
    shade.addColorStop(1, "rgba(48,30,21,0)");
    p.fillStyle = shade;
    p.fillRect(512 * rng(), 0, 0.3 + rng() ** 2 * 5, length);
  }
  for (let i = 0; i < 14606; i++) {
    const y = rng() ** 3;
    p.fillStyle = rng() > 0.27 ? "#241c15" : "#51463c";
    p.globalAlpha = (1 - y) * rng() * 0.23;
    p.fillRect(512 * rng(), rng() > 0.5 ? y * 186 : 256 - y * 102, 0.36 + rng() * 1.48, 0.8 + rng() * 2.13);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.78 });
}

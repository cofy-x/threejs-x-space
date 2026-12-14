import { CanvasTexture, SRGBColorSpace } from "three";

const size = 1024;
function rect(x: number, y: number, w: number, h: number) {
  return { x, y, width: w, height: h, u: x / size, v: 1 - (y + h) / size, w: w / size, h: h / size };
}

// Margins keep the atlas usable with mipmapping at street-view distances.
export const regions = {
  fan: rect(8, 8, 496, 496),
  grille: rect(520, 8, 496, 172),
  plate: rect(520, 192, 496, 252),
  panel: rect(520, 456, 290, 146),
  vents: rect(824, 456, 190, 348),
  address: rect(8, 520, 154, 496),
  id: rect(176, 520, 150, 408),
  tag: rect(342, 520, 156, 200),
  caution: rect(520, 616, 290, 368),
  inspection: rect(342, 736, 156, 260),
};
export type Decal = keyof typeof regions;

export function makeAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot draw street details");

  function badge(id: Decal, background: string, draw: (w: number, h: number) => void) {
    if (!ctx) return;
    const { x, y, width, height } = regions[id];
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = background;
    ctx.fillRect(-5, -5, width + 10, height + 10);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    draw(width, height);
    ctx.restore();
  }

  function text(value: string, x: number, y: number, height: number, ink: string) {
    if (!ctx) return;
    ctx.font = `bold ${height}px sans-serif`;
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }

  badge("fan", "#d8d5c8", (w, h) => {
    ctx.translate(w / 2, h / 2);
    const shade = ctx.createRadialGradient(0, 0, 8, 0, 0, 235);
    shade.addColorStop(0, "#171915");
    shade.addColorStop(0.7, "#3a3835");
    shade.addColorStop(1, "#0d1113");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, 235, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#555454";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-50, 0);
      ctx.bezierCurveTo(-80, -200, -102, -230, 84, -203);
      ctx.bezierCurveTo(151, -152, 12, -171, 52, 0);
      ctx.fill();
      ctx.rotate((Math.PI * 2) / 3);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#b7b4a7";
    ctx.shadowColor = "rgba(0,0,0,.9)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.lineTo(0, 237);
      ctx.stroke();
      ctx.rotate(Math.PI / 7);
    }
    for (let i = 1; i <= 14; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, i * 14 + 39, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#aba99e";
    ctx.beginPath();
    ctx.arc(0, 0, 43, 0, Math.PI * 2);
    ctx.fill();
  });

  badge("grille", "#15151a", (w, h) => {
    ctx.lineWidth = 2.7;
    ctx.strokeStyle = "#897e74";
    for (let i = -h; i < w + h; i += 13) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
      ctx.stroke();
    }
  });

  badge("plate", "#e7e6d6", (w, h) => {
    ctx.strokeStyle = "#a6a598";
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    text("SUGINAMI   502", w / 2, 56, 36, "#263f31");
    text("72-45", w / 2, 162, 132, "#263f31");
    for (const x of [51, w - 51]) {
      ctx.fillStyle = "#665e53";
      ctx.beginPath();
      ctx.arc(x, 45, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  badge("panel", "#dddcd7", (w) => {
    ctx.fillStyle = "#8d5549";
    ctx.fillRect(0, 0, w, 54);
    text("S  /  17", w / 2, 29, 36, "#ece3cf");
    ctx.fillStyle = "#796d61";
    for (let i = 0; i < 5; i++) ctx.fillRect(5, 70 + i * 14, w - 20 - (i % 3) * 20, 6);
  });
  badge("vents", "#cbc8b8", (w, h) => {
    for (let i = 7; i < h; i += 15) {
      ctx.fillStyle = "#534c47";
      ctx.fillRect(0, i, w, 9);
      ctx.fillStyle = "#323531";
      ctx.fillRect(0, i, w, 4);
    }
    ctx.fillStyle = "#afa799";
    for (let i = 12; i < w; i += 54) ctx.fillRect(i, 0, 5, h);
  });
  badge("address", "#265e64", (w, h) => {
    ctx.strokeStyle = "#bcbca2";
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    text("3", w / 2, 70, 76, "#efdec0");
    text("—", w / 2, 130, 65, "#efdec0");
    text("16", w / 2, 206, 88, "#efdec0");
    ctx.translate(w / 2, 358);
    ctx.rotate(Math.PI / 2);
    text("SUGINAMI", 0, -13, 30, "#efdec0");
    text("TOKYO", 0, 26, 22, "#efdec0");
  });
  badge("id", "#cbc5b1", (w, h) => {
    ctx.fillStyle = "#29313a";
    ctx.fillRect(7, 7, w - 14, 56);
    text("T  4", w / 2, 37, 34, "#d9d4c4");
    for (let i = 0; i < 4; i++) text("2418".charAt(i), w / 2, 108 + i * 81, 72, "#34383d");
    ctx.strokeStyle = "#585957";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  badge("tag", "#9d9c89", (w, h) => {
    ctx.fillStyle = "#4f5050";
    ctx.fillRect(3, 5, w - 6, 40);
    text("0185", w / 2, 27, 27, "#bcb9ac");
    text("10", w / 2, 93, 78, "#383c39");
    ctx.fillStyle = "#505553";
    for (let i = 12; i < w; i += 16) ctx.fillRect(i, h - 54, 8, 45);
  });
  badge("caution", "#d5a63d", (w, h) => {
    ctx.fillStyle = "#242529";
    ctx.transform(1, -0.7, 0, 1, 0, 0);
    for (let i = 0; i < h + w; i += 110) ctx.fillRect(0, i, w, 54);
  });
  badge("inspection", "#c2bcb0", (w, h) => {
    ctx.fillStyle = "#af6147";
    ctx.fillRect(0, 0, w, 64);
    text("6.6", w / 2, 33, 48, "#e7dfcd");
    text("905", w / 2, 126, 61, "#373838");
    ctx.fillStyle = "#545451";
    for (let i = 0; i < 6; i++) ctx.fillRect(9, h - 88 + 14 * i, 134, 6);
  });

  // Uneven dirt and fading across paper, paint and metal alike.
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = i % 3 ? "rgba(72,52,39,.09)" : "rgba(255,250,245,.08)";
    ctx.fillRect((i * 673) % size, (i * 377 + Math.sin(i) * 73) % size, 1 + (i % 5), 1 + (i % 4));
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** The same vein pattern is stretched over the individually folded leaf blades. */
export function makeVeins() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot draw leaf veins");
  const gradient = ctx.createLinearGradient(0, 0, 128, 0);
  for (const t of [0, 1]) gradient.addColorStop(t, "#d6dab3");
  gradient.addColorStop(0.34, "#ecf0de");
  gradient.addColorStop(0.5, "#d0d5c2");
  gradient.addColorStop(0.66, "#f2f4df");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = "rgba(255,255,239,.55)";
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const y = 30 + i * 23 + sign * 6;
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(64 + sign * 34, y - 12, 64 + sign * 69, y - 63);
      ctx.lineWidth = 1.75;
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#fffde1";
  ctx.beginPath();
  ctx.moveTo(61, 256);
  ctx.lineTo(64, 0);
  ctx.lineTo(67, 256);
  ctx.fill();
  ctx.fillStyle = "rgba(101,82,42,.21)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 671.7) % 128, (i * 927.9) % 256, 0.46 * (i % 6), 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from "three";
import type { World } from "../world";
import type { Rect } from "./geometry";

function atlas(
  width: number,
  height: number,
  rows: number,
  paint: (ctx: CanvasRenderingContext2D, id: number) => void
) {
  const canvas = document.createElement("canvas");
  canvas.width = width * 4;
  canvas.height = height * rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to draw the residential window textures.");
  for (let i = 0; i < 4 * rows; i++) {
    ctx.save();
    ctx.translate((i % 4) * width, Math.floor(i / 4) * height);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    paint(ctx, i);
    ctx.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function cell(i: number, rows = 4): Rect {
  const u = i % 4,
    v = rows - Math.floor(i / 4) - 1;
  return [(u + 0.02) / 4, (v + 0.03) / rows, (u + 0.98) / 4, (v + 0.97) / rows];
}

function windowLight(ctx: CanvasRenderingContext2D, i: number) {
  const x = 57 + ((i * 37) % 145);
  const gradient = ctx.createRadialGradient(x, 54, 4, 133, 46, 246);
  if (i < 8) {
    gradient.addColorStop(0, i % 3 ? "#ffdfab" : "#ffc479");
    gradient.addColorStop(0.58, i % 3 ? "#d08e56" : "#d1773c");
    gradient.addColorStop(1, "#81401d");
  } else if (i < 12) {
    gradient.addColorStop(0, i === 10 ? "#9faba9" : "#d79f64");
    gradient.addColorStop(1, i === 10 ? "#304152" : "#351e15");
  } else {
    gradient.addColorStop(0, "#181e2d");
    gradient.addColorStop(1, "#040611");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  // Light attenuates unevenly through the folds in the curtains.
  if (i % 3) {
    for (let u = 0; u < 256; u++) {
      const wave = Math.sin(u * 0.33 + 1.1 * Math.sin(i + u * 0.16));
      ctx.fillStyle = `rgba(32, 13, 8, ${0.12 + wave * 0.09 + Math.cos(u * 0.49) * 0.03})`;
      ctx.fillRect(u, 0, 1, 256);
    }
    ctx.fillStyle = i < 12 ? "rgba(255,237,183,0.36)" : "rgba(103,124,142,0.24)";
    ctx.fillRect(106 + ((i * 17) % 30), 0, 2, 256);
  }

  // A sill plant seen through translucent paper.
  if (i === 1 || i === 4 || i === 8) {
    ctx.filter = "blur(4px)";
    ctx.fillStyle = "rgba(47,23,12,.41)";
    ctx.fillRect(195, 211, 35, 55);
    ctx.fillRect(211, 143, 3, 96);
    for (let j = 0; j < 7; j++) {
      const side = j % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(212 + 12 * side, 134 + j * 10, 19, 7, -0.5 * side, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.filter = "none";
  }
  ctx.fillStyle = "rgba(20,12,9,0.36)";
  if (i % 4 === 0 || i % 4 === 3) {
    ctx.filter = "blur(3px)";
    ctx.fillRect(0, 177 + i * 3, 96, 100);
    ctx.fillRect(18, 138 + i * 3, 27, 40);
    ctx.fillRect(53, 157 + i * 3, 18, 25);
    ctx.filter = "none";
  }
  if (i % 3 === 0 && i < 12) {
    ctx.fillRect(x, 0, 2, 51);
    ctx.beginPath();
    ctx.ellipse(x + 1, 51, 22, 13, 0, Math.PI, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "rgba(255,243,192,0.78)";
    ctx.beginPath();
    ctx.ellipse(x + 1, 52, 20, 2.5, 0, 0, 2 * Math.PI);
    ctx.fill();
  }

  // Half-lowered blinds, pull cords and the occasional crooked slat.
  if ([4, 6, 10, 13].includes(i)) {
    const drop = i === 6 ? 208 : i === 10 ? 99 : 72;
    ctx.fillStyle = "rgba(36,21,17,.32)";
    ctx.fillRect(0, 0, 256, drop);
    for (let y = drop; y > 0; y -= 9) {
      ctx.fillStyle = "rgba(25,14,9,.55)";
      ctx.fillRect(0, y, 256, 3);
      ctx.fillStyle = "rgba(233,211,171,.16)";
      ctx.fillRect(0, y - 2, 256, 2);
    }
    ctx.fillStyle = "rgba(36,22,14,.51)";
    for (const x of [23, 231]) ctx.fillRect(x, 0, 1.5, drop);
    ctx.fillRect(0, drop, 256, 5);
    ctx.fillRect(12, 0, 1.4, drop + 26);
    ctx.fillRect(10, drop + 26, 5, 7);
  }

  if (i === 1 || i === 9 || i === 11) {
    // Light escapes through the narrow gap where two curtains meet.
    const center = i === 1 ? 155 : 102;
    const seam = ctx.createLinearGradient(center - 23, 0, center + 27, 0);
    seam.addColorStop(0, "rgba(32,12,5,0)");
    seam.addColorStop(0.35, "rgba(24,12,8,.66)");
    seam.addColorStop(0.38, "rgba(255,241,193,.78)");
    seam.addColorStop(0.43, "rgba(255,250,220,.89)");
    seam.addColorStop(0.46, "rgba(24,14,12,.56)");
    seam.addColorStop(1, "rgba(32,12,5,0)");
    ctx.fillStyle = seam;
    ctx.fillRect(center - 23, 0, 50, 256);
  }
  // Occlusion at the jambs and the top edge.
  const shade = ctx.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, "rgba(5,2,1,.54)");
  shade.addColorStop(0.18, "rgba(5,2,1,0)");
  shade.addColorStop(1, "rgba(5,2,1,.26)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);
  for (const x0 of [0, 256]) {
    const edge = ctx.createLinearGradient(x0, 0, x0 ? 230 : 26, 0);
    edge.addColorStop(0, "rgba(8,5,3,0.42)");
    edge.addColorStop(1, "rgba(8,5,3,0)");
    ctx.fillStyle = edge;
    ctx.fillRect(Math.min(x0, 230), 0, 26, 256);
  }
}

const surnames = [
  "KATO",
  "ITO",
  "HONDA",
  "WATANABE",
  "MORI",
  "KIMURA",
  "ISHII",
  "SATO",
  "IKEDA",
  "TANAKA",
  "ARAI",
  "FUJITA",
  "HAYASHI",
  "INOUE",
  "HARA",
  "NOMURA",
  "MIURA",
  "ABE",
  "SUZUKI",
  "SOMA",
  "KANEKO",
  "OKA",
  "HOSHI",
  "YOSHIDA",
];

function nameplate(ctx: CanvasRenderingContext2D, i: number) {
  const light = i % 3 === 1;
  ctx.fillStyle = light ? "#e2dacb" : "#322d29";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = ctx.fillStyle = light ? "#3f3831" : "#d8ceba";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(11, 10, 234, 76);
  ctx.textAlign = "center";
  ctx.font = "bold 29px serif";
  ctx.fillText(surnames[i] ?? "", 128, 46);
  ctx.font = "19px sans-serif";
  ctx.fillText(`3–16–${1 + i}`, 128, 73);
}

export function finishes({ surfaces }: World) {
  return {
    ivy: new MeshStandardMaterial({ vertexColors: true, roughness: 0.49, side: DoubleSide }),
    wood: new MeshStandardMaterial({ ...surfaces.wood, vertexColors: true }),
    concrete: new MeshStandardMaterial({ ...surfaces.concrete, vertexColors: true }),
    gutter: new MeshStandardMaterial({ ...surfaces.gutter, vertexColors: true }),
    block: new MeshStandardMaterial({ ...surfaces.block, vertexColors: true }),
    plaster: new MeshStandardMaterial({ ...surfaces.plaster, vertexColors: true }),
    tile: new MeshStandardMaterial({ ...surfaces.tile, vertexColors: true }),
    metal: new MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.28,
      roughness: 0.64,
      roughnessMap: surfaces.concrete.roughnessMap,
      bumpMap: surfaces.concrete.bumpMap,
      bumpScale: 0.112,
    }),
    glass: new MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffedd7,
      emissiveIntensity: 1.82,
      emissiveMap: atlas(256, 256, 4, windowLight),
      roughness: 0.23,
    }),
    plaque: new MeshStandardMaterial({
      vertexColors: true,
      map: atlas(256, 96, 6, nameplate),
      roughness: 0.39,
    }),
    lantern: new MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffbf72,
      emissiveIntensity: 4.8,
      roughness: 0.42,
    }),
  };
}

export type Finishes = ReturnType<typeof finishes>;

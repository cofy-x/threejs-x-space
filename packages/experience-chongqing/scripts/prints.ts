import { numbers, regions, side } from "../src/street/regions";

// The glyphs are part of the shop and residential artwork. Baking them
// avoids depending on each visitor having the right fonts installed.
function atlas(random: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Unable to paint the street details");
  const ctx = c;
  function rect(x: number, y: number, w: number, h: number, fill: string | CanvasGradient) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  function print(s: string, x: number, y: number, size: number, ink: string, width?: number) {
    ctx.font = `bold ${size}px "Kaiti SC", "STKaiti", KaiTi, "Microsoft Yahei", sans-serif`;
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(s, x, y, width ?? side);
  }
  function panel(name: string, fill: string, draw: (w: number, h: number) => void) {
    const r = regions[name];
    if (!r) throw new Error(`Unknown decal ${name}`);
    const [x, y, w, h] = r;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    rect(0, 0, w, h, fill);
    draw(w, h);
    ctx.restore();
  }

  // An assortment of backlit rooms, some with drawn curtains. The shadows
  // of furniture sit behind the translucent cloth and independent ironwork.
  for (let n = 0; n < 8; n++) {
    panel(`room${n}`, "#342227", (w, h) => {
      const lightX = 80 + random() * 350;
      const dim = n < 3;
      const shade = ctx.createRadialGradient(lightX, 120, 22, lightX, 120, 440);
      shade.addColorStop(0, dim ? "#37404b" : "#fffdef");
      shade.addColorStop(0.52, dim ? "#17232f" : "#daa277");
      shade.addColorStop(1, dim ? "#0e141a" : "#5f3e30");
      rect(0, 0, w, h, shade);
      ctx.filter = "blur(3px)";
      const dark = dim ? "#090e15" : "#482c22";
      const cupboard = random() < 0.5 ? -65 : 364;
      rect(cupboard, 208, 200, 320, dark);
      for (let i = 0; i < 6; i++) {
        const height = random() * 64 + 15;
        rect(cupboard + 29 * i, 212 - height, 14 + random() * 14, height, dark);
      }
      rect(0, 400, 512, 112, dark);
      for (let i = 0; i < 8; i++) {
        const x = random() * 490,
          dy = random() * 40 + 30;
        rect(x, 410 - dy, 26, dy, dark);
        rect(x + 6, 395 - dy, 11, 16, dark);
      }
      if (!dim && n % 2 === 0) {
        rect(lightX - 2, 0, 4, 81, dark);
        rect(lightX - 47, 78, 94, 17, dark);
        rect(lightX - 38, 94, 76, 16, "#fff6e1");
      }
      ctx.filter = "none";
      const l = random() * 0.56,
        r = 0.65 + random() * 0.35;
      for (let i = 0; i < w; i += 2) {
        if (n % 3 && i / w > l && i / w < r) continue;
        const intensity = Math.sin(i * 0.15 + n + Math.sin(i * 0.041) * 1.5) * 0.25 + 0.55;
        ctx.globalAlpha = 0.2 + intensity * 0.56;
        rect(i, 0, 2, h, dim ? "#414953" : "#ffe7bc");
        ctx.globalAlpha = 0.06 + 0.4 * (1 - intensity);
        rect(i, 0, 2, h, "#1d1114");
      }
      ctx.globalAlpha = 1;
      const rim = ctx.createRadialGradient(256, 192, 138, 256, 210, 300);
      rim.addColorStop(0, "rgba(33,21,20,0)");
      rim.addColorStop(1, "rgba(15,10,12,.61)");
      rect(0, 0, w, h, rim);
      for (let i = 0; i < 350; i++) {
        rect(random() * w, random() * h, 1, random() * 49, "rgba(233,240,255,.044)");
      }
    });
  }
  panel("fascia", "#8f211b", (w, h) => {
    ctx.strokeStyle = "#efcf95";
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    print("山 城", 148, 88, 68, "#fce7ba");
    print("· 老 店 ·", 148, 159, 44, "#fce7ba");
    rect(270, 36, 3, 160, "#e6c595");
    ctx.shadowColor = "#3d1915";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 4;
    print("梯 坎 小 面", 768, 121, 182, "#fff4d1", 884);
  });
  panel("blade", "#f3db9b", (w, h) => {
    ctx.strokeStyle = "#a5301c";
    ctx.lineWidth = 9;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    print("重 庆", w / 2, 106, 76, "#8f211b");
    print("小", w / 2, 302, 208, "#b6281c");
    print("面", w / 2, 532, 208, "#b6281c");
    print("豌杂 · 牛肉", w / 2, 690, 39, "#8f211b");
  });
  panel("menu", "#253e39", (w) => {
    print("老 味 道", w / 2, 55, 58, "#fcd9a4");
    rect(26, 97, w - 52, 3, "#ecc69a");
    const dishes = ["麻辣小面", "豌杂面", "红烧牛肉面", "肥肠面", "酸辣粉", "卤蛋"];
    const prices = [8, 12, 18, 16, 10, 2];
    dishes.forEach((dish, i) => {
      const y = 137 + i * 59;
      print(dish, 156, y, 46, "#efeddf");
      print(`${prices[i]} 元`, w - 100, y, 39, "#ffe8a1");
    });
  });
  panel("tiles", "#85837d", () => {
    for (let x = 0; x < 512; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        const k = 188 + Math.floor(random() * 37);
        rect(x, y, 62, 62, `rgb(${k},${k - 3},${k - 16})`);
        rect(x, y, 62, 2, "#efead4");
        rect(x, y + 60, 62, 2, "#aaab93");
      }
    }
  });
  panel("fan", "#bdb8a6", (w, h) => {
    ctx.translate(w / 2, h / 2);
    const shade = ctx.createRadialGradient(0, 0, 16, 0, 0, 244);
    shade.addColorStop(0, "#151819");
    shade.addColorStop(0.7, "#2a3230");
    shade.addColorStop(1, "#090d13");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, 246, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c3bfaf";
    ctx.shadowColor = "#0c1010";
    ctx.lineWidth = 4;
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.lineTo(0, 238);
      ctx.stroke();
      ctx.rotate(Math.PI / 7);
      ctx.beginPath();
      ctx.arc(0, 0, 45 + i * 15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fillStyle = "#afac9d";
    ctx.fill();
  });
  panel("slats", "#c6c5b1", (w, h) => {
    for (let y = 8; y < h; y += 18) {
      rect(0, y, w, 10, "#6d6a61");
      rect(0, y, w, 6, "#363939");
    }
    for (let x = 14; x < w; x += 63) rect(x, 0, 6, h, "#c6c5b1");
  });
  panel("label", "#c7c3b8", (w, h) => {
    rect(0, 0, w, 44, "#9f4830");
    print("AIR    920", w / 2, 23, 29, "#fff8ec");
    for (let y = 53; y < h; y += 15) rect(12, y, random() * 126 + 77, 6, "#696868");
  });
  panel("dial", "#d3d0b7", (w) => {
    print("kW·h", w / 2, 42, 53, "#353635");
    rect(16, 78, w - 32, 55, "#202023");
    print("2 6 0 3 5", w / 2, 108, 40, "#ebe4d8");
    rect(29, 153, 180, 8, "#595758");
  });
  numbers.forEach((n) => {
    panel(`no${n}`, "#185889", (w, h) => {
      ctx.strokeStyle = "#e3dfd1";
      ctx.lineWidth = 4;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      print("枇 杷 巷", w / 2, 40, 37, "#f0ebdd");
      print(n.toString(), w / 2, 111, 93, "#f0ebdd");
    });
  });
  panel("street", "#194f78", (w, h) => {
    ctx.strokeStyle = "#e2e2d6";
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    print("枇 杷 巷", w / 2, 66, 87, "#faf1da");
    print("P I P A    X I A N G", w / 2, 133, 26, "#e6e1cd");
    for (let x = 0; x < w; x++) {
      const wear = Math.max(0, Math.sin(0.076 * x) * 6 + Math.cos(0.21 * x) * 2);
      rect(x, h, 1, -wear * (1 + random()), "#8b623f");
      if (x % 4 === 0) rect(x, 0, 1, 22 + 125 * random(), "rgba(137,90,65,.23)");
    }
    for (const x of [27, w - 27]) {
      ctx.beginPath();
      ctx.arc(x, 85, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#b9a286";
      ctx.fill();
    }
  });
  panel("seal", "#ad2320", (w, h) => print("福", w / 2, h / 2, 151, "#f7c350"));
  panel("spring", "#9c2c1f", (w, h) => print("平安", w / 2, h / 2, 83, "#f7c350"));
  panel("advert", "#dbccab", (w) => {
    print("疏 通", w / 2, 48, 63, "#b03623");
    print("管 道", w / 2, 117, 63, "#272526");
    rect(11, 164, w - 24, 6, "#272526");
    print("上门维修", w / 2, 195, 35, "#272526");
    print("58·09·27", w / 2, 236, 32, "#272526");
  });
  panel("paper", "#d9cdb3", (w, h) => {
    print("社区通知", w / 2, 42, 46, "#a22a24");
    rect(13, 78, w - 26, 4, "#9e463d");
    for (let y = 106; y < h - 61; y += 18) {
      for (let x = 18; x < w - 17 - random() * 51; x += 14) {
        rect(x, y, 10, 10, "#776e5b");
        rect(x + 2, y + random() * 6, 6, 4, "#b7af9d");
      }
    }
    ctx.strokeStyle = "rgba(160,41,40,.7)";
    ctx.beginPath();
    ctx.arc(w - 61, h - 61, 42, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.stroke();
    print("★", w - 61, h - 59, 42, "#c65949");
  });
  // Rain streaks and patches of chalked-out enamel across all surfaces.
  const pixels = ctx.getImageData(0, 0, side, side);
  const data = pixels.data;
  for (let x = 0; x < side; x++) {
    let dirt = random();
    for (let y = 0; y < side; y++) {
      const i = (x + y * side) * 4;
      if (random() > 0.986) dirt = random();
      const k = (random() - 0.55) * 21 - 33 * dirt ** 5;
      data[i] = (data[i] ?? 0) + k;
      data[i + 1] = (data[i + 1] ?? 0) + k;
      data[i + 2] = (data[i + 2] ?? 0) + k;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

let seed = 314;
const preview = atlas(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
document.body.appendChild(preview);
const link = document.querySelector("a");
if (link) {
  link.href = preview.toDataURL("image/webp", 0.76);
  link.download = "prints.webp";
}

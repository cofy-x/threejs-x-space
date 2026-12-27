import { random } from "../world.ts";

// Brush washes in a small atlas. All edges are inset for trilinear sampling.
// The long bands are painted separately, to fit the proportions of the lintel.
export function murals(g: CanvasRenderingContext2D) {
  const rand = random(1687);
  g.save();
  g.translate(512, 512);
  function frame(y: number, h: number, color: string) {
    g.strokeStyle = color;
    for (const d of [7, 15]) {
      g.lineWidth = d === 7 ? 5 : 1.75;
      g.strokeRect(d, y + d, 512 - 2 * d, h - 2 * d);
    }
    for (let j = 0; j < 4; j++) {
      g.save();
      g.translate(j % 2 ? 512 : 0, y + (j < 2 ? 0 : h));
      g.scale(j % 2 ? -1 : 1, j < 2 ? 1 : -1);
      g.beginPath();
      g.moveTo(15, 44);
      g.lineTo(23, 44);
      g.lineTo(23, 23);
      g.lineTo(44, 23);
      g.lineTo(44, 15);
      g.moveTo(23, 32);
      g.lineTo(32, 32);
      g.lineTo(32, 23);
      g.stroke();
      g.restore();
    }
  }
  function willow(x: number, y: number, scale: number) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineCap = "round";
    g.strokeStyle = "#243936";
    for (let j = 0; j < 9; j++) {
      g.lineWidth = 1.1 + 2.4 * rand();
      const u = rand() * 68 - 37,
        v = -44 - rand() * 58;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-1, -17, 9, -53, u, v);
      g.stroke();
      for (let k = 0; k < 14; k++) {
        const a = u + rand() * 31 - 14,
          b = v + rand() * 11 - 5;
        g.lineWidth = rand() + 0.5;
        g.strokeStyle = rand() < 0.5 ? "#3a5047bb" : "#1c454980";
        g.beginPath();
        g.moveTo(a, b);
        g.quadraticCurveTo(a - 3, b + 14, a + 1, b + rand() * 37);
        g.stroke();
      }
    }
    g.restore();
  }
  function blossom(x: number, y: number, r: number, petal: string) {
    g.save();
    g.translate(x, y);
    g.rotate(rand() * 2);
    for (let i = 0; i < 5; i++) {
      g.rotate(Math.PI * 0.4);
      g.beginPath();
      g.ellipse(0.5, r * 0.59, r * 0.43, r * 0.54, 0.2, 0, 7);
      g.fillStyle = petal;
      g.fill();
    }
    g.fillStyle = "#e4b678";
    g.beginPath();
    g.arc(0, 0, 0.25 * r, 0, 7);
    g.fill();
    g.restore();
  }
  function plum(x: number, y: number, flip: number, twig: string, petal: string) {
    g.save();
    g.translate(x, y);
    g.scale(flip, 1);
    for (let j = 0; j < 4; j++) {
      let a = 0,
        b = -2;
      g.lineCap = "round";
      g.strokeStyle = twig;
      for (let i = 0; i < 10; i++) {
        const u = 13 + rand() * 11,
          v = (rand() - 0.5) * 18 - (j === 2 ? 2 : 0);
        g.lineWidth = 0.66 + (9 - i) * 0.31;
        g.beginPath();
        g.moveTo(a, b);
        a += u;
        b += v;
        g.lineTo(a, b);
        g.stroke();
        if (rand() > 0.61) blossom(a, b, rand() * 4.2 + 1.92, petal);
        else if (i > 2) {
          g.beginPath();
          g.moveTo(a, b);
          g.quadraticCurveTo(a - 2, b + 8, a + 17, b + 6);
          g.quadraticCurveTo(a + 8, b + 1, a, b);
          g.fillStyle = twig;
          g.fill();
        }
      }
    }
    g.restore();
  }

  g.fillStyle = "rgba(249,247,230,.81)";
  g.fillRect(0, 0, 512, 304);
  g.save();
  g.beginPath();
  g.rect(15, 15, 482, 274);
  g.clip();
  g.fillStyle = "#ad4a38ca";
  g.beginPath();
  g.arc(342, 81, 16, 0, 7);
  g.fill();
  for (let i = 0; i < 5; i++) {
    const h = 91 + i * 25;
    const wash = g.createLinearGradient(0, h - 20, 0, h + 45);
    wash.addColorStop(0, "rgba(49,74,80," + (0.25 + 0.108 * i) + ")");
    wash.addColorStop(1, "rgba(102,117,103,.018)");
    g.beginPath();
    g.moveTo(0, 231);
    for (let x = 0; x <= 512; x++) {
      const y =
        h +
        22 * Math.sin(x * 0.017 + i * 1.57) +
        10 * Math.sin(x * 0.039 + i) +
        6 * Math.sin(x * 0.117 + i) +
        rand() * 5;
      g.lineTo(x, y);
      if (i < 3 || y > h - 13) continue;
      g.fillStyle = "#24577244";
      g.fillRect(x, y - 5 * rand(), 1, 3 + 5 * rand());
    }
    g.lineTo(512, 233);
    g.fillStyle = wash;
    g.fill();
  }
  for (let i = 0; i < 490; i++) {
    g.fillStyle = rand() > 0.53 ? "#15434b33" : "#a6ac9777";
    g.fillRect(rand() * 512, 205 + rand() * 82, rand() * 28, rand() * 1.21);
  }
  for (let j = 0; j < 8; j++) {
    const u = 223 + j * 16 + rand() * 13,
      v = 69 + (j % 3) * 7 + rand() * 15;
    g.strokeStyle = "#263637";
    g.lineWidth = 1 + rand();
    g.beginPath();
    g.moveTo(u - 6, v - 2);
    g.lineTo(u, v);
    g.quadraticCurveTo(u + 4, v - 4, u + 9, v - 5);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * 205 - 33,
      y = 191 + rand() * 24,
      r = 4 + rand() * 9;
    g.fillStyle = "#f8f4df";
    g.fillRect(x - r * 0.9, y, r * 1.8, 12);
    g.fillStyle = "#213436";
    g.fillRect(x - 1, y + 6, 2, 6);
    g.beginPath();
    g.moveTo(x - r * 1.19, y);
    g.lineTo(x - r * 0.72, y - 4.6);
    g.lineTo(x + r * 0.68, y - 4.6);
    g.lineTo(x + r * 1.17, y);
    g.fill();
  }
  willow(32, 241, 1.12);
  willow(71, 233, 0.78);
  willow(463, 287, 0.73);
  for (let i = 0; i < 2; i++) {
    const x = 218 + i * 95,
      y = 247 - i * 19;
    g.fillStyle = "#304245";
    g.beginPath();
    g.moveTo(x - 20, y);
    g.quadraticCurveTo(x, y + 11, x + 20, y);
    g.lineTo(x + 12, y + 7);
    g.lineTo(x - 13, y + 7);
    g.fill();
    g.fillRect(x - 4, y - 23, 1.2, 28);
    g.fillStyle = "#50645e";
    g.beginPath();
    g.moveTo(x - 3, y - 23);
    g.lineTo(x + 6, y - 17);
    g.lineTo(x + 10, y - 1);
    g.lineTo(x - 3, y - 5);
    g.fill();
  }
  g.fillStyle = "#b45938";
  g.fillRect(443, 43, 9, 17);
  g.restore();
  frame(0, 304, "#334344");
  for (let i = 0; i < 2; i++) {
    const y = 304 + i * 104;
    const dark = i === 0;
    const stem = dark ? "#dab974" : "#3d4741",
      bud = dark ? "#eee2b5" : "#b84637";
    g.fillStyle = dark ? "#243331" : "#e7dfc9";
    g.fillRect(0, y, 512, 104);
    g.save();
    g.beginPath();
    g.rect(15, y + 15, 482, 74);
    g.clip();
    plum(14, y + 52, 1, stem, bud);
    plum(498, y + 52, -1, stem, bud);
    blossom(256, y + 52, 31, bud);
    blossom(256, y + 52, 18, dark ? "#a05c3a" : "#e4c581");
    for (let j = 0; j < 24; j++)
      blossom(256 + 36 * Math.sin((j * Math.PI) / 12), y + 52 + 30 * Math.cos((j * Math.PI) / 12), 1.7, stem);
    g.restore();
    frame(y, 104, stem);
  }
  for (let i = 0; i < 4500; i++) {
    g.fillStyle = rand() < 0.5 ? "#fff4c424" : "#351d1030";
    g.fillRect(rand() * 512, rand() * 512, 0.41 + rand() * 1.41, 0.52 + rand() * 1.86);
  }
  g.restore();
}

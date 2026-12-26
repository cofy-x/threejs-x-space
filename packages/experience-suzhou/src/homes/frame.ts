import * as T from "three";
import { grade } from "../layout";
import type { Paint, Point, World } from "../world";
import type { Surfaces } from "../surfaces";

// Local +X follows the frontage, +Z points out through the door. All
// dimensions here are measured from the paving, including on the west bank.
export class Frame {
  constructor(
    readonly w: World,
    readonly s: Surfaces,
    readonly x: number,
    readonly z: number,
    readonly yaw = 0,
  ) {}
  at(u: number, y: number, d: number): Point {
    const c = Math.cos(this.yaw),
      t = Math.sin(this.yaw);
    return [this.x + u * c + d * t, grade + y, this.z - u * t + d * c];
  }
  face(u: number, d: number, turn = 0) {
    const [x, , z] = this.at(u, 0, d);
    return new Frame(this.w, this.s, x, z, this.yaw + turn);
  }
  box(x: number, y: number, z: number, b: number, h: number, d: number, m: Paint, yaw = 0) {
    this.w.box(this.at(x, y, z), [b, h, d], m, this.yaw + yaw);
  }
  rod(a: Point, b: Point, r: number, m: Paint, end = r) {
    this.w.rod(this.at(...a), this.at(...b), r, m, end);
  }
  post(x: number, bottom: number, z: number, r: number, h: number, m: Paint, end = r) {
    this.rod([x, bottom, z], [x, bottom + h, z], r, m, end);
  }
  ring(x: number, y: number, z: number, r: number, t: number, m: Paint, n = 12) {
    const p = (i: number): Point => [
      x + r * Math.cos((i * Math.PI * 2) / n),
      y + r * Math.sin((i * Math.PI * 2) / n),
      z,
    ];
    for (let i = 0; i < n; i++) this.rod(p(i), p(i + 1), t, m);
  }
  block(x: number, z: number, r: number) {
    const [u, , v] = this.at(x, 0, z);
    this.w.block(u, v, r);
  }
}

export type Inks = ReturnType<typeof inks>;

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, lit = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is required for window materials");
  draw(ctx);
  let seed = 312;
  for (let i = 0; i < width * height * 0.22; i++) {
    seed = (seed * 16807) % 2147483647;
    ctx.fillStyle = i % 2 ? "#00000014" : "#ffffff0f";
    ctx.fillRect(seed % width, Math.floor(seed / width) % height, 1, 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    roughness: lit ? 0.61 : 0.38,
    emissiveMap: lit ? map : null,
    emissive: lit ? 0xffe1b8 : 0,
    emissiveIntensity: 1.63,
  });
}

export function inks() {
  function lattice(lit: boolean, paper: boolean) {
    return paint(
      256,
      512,
      (p) => {
        const g = p.createRadialGradient(97, 126, 30, 128, 210, 349);
        g.addColorStop(0, lit ? "#ffca82" : paper ? "#a39f91" : "#434945");
        g.addColorStop(0.68, lit ? "#cd8040" : paper ? "#827e6f" : "#323633");
        g.addColorStop(1, lit ? "#502611" : paper ? "#494638" : "#141615");
        p.fillStyle = g;
        p.fillRect(0, 0, 256, 512);
        for (let i = 0; i <= 6; i++) {
          p.fillStyle = i % 2 ? "#25201b19" : "#ffffff07";
          p.fillRect(45 * i, 0, 9 + i * 3, 512);
        }
        p.shadowColor = "#1a0c07b0";
        p.shadowBlur = 9;
        p.shadowOffsetY = 4;
        p.lineWidth = 9;
        p.strokeStyle = "#35271d";
        p.strokeRect(0, 0, 256, 512);
        for (let i = 0; i < 2; i++) {
          p.strokeRect(8, 8 + i * 413, 240, 83);
          for (let j = 0; j < 3; j++) p.strokeRect(24 + j * 80, 24 + i * 413, 48, 48);
        }
        p.fillStyle = "#30231b";
        for (let j = 1; j <= 2; j++) p.fillRect(j * 85 - 4, 89, 8, 334);
        p.fillRect(0, 250, 256, 9);
      },
      lit,
    );
  }
  function enamel(name: string, number: string) {
    return paint(256, 164, (p) => {
      p.fillStyle = "#1a4a61";
      p.fillRect(0, 0, 256, 164);
      p.fillStyle = p.strokeStyle = "#dfdcc7";
      p.lineWidth = 4;
      p.strokeRect(7, 7, 242, 150);
      p.textAlign = "center";
      p.font = "38px sans-serif";
      if (p.measureText(name).width !== p.measureText("□□□").width) p.fillText(name, 128, 52);
      p.font = "bold 105px sans-serif";
      p.fillText(number, 128, 140);
      p.fillStyle = "#80735a";
      for (const x of [17, 239]) {
        p.beginPath();
        p.arc(x, 83, 6, 0, Math.PI * 2);
        p.fill();
      }
    });
  }
  return {
    lit: lattice(true, false),
    dark: lattice(false, false),
    paper: lattice(false, true),
    lamp: new T.MeshBasicMaterial({ color: new T.Color(7.3, 3.74, 1.21) }),
    silk: new T.MeshStandardMaterial({
      color: 0xa94726,
      emissive: 0xff6525,
      emissiveIntensity: 0.78,
      roughness: 0.53,
    }),
    address: enamel("菉葭巷", "36"),
    quay: enamel("石板街", "17"),
    shop: paint(768, 160, (p) => {
      p.fillStyle = "#37251b";
      p.fillRect(0, 0, 768, 160);
      p.lineWidth = 4;
      p.strokeStyle = p.fillStyle = "#d4b380";
      p.strokeRect(9, 9, 750, 142);
      p.textAlign = "center";
      p.font = "bold 98px serif";
      p.fillText(
        p.measureText("早").width === p.measureText("餐").width &&
          p.measureText("早").width === p.measureText("□").width
          ? "6 : 0 0"
          : "沈 記 早 點",
        384,
        114,
      );
    }),
  };
}

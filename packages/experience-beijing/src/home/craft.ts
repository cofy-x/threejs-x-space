import * as T from "three";
import type { Paint, Point, World } from "../world";

export function painted(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Cannot paint the household materials.");
  draw(ctx);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function picture(
  w: World,
  at: Point,
  width: number,
  height: number,
  map: T.Texture,
  yaw = 0,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, roughness: 0.62 }),
  );
  m.position.set(...at);
  m.rotation.y = yaw;
  w.scene.add(m);
  return m;
}

export class Bay {
  constructor(
    public w: World,
    readonly x: number,
    readonly z: number,
    readonly yaw = 0,
  ) {}
  p(x: number, y: number, z: number): Point {
    return [
      this.x + x * Math.cos(this.yaw) + z * Math.sin(this.yaw),
      y,
      this.z + z * Math.cos(this.yaw) - x * Math.sin(this.yaw),
    ];
  }
  box(
    x: number,
    y: number,
    z: number,
    b: number,
    h: number,
    d: number,
    m: Paint,
    pitch = 0,
    roll = 0,
  ) {
    this.w.box(this.p(x, y, z), [b, h, d], m, this.yaw, pitch, roll);
  }
  rod(a: Point, b: Point, r: number, m: Paint, s = r) {
    this.w.rod(this.p(...a), this.p(...b), r, m, s);
  }
}

export function lamp(
  w: World,
  x: number,
  y: number,
  z: number,
  top: number,
  size: number,
  power: number,
) {
  w.rod([x, top, z], [x, y + 0.06, z], 0.007, 0x30261f);
  w.rod([x, y + 0.08, z], [x, y + 0.15, z], 0.036, 0x40362f);
  w.rod([x, y + 0.03, z], [x, y + 0.11, z], size, 0x304940, 0.047);
  w.rod([x, y + 0.02, z], [x, y + 0.035, z], size, 0xf5ead8);
  w.ball(
    [x, y, z],
    [0.094, 0.124, 0.094],
    new T.MeshBasicMaterial({ color: new T.Color(7, 4, 1.5) }),
  );
  const p: Point = [x, y - 0.03, z];
  w.glow(p, 0xffab53, 1, 0.4);
  w.lights.push({ position: p, color: 0xffb769, intensity: power, radius: 6.4 });
}

// A shallow concave pitch and an undulating snow skin spanning the round tile covers.
// Fold the outermost two rows down over the lip. Keep the drips visible underneath.
export function roof(f: Bay, width: number, depth: number, h: number, pitch = 0.4) {
  const { w } = f;
  const tile = w.mat("tile", 0x464645),
    dark = w.mat("wood", 0x472920),
    snow = w.mat("snow", 0xf4f5f4);
  const half = depth / 2,
    count = Math.round(width / 0.158),
    step = width / count;
  const small = depth < 1.5;
  const off = Math.abs(Math.sin(f.yaw)) > 0.5;
  w.roof(f.x, f.z, off ? depth : width, off ? width : depth, h + 0.1);
  for (const sign of [-1, 1]) {
    const edge = sign * half;
    const slope = (u: number) => h + half * pitch * (0.65 * u + 0.35 * u * u);
    const shell = small ? 1 : 3;
    for (let j = 0; j < shell; j++) {
      const a = j / shell,
        b = (j + 1) / shell;
      const rise = slope(b) - slope(a),
        run = half / shell;
      const length = Math.hypot(rise, run);
      const y = (slope(a) + slope(b)) / 2;
      f.box(
        0,
        y - 0.086,
        edge * (1 - (a + b) / 2),
        width,
        0.142,
        length + 0.03,
        tile,
        sign * Math.atan(rise / run),
      );
    }
    f.box(0, h - 0.155, edge - sign * 0.12, width, 0.102, 0.135, dark);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step - width / 2;
      const y = h - 0.013 + 0.005 * Math.sin(i * 12.9);
      f.rod([x, y, edge + sign * 0.062], [x, y + 0.092, edge - sign * 0.245], 0.057, tile);
      f.rod([x, y, edge + sign * 0.07], [x, y, edge + sign * 0.058], 0.051, 0x292824);
      f.rod([x, y, edge + sign * 0.073], [x, y, edge + sign * 0.07], 0.036, 0x555353);
      f.box(x + step * 0.5, y - 0.04, edge, 0.092, 0.023, 0.115, tile, sign * 0.18);
      if (!small && i % 2 === 0)
        f.rod([x, h - 0.216, edge - sign * 0.112], [x, h + 0.092, edge - sign * 0.97], 0.056, dark);
    }
    const segX = count * 5,
      segY = small ? 5 : 14;
    const g = new T.PlaneGeometry(1, 1, segX, segY);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const col = i % (segX + 1),
        row = Math.floor(i / (segX + 1));
      const u = Math.max(0, (row - 2) / (segY - 2)),
        x = (col / segX) * width - width / 2;
      const ridge = 0.5 - 0.5 * Math.cos((col * 2 * Math.PI) / 5);
      const drift =
        0.009 * Math.sin(5 * x + u * depth) +
        0.005 * Math.cos(9 * x - 7 * u) +
        0.003 * Math.sin(i * 17.2);
      const lip = row === 0 ? -0.018 : row === 1 ? 0.011 : 0.041;
      const y = slope(u) + lip + drift + ridge * (0.034 - 0.011 * u);
      const z = edge * (1 - u) + sign * (row < 2 ? 0.052 + drift * 1.7 : row === 2 ? 0.021 : 0);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    // PlaneGeometry rows run downwards. Correct winding on the north pitch.
    if (sign > 0) {
      const index = g.getIndex();
      if (!index) throw new Error("Missing roof topology.");
      for (let i = 0; i < index.count; i += 3)
        index.setXYZ(i, index.getX(i + 2), index.getX(i + 1), index.getX(i));
      g.computeVertexNormals();
    }
    const mesh = new T.Mesh(g, snow);
    mesh.position.set(f.x, 0, f.z);
    mesh.rotation.y = f.yaw;
    mesh.receiveShadow = mesh.castShadow = true;
    w.scene.add(mesh);
  }
  const rise = half * pitch;
  // End gables close the entire volume down to the tie beams.
  const brick = w.mat("brick", 0x837e75);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12;
      f.box(
        s * (width / 2 - 0.095),
        h - 0.185 + rise * (0.65 * t + 0.35 * t * t),
        0,
        0.18,
        rise / 8 + 0.05,
        depth * (1 - t),
        brick,
      );
    }
  }
  f.box(0, h + rise + 0.078, 0, width + 0.084, 0.21, 0.162, tile);
  f.box(0, h + rise + 0.213, 0, width + 0.11, 0.048, 0.174, snow);
  for (const s of [-1, 1]) {
    f.box((s * width) / 2, h + rise + 0.128, 0, 0.18, 0.242, 0.224, tile);
    f.box((s * width) / 2, h + rise + 0.261, 0, 0.19, 0.033, 0.235, snow);
  }
}

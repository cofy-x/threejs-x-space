import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type V = [number, number, number];
type Finish = number | T.Material;
const up = new T.Vector3(0, 1, 0);
const white = new T.Color();

// Each joint combines all its mouldings, bolts and trim by finish. Keep positions
// indexed and retain split normals across creases and the bevels of padded parts.
export class Parts {
  private readonly batches = new Map<
    T.Material,
    {
      p: number[];
      n: number[];
      uv: number[];
      c: number[];
      i: number[];
    }
  >();
  constructor(private readonly base: T.Material) {}
  add(geo: T.BufferGeometry, paint: Finish) {
    const material = typeof paint === "number" ? this.base : paint;
    let buffers = this.batches.get(material);
    if (!buffers) {
      buffers = { p: [], n: [], uv: [], c: [], i: [] };
      this.batches.set(material, buffers);
    }
    const { p, n, uv, c, i } = buffers;
    const color = typeof paint === "number" ? new T.Color(paint) : white;
    const pos = geo.getAttribute("position"),
      norm = geo.getAttribute("normal"),
      tex = geo.getAttribute("uv");
    const start = p.length / 3;
    for (let k = 0; k < pos.count; k++) {
      p.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      n.push(norm.getX(k), norm.getY(k), norm.getZ(k));
      uv.push(tex.getX(k), tex.getY(k));
      c.push(color.r, color.g, color.b);
    }
    if (geo.index) for (const index of geo.index.array) i.push(index + start);
    else for (let k = 0; k < pos.count; k++) i.push(k + start);
    geo.dispose();
  }
  box(at: V, size: V, paint: Finish, radius = 0, rx = 0, ry = 0, rz = 0) {
    const g = radius ? new RoundedBoxGeometry(...size, radius > 0.04 ? 2 : 1, radius) : new T.BoxGeometry(...size);
    this.add(
      g
        .rotateX(rx)
        .rotateY(ry)
        .rotateZ(rz)
        .translate(...at),
      paint,
    );
  }
  oval(at: V, size: V, paint: Finish, n = 12) {
    this.add(new T.SphereGeometry(1, n, Math.ceil(n * 0.65)).scale(...size).translate(...at), paint);
  }
  rod(a: V, b: V, r: number, paint: Finish, r2 = r, segments = 8) {
    const m = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(m);
    m.addScaledVector(d, 0.5);
    const g = new T.CylinderGeometry(r2, r, d.length(), segments);
    this.add(
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize())).translate(m.x, m.y, m.z),
      paint,
    );
  }
  line(points: V[], r: number, paint: Finish, steps = points.length * 3) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.add(new T.TubeGeometry(path, steps, r, 6), paint);
  }
  finish(parent: T.Group, offset: V = [0, 0, 0]) {
    for (const [material, { p, n, uv, c, i }] of this.batches) {
      const g = new T.BufferGeometry();
      g.setIndex(i);
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      if ("vertexColors" in material && material.vertexColors)
        g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.translate(...offset);
      parent.add(new T.Mesh(g, material));
    }
    this.batches.clear();
  }
}

export function decal(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw Error("Could not paint taxi instrument graphics");
  draw(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function luminous(color: number, energy: number, map?: T.Texture) {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(energy), map: map ?? null });
}

export function grain() {
  const data = new Uint8Array(128 * 128);
  let seed = 9213;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = Math.floor(seed / 8388608);
  }
  const tex = new T.DataTexture(data, 128, 128, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function plate(text: string, bg: string, fg: string, emission = 1) {
  return luminous(
    0xffffff,
    emission,
    decal(512, 128, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.font = "900 117px Arial, sans-serif";
      c.fillText(text, 256, 105, 470);
    }),
  );
}

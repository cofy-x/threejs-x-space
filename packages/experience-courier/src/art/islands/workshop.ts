import * as T from "three";
import type { Materials, Surface } from "../types.ts";
import type { XYZ } from "../layout.ts";

export const O: XYZ = [0, 0, 0];
export const TAU = 2 * Math.PI;
export const IRON = 0x34434a;
export const OAK = 0x865030;
export const WALNUT = 0x623a2a;
export const PATINA = 0x588981;
export const BRASS = 0xdb9e53;
export const CREME = 0xffdfa4;
export const POST = 0xc23420;
export type XZ = readonly [number, number];

export class Random {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  between(a: number, b: number) {
    return a + (b - a) * this.next();
  }

  pick(colors: number[]) {
    return colors[Math.floor(this.next() * colors.length)] ?? 0xffffff;
  }
}

type Finish = Surface | "lamp" | "pane" | "cloth" | "wet" | "herb" | "shade" | "spray" | "needle";

// Small alpha-tested cuttings grow from fixed branches in three dimensions.
// A leaf vein and tapered twig give each cutting a legible edge in close views.
function cutting(needle: boolean) {
  if (typeof document === "undefined") return null;
  const surface = document.createElement("canvas");
  surface.width = surface.height = 256;
  const c = surface.getContext("2d");
  if (!c) return null;
  const r = new Random(needle ? 54 : 77);
  const twig = (x: number, y: number, u: number, v: number, width: number) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.lineWidth = width;
    c.strokeStyle = "#927f57";
    c.stroke();
  };
  twig(128, 258, 122, 34, 5);
  for (let j = 0; j < (needle ? 14 : 9); j++) {
    const side = j % 2 ? 1 : -1,
      y = 235 - j * (needle ? 14 : 22);
    const length = (j < 3 ? 87 : 74) * r.between(0.77, 1.11);
    const x = 124 + side * length;
    twig(125, y, x, y - 41, 3);
    const count = needle ? 10 : 5;
    for (let k = 0; k < count; k++) {
      const t = (k + 0.31) / count;
      c.save();
      c.translate(125 + side * t * length, y - 41 * t);
      c.rotate(side * (k % 2 ? 0.15 : 1.78) + r.between(-0.4, 0.46));
      const w = needle ? 4.7 : r.between(10.1, 15.4),
        h = r.between(26, 47);
      const tone = Math.floor(r.between(195, 255));
      c.fillStyle = `rgb(${tone} ${tone} ${tone - 13})`;
      c.beginPath();
      c.moveTo(0, 3);
      c.bezierCurveTo(-w * 1.46, -4, -w * 0.89, -h * 0.8, 0, -h);
      c.bezierCurveTo(w * 0.936, -h * 0.86, w * 1.41, -4, 0, 3);
      c.fill();
      c.beginPath();
      c.moveTo(0, 1);
      c.lineTo(0, -h * 0.77);
      c.strokeStyle = "#816e3a73";
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
  }
  const tex = new T.CanvasTexture(surface);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function wind(material: T.Material, time: T.IUniform<number>, cloth: boolean) {
  material.customProgramCacheKey = () => (cloth ? "postal cloth" : "island greenery");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = `
      uniform float gardenTime;
      attribute float drift;
      ${shader.vertexShader}
    `.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vec3 place = (modelMatrix * vec4(position,1.)).xyz;
      float t = dot(place.xz, vec2(1., .25)) - gardenTime * 1.33;
      float gust = .5 + .33 * sin(t * 1.7) + .2 * cos(t * 3.1 + place.y);
      ${
        cloth
          ? `transformed.z += drift * (sin(t * 5. + place.y * 3.) * .56 + gust);
             transformed.y += drift * .33 * cos(t * 4.1 + place.y * 5.);
             transformed.x += drift * .12 * gust;`
          : `transformed.xz += drift * vec2(gust, gust * .25 + .08 * cos(t * 2.3));`
      }
      `,
    );
  };
}

export class Finishes {
  private readonly paints = new Map<Finish, T.Material>();
  private readonly depths = new Map<Finish, T.MeshDepthMaterial>();
  readonly windTime = { value: 0 };

  private readonly atlas: Materials;

  constructor(atlas: Materials) {
    this.atlas = atlas;
  }

  get(key: Finish): T.Material {
    const existing = this.paints.get(key);
    if (existing) return existing;
    if (key === "shade") {
      const shade = new T.MeshBasicMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.MultiplyBlending,
        fog: false,
      });
      this.paints.set(key, shade);
      return shade;
    }

    const glow = key === "lamp" || key === "pane";
    const cutout = key === "spray" || key === "needle";
    const surface = cutout
      ? "leaf"
      : glow
        ? "glass"
        : key === "cloth"
          ? "fabric"
          : key === "herb"
            ? "leaf"
            : key === "wet"
              ? "water"
              : key;
    const material = glow ? this.atlas.glow("#ffffff", 0.75) : this.atlas.get(surface, "#ffffff").clone();
    material.vertexColors = true;
    if (glow) {
      material.emissive.set(key === "lamp" ? 0xffb555 : 0xff9134);
      material.roughness = 0.22;
    }
    if (key === "herb" || key === "cloth" || key === "leaf" || cutout) {
      material.side = T.DoubleSide;
      wind(material, this.windTime, key === "cloth");
      const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      if (cutout) {
        material.map = cutting(key === "needle");
        material.normalMap = null;
        depth.map = material.map;
        depth.alphaTest = material.alphaTest = 0.37;
      }
      wind(depth, this.windTime, key === "cloth");
      this.depths.set(key, depth);
    }
    if (key === "fabric") material.side = T.DoubleSide;
    if (key === "water") {
      material.envMapIntensity = 1.643;
      material.customProgramCacheKey = () => "windmill pool";
      material.onBeforeCompile = (shader) => {
        shader.uniforms.poolTime = this.windTime;
        shader.vertexShader =
          "varying vec2 vPond;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n vPond = position.xz;",
          );
        shader.fragmentShader =
          "uniform float poolTime; varying vec2 vPond;\n" +
          shader.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          vec2 ray = vPond-vec2(11.882,3.352);
          float d = max(.011,length(ray));
          float waves = sin(d*78.-poolTime*8.5) + .41*cos(d*107.-poolTime*9.1);
          vec2 ripple = .173*waves*ray/d * (1.-smoothstep(.0,.98,d));
          ripple += .055*sin(vPond.yx*51. + vPond*7. - poolTime*vec2(5.63,1.93));
          normal = normalize(normal + mat3(viewMatrix) * vec3(ripple.x,0.,ripple.y));
          `,
          );
      };
    }
    if (key === "wet") {
      material.transparent = true;
      material.opacity = 0.479;
      material.metalness = 0.467;
      material.roughness = 0.054;
      material.customProgramCacheKey = () => "wet pavement";
      material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying float shore;\n" +
          shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n shore = uv.x;");
        shader.fragmentShader =
          "varying float shore;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
             diffuseColor.a *= 1. - smoothstep(.704, 1., shore);`,
          );
      };
      material.depthWrite = false;
      material.envMapIntensity = 2.65;
    }
    this.paints.set(key, material);
    return material;
  }

  depth(key: Finish) {
    return this.depths.get(key);
  }

  update(time: number, dusk: number) {
    this.windTime.value = time;
    const windows = this.paints.get("pane");
    const lamps = this.paints.get("lamp");
    if (windows instanceof T.MeshStandardMaterial) {
      windows.emissiveIntensity = 0.37 + 1.63 * T.MathUtils.smoothstep(dusk, 0.33, 0.84);
    }
    if (lamps instanceof T.MeshStandardMaterial) {
      lamps.emissiveIntensity = 0.55 + 2.03 * T.MathUtils.smoothstep(dusk, 0.22, 0.66);
    }
  }
}

class Buffers {
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly uv: number[] = [];
  readonly tint: number[] = [];
  readonly indices: number[] = [];
  readonly drift: number[] = [];

  emit(p: T.Vector3, n: T.Vector3, tint: T.Color, u: number, v: number, light: number, drift: number) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x * 32767, n.y * 32767, n.z * 32767);
    this.uv.push(u, v);
    const shade = 255 * light;
    this.tint.push(
      Math.min(255, shade * tint.r),
      Math.min(255, shade * tint.g),
      Math.min(255, shade * tint.b),
    );
    this.drift.push(drift);
  }

  mesh(key: Finish, palette: Finishes) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("normal", new T.Int16BufferAttribute(this.n, 3, true));
    geo.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute("color", new T.Uint8BufferAttribute(this.tint, 3, true));
    geo.setIndex(this.indices);
    const m = new T.Mesh(geo, palette.get(key));
    m.name = key;
    m.receiveShadow = key !== "shade";
    m.castShadow =
      !m.material.transparent &&
      key !== "herb" &&
      key !== "lamp" &&
      key !== "pane" &&
      key !== "paper" &&
      key !== "rope";
    const depth = palette.depth(key);
    if (depth) {
      geo.setAttribute("drift", new T.Float32BufferAttribute(this.drift, 1));
      m.customDepthMaterial = depth;
    }
    return m;
  }
}

const unit = new T.BoxGeometry();
const orb = new T.IcosahedronGeometry(1, 0);
const bins = new Map<number, T.BufferGeometry>();
const yAxis = new T.Vector3(0, 1, 0);
function spindle(sides: number) {
  let geo = bins.get(sides);
  if (!geo) {
    geo = new T.CylinderGeometry(1, 1, 1, sides);
    bins.set(sides, geo);
  }
  return geo;
}

const p = new T.Vector3();
const n = new T.Vector3();
const a = new T.Vector3();
const b = new T.Vector3();
const shade = new T.Color();
const grain = new T.Color();
const axis = new T.Vector3();
const ruler = new T.Matrix4();
const normalBasis = new T.Matrix3();
const unitScale: XYZ = [1, 1, 1];

function matrix(at: XYZ, rotation: XYZ | T.Quaternion, scale: XYZ) {
  const q =
    rotation instanceof T.Quaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation));
  return ruler.compose(p.set(...at), q, n.set(...scale));
}

export function vector(xyz: XYZ) {
  return new T.Vector3(...xyz);
}

/** A draw batch per surface and rigid assembly. Building a fence or planting
 * several hundred flowers allocates no scene objects per board or petal. */
export class Batch {
  private readonly parts = new Map<Finish, Buffers>();
  private transform = new T.Matrix4();

  private get(surface: Finish) {
    let buf = this.parts.get(surface);
    if (!buf) {
      buf = new Buffers();
      this.parts.set(surface, buf);
    }
    return buf;
  }

  addTo(parent: T.Object3D, palette: Finishes) {
    for (const [kind, data] of this.parts) parent.add(data.mesh(kind, palette));
    this.parts.clear();
  }

  local(pos: XYZ, rotation: XYZ | T.Quaternion, draw: () => void, scale = unitScale) {
    const parent = this.transform;
    this.transform = parent.clone().multiply(matrix(pos, rotation, scale));
    draw();
    this.transform = parent;
  }

  /** A convex face. Optional multipliers bake creases and wind weights into
   * individual corners. Winding is counter-clockwise viewed from outside. */
  face(
    key: Finish,
    color: number,
    points: XYZ[],
    light: number | readonly number[] = 1,
    drift: number | readonly number[] = 0,
    uv?: XZ[],
  ) {
    const first = points[0],
      second = points[1],
      third = points[2];
    if (!first || !second || !third) return;
    const buffer = this.get(key),
      offset = buffer.p.length / 3;
    shade.setHex(color);
    p.set(...first);
    a.set(...second).sub(p);
    b.set(...third).sub(p);
    n.crossVectors(a, b);
    if (n.lengthSq() < 1e-18) return;
    n.normalize().transformDirection(this.transform);
    const side = Math.abs(n.x) > 0.7,
      up = Math.abs(n.y) > 0.7;
    points.forEach((xyz, i) => {
      p.set(...xyz).applyMatrix4(this.transform);
      buffer.emit(
        p,
        n,
        shade,
        uv?.[i]?.[0] ?? (side ? p.z : p.x) / 1.6,
        uv?.[i]?.[1] ?? (up ? p.z : p.y) / 1.6,
        typeof light === "number" ? light : (light[i] ?? 1),
        typeof drift === "number" ? drift : (drift[i] ?? 0),
      );
      if (i > 1) buffer.indices.push(offset, offset + i - 1, offset + i);
    });
  }

  mesh(
    key: Finish,
    color: number,
    geometry: T.BufferGeometry,
    at: XYZ = O,
    size: XYZ = unitScale,
    rotation: XYZ | T.Quaternion = O,
    light = 1,
    drift = 0,
  ) {
    const local = matrix(at, rotation, size).premultiply(this.transform);
    this.copy(key, color, geometry, local, light, drift, size);
  }

  private copy(
    key: Finish,
    color: number,
    geo: T.BufferGeometry,
    basis: T.Matrix4,
    light = 1,
    drift = 0,
    size: XYZ = unitScale,
  ) {
    const positions = geo.getAttribute("position"),
      normals = geo.getAttribute("normal");
    const uv = geo.getAttribute("uv"),
      rgb = geo.getAttribute("color");
    const buffer = this.get(key),
      offset = buffer.p.length / 3;
    normalBasis.getNormalMatrix(basis);
    shade.setHex(color);
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(basis);
      n.fromBufferAttribute(normals, i).applyNormalMatrix(normalBasis);
      if (rgb) grain.setRGB(rgb.getX(i), rgb.getY(i), rgb.getZ(i)).multiply(shade);
      let u = uv.getX(i),
        v = uv.getY(i);
      if (geo === unit) {
        const w = Math.abs(normals.getX(i)) > 0.5 ? size[2] : size[0];
        const h = Math.abs(normals.getY(i)) > 0.5 ? size[2] : size[1];
        if (w > h) {
          u *= w / 1.6;
          v *= h / 1.6;
        } else {
          [u, v] = [(v * h) / 1.6, (u * w) / 1.6];
        }
      }
      buffer.emit(p, n, rgb ? grain : shade, u, v, light, drift);
    }
    if (geo.index) {
      for (const index of geo.index.array) buffer.indices.push(offset + index);
    } else {
      for (let i = 0; i < positions.count; i++) buffer.indices.push(offset + i);
    }
  }

  // Consolidate same-finish pieces from Blender into the corresponding
  // runtime batches. Source buffers belong to GLTFLoader and stay untouched.
  import(obj: T.Object3D, omit: string[] = []) {
    if (omit.includes(obj.name)) return;
    const parent = this.transform;
    this.transform = parent
      .clone()
      .multiply(matrix(obj.position.toArray(), obj.quaternion, obj.scale.toArray()));
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
      const key = obj.material.name.replace("Workshop.", "") as Finish;
      this.copy(key, 0xffffff, obj.geometry as T.BufferGeometry, this.transform);
    }
    for (const child of obj.children) this.import(child, omit);
    this.transform = parent;
  }

  box(key: Finish, color: number, at: XYZ, size: XYZ, rotation: XYZ = O) {
    this.mesh(key, color, unit, at, size, rotation);
  }

  pebble(key: Finish, color: number, at: XYZ, size: XYZ, rotation: XYZ = O, drift = 0) {
    this.mesh(key, color, orb, at, size, rotation, 1, drift);
  }

  beam(key: Finish, color: number, from: XYZ, to: XYZ, width: number, depth: number) {
    this.span(key, color, from, to, width, depth, unit);
  }

  rod(key: Finish, color: number, from: XYZ, to: XYZ, r: number, sides = 6) {
    this.span(key, color, from, to, r, r, spindle(sides));
  }

  private span(
    key: Finish,
    color: number,
    from: XYZ,
    to: XYZ,
    w: number,
    d: number,
    shape: T.BufferGeometry,
  ) {
    axis.set(...to).sub(p.set(...from));
    const h = axis.length();
    if (h < 1e-6) return;
    const rotation = new T.Quaternion().setFromUnitVectors(yAxis, axis.normalize());
    this.mesh(key, color, shape, p.lerp(a.set(...to), 0.5).toArray(), [w, h, d], rotation);
  }

  cylinder(key: Finish, color: number, at: XYZ, r: number, h: number, sides = 12, top = r) {
    const geo = top === r ? spindle(sides) : new T.CylinderGeometry(top / r, 1, 1, sides);
    this.mesh(key, color, geo, at, [r, h, r]);
  }

  tube(key: Finish, color: number, line: XYZ[], radius: number, segments = 8, sides = 5) {
    const path = new T.CatmullRomCurve3(line.map(vector));
    this.mesh(key, color, new T.TubeGeometry(path, segments, radius, sides));
  }

  hoop(
    key: Finish,
    color: number,
    pos: XYZ,
    radius: number,
    thickness: number,
    steps = 22,
    rotation: XYZ = [Math.PI / 2, 0, 0],
  ) {
    this.mesh(key, color, new T.TorusGeometry(radius, thickness, 5, steps), pos, unitScale, rotation);
  }

  contact([x, y, z]: XYZ, rx: number, rz: number, darkness = 0.58) {
    for (let i = 0; i < 13; i++) {
      const a = (i * TAU) / 13,
        b = ((i + 1) * TAU) / 13;
      this.face(
        "shade",
        0xffffff,
        [
          [x, y, z],
          [x + rx * Math.cos(b), y, z + rz * Math.sin(b)],
          [x + rx * Math.cos(a), y, z + rz * Math.sin(a)],
        ],
        [1 - darkness, 1, 1],
      );
    }
  }
}

export function component(model: T.Group, name: string) {
  const object = model.getObjectByName(name);
  if (!object) throw new Error(`Missing island assembly ${name}`);
  return object;
}

/** Preserve the mechanical origin, including the decompression transform
 * that sits below each named pivot in a quantized GLB. */
export function pivot(parent: T.Group, source: T.Object3D, palette: Finishes) {
  const body = new Batch(),
    node = new T.Group();
  node.name = source.name;
  node.position.copy(source.position);
  for (const part of source.children) body.import(part);
  body.addTo(node, palette);
  parent.add(node);
  return node;
}

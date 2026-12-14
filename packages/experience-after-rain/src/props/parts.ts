import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type MeshStandardMaterialParameters,
} from "three";
import type { World } from "../world";
import { makeAtlas, makeVeins, regions, type Decal } from "./decals";

export type XYZ = [x: number, y: number, z: number];
export const TAU = Math.PI * 2;
const up = new Vector3(0, 1, 0);
const box = new BoxGeometry();
const plane = new PlaneGeometry();
const sphere = new SphereGeometry(1, 12, 7);
const button = new SphereGeometry(1, 8, 5);
const soil = new CircleGeometry(1, 14);
const cylinder = new Map<number, BufferGeometry>();

function finishes(world: World) {
  return {
    concrete: world.surfaces.concrete,
    matte: { roughness: 0.84 },
    paint: { roughness: 0.48, metalness: 0.12 },
    steel: { roughness: 0.38, metalness: 0.66 },
    lacquer: { roughness: 0.2, metalness: 0.26 },
    glass: { roughness: 0.075, metalness: 0.48 },
    windscreen: {
      roughness: 0.13,
      metalness: 0.26,
      transparent: true,
      opacity: 0.51,
      depthWrite: false,
    },
    leaves: { roughness: 0.52, side: DoubleSide, map: makeVeins() },
    label: { roughness: 0.66, map: makeAtlas() },
    lantern: { emissive: 0xffb45c, emissiveIntensity: 14 },
    headlight: { emissive: 0xffe4af, emissiveIntensity: 52 },
    amber: { emissive: 0xff620e, emissiveIntensity: 2.5 },
  } satisfies Record<string, MeshStandardMaterialParameters>;
}

type Finish = keyof ReturnType<typeof finishes>;
type Ink = number | Color;

/** Append transformed vertices directly instead of keeping thousands of small meshes. */
class Batch {
  readonly xyz: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly uv: number[] = [];
  readonly indices: number[] = [];

  build() {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    if (this.uv.length) geo.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.indices);
    return geo;
  }
}

export class Parts {
  private readonly transform = new Matrix4();
  private readonly batches = new Map<Finish, Batch[]>();
  private readonly model = new Matrix4();
  private readonly nmat = new Matrix3();
  private readonly point = new Vector3();
  private readonly ink = new Color();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private readonly angles = new Euler();

  /** Place the next assembly in its own frame, with +Z pointing out of its front. */
  at(x = 0, y = 0, z = 0, yaw = 0, pitch = 0) {
    this.transform.makeRotationFromEuler(new Euler(pitch, yaw, 0, "YXZ")).setPosition(x, y, z);
  }

  world(p: XYZ) {
    return new Vector3(...p).applyMatrix4(this.transform);
  }

  private batch(finish: Finish, z: number) {
    // Split the more expensive geometry along the street for view-frustum
    // culling. Small fittings, light bulbs and labels share a single draw.
    const chunk = finish === "leaves" || finish === "concrete" || finish === "matte" || finish === "steel";
    const section = !chunk || z < -22 ? 0 : z < -8 ? 1 : z < 5 ? 2 : 3;
    let bins = this.batches.get(finish);
    if (!bins) {
      bins = [];
      this.batches.set(finish, bins);
    }
    return (bins[section] ??= new Batch());
  }

  add(
    geometry: BufferGeometry,
    color: Ink,
    finish: Finish = "matte",
    pos: XYZ = [0, 0, 0],
    size: XYZ = [1, 1, 1],
    rotation?: XYZ | Quaternion,
    region?: Decal
  ) {
    const { position, normal, uv, color: tint } = geometry.attributes;
    if (!position || !normal) return;
    const { point, model, nmat, ink } = this;
    ink.set(color);
    if (rotation instanceof Quaternion) this.rotation.copy(rotation);
    else if (rotation) this.rotation.setFromEuler(this.angles.set(...rotation));
    else this.rotation.identity();
    model.compose(point.set(...pos), this.rotation, this.scale.set(...size)).premultiply(this.transform);
    nmat.getNormalMatrix(model);
    const batch = this.batch(finish, point.fromBufferAttribute(position, 0).applyMatrix4(model).z);
    const offset = batch.xyz.length / 3;
    const rect = region && regions[region];
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(model);
      batch.xyz.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, i).applyNormalMatrix(nmat);
      batch.normals.push(point.x, point.y, point.z);
      if (tint) batch.colors.push(ink.r * tint.getX(i), ink.g * tint.getY(i), ink.b * tint.getZ(i));
      else batch.colors.push(ink.r, ink.g, ink.b);
      if (rect && uv) {
        batch.uv.push(rect.u + uv.getX(i) * rect.w, rect.v + uv.getY(i) * rect.h);
      } else if (finish === "concrete" && uv) {
        batch.uv.push(uv.getX(i) * TAU * 0.15, uv.getY(i) * size[1]);
      }
    }
    const idx = geometry.index;
    if (idx) {
      for (let i = 0; i < idx.count; i++) batch.indices.push(offset + idx.getX(i));
    } else {
      for (let i = 0; i < position.count; i++) batch.indices.push(offset + i);
    }
  }

  box(color: Ink, center: XYZ, size: XYZ, finish: Finish = "paint", rotation?: XYZ) {
    this.add(box, color, finish, center, size, rotation);
  }

  oval(color: Ink, center: XYZ, radii: XYZ, finish: Finish = "paint", rotation?: XYZ) {
    this.add(Math.max(...radii) < 0.104 ? button : sphere, color, finish, center, radii, rotation);
  }

  soil(color: Ink, center: XYZ, radius: number) {
    this.add(soil, color, "matte", center, [radius, radius, 1], [-Math.PI / 2, 0, 0]);
  }

  decal(name: Decal, pos: XYZ, width: number, height: number, rotation?: XYZ) {
    this.add(plane, 0xffffff, "label", pos, [width, height, 1], rotation, name);
  }

  rod(color: Ink, a: XYZ, b: XYZ, radius: number, finish: Finish = "matte", sides = 6, topRadius = radius) {
    const axis = this.point.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = axis.length();
    if (length < 0.00001) return;
    const open = radius < 0.018;
    const key = open ? -sides : sides;
    let shape = cylinder.get(key);
    if (!shape) {
      shape = new CylinderGeometry(1, 1, 1, sides, 1, open);
      cylinder.set(key, shape);
    }
    if (topRadius !== radius) shape = new CylinderGeometry(topRadius / radius, 1, 1, sides, 1, open);
    const mid: XYZ = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const rotation = this.rotation.setFromUnitVectors(up, axis.normalize());
    this.add(shape, color, finish, mid, [radius, length, radius], rotation);
  }

  ring(color: Ink, pos: XYZ, radius: number, thickness: number, finish: Finish, rotation?: XYZ) {
    this.add(new TorusGeometry(radius, thickness, 5, 24), color, finish, pos, [1, 1, 1], rotation);
  }

  tube(color: Ink, points: XYZ[], radius: number, finish: Finish = "matte", steps = points.length * 2, sides = 5) {
    const spline = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    this.add(new TubeGeometry(spline, steps, radius, sides), color, finish);
  }

  /** Foliage is authored in world space. Broader leaves have a second folded segment. */
  leaf(root: Vector3, tip: Vector3, width: Vector3, color: Color, curve: number, broad = false) {
    const batch = this.batch("leaves", root.z);
    const start = batch.xyz.length / 3;
    const n = this.point.subVectors(tip, root).cross(width).normalize();
    const vertex = (t: number, side: number, lift: number, light: number) => {
      batch.xyz.push(
        root.x + (tip.x - root.x) * t + width.x * side,
        root.y + (tip.y - root.y) * t + width.y * side + lift,
        root.z + (tip.z - root.z) * t + width.z * side
      );
      const nx = n.x + side * width.x * 6;
      const ny = n.y + (t - 0.5) * 0.3;
      const nz = n.z + side * width.z * 6;
      const len = Math.hypot(nx, ny, nz) || 1;
      batch.normals.push(nx / len, ny / len, nz / len);
      batch.colors.push(color.r * light, color.g * light, color.b * light);
      batch.uv.push(0.5 + 0.5 * side, t);
    };
    vertex(0, 0, 0, 0.32);
    vertex(0.4, -1, curve * 0.74, 0.85);
    vertex(0.43, 0, curve, 1);
    vertex(0.4, 1, curve * 0.74, 0.76);
    batch.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    let mid = start + 2;
    if (broad) {
      vertex(0.72, -0.81, curve * 0.56, 0.92);
      vertex(0.72, 0, curve * 0.83, 1.02);
      vertex(0.72, 0.73, curve * 0.49, 0.83);
      batch.indices.push(
        mid - 1,
        mid + 2,
        mid,
        mid,
        mid + 2,
        mid + 3,
        mid,
        mid + 3,
        mid + 1,
        mid + 1,
        mid + 3,
        mid + 4
      );
      mid += 3;
    }
    vertex(1, 0, 0, 1.15);
    batch.indices.push(mid - 1, mid + 2, mid, mid, mid + 2, mid + 1);
  }

  mount(world: World) {
    const surfaces = finishes(world);
    for (const [finish, bins] of this.batches) {
      const material = new MeshStandardMaterial({ ...surfaces[finish], vertexColors: true });
      for (const batch of bins) {
        if (!batch) continue;
        const mesh = new Mesh(batch.build(), material);
        mesh.name = `Street details / ${finish}`;
        mesh.castShadow = mesh.receiveShadow = true;
        world.scene.add(mesh);
      }
    }
    this.batches.clear();
  }
}

import {
  Box3,
  BufferAttribute,
  LinearInterpolant,
  Matrix3,
  Matrix4,
  Mesh,
  Quaternion,
  QuaternionLinearInterpolant,
  Vector3,
  type AnimationClip,
  type BufferGeometry,
  type Interpolant,
  type Object3D,
} from "three";
import type { GLTFParser } from "three/addons/loaders/GLTFLoader.js";

export const layers = ["Bodywork", "Subframes", "Actuators", "Skeleton", "Power & control"];
export interface Part {
  name: string;
  from: string;
  to: string;
  detail: string;
  layer: number;
}

interface Link {
  node: Object3D;
  position?: Interpolant;
  rotation?: Interpolant;
  rest: Vector3;
  offset: Vector3;
  layer: number;
}

function sample(link: Link, at: number, position: Vector3, rotation: Quaternion) {
  if (link.position) position.fromArray(link.position.evaluate(at));
  else position.copy(link.rest);
  if (link.rotation) rotation.fromArray(link.rotation.evaluate(at)).normalize();
  else if (rotation !== link.node.quaternion) rotation.copy(link.node.quaternion);
}

export function layerTravel(amount: number, layer: number) {
  // Each layer starts slightly before the preceding one reaches its stop.
  const u = Math.min(1, Math.max(0, (amount - 0.165 * layer) / 0.34));
  return u * u * (3 - 2 * u);
}

/** Sample only authored local translations and rotations. There is no clip
 * clock, cumulative travel or terminal pose that can latch on a seek. */
export class Rig {
  readonly parts: Part[] = [];
  readonly root: Object3D;
  readonly links = new Map<string, Link>();
  readonly meshes: Mesh[] = [];
  readonly travel = new Map<BufferGeometry, BufferAttribute>();
  readonly duration: number;
  private readonly box = new Box3();
  private readonly basis = new Matrix3();
  private readonly displacement = new Vector3();

  constructor(root: Object3D, clip: AnimationClip) {
    this.root = root;
    this.duration = clip.duration;
    root.traverse((node) => {
      if (node instanceof Mesh) this.meshes.push(node);
      const { layer, explode, track } = node.userData;
      if (!explode) return;
      if (track)
        this.parts.push({ name: node.name, from: track[0], to: track[1], detail: track[2], layer });
      this.links.set(node.name, {
        node,
        rest: node.position.clone(),
        offset: new Vector3().fromArray(explode),
        layer,
      });
    });
    for (const track of clip.tracks) {
      const [name, prop] = track.name.split(".");
      const link = this.links.get(name ?? "");
      if (!link) throw new Error(`No bearing for ${track.name}`);
      if (prop === "position") link.position = new LinearInterpolant(track.times, track.values, 3);
      else if (prop === "quaternion")
        link.rotation = new QuaternionLinearInterpolant(track.times, track.values, 4);
      else throw new Error(`Unsupported motion on ${track.name}`);
    }
    this.parts.sort((a, b) => a.from.localeCompare(b.from));
    this.pose(0, 0);
  }

  async loadDetail(parser: GLTFParser) {
    const shapes = new Set(this.meshes.map((m) => m.geometry));
    await Promise.all(
      Array.from(shapes, async (shape) => {
        const slot = shape.userData.travel;
        if (typeof slot !== "number") return;
        const attr = await parser.loadAccessor(slot);
        if (!(attr instanceof BufferAttribute) || attr.itemSize !== 1)
          throw new Error("Invalid travel indices.");
        this.travel.set(shape, attr);
      }),
    );
  }

  pose(t: number, separation: number) {
    const at = this.duration * t;
    for (const link of this.links.values()) {
      const { node, offset, layer } = link;
      sample(link, at, node.position, node.quaternion);
      if (separation) node.position.addScaledVector(offset, layerTravel(separation, layer));
    }
    this.root.position.y = 0;
    this.root.updateMatrixWorld(true);
    // Detached panels can drop below their normal stance. Move the cradle
    // just enough to clear the floor, without changing any local joint.
    if (separation > 0) {
      let low = 0;
      for (const { geometry, matrixWorld } of this.meshes) {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (
          !geometry.boundingBox ||
          this.box.copy(geometry.boundingBox).applyMatrix4(matrixWorld).min.y >= low
        )
          continue;
        const { elements: m } = matrixWorld;
        const p = geometry.getAttribute("position");
        for (let i = 0; i < p.count; i++) {
          const y = m[1] * p.getX(i) + m[5] * p.getY(i) + m[9] * p.getZ(i) + m[13];
          if (y < low) low = y;
        }
      }
      if (low < 0) {
        this.root.position.y = -low;
        this.root.updateMatrixWorld(true);
      }
    }
  }

  node(name: string) {
    const link = this.links.get(name);
    if (!link) throw new Error(`Missing assembly ${name}`);
    return link.node;
  }

  owner(hit: Object3D | null) {
    while (hit && hit !== this.root) {
      if (hit.userData.track) return hit.name;
      hit = hit.parent;
    }
    return null;
  }

  private anchor(node: Object3D, centre: Vector3) {
    const shape = node instanceof Mesh ? node : node.children.find((child) => child instanceof Mesh);
    centre.set(0, 0, 0);
    if (shape) {
      const g: BufferGeometry = shape.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      g.boundingBox?.getCenter(centre);
    }
    return shape ?? node;
  }

  // Evaluate only the selected chain at 60 Hz, in cradle coordinates.
  // Scrubbing, picking and the velocity pass still see the live pose.
  travelPath(name: string) {
    const centre = new Vector3();
    const anchor = this.anchor(this.node(name), centre);
    const frames = Math.round(this.duration * 60);
    const path = Array.from({ length: frames + 1 }, () => centre.clone());
    const position = new Vector3();
    const rotation = new Quaternion();
    const local = new Matrix4();
    for (let child = anchor; child.parent && child !== this.root; child = child.parent) {
      const link = this.links.get(child.name);
      for (const [i, point] of path.entries()) {
        if (link) {
          sample(link, (i / frames) * this.duration, position, rotation);
          point.applyMatrix4(local.compose(position, rotation, child.scale));
        } else point.applyMatrix4(child.matrix);
      }
    }
    return path;
  }

  /** Find the same point on the selected casting before and after separation.
   * Both ends share the current cradle lift. Each offset lives in its parent's
   * rotating frame. Undo only the offsets, without posing the scene again.
   */
  separationLine(name: string, amount: number, home: Vector3, part: Vector3) {
    const node = this.node(name);
    const shape = this.anchor(node, part);
    part.applyMatrix4(shape.matrixWorld);
    home.copy(part);
    for (let child = node; child.parent && child !== this.root; child = child.parent) {
      const link = this.links.get(child.name);
      if (!link) continue;
      this.basis.setFromMatrix4(child.parent.matrixWorld);
      this.displacement.copy(link.offset).applyMatrix3(this.basis);
      home.addScaledVector(this.displacement, -layerTravel(amount, link.layer));
    }
  }

  // A tracked component can have separate glass and metal draws. Exclude
  // independently labelled descendants from the bounds of its focus target.
  bounds(name: string, result: Box3) {
    const node = this.node(name);
    const box = new Box3();
    result.makeEmpty();
    function include(part: Object3D) {
      if (part !== node && part.userData.track) return;
      if (part instanceof Mesh) {
        const g = part.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        result.union(box.copy(g.boundingBox).applyMatrix4(part.matrixWorld));
      }
      for (const child of part.children) include(child);
    }
    include(node);
    if (result.isEmpty()) result.expandByPoint(node.getWorldPosition(new Vector3()));
    return result;
  }
}

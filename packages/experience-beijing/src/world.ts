import * as T from "three";

export type Point = [number, number, number];
export type Paint = T.ColorRepresentation | T.Material;

export interface Obstacle {
  x: number;
  z: number;
  radius: number;
}
export interface Emitter {
  position: Point;
  color: number;
  intensity: number;
  radius: number;
  direction?: Point;
}

interface Bucket {
  geometry: T.BufferGeometry;
  material: T.Material;
  matrices: T.Matrix4[];
  colors: T.Color[];
}

function haloMap() {
  const data = new Uint8Array(96 * 96 * 4);
  for (let i = 0; i < data.length / 4; i++) {
    const r = Math.hypot((i % 96) - 47.5, Math.floor(i / 96) - 47.5) / 48;
    data.set([255, 255, 255, 255 * Math.max(0, (Math.exp(-6 * r) - 0.0025) * (1 - r * r))], i * 4);
  }
  const map = new T.DataTexture(data, 96, 96);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export type Surface =
  "brick" | "wood" | "stone" | "tile" | "paint" | "metal" | "plaster" | "snow" | "fabric" | "bark";
export interface Vapour {
  at: Point;
  kind: "chimney" | "steam" | "breath" | "door";
  size: number;
  strength: number;
}
export interface Rect {
  x: number;
  z: number;
  width: number;
  depth: number;
}
export type World = ReturnType<typeof createWorld>;

export function createWorld() {
  const scene = new T.Scene();
  const lights: Emitter[] = [];
  const obstacles: Obstacle[] = [];
  const plain = new T.MeshStandardMaterial({ roughness: 0.57, metalness: 0.075 });
  const walls: Rect[] = [];
  const roofs: (Rect & { y: number })[] = [];
  const solids: { box: T.Box3; color: T.Color; snow: boolean }[] = [];
  const vapours: Vapour[] = [];
  const paints = new Map<string, T.MeshStandardMaterial>();
  function mat(kind: Surface, color: number) {
    const key = kind + color;
    let result = paints.get(key);
    if (!result) {
      result = new T.MeshStandardMaterial({
        color,
        roughness: kind === "metal" ? 0.48 : kind === "paint" ? 0.61 : 0.88,
        metalness: kind === "metal" ? 0.55 : 0,
      });
      result.userData.surface = kind;
      paints.set(key, result);
    }
    return result;
  }
  const cube = new T.BoxGeometry();
  const sphere = new T.SphereGeometry(0.5, 7, 5);
  const pipes = new Map<number, T.CylinderGeometry>();
  const batches = new Map<string, Bucket>();
  const halo = haloMap();
  const transform = new T.Object3D();
  const up = new T.Vector3(0, 1, 0);
  const dir = new T.Vector3();

  function batch(geometry: T.BufferGeometry, paint: Paint) {
    const material = paint instanceof T.Material ? paint : plain;
    const zone = Math.floor(transform.position.z / 12) + 100 * Math.floor((transform.position.x + 6) / 12);
    const kind = material.userData.surface;
    const key = geometry.uuid + (kind || material.uuid) + zone;
    let bucket = batches.get(key);
    if (!bucket) {
      bucket = { geometry, material: kind ? mat(kind, 0xffffff) : material, matrices: [], colors: [] };
      batches.set(key, bucket);
    }
    transform.updateMatrix();
    bucket.matrices.push(transform.matrix.clone());
    if (
      geometry === cube &&
      transform.scale.x * transform.scale.y * transform.scale.z > 0.02 &&
      !material.transparent
    ) {
      cube.boundingBox ??= new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5));
      solids.push({
        box: cube.boundingBox.clone().applyMatrix4(transform.matrix),
        color:
          paint instanceof T.MeshStandardMaterial
            ? paint.color
            : paint instanceof T.Material
              ? new T.Color(0.2, 0.2, 0.2)
              : new T.Color(paint),
        snow: kind === "snow",
      });
    }
    if (kind && material instanceof T.MeshStandardMaterial) bucket.colors.push(material.color);
    else if (!(paint instanceof T.Material)) bucket.colors.push(new T.Color(paint));
  }

  return {
    scene,
    obstacles,
    lights,
    plain,
    walls,
    roofs,
    solids,
    vapours,
    mat,
    wall(x: number, z: number, width: number, depth: number) {
      walls.push({ x, z, width, depth });
    },
    roof(x: number, z: number, width: number, depth: number, y: number) {
      roofs.push({ x, z, width, depth, y });
    },
    smoke(at: Point, kind: Vapour["kind"], size = 1) {
      const plume = { at, kind, size, strength: 1 };
      vapours.push(plume);
      return plume;
    },
    block(x: number, z: number, radius: number) {
      obstacles.push({ x, z, radius });
    },
    box(at: Point, size: Point, paint: Paint, yaw = 0, pitch = 0, roll = 0) {
      transform.position.set(...at);
      transform.scale.set(...size);
      transform.rotation.set(pitch, yaw, roll, "YXZ");
      batch(cube, paint);
    },
    ball(at: Point, size: Point, paint: Paint) {
      transform.position.set(...at);
      transform.scale.set(...size);
      transform.rotation.set(0, 0, 0);
      batch(sphere, paint);
    },
    rod(a: Point, b: Point, radius: number, paint: Paint, endRadius = radius) {
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const length = dir.length();
      if (length < 0.00001 || radius <= 0) return;
      transform.position.set(...a).addScaledVector(dir, 0.5);
      transform.quaternion.setFromUnitVectors(up, dir.normalize());
      transform.scale.set(radius, length, radius);
      const ratio = Math.min(20, Math.round((10 * endRadius) / radius) / 10);
      const count = Math.abs(dir.y) > 0.98 && radius > 0.09 ? 24 : radius < 0.019 ? 5 : 8;
      const key = ratio * 100 + count;
      let pipe = pipes.get(key);
      if (!pipe) {
        pipe = new T.CylinderGeometry(ratio, 1, 1, count);
        pipes.set(key, pipe);
      }
      batch(pipe, paint);
    },
    glow(at: Point, color: T.ColorRepresentation, size: number, opacity: number) {
      const material = new T.SpriteMaterial({
        map: halo,
        color,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const light = new T.Sprite(material);
      light.position.set(...at);
      light.scale.setScalar(size);
      scene.add(light);
    },
    finish() {
      for (const { geometry, material, matrices, colors } of batches.values()) {
        const mesh = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        colors.forEach((c, i) => mesh.setColorAt(i, c));
        mesh.computeBoundingSphere();
        mesh.userData.staticBatch = true;
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
      batches.clear();
    },
  };
}

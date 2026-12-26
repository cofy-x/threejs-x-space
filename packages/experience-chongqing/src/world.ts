import * as T from "three";
import { frontages } from "./layout";

export type Point = [number, number, number];
export type Paint = T.ColorRepresentation | T.Material;
export interface Face {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  yaw: number;
  kind: "house" | "stone" | "shop";
}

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

export type World = ReturnType<typeof createWorld>;

export function createWorld() {
  const scene = new T.Scene();
  const faces = frontages();
  const lights: Emitter[] = [];
  const obstacles: Obstacle[] = [];
  const plain = new T.MeshStandardMaterial({ roughness: 0.57, metalness: 0.075 });
  const cube = new T.BoxGeometry();
  const sphere = new T.SphereGeometry(0.5, 10, 7);
  const pipes = new Map<number, T.CylinderGeometry>();
  const batches = new Map<string, Bucket>();
  const halo = haloMap();
  const transform = new T.Object3D();
  const up = new T.Vector3(0, 1, 0);
  const dir = new T.Vector3();

  function batch(geometry: T.BufferGeometry, paint: Paint) {
    const material = paint instanceof T.Material ? paint : plain;
    const zone = Math.floor(transform.position.z / 9);
    const key = geometry.uuid + material.uuid + zone;
    let bucket = batches.get(key);
    if (!bucket) {
      bucket = { geometry, material, matrices: [], colors: [] };
      batches.set(key, bucket);
    }
    transform.updateMatrix();
    bucket.matrices.push(transform.matrix.clone());
    if (!(paint instanceof T.Material)) bucket.colors.push(new T.Color(paint));
  }

  return {
    scene,
    faces,
    obstacles,
    lights,
    plain,
    block(x: number, z: number, radius: number) {
      obstacles.push({ x, z, radius });
    },
    box(at: Point, size: Point, paint: Paint, yaw = 0) {
      transform.position.set(...at);
      transform.scale.set(...size);
      transform.rotation.set(0, yaw, 0);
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
      let pipe = pipes.get(ratio);
      if (!pipe) {
        pipe = new T.CylinderGeometry(ratio, 1, 1, 8);
        pipes.set(ratio, pipe);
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
        scene.add(mesh);
      }
      batches.clear();
    },
  };
}

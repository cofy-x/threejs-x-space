import * as T from "three";
import { floorAt } from "./route";

// Each point on an eave has its own drip period. Fall and impact share a
// clock, so ripples only spread after the dropping water reaches a tread.
export function runoff(scene: T.Scene) {
  const drips = [
    [-4.53, 46.41, 3.26],
    [-4.59, 46.44, 3.32],
    [-3.32, 44.1, 2.63],
    [-4.96, 43.85, 3.19],
    [-2.93, 41.02, 2.29],
    [-3.05, 38.01, 3.03],
    [-4.28, 32.65, 2.32],
    [0.22, 32.65, 2.35],
    [3.57, 29.61, 2.5],
    [2.25, 26.5, 4.2],
    [1.93, 25.5, 4.4],
    [3.44, 21.47, 2.41],
    [-0.97, 18.6, 3.65],
    [-3.21, 18.57, 3.69],
    [-5.69, 19.01, 2.28],
    [-6.55, 12.71, 4.12],
    [-0.92, 1.17, 3.36],
    [-4.2, -4.52, 3.62],
    [-3.42, -5.11, 4.15],
    [2.9, -1.17, 2.31],
    [3.96, -1.17, 2.31],
  ] as const;
  const film = new T.MeshBasicMaterial({
    color: 0xc2d7ef,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, 5, 4), film, drips.length);
  const rings = new T.InstancedMesh(new T.RingGeometry(0.952, 1, 32).rotateX(-Math.PI / 2), film, drips.length * 2);
  drops.frustumCulled = rings.frustumCulled = false;
  scene.add(drops, rings);
  const mat = new T.Matrix4(),
    tint = new T.Color();
  return (time: number) => {
    drops.visible = rings.visible = time > 0;
    drips.forEach(([x, z, h], i) => {
      const t = (time + i * 3.746) % (1.7 + (i % 7) * 0.41);
      const ground = floorAt(x, z);
      const end = Math.sqrt(h / 4.905);
      const size = t < end ? 0.005 : 0;
      mat.makeScale(size, size * (2 + 14 * t), size).setPosition(x, ground + h - 4.905 * t * t, z);
      drops.setMatrixAt(i, mat);
      for (let j = 0; j < 2; j++) {
        const age = t - end - 0.079 * j;
        const r = age < 0 || age > 0.55 ? 0 : 0.23 * age + 0.012;
        rings.setMatrixAt(2 * i + j, mat.makeScale(r, 1, r).setPosition(x, ground + 0.005, z));
        rings.setColorAt(2 * i + j, tint.setScalar(Math.max(0, 1 - 1.8 * age)));
      }
    });
    rings.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true;
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
  };
}

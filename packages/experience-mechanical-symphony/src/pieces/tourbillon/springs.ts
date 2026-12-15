import * as THREE from "three";
import type calibre from "./train.json";
import { springPoint, turn } from "./movement";

type Spring = typeof calibre.hairspring;

/**
 * A closed strip with distinct face and edge normals. Buffers survive scrubbing
 * and the end caps allow the same stencil pass as the machined parts.
 */
export function ribbon(material: THREE.Material, spec: Spring, segments: number) {
  const geometry = new THREE.BufferGeometry();
  const vertices = (segments + 1) * 8 + 8;
  const position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  const uv = new THREE.BufferAttribute(new Float32Array(vertices * 2), 2);
  const indices: number[] = [];
  const end = (segments + 1) * 8;
  for (let i = 0; i <= segments; i++) {
    for (let side = 0; side < 4; side++) {
      const start = i * 8 + side * 2;
      uv.setXY(start, i / segments, 0);
      uv.setXY(start + 1, i / segments, .02);
      if (i < segments) indices.push(start, start + 1, start + 9, start, start + 9, start + 8);
    }
  }
  indices.push(end, end + 3, end + 2, end, end + 2, end + 1,
    end + 4, end + 5, end + 6, end + 4, end + 6, end + 7);
  geometry.setIndex(indices);
  geometry.setAttribute("position", position.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("normal", normal.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("uv", uv);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, (spec.z0 + spec.z1) / 2), spec.outer * 1.1);
  const mesh = new THREE.Mesh(geometry, material);
  let previous = -Infinity;
  function update(turns: number) {
    if (Math.abs(previous - turns) < 1.e-6) return;
    previous = turns;
    const width = spec.outer - spec.inner;
    const shift = 6 * (spec.integral / turns - spec.inner - width / 2);
    for (let i = 0; i <= segments; i++) {
      const s = i / segments;
      const { radius, angle } = springPoint(spec, turns, s);
      const c = Math.cos(angle), h = Math.sin(angle);
      const pitch = (width + shift * (1 - 2*s)) / (turn * turns * radius);
      const length = Math.sqrt(1 + pitch * pitch);
      const nx = (c - pitch * h) / length;
      const ny = (h + pitch * c) / length;
      const start = 8 * i;
      for (let j = 0; j < 4; j++) {
        const r = radius + (j === 1 || j === 2 ? .5 : -.5) * spec.gauge;
        const x = r * c, y = r * h, z = j < 2 ? spec.z0 : spec.z1;
        position.setXYZ(start + 2*j, x, y, z);
        position.setXYZ(start + (2*j + 7) % 8, x, y, z);
        if (!i || i === segments) {
          const cap = end + (i ? 4 : 0) + j;
          position.setXYZ(cap, x, y, z);
          normal.setXYZ(cap, i ? ny : -ny, i ? -nx : nx, 0);
        }
      }
      for (let j = start; j < start + 2; j++) {
        normal.setXYZ(j, 0, 0, -1);
        normal.setXYZ(j + 2, nx, ny, 0);
        normal.setXYZ(j + 4, 0, 0, 1);
        normal.setXYZ(j + 6, -nx, -ny, 0);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  update(spec.turns);
  return { mesh, update };
}

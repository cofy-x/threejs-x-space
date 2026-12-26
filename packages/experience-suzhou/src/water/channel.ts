import * as T from "three";
import { bank } from "../layout.ts";
import type { BoatState } from "../boat";

const rows = 704,
  columns = 36,
  dz = 0.25;
const first = (-rows * dz) / 2;
const step = columns + 1;

// Record the bow's passage on fixed, quarter-meter sections of the river.
// Wake energy then travels independently of the vessel, including after turns.
export function channel() {
  const geometry = new T.BufferGeometry();
  const base: number[] = [],
    indices: number[] = [],
    bounds: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const z = first + i * dz;
    const l = bank(-1, z),
      r = bank(1, z);
    for (let j = 0; j <= columns; j++) {
      const v = i * step + j;
      base.push(T.MathUtils.lerp(l - 0.23, r + 0.23, j / columns), 0, z);
      bounds.push(l, r);
      if (i && j) indices.push(v - 1 - step, v - 1, v, v - 1 - step, v, v - step);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(base, 3));
  geometry.setAttribute("banks", new T.Float32BufferAttribute(bounds, 2));
  const history = new T.BufferAttribute(new Float32Array(4 * (rows + 1) * step), 4).setUsage(
    T.DynamicDrawUsage,
  );
  geometry.setAttribute("history", history);
  const eddies = Array.from({ length: 7 }, () => new T.Vector4(0, 0, -1e4, 0));
  let priorZ = -1e4,
    priorTime = 0,
    priorX = 0;
  let bladeX = 0,
    dx = 0,
    next = 0,
    lastEddy = -100;
  function advance(time: number, boat: BoatState) {
    const bowX = boat.x + 2.82 * Math.sin(boat.yaw);
    const bowZ = boat.z + 2.82 * Math.cos(boat.yaw);
    const reset = priorZ > bowZ + 0.1 || time < priorTime || bowZ - priorZ > 8;
    if (reset) {
      history.array.fill(0);
      history.clearUpdateRanges();
      history.needsUpdate = true;
      eddies.forEach((v) => v.set(0, 0, -1e4, 0));
      dx = 0;
      bladeX = boat.blade.x;
      lastEddy = -100;
      priorZ = bowZ - 0.01;
      priorX = bowX;
      priorTime = time;
    }
    const from = Math.max(0, Math.floor((priorZ - first) / dz) + 1);
    const to = Math.min(rows, Math.floor((bowZ - first) / dz) + 1);
    for (let i = from; i <= to; i++) {
      const along = first + dz * i - priorZ;
      const f = Math.min(1, along / Math.max(0.001, bowZ - priorZ));
      const x = T.MathUtils.lerp(priorX, bowX, f);
      const at =
        T.MathUtils.lerp(priorTime, time, f) + Math.max(0, first + dz * i - bowZ) / Math.max(0.1, boat.speed);
      for (let j = 0; j < step; j++) history.setXYZW(i * step + j, x, at, boat.speed, Math.sin(boat.yaw));
    }
    if (from <= to) {
      if (!reset) history.addUpdateRange(4 * step * from, 4 * step * (to - from + 1));
      history.needsUpdate = true;
    }
    const delta = boat.blade.x - bladeX;
    // A vortex persists at each change of sculling direction.
    if (
      delta * dx < 0 &&
      time - lastEddy > 0.74 &&
      Math.abs(delta) / Math.max(0.001, time - priorTime) > 0.01
    ) {
      eddies[next]?.set(boat.blade.x, boat.blade.z, time, Math.sign(dx));
      next = (next + 1) % eddies.length;
      lastEddy = time;
    }
    if (delta !== 0) dx = delta;
    bladeX = boat.blade.x;
    priorZ = bowZ;
    priorX = bowX;
    priorTime = time;
  }
  return { geometry, advance, eddies };
}

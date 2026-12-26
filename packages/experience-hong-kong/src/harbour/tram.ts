import * as T from "three";
import { crossing, level } from "../layout";
import { Batch, light, random, type Surfaces } from "./geometry";
import type { Label } from "./labels";

const black = 0x182026,
  green = 0x176152,
  steel = 0x687575,
  brass = 0xcf9d54,
  cream = 0xf1dcac;
const wire = 5.61,
  rail = 0.5335,
  line = 1.53;

function tram(mat: Surfaces, label: Label) {
  const car = new T.Group();
  const b = new Batch(),
    lights = new Batch(),
    inside = new Batch(),
    glass = new Batch();
  const rand = random(16);
  b.box(0, 0.34, 0, 5.16, 0.46, 1.45, black);
  b.rounded(0, 0.67, 0, 8.95, 0.22, 2.04, 0.11, green);
  b.rounded(0, 4.67, 0, 9.08, 0.31, 2.14, 0.15, cream);
  b.box(0, 4.86, 0, 6.9, 0.15, 1.22, black);
  b.box(0, 4.99, 0, 0.6, 0.17, 0.65, steel);
  b.rod([0, 5.03, 0], [-3.75, wire - 0.035, 0], 0.067, black);
  b.rod([-0.28, 5.04, 0], [-2.87, 5.51, 0], 0.033, steel);
  b.rod([-3.75, wire - 0.035, -0.22], [-3.75, wire - 0.035, 0.22], 0.065, steel);
  b.rod([-3.75, wire - 0.035, 0], [-4.45, 3.08, 0], 0.018, black);

  for (const side of [-1, 1]) {
    for (const axle of [-1.66, 1.66]) {
      b.rod([axle, 0.355, side * (rail - 0.06)], [axle, 0.355, side * (rail + 0.06)], 0.68, steel);
      b.rod([axle, 0.355, side * (rail + 0.06)], [axle, 0.355, side * (rail + 0.09)], 0.5, black);
      b.box(axle, 0.4, 0.74 * side, 0.6, 0.39, 0.17, black);
    }
    b.box(0, 0.55, 0.88 * side, 8.2, 0.14, 0.08, black);
    b.box(0, 0.81, 1.015 * side, 8.8, 0.075, 0.05, cream);
    b.box(0, 1.06, 0.951 * side, 8.8, 0.45, 0.08, green);
    b.box(0, 1.31, side, 8.82, 0.067, 0.04, brass);
    b.box(0, 2.92, 0.946 * side, 8.79, 0.93, 0.1, green);
    b.box(0, 3.4, side, 8.77, 0.064, 0.038, brass);
    b.box(0, 4.5, 0.993 * side, 8.98, 0.16, 0.053, green);
    label(car, "tea", 0, 2.907, 1.002 * side, 7.06, 0.857, 0.55, side > 0 ? 0 : Math.PI);
    label(car, "route", 4.473 * side, 2.89, 0, 1.82, 0.47, 1.3, (side * Math.PI) / 2);

    for (const base of [0.77, 2.88]) {
      const y = base + 1.12;
      inside.box(0, base, 0.63 * side, 6.84, 0.15, 0.47, 0x683b21);
      inside.box(0, base + 0.31, 0.79 * side, 6.79, 0.56, 0.08, 0x794825);
      lights.box(0, y + 0.47, 0.38 * side, 8.47, 0.044, 0.1, light(0xffdf9e, 3));
      if (side > 0) lights.box(0, y, 0, 8.65, 1.04, 0.04, light(0xffbe6c, 0.74));
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * 0.867;
        b.box(x, y, side * 0.96, 0.095, 1.23, 0.099, green);
        b.box(x, y, side * 1.019, 0.018, 1.03, 0.019, brass);
        if (i === 10) break;
        glass.box(x + 0.433, y, side * 1.003, 0.774, 0.98, 0.013, 0x203d4b);
        b.box(x + 0.433, y + 0.203, side * 1.009, 0.77, 0.045, 0.038, 0x60321e);
        inside.rod([x, y - 0.73, 0.49 * side], [x, y + 0.45, 0.49 * side], 0.043, brass);
        if (rand() < 0.43 || i === 9) {
          const cx = x + 0.26 + rand() * 0.28,
            lean = rand() * 0.13 - 0.065,
            cy = y - 0.12 + rand() * 0.14;
          const shirt = rand() < 0.45 ? 0x72544c : 0x253741;
          inside.ball(cx, y - 0.5, side * 0.674, 0.44, 0.57, 0.34, shirt);
          inside.ball(cx + lean, cy, side * 0.668, 0.218, 0.266, 0.224, 0x9c6243);
          inside.ball(cx + lean - 0.016, cy + 0.059, side * 0.63, 0.24, 0.23, 0.23, black);
          inside.rod([cx + 0.07, y - 0.38, side * 0.629], [cx + 0.26, y - 0.62, side * 0.392], 0.11, shirt);
        }
      }
      b.box(4.385 * side, y, 0, 0.1, 1.17, 1.84, black);
      lights.box(4.449 * side, y, 0, 0.07, 0.94, 1.72, light(0xffce7e, 0.84));
      for (const dz of [-0.79, 0, 0.79]) b.box(4.49 * side, y, dz, 0.045, 1.15, 0.067, green);
    }

    for (const base of [1.02, 2.925]) {
      b.box(4.419 * side, base, 0, 0.088, base < 2 ? 0.55 : 0.92, 1.94, green);
    }
    b.box(4.47 * side, 0.63, 0, 0.16, 0.2, 1.89, black);
    b.rod([4.48 * side, 1, 0], [4.54 * side, 1, 0], 0.36, brass);
    lights.rod(
      [4.55 * side, 1, 0],
      [4.57 * side, 1, 0],
      0.285,
      side > 0 ? light(0xffeac4, 9) : light(0xff2d1a, 4),
    );
  }
  b.mesh(car, mat.wet);
  inside.mesh(car, mat.matte);
  lights.mesh(car, mat.lamp);
  glass.mesh(
    car,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.15, depthWrite: false }),
  );
  return car;
}

export function createCrossing(parent: T.Group, mat: Surfaces, label: Label) {
  const b = new Batch();
  for (const side of [-1, 1]) {
    for (const track of [-rail, rail]) {
      const z = track + line * side;
      b.box(0, 0.003, z, 154, 0.012, 0.166, black);
      b.box(0, 0.009, z, 154, 0.015, 0.067, 0xa9aa9e);
    }
    b.box(0, wire, line * side, 154, 0.026, 0.026, black);
    b.box(0, wire + 0.64, line * side, 154, 0.023, 0.025, black);
    for (let i = -72; i <= 72; i += 16) {
      b.rod([i, 0, side * 5.67], [i, 6.8, side * 5.67], 0.113, steel);
      b.rod([i, 6.66, side * 5.67], [i, wire, side * line], 0.024, black, 0.024);
      b.rod([i, wire, side * line], [i, wire + 0.64, side * line], 0.033, black);
      if (side > 0) b.box(i, 6.25, 0, 0.023, 0.021, 11.34, black);
    }
  }
  const signals = [new Batch(), new Batch(), new Batch()];
  for (const [x, z] of [
    [-4.78, 6.15],
    [-4.78, -5.75],
    [4.83, -5.75],
  ] as const) {
    b.rod([x, 0, z], [x, 3.55, z], 0.096, steel);
    b.box(x, 3.08, z, 0.52, 1.25, 0.23, black);
    b.box(x, 3.08, z + 0.121, 0.48, 1.2, 0.026, cream);
    b.box(x, 3.08, z + 0.14, 0.44, 1.15, 0.023, black);
    signals.forEach((batch, i) => {
      const y = 3.46 - i * 0.38;
      b.box(x, y + 0.154, z + 0.23, 0.32, 0.028, 0.26, black);
      batch.rod([x, y, z + 0.15], [x, y, z + 0.18], 0.269, 0xffffff);
    });
  }
  const faces = signals.map(
    (batch) =>
      batch.mesh(parent, new T.MeshBasicMaterial({ vertexColors: true })).material as T.MeshBasicMaterial,
  );
  const colors = [light(0xff1606, 5), light(0xffab21, 5), light(0x1eff89, 4)] as const;
  b.mesh(parent, mat.wet);
  const car = tram(mat, label);
  parent.add(car);
  parent.position.set(0, level(crossing), -crossing);

  return (signal: number, time: number) => {
    const red = signal >= -3 && signal < 13;
    const amber = red && signal > 12;
    faces.forEach((face, i) => {
      const on = [red, amber, !red][i];
      face.color.copy(colors[i] ?? colors[0]).multiplyScalar(on ? 1 : 0.004);
    });
    car.visible = signal >= -3 && signal <= 17;
    car.position.set((signal - 5.2) * 4.4, 0, -line);
    car.rotation.x = 0.006 * Math.sin(time * 5.5);
  };
}

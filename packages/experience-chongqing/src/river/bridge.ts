import { Vector3 } from "three";
import { seeded, shade, waterLevel, type Lights, type RGB, type Structure } from "./geometry";

const amber: RGB = [7.2, 3.45, 1.15];
const sodium: RGB = [3.8, 1.26, 0.32];
const red: RGB = [3.8, 0.113, 0.035];
const headlights: RGB = [5.4, 4.55, 3.85];
const rail: RGB = [0.084, 0.067, 0.071];
const asphalt: RGB = [0.037, 0.038, 0.062];

type Axis = (station: number, elevation?: number, lane?: number) => Vector3;

function traffic(lights: Lights, path: Axis, from: number, to: number, n: number, size: number) {
  const rand = seeded(n);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < n; ++i) {
      const lane = dir * (rand() > 0.62 ? 3.4 : 6.75);
      const a = path(dir > 0 ? from : to, 1.3, lane);
      const b = path(dir > 0 ? to : from, 1.3, lane);
      const phase = (i + rand(0.02, 0.98)) / n;
      const speed = (lane * dir < 5 ? 16.5 : 12.2) / (to - from);
      lights.lamp(a, shade(dir > 0 ? red : headlights, rand(0.37, 1.16)), size, b, speed, phase);
    }
  }
}

/** A double-deck through truss with harp stays and two forked concrete pylons.
 * Stations run from the near pier out across the river. */
export function bridge(steel: Structure, lights: Lights, cars: Lights) {
  const rand = seeded(41);
  const span = 552;
  const start = -268;
  const finish = span + 268;
  const ux = -0.58,
    uz = -Math.sqrt(1 - ux * ux);
  const along = new Vector3(ux, 0, uz);
  const path: Axis = (s, h = 0, w = 0) => new Vector3(146 + ux * s - uz * w, -50 + h, -313 + uz * s + ux * w);
  const box = (lane: number, h: number, w: number, d: number, color: RGB) =>
    steel.bar(path(start, h, lane), path(finish, h, lane), w, color, d);

  box(0, -0.65, 30, 1.3, asphalt);
  box(0, -12, 23, 1.2, [0.24, 0.075, 0.041]);
  box(0, 0.25, 0.8, 0.6, rail);
  for (const dir of [1, -1]) {
    const lane = dir * 11;
    box(dir * 14.5, 0.35, 0.72, 1.12, rail);
    box(dir * 15, 0.6, 0.27, 0.31, [1.82, 0.68, 0.26]);
    box(dir * 13.5, -1.27, 2.3, 0.92, [1.92, 0.24, 0.056]);
    box(dir * 11, -11.69, 1.45, 1.55, [1.71, 0.164, 0.04]);
    box(dir * 10, -12.68, 0.82, 0.55, [2.7, 0.585, 0.09]);
    box(dir * 6, -9, 4.6, 0.76, rail);
    const count = 78;
    for (let i = 0; i < count; i++) {
      const a = start + (i * (finish - start)) / count;
      const b = a + (finish - start) / count;
      const low = i % 2 === 0 ? -11.5 : -1.2;
      const high = -12.7 - low;
      const color: RGB = i % 2 === 0 ? [2.41, 0.31, 0.052] : [1.74, 0.176, 0.019];
      steel.bar(path(a, low, lane), path(b, high, lane), 1.25, color, 1.12);
      steel.bar(path(a, -11.65, lane), path(a, -1, lane), 0.46, [0.79, 0.088, 0.038]);
      steel.bar(path(a, -11.65, 0), path(b, -1, 0), 0.46, [0.79, 0.088, 0.038]);
      lights.lamp(path(a, -10, lane - dir), shade(sodium, rand(0.42, 0.94)), 6.2);
      if (i % 2 === 0) {
        const post = dir * 13.8;
        steel.bar(path(a, 0, post), path(a, 7.4, post), 0.27, rail);
        steel.bar(path(a, 7.4, post), path(a, 8, post - 2 * dir), 0.22, rail);
        lights.lamp(path(a, 8, post - 2 * dir), shade(amber, rand(0.69, 1.2)), 6.4);
      }
    }
  }
  traffic(cars, path, start, finish, 47, 4.3);

  for (const station of [0, span]) {
    const p = (h: number, w = 0, s = 0) => path(station + s, h, w);
    const pier: RGB = [0.142, 0.128, 0.155];
    steel.bar(p(-61), p(-48), 23, pier, 32, 21, 30, along);
    steel.bar(p(-48), p(-29), 19, pier, 27, 15, 30, along);
    for (const dir of [-1, 1]) {
      const shoulder = p(-4, dir * 20.1);
      const knee = p(-32, dir * 9.5);
      const crown = p(75, dir * 3.6);
      steel.bar(knee, shoulder, 15, [0.335, 0.301, 0.302], 12.4, 10, 7.2, along);
      steel.bar(shoulder, crown, 10, [0.7, 0.616, 0.615], 7.2, 8.2, 6.9, along);
      steel.bar(crown, p(111, dir * 2.1), 8.2, [0.55, 0.562, 0.695], 6.9, 6.1, 4.7, along);
      // Hot inner chamfer catches the floods from the pier shoulders.
      steel.bar(p(-5, dir * 16.36, -4.8), p(74, dir * 0.2, -4.1), 1.18, [2.4, 1.56, 0.82]);
      steel.bar(p(-29, dir * 3.25, -7), p(-5, dir * 16.36, -4.8), 1.2, [1.56, 0.83, 0.38]);
      lights.lamp(p(-4, dir * 16, -5), [7, 4.2, 2.1], 12);
      lights.lamp(p(74, dir * 0.3, -4.25), [3.3, 2.1, 1.4], 10);
      for (let i = 0; i < 10; i++) {
        const a = p(106 - i * 3.6, 0, dir * 3.44);
        const b = p(0.65, 0, dir * (251 - 19 * i));
        steel.bar(a, b, 0.94, [0.707, 0.093, 0.048], 0.69);
        steel.bar(a, b.clone().lerp(a, 0.94), 1.32, rail);
      }
      lights.lamp(p(112, dir * 2), red, 7, p(112, dir * 2), -0.61, 0.23);
    }
    steel.bar(p(111), p(112), 6.45, rail, 8.25, 6.45, 8.25, along);
    steel.bar(p(70), p(111), 8.36, [0.21, 0.197, 0.19], 1.5, 6.62, 1.5, along);
  }
  for (const s of [-205, -120, span + 120, span + 205]) {
    steel.bar(path(s, -63), path(s, -12), 13, [0.104, 0.099, 0.135], 9, 18, 11);
  }
}

/** Floodwalls and elevated carriageways leave a dark band of waterfront below
 * the orange lamps. The near road is broken into runs to follow the hillside. */
export function banks(steel: Structure, lights: Lights, cars: Lights, foreground: Structure) {
  const rand = seeded(5883);
  const path: Axis = (s, h = 0, w = 0) => new Vector3(s, -83 + h, -955 + w);
  steel.bar(path(-5000, -24, -210), path(5000, -24, -210), 435, [0.044, 0.034, 0.068], 28);
  steel.bar(path(-5000, -6, -210), path(5000, -6, -210), 410, [0.038, 0.043, 0.055], 13);
  steel.bar(path(-3600, -0.88), path(3600, -0.88), 18, asphalt, 2);
  // Mixed-use podiums and small pools of light break the long quay line.
  for (let s = -2450; s < 2450; s += 43) {
    const height = rand(6, 22);
    const tint: RGB = rand() > 0.27 ? [3.8, 1.13, 0.32] : [0.84, 1.45, 3.1];
    steel.bar(path(s, height * 0.5, -18), path(s + 41, height * 0.5, -18), 18, [0.027, 0.036, 0.056], height);
    if (rand() > 0.5) {
      steel.bar(path(s, height, -8), path(s + 36, height, -8), 1.8, shade(tint, 0.52), 0.76);
    }
    for (let i = 0; i < 6; i++) {
      const a = rand(1, height);
      const x = s + rand(0, 34);
      steel.bar(path(x, a, -8), path(x + rand(2, 8), a, -8), 1.43, shade(tint, rand(0.15, 1.2)), rand(0.6, 2));
    }
  }
  for (let s = -3200; s < 3200; s += 29) {
    const p = path(s, 8, 8);
    lights.lamp(p, rand() > 0.06 ? amber : headlights, rand(9, 18));
    steel.bar(path(s, 0, 8), p, 0.56, rail);
    steel.bar(path(s, -3, 8), path(s + 28, -3, 8), 1.45, shade(sodium, rand(0.12, 0.74)), 0.94);
    if (rand() < 0.59) lights.lamp(path(s, -14, 8), shade(sodium, 0.48), 11.5);
    if (rand() < 0.25) {
      const dock = path(s, -20, 19);
      steel.bar(dock, path(s + 30, -20, 19), 13, [0.075, 0.076, 0.118], 4);
      lights.lamp(path(s, -17, 21), sodium, 13);
      steel.bar(path(s, -14.5, 19), path(s + 24, -14.5, 19), 7, [0.065, 0.053, 0.071], 4.5);
      steel.bar(path(s, -13, 23), path(s + 24, -13, 23), 1.8, [2, 0.489, 0.126], 1.1);
    }
  }
  traffic(cars, path, -2500, 2500, 155, 8);
  for (let s = -900; s < 900; s += 60) {
    const a = s + 60;
    const z = (x: number) => -201 + Math.sin(x / 98) * 8;
    const near: Axis = (x, h = 0, w = 0) => new Vector3(x, -82 + h, z(s) + ((z(a) - z(s)) * (x - s)) / 60 + w);
    foreground.bar(near(s, -0.83), near(a, -0.83), 16, asphalt, 2);
    foreground.bar(near(s, 1, -7), near(a, 1, -7), 0.7, [0.58, 0.239, 0.067]);
    foreground.bar(near(s, 0.71, 7), near(a, 0.71, 7), 0.3, [0.098, 0.095, 0.104], 0.75);
    foreground.bar(near(s, 0.63), near(a, 0.63), 0.46, [0.143, 0.141, 0.163], 0.76);
    if (Math.abs(s) < 420) {
      for (let x = s; x < a; x += 10) {
        for (const lane of [-4.43, 4.43]) {
          foreground.bar(near(x, 0.2, lane), near(x + 4, 0.2, lane), 0.23, [0.261, 0.229, 0.204], 0.06);
        }
      }
    }
    foreground.bar(near(s, -20), near(s, -1), 5, rail);
    for (const i of [0, 30]) {
      foreground.bar(near(s + i, 0, 7), near(s + i, 7, 7), 0.32, rail);
      cars.lamp(near(s + i, 7, 7), amber, 4);
    }
  }
  const nearEdge: Axis = (x, h = 0, w = 0) => new Vector3(x, -82 + h, -201 + w);
  traffic(cars, nearEdge, -850, 850, 68, 2.25);
  foreground.bar(
    new Vector3(-1400, waterLevel + 1, -108),
    new Vector3(1400, waterLevel + 1, -108),
    219,
    [0.02, 0.022, 0.033],
    8,
  );
}

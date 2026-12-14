import { randomStream } from "../sprigs";
import type { Frame, Point } from "./geometry";

const green = [0x809645, 0x738443, 0x94ac59, 0x5e7a38, 0x516e43, 0xb0a951];
const shape = [
  [0, 0],
  [-0.32, 0.14],
  [-0.41, -0.11],
  [-0.3, -0.31],
  [-0.56, -0.55],
  [-0.22, -0.58],
  [0, -1],
  [0.21, -0.6],
  [0.48, -0.47],
  [0.29, -0.31],
  [0.33, 0.08],
] as const;

/** A few neglected runners hang over the coping. The stems follow the edge of
 * the stone, then bend down towards the wall where they find a hold. */
export function ivy(frame: Frame, w: number, seed: number) {
  const rand = randomStream(seed);
  const x = (0.5 - rand()) * (w - 1.24);
  const base = 0.54 + rand() * 0.32;
  for (let j = -3; j <= 3; j++) {
    const start = x + j * 0.101 + 0.058 * rand();
    const count = Math.floor(5 + 13 * rand() - Math.abs(j));
    let point: Point = [start, 0.012, 0.13];
    frame.pipe(0x646339, [start - 0.03, -0.026, -0.14], point, 0.005, 4);
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? -1 : 1;
      const next: Point = [
        point[0] + (rand() - 0.47) * 0.069,
        point[1] - base * (0.041 + 0.043 * rand()),
        i < 2 ? 0.142 : 0.104 + rand() * 0.018,
      ];
      frame.pipe(0x475131, point, next, 0.0036, 4);
      const stem: Point = [next[0] + side * 0.029, next[1] + 0.008, next[2] + rand() * 0.032 + 0.016];
      frame.pipe(0x718448, next, stem, 0.0023, 3);
      const leaf = frame.at(...stem, 0.74 * (rand() - 0.5), -0.13 - rand() * 0.51, side * (rand() + 0.33));
      const size = (0.064 + 0.055 * rand()) * (1 - (0.38 * i) / count);
      const color = green[Math.floor(green.length * rand())] ?? 0x809445;
      const mid: Point = [0, -0.35 * size, 0.009];
      const edge = shape.map(([x, y]): Point => [x * size, y * size, rand() * 0.008]);
      for (const [k, a] of edge.entries()) {
        const b = edge[(k + 1) % edge.length];
        if (!b) continue;
        leaf.quad("ivy", color, [mid, a, b, b], [0, 0, 1, 1], [1.19, 0.73, 0.85, 0.85]);
      }
      point = next;
    }
  }
}

import { TOWER } from "../layout.ts";
import { ivy, posy, shrub, tree } from "./botany.ts";
import { crate, lantern, ropeCoil } from "./props.ts";
import { BRASS, type Batch, IRON, O, type Random, TAU, type XZ } from "./workshop.ts";

function jetty(g: Batch, r: Random) {
  // A short bolted gangway leading off the turnbridge. The first step meets
  // the moving end of the bridge at the exact height of the upper landing.
  for (let i = 0; i < 14; i++) {
    const x = 18.973 + i * 0.197;
    const width = i < 2 ? 1.392 : r.between(1.403, 1.535);
    g.box(
      "wood",
      r.pick([0x775338, 0x8f5737, 0xa3734c, 0x885437, 0x856247]),
      [x, -0.054, -9],
      [0.191, 0.122, width],
      [0, r.between(-0.003, 0.003), 0],
    );
    for (const z of [-9.607, -8.393]) {
      g.cylinder("iron", IRON, [x, 0.009, z], 0.026, 0.011, 7);
    }
  }
  for (const z of [-9.687, -8.313]) {
    g.box("iron", IRON, [20.256, -0.002, z], [2.745, 0.034, 0.041]);
    for (const x of [19.121, 21.536]) g.box("brass", BRASS, [x, 0.007, z], [0.105, 0.028, 0.083]);
  }
}

function guard(g: Batch, path: XZ[], height: number) {
  let last: XZ | undefined;
  for (const [x, z] of path) {
    g.cylinder("iron", IRON, [x, height * 0.429, z], 0.061, height * 1.18, 8);
    g.cylinder("iron", 0x5d473b, [x, 0.077, z], 0.122, 0.208, 9, 0.088);
    g.cylinder("brass", 0xb18145, [x, height, z], 0.083, 0.058, 9);
    if (last) {
      const [u, v] = last;
      g.tube(
        "rope",
        0x624737,
        [
          [x, height - 0.045, z],
          [(x + u) * 0.5, height * 0.543, (z + v) * 0.5],
          [u, height - 0.045, v],
        ],
        0.027,
        8,
      );
    }
    last = [x, z];
  }
}

export function landing(g: Batch, close: Batch, r: Random) {
  const [x, , z] = TOWER;
  g.local([x, 0, z], O, () => {
    g.cylinder("slate", 0x655e52, [0, -0.148, 0], 1.371, 0.283, 32, 1.312);
    for (let i = 0; i < 27; i++) {
      const angle = (i * TAU) / 27;
      g.box(
        "slate",
        r.pick([0x887f78, 0x998970, 0xa99a7d, 0x968877]),
        [Math.sin(angle) * 1.217, -0.062, Math.cos(angle) * 1.217],
        [0.267, 0.144, 0.256],
        [0, angle, 0],
      );
    }
    g.contact([0, 0.013, 0], 1.819, 1.833, 0.93);
  });
  jetty(g, r);
  guard(
    g,
    [
      [19.194, -10.874],
      [20.006, -11.155],
      [20.567, -11.229],
      [21.292, -11.77],
    ],
    0.571,
  );
  guard(
    g,
    [
      [23.219, -5.871],
      [24.119, -6.272],
      [24.428, -7.376],
      [24.367, -8.388],
    ],
    0.568,
  );
  guard(
    g,
    [
      [19.014, -6.386],
      [19.373, -5.949],
      [20.684, -5.891],
      [21.643, -5.769],
    ],
    0.333,
  );
  shrub(g, r, 19.731, -10.99, 0.416);
  shrub(g, r, 20.485, -11.042, 0.453);
  tree(g, r, 21.116, -11.792, 0.797);
  tree(g, r, 23.971, -11.289, 1.144);
  tree(g, r, 24.157, -8.963, 0.697);
  for (const [u, v] of [
    [24.241, -6.841],
    [23.793, -5.991],
    [22.491, -5.967],
    [24.166, -7.431],
    [24.286, -8.04],
    [24.009, -9.376],
    [23.775, -9.966],
    [19.124, -6.877],
    [20.394, -6.017],
  ] as const)
    shrub(g, r, u, v, r.between(0.211, 0.465));
  for (let i = 0; i < 9; i++) {
    const angle = 0.016 + (i % 3) * 0.156 + Math.floor(i / 3) * 1.469;
    ivy(
      g,
      r,
      [x + Math.sin(angle) * 1.103, 0.002, z + Math.cos(angle) * 1.103],
      r.between(0.359, 0.987),
      true,
    );
  }
  for (let i = 0; i < 17; i++) {
    const u = r.between(22.35, 23.821);
    posy(
      close,
      r,
      [u, -0.033, r.between(-5.951, -5.79)],
      r.between(0.149, 0.274),
      false,
      i % 2 ? 0xffdf99 : 0x9f98d8,
    );
  }
  for (const [u, v] of [
    [22.173, -5.826],
    [21.528, -11.683],
  ] as const) {
    lantern(g, u, v, 1.211);
  }
  crate(g, r, [24.237, -0.018, -7.544], 0.613, 0.132);
  ropeCoil(g, [23.579, 0.004, -6.181], 0.259);
}

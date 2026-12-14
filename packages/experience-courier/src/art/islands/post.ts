import * as T from "three";
import type { Frame } from "../types.ts";
import type { XYZ } from "../layout.ts";
import { ivy, posy, shrub, tree } from "./botany.ts";
import { crate, fence, flowerpot, lantern, pennant, ropeCoil, sign } from "./props.ts";
import {
  BRASS,
  Batch,
  component,
  CREME,
  type Finishes,
  pivot,
  IRON,
  O,
  OAK,
  POST,
  type Random,
  TAU,
  WALNUT,
} from "./workshop.ts";

function parcel(g: Batch, pos: XYZ, size: number, angle: number) {
  g.local(
    pos,
    [0, angle, 0],
    () => {
      g.box("paper", 0xd19b5e, [0, 0.122, 0], [0.412, 0.244, 0.287]);
      g.box("rope", WALNUT, [0, 0.123, 0], [0.019, 0.255, 0.3]);
      g.box("rope", WALNUT, [0, 0.124, 0], [0.429, 0.255, 0.017]);
      g.box("paper", 0xffebbe, [0.088, 0.249, 0.029], [0.144, 0.016, 0.105], [0, -0.287, 0]);
      g.box("paint", POST, [0.129, 0.257, 0.031], [0.048, 0.009, 0.039], [0, -0.287, 0]);
      g.contact([0, 0.003, 0], 0.33, 0.214);
    },
    [size, size, size],
  );
}

function sack(g: Batch, at: XYZ, size: number, angle: number) {
  g.local(
    at,
    [0, angle, 0],
    () => {
      const rings = [
        [0, 0.207],
        [0.105, 0.249],
        [0.285, 0.271],
        [0.493, 0.194],
        [0.57, 0.077],
        [0.639, 0.128],
      ];
      let previous: XYZ[] = [];
      for (const [y = 0, radius = 0] of rings) {
        const circle: XYZ[] = [];
        for (let j = 0; j < 13; j++) {
          const a = (j * TAU) / 13;
          const d = radius * (1 + 0.104 * Math.sin(6 * a + y * 2.7));
          circle.push([d * Math.cos(a) - y * 0.146, y, d * Math.sin(a) * 0.874]);
        }
        previous.forEach((p, i) => {
          const j = (i + 1) % circle.length;
          const a = circle[i],
            b = circle[j],
            c = previous[j];
          if (a && b && c) {
            g.face("fabric", 0xc6a576, [p, a, b, c], [0.78, 1, 0.913, 0.74]);
          }
        });
        previous = circle;
      }
      for (let j = 0; j < 2; j++) g.hoop("rope", WALNUT, [-0.08, 0.544 + j * 0.026, 0], 0.1, 0.016, 10);
      g.box("paper", CREME, [-0.057, 0.371, 0.216], [0.129, 0.177, 0.014], [-0.224, 0.174, 0.219]);
      g.box("paint", POST, [-0.045, 0.421, 0.212], [0.082, 0.027, 0.017], [-0.224, 0.174, 0.219]);
      g.contact([0, 0.003, 0], 0.476, 0.382);
    },
    [size, size, size],
  );
}

function sortingTable(g: Batch, r: Random) {
  g.local([-3.546, -0.029, -1.161], [0, Math.PI * 0.48, 0], () => {
    for (const x of [-0.558, 0.558]) {
      for (const z of [-0.201, 0.201]) g.box("wood", WALNUT, [x, 0.329, z], [0.093, 0.763, 0.098]);
      g.box("wood", 0x774329, [x, 0.256, 0], [0.089, 0.096, 0.523]);
    }
    g.box("wood", OAK, [0, 0.717, 0], [1.367, 0.087, 0.613]);
    g.box("wood", WALNUT, [0, 0.207, 0], [1.209, 0.079, 0.445]);
    for (let j = 0; j < 12; j++) {
      g.box(
        "paper",
        r.pick([0xf9e5bc, 0xffedb8, 0xd7c689]),
        [-0.174, 0.772 + j * 0.012, -0.08],
        [0.287, 0.015, 0.177],
        [0.006, r.between(-0.299, 0.33), 0],
      );
    }
    g.box("paper", 0xffefc9, [0.164, 0.772, 0.071], [0.286, 0.019, 0.156]);
    // A cancelled stamp on the top envelope and a still-wet red wax seal.
    g.box("paper", 0x5e8368, [-0.093, 0.916, -0.124], [0.052, 0.003, 0.063]);
    g.hoop("paper", 0x433c38, [-0.124, 0.922, -0.107], 0.034, 0.003, 12);
    for (let j = 0; j < 3; j++) {
      g.box("paper", 0x483c37, [-0.068, 0.924, -0.117 + j * 0.009], [0.071, 0.002, 0.003]);
      g.box("paper", 0x71513d, [-0.211, 0.921, -0.067 + j * 0.016], [0.081, 0.002, 0.006]);
    }
    // Two shallow drawers and a slotted pigeonhole under the desk.
    for (const side of [-1, 1]) {
      g.box("wood", WALNUT, [side * 0.255, 0.563, -0.016], [0.493, 0.206, 0.473]);
      g.box("wood", 0xa16740, [side * 0.256, 0.561, 0.236], [0.468, 0.163, 0.036]);
      g.box("brass", BRASS, [side * 0.259, 0.567, 0.267], [0.181, 0.086, 0.023]);
      g.box("paper", CREME, [side * 0.259, 0.579, 0.28], [0.136, 0.033, 0.008]);
      g.rod("iron", IRON, [side * 0.258, 0.537, 0.261], [side * 0.258, 0.537, 0.298], 0.021, 7);
    }
    for (const x of [0.024, 0.304]) {
      g.rod("paper", WALNUT, [x, 0.785, 0.152], [0.164, 0.785, 0.054], 0.006, 4);
    }
    g.cylinder("paint", POST, [0.164, 0.79, 0.051], 0.034, 0.013, 8);
    g.box("iron", IRON, [0.421, 0.786, -0.113], [0.143, 0.047, 0.115]);
    g.cylinder("wood", WALNUT, [0.421, 0.847, -0.113], 0.042, 0.116, 8, 0.063);
    g.pebble("wood", 0xc16636, [0.421, 0.914, -0.113], [0.081, 0.041, 0.073]);
    g.box("brass", BRASS, [0.454, 0.777, 0.131], [0.189, 0.034, 0.132]);
    g.box("paint", 0xa42c1e, [0.454, 0.797, 0.134], [0.162, 0.021, 0.112]);
    for (let k = 0; k < 3; k++) {
      parcel(g, [-0.364 + k * 0.379, 0.256, 0], 0.766, r.between(-0.133, 0.061));
    }
    parcel(g, [-0.512, 0.767, 0.022], 0.624, 0.15);
    g.contact([0, 0.033, 0], 0.96, 0.61);
  });
}

function pier(g: Batch, r: Random) {
  const x = -0.701;
  for (let j = 0; j < 11; j++) {
    g.box(
      "wood",
      r.pick([0x825332, 0x95633e, 0xad7142, 0x935d36]),
      [x, -0.031, 3.014 + j * 0.193],
      [r.between(1.518, 1.62), 0.133, 0.185],
    );
    for (const s of [-1, 1])
      g.cylinder("iron", IRON, [x + s * 0.55, 0.036, 3.018 + j * 0.193], 0.016, 0.016, 6);
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.559;
    g.box("wood", WALNUT, [u, -0.184, 3.815], [0.166, 0.198, 2.376]);
    g.beam("wood", WALNUT, [u, -1.288, 2.538], [u, -0.154, 4.621], 0.177, 0.17);
    for (const z of [3.364, 4.763]) {
      g.cylinder("wood", OAK, [u + s * 0.068, 0.024, z], 0.092, 0.849, 10);
      for (let j = 0; j < 3; j++) {
        g.cylinder("rope", 0xc5a070, [u + s * 0.068, 0.257 + j * 0.045, z], 0.122, 0.042, 10);
      }
      g.cylinder("brass", BRASS, [u + s * 0.068, 0.469, z], 0.109, 0.071, 10);
    }
  }
  // A closed line separates the landing from the playable yard.
  g.tube(
    "rope",
    0xb2804c,
    [
      [x - 0.627, 0.311, 3.38],
      [x, 0.231, 3.38],
      [x + 0.627, 0.311, 3.38],
    ],
    0.031,
    9,
  );
  g.box("iron", IRON, [x, 0.257, 3.362], [0.635, 0.249, 0.071]);
  ropeCoil(g, [x + 0.224, 0.044, 4.505], 0.224);
  crate(g, r, [x - 0.268, 0.038, 4.12], 0.877, -0.089);
  sack(g, [x + 0.112, 0.044, 3.905], 0.933, -0.321);
  parcel(g, [x - 0.273, 0.513, 4.115], 0.821, 0.204);
}

export function postOffice(
  town: T.Group,
  model: T.Group,
  palette: Finishes,
  g: Batch,
  close: Batch,
  r: Random,
) {
  const office = component(model, "SkyPost");
  const origin: XYZ = [-1.45, -0.024, -3.75];
  const motion = new T.Group();
  motion.name = "Village clock";
  motion.position.set(...origin);
  town.add(motion);
  const arrow = pivot(motion, component(model, "PostVane"), palette);
  const hands = [0, -Math.PI / 2].map((yaw) => {
    const dial = new T.Group(),
      hand = new T.Group(),
      clock = new Batch();
    dial.position.set(-1.875, 2.79, -1.077);
    dial.rotation.y = yaw;
    hand.position.z = 0.749;
    clock.box("paint", 0xab341c, [0, 0.097, 0], [0.015, 0.435, 0.009]);
    clock.rod("paint", POST, [0, -0.12, 0], [0, -0.12, 0.008], 0.029, 8);
    clock.addTo(hand, palette);
    dial.add(hand);
    motion.add(dial);
    return hand;
  });
  g.local(origin, O, () => {
    g.import(office, ["PostVane"]);
    g.contact([0, 0.03, -0.169], 2.913, 0.973, 0.91);
    g.contact([-1.84, 0.005, -0.641], 1.061, 0.801, 0.9);
    g.contact([2.073, 0.031, 0.142], 0.47, 0.396, 0.88);
    for (const s of [-1, 1]) {
      const u = s * 1.015;
      g.box("wood", 0x376861, [u, 0.8, 0.247], [0.695, 0.169, 0.203]);
      g.box("wood", 0x366353, [u, 0.882, 0.247], [0.737, 0.044, 0.218]);
      g.box("wood", 0x426e60, [s * 1.397, 1.23, 0.097], [0.152, 0.94, 0.104]);
      for (let j = 0; j < 11; j++) {
        g.box(
          "wood",
          j % 2 ? 0x447765 : 0x58856d,
          [s * 1.398, 0.829 + j * 0.08, 0.149],
          [0.139, 0.049, 0.035],
          [0.336, 0, 0],
        );
      }
      for (let j = 0; j < 4; j++) {
        posy(g, r, [u - 0.25 + j * 0.159, 0.865, 0.251], 0.171, false, j % 2 ? 0xff5f40 : 0xffecb6);
      }
      ivy(g, r, [s * 1.306, 0.856, 0.361], 0.371);
      ivy(g, r, [s * 1.526, 0.021, 0.148], s > 0 ? 1.32 : 1.826, true);
    }
    flowerpot(g, r, [-0.883, 0.003, 0.372], 0.359, 0xe3613a);
    flowerpot(g, r, [-1.267, 0, 0.403], 0.256, 0xffc52b);
    flowerpot(g, r, [1.349, 0.006, 0.379], 0.269, 0xffdb47);
    ivy(g, r, [-2.311, 0.024, -0.474], 2.22, true);
    ivy(g, r, [-1.718, 2.254, -0.411], 0.946);
    for (let k = 0; k < 5; k++) {
      ivy(g, r, [1.772, 0.858, -0.531 - k * 0.365], 0.383 + r.next() * 0.283);
    }
  });
  sign(town, r, [-0.701, 0.257, 3.406], 0.572, 0.21, "PIER 05");
  tree(g, r, -4.16, -3.285, 0.81, false);
  tree(g, r, 2.067, -3.819, 0.67);
  tree(g, r, -3.523, -5.921, 1.104);
  shrub(g, r, 1.211, -3.746, 0.331);
  shrub(g, r, -3.786, -2.22, 0.348);
  shrub(g, r, -3.665, 0.937, 0.52);
  sortingTable(g, r);
  crate(g, r, [-3.499, -0.028, -0.096], 0.85, 0.143);
  crate(g, r, [-2.437, -0.03, 2.138], 0.87, -0.131);
  sack(g, [-3.427, -0.035, 0.424], 0.967, -0.26);
  sack(g, [-2.088, -0.03, 2.531], 0.821, 0.275);
  parcel(g, [-2.447, 0.446, 2.152], 1.083, 0.311);
  parcel(close, [-3.467, 0.421, -0.093], 0.954, -0.366);
  parcel(close, [-3.453, 0.681, -0.092], 0.711, -0.164);
  fence(g, r, [
    [-3.824, 0.675],
    [-3.465, 1.73],
    [-2.688, 2.514],
    [-2.31, 2.938],
    [-1.718, 3.09],
  ]);
  fence(
    g,
    r,
    [
      [0.25, 3.177],
      [1.422, 3.12],
      [2.63, 3.128],
      [3.576, 3.577],
      [3.181, 1.526],
    ],
    true,
  );
  fence(g, r, [
    [1.56, -3.289],
    [2.56, -3.222],
    [3.076, -2.817],
    [3.026, -1.94],
  ]);
  lantern(g, 2.934, -2.873, 1.775);
  lantern(g, 3.264, 3.59, 1.451);
  g.cylinder("wood", WALNUT, [1.172, 1.597, -3.532], 0.053, 3.282, 8, 0.032);
  g.pebble("brass", BRASS, [1.172, 3.282, -3.532], [0.087, 0.1, 0.087]);
  pennant(g, [1.172, 3.195, -3.532], 1.065, 0.53);
  pier(g, r);
  dryingLine(g);
  return (frame: Frame) => {
    const t = frame.reduced ? 0 : frame.time;
    arrow.rotation.y = -0.242 + 0.093 * Math.sin(t * 0.933) + 0.049 * Math.cos(t * 2.667);
    const seconds = t + 36.92;
    const tick = Math.floor(seconds) + T.MathUtils.smoothstep(seconds % 1, 0.91, 0.998);
    for (const hand of hands) hand.rotation.z = (-TAU * tick) / 60;
  };
}

function dryingLine(g: Batch) {
  const pole: XYZ = [2.608, 1.834, -3.92];
  g.rod("wood", WALNUT, [pole[0], -0.05, pole[2]], pole, 0.043);
  g.cylinder("brass", BRASS, pole, 0.054, 0.055, 9);
  const line = (u: number): XYZ => [
    0.113 + u * 2.495,
    1.812 - Math.sin(Math.PI * u) * 0.189,
    -4.681 + 0.761 * u,
  ];
  g.tube("rope", 0xaa8658, [line(0), line(0.5), line(1)], 0.013, 8);
  for (let i = 0; i < 3; i++) {
    const a = 0.171 + i * 0.221;
    const patch = (u: number, v: number): XYZ => {
      const [x, y, z] = line(a + 0.183 * u);
      return [x + v * 0.197, y - 0.595 * v, z + (0.011 + 0.033 * v) * Math.sin(8 * u + 0.14 * i) + v * 0.011];
    };
    for (let j = 0; j < 6; j++) {
      const u = j / 6,
        v = u + 1 / 6;
      for (const [top, bottom, tint] of [
        [0, 0.713, 0xe0c595],
        [0.713, 0.809, 0xb62b1e],
        [0.809, 1, 0xdfc089],
      ] as const) {
        g.face(
          "cloth",
          tint,
          [patch(u, top), patch(u, bottom), patch(v, bottom), patch(v, top)],
          [1, 0.88, 0.931, 1],
          [top * 0.077, bottom * 0.077, bottom * 0.077, top * 0.077],
        );
      }
    }
    for (const u of [0.094, 0.879])
      g.box("wood", 0xc2854b, patch(u, 0), [0.027, 0.087, 0.033], [0.315, 0, 0.17]);
  }
}

import * as T from "three";
import type { XYZ } from "../layout.ts";
import type { Frame } from "../types.ts";
import { ivy, shrub, tree } from "./botany.ts";
import { crate, fence, flowerpot, lantern } from "./props.ts";
import {
  Batch,
  BRASS,
  component,
  CREME,
  type Finishes,
  IRON,
  O,
  OAK,
  pivot,
  POST,
  type Random,
  TAU,
  WALNUT,
} from "./workshop.ts";

const at: XYZ = [10.687, -0.024, -12.481];
const heading = -0.18;
const COPPER = 0xaf623a;

function siderealClock(parent: T.Group, palette: Finishes) {
  const dial = new T.Group();
  dial.name = "Local sidereal time";
  const yaw = heading - (0.64 * TAU) / 8;
  dial.position.set(at[0] + 1.72 * Math.sin(yaw), at[1] + 1.281, at[2] + 1.72 * Math.cos(yaw));
  dial.rotation.y = yaw;
  parent.add(dial);
  const hand = (length: number, width: number, depth: number) => {
    const gear = new T.Group(),
      g = new Batch();
    gear.position.z = depth;
    g.box("brass", CREME, [0, length * 0.36, 0], [width, 1.19 * length, 0.029]);
    g.box("brass", 0xffc45a, [0, length * 0.85, 0], [width * 1.43, width * 1.43, 0.031], [0, 0, 0.785]);
    g.rod("brass", BRASS, O, [0, 0, 0.028], 0.064, 10);
    g.addTo(gear, palette);
    dial.add(gear);
    return gear;
  };
  const minutes = hand(0.447, 0.026, 0.01),
    hours = hand(0.318, 0.044, 0.047);
  return (dusk: number) => {
    const time = 5.165 + dusk * 1.438;
    hours.rotation.z = (-TAU * time) / 12;
    minutes.rotation.z = -TAU * time;
  };
}

function serviceStair(g: Batch, close: Batch) {
  const arc = (a: number, y: number, d: number): XYZ => [at[0] + d * Math.sin(a), y, at[2] + d * Math.cos(a)];
  const steps = 14;
  // The iron stairs climb the outside of the drum to the timber gallery.
  for (let i = 0; i < steps; i++) {
    const a = -0.91 - 0.117 * i,
      h = 0.156 * (i + 1);
    const tread = arc(a, h, 1.981);
    g.box("iron", IRON, tread, [0.262, 0.048, 0.647], [0, a, 0]);
    g.box("brass", 0xb48b56, arc(a + 0.058, h + 0.024, 1.981), [0.031, 0.013, 0.628], [0, a, 0]);
    for (let j = 1; j <= 4; j++) {
      close.box(
        "iron",
        0x222b31,
        arc(a + 0.021 * j - 0.059, h + 0.026, 1.981),
        [0.024, 0.009, 0.548],
        [0, a, 0],
      );
    }
    const rail = arc(a, h + 0.579, 2.246);
    if (i === 0 || i % 3 === 1) {
      g.rod("iron", IRON, arc(a, h, 2.246), rail, 0.035);
      g.cylinder("brass", BRASS, rail, 0.05, 0.056, 7);
      g.beam("iron", IRON, arc(a, h - 0.059, 2.23), arc(a, h - 0.362, 1.371), 0.068, 0.075);
    }
    if (i === 0) continue;
    g.rod("brass", BRASS, rail, arc(a + 0.117, h + 0.423, 2.246), 0.029);
    for (const radius of [1.738, 2.22]) {
      g.beam("iron", IRON, arc(a, h - 0.092, radius), arc(a + 0.117, h - 0.248, radius), 0.09, 0.123);
    }
  }
}

function steamPlant(g: Batch, close: Batch) {
  const metal = [12.84, -0.03, -11.684] as const;
  g.local(metal, O, () => {
    g.cylinder("iron", IRON, [0, 0.129, 0], 0.362, 0.277, 14);
    g.cylinder("copper", COPPER, [0, 0.753, 0], 0.271, 1.027, 15);
    g.cylinder("copper", 0xc67c42, [0, 1.303, 0], 0.269, 0.104, 15, 0.127);
    g.cylinder("iron", IRON, [0, 1.389, 0], 0.116, 0.092, 11);
    g.cylinder("brass", BRASS, [0, 1.437, 0], 0.168, 0.033, 11);
    for (let i = 0; i < 3; i++) {
      const y = 0.325 + i * 0.44;
      g.cylinder("brass", BRASS, [0, y, 0], 0.309, 0.067, 16);
      for (let j = 0; j < 9; j++) {
        const a = (j * TAU) / 9;
        g.cylinder("iron", IRON, [0.284 * Math.sin(a), y, 0.284 * Math.cos(a)], 0.023, 0.105, 6);
      }
    }
    // Pressure dial, petcock and a six-spoke red stop valve.
    g.rod("brass", BRASS, [0, 1.026, 0.182], [0, 1.026, 0.362], 0.184, 18);
    g.rod("paint", CREME, [0, 1.026, 0.357], [0, 1.026, 0.371], 0.151, 18);
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.501;
      g.box(
        "paint",
        i === 4 ? POST : IRON,
        [0.12 * Math.sin(a), 1.026 + 0.12 * Math.cos(a), 0.373],
        [0.013, 0.036, 0.008],
        [0, 0, -a],
      );
    }
    g.rod("paint", POST, [-0.017, 1.006, 0.38], [0.084, 1.088, 0.38], 0.01, 5);
    g.rod("brass", BRASS, [0, 0.548, 0.206], [0, 0.548, 0.483], 0.045);
    g.hoop("paint", POST, [0, 0.548, 0.462], 0.17, 0.025, 14, O);
    for (let i = 0; i < 3; i++)
      g.box("paint", POST, [0, 0.548, 0.462], [0.032, 0.337, 0.031], [0, 0, (i * TAU) / 6]);
    g.tube(
      "copper",
      COPPER,
      [
        [0, 0.682, 0],
        [0.487, 0.692, 0],
        [0.508, 0.471, 0.144],
        [0.508, -0.238, 0.191],
      ],
      0.071,
    );
    g.tube(
      "copper",
      COPPER,
      [
        [0, 0.944, 0],
        [-0.527, 0.941, -0.186],
        [-0.602, 1.473, -0.235],
        [-0.835, 1.544, -0.236],
      ],
      0.083,
    );
    g.cylinder("brass", BRASS, [0.509, 0.277, 0.195], 0.122, 0.093, 10);
    g.contact([0, 0.035, 0], 0.639, 0.668);
  });
  close.tube(
    "iron",
    IRON,
    [
      [12.63, 0.573, -11.8],
      [12.373, 1.092, -11.881],
      [12.33, 1.966, -11.894],
      [11.942, 2.138, -11.912],
    ],
    0.043,
  );
}

// The drive and orbital stage use the same gear module. A turn of the
// 13-tooth pinion advances the 36-tooth stage by 13 teeth, in reverse.
function gear(g: Batch, teeth: number, step: number, color: number) {
  const radius = teeth * step * 0.5;
  g.cylinder("brass", color, O, radius - step * 1.15, 0.048, Math.max(14, teeth));
  g.cylinder("brass", BRASS, [0, 0.011, 0], step * 2.09, 0.079, 9);
  for (let i = 0; i < teeth; i++) {
    g.local(O, [0, (i * TAU) / teeth, 0], () => {
      const root = radius - step * 1.24,
        tip = radius + step;
      const bases: XYZ[] = [
        [-0.91 * step, -0.021, root],
        [0.91 * step, -0.021, root],
        [0.56 * step, -0.021, tip],
        [-0.56 * step, -0.021, tip],
      ];
      const tops: XYZ[] = bases.map(([x, , z]) => [x, 0.021, z]);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        const a = bases[j],
          b = bases[k],
          c = tops[k],
          d = tops[j];
        if (a && b && c && d) g.face("brass", color, [d, c, b, a]);
      }
      g.face("brass", color, tops.reverse());
      g.face("brass", color, bases);
    });
  }
}

function orrery(town: T.Group, palette: Finishes, g: Batch) {
  const centre: XYZ = [7.381, 0.898, -8.38];
  const drive = new T.Group(),
    spindle = new T.Group();
  const module = 0.014;
  const stageTeeth = 36,
    driveTeeth = 13;
  const distance = (stageTeeth + driveTeeth) * module * 0.5;
  drive.name = "Clockwork motor";
  spindle.name = "Planetarium";
  drive.position.set(...centre);
  spindle.position.copy(drive.position);
  drive.position.z += distance;
  town.add(drive, spindle);
  const pinion = new Batch(),
    stage = new Batch();
  gear(pinion, driveTeeth, module, 0xb77434);
  gear(stage, stageTeeth, module, 0xd0984c);
  pinion.addTo(drive, palette);
  stage.rod("brass", BRASS, O, [0, 0.397, 0], 0.027);
  for (let i = 0; i < 3; i++) {
    const yaw = 0.673 + i * 2.056;
    const orbit = 0.139 + i * 0.105;
    const height = 0.328 - 0.066 * i;
    const radius = [0.042, 0.071, 0.049][i] ?? 0.06;
    stage.hoop("brass", BRASS, [0, height, 0], orbit, 0.008, 21);
    const planet: XYZ = [Math.sin(yaw) * orbit, height, Math.cos(yaw) * orbit];
    stage.rod("brass", BRASS, [0, height, 0], planet, 0.014, 5);
    stage.mesh(
      "brass",
      [0xd5d6c9, 0x55a9a4, 0xc94a2a][i] ?? BRASS,
      new T.SphereGeometry(radius, 13, 8),
      planet,
    );
    if (i === 1) stage.hoop("brass", CREME, planet, 0.104, 0.011, 13, [0.92, 0, 0.43]);
  }
  stage.addTo(spindle, palette);
  g.local(centre, O, () => {
    g.cylinder("iron", IRON, [0, -0.103, 0], 0.284, 0.094, 16, 0.213);
    g.cylinder("brass", BRASS, [0, -0.047, 0], 0.082, 0.111);
    g.cylinder("iron", IRON, [0, -0.105, distance], 0.102, 0.127);
    g.cylinder("brass", BRASS, [0, -0.048, distance], 0.039, 0.109);
    g.mesh("lamp", 0xffb441, new T.SphereGeometry(0.103, 16, 9), [0, 0.402, 0]);
    g.hoop("brass", BRASS, [0, 0.34, 0], 0.435, 0.017, 36, [0, 0.193, 0]);
  });
  return (time: number) => {
    drive.rotation.y = time * 0.774;
    // At rest the odd pinion presents a gap along -Z, while the stage
    // presents a tooth along +Z. Preserve the contact phase as they turn.
    spindle.rotation.y = (-drive.rotation.y * driveTeeth) / stageTeeth;
  };
}

function workbench(g: Batch, r: Random) {
  g.local([7.398, -0.02, -8.014], [0, 1.57, 0], () => {
    for (let i = 0; i < 4; i++) {
      g.box("wood", i % 2 ? OAK : 0xa46539, [0, 0.729, i * 0.206 - 0.306], [1.799, 0.076, 0.201]);
    }
    for (const x of [-0.742, 0.742]) {
      for (const z of [-0.303, 0.303]) {
        g.box("iron", IRON, [x, 0.357, z], [0.069, 0.722, 0.08]);
        g.box("brass", BRASS, [x, 0.06, z], [0.087, 0.103, 0.093]);
      }
      g.box("iron", IRON, [x, 0.682, 0], [0.077, 0.068, 0.82]);
      g.beam("iron", IRON, [x, 0.439, -0.299], [x, 0.674, 0.105], 0.04, 0.042);
    }
    g.box("wood", WALNUT, [0, 0.222, 0], [1.554, 0.083, 0.671]);
    g.box("iron", IRON, [0, 0.635, -0.318], [1.616, 0.099, 0.074]);
    // Fold-out star atlas, rolled drawing, brass dividers and a red toolbox.
    g.local([-0.484, 0.773, 0.003], [0, 0.138, 0], () => {
      g.box("paper", CREME, O, [0.588, 0.012, 0.465]);
      g.box("paint", 0x203750, [0, 0.008, 0], [0.561, 0.006, 0.44]);
      g.cylinder("paper", CREME, [0, 0.013, 0], 0.181, 0.006, 22);
      g.cylinder("paint", 0x29425e, [0, 0.017, 0], 0.176, 0.006, 22);
      const points: XYZ[] = [
        [-0.101, 0.022, 0.078],
        [-0.086, 0.022, -0.032],
        [0.004, 0.022, -0.128],
        [0.109, 0.022, -0.081],
        [0.087, 0.022, 0.012],
        [0.037, 0.022, 0.045],
        [0.054, 0.022, 0.139],
      ];
      let last: XYZ | undefined;
      for (const next of points) {
        if (last) g.beam("paper", CREME, last, next, 0.004, 0.004);
        g.cylinder("paper", CREME, next, 0.012, 0.007, 6);
        last = next;
      }
    });
    g.rod("paper", CREME, [-0.818, 0.818, -0.306], [-0.187, 0.818, -0.294], 0.041, 9);
    g.rod("brass", BRASS, [-0.638, 0.829, -0.309], [-0.606, 0.829, -0.308], 0.047, 9);
    g.rod("brass", BRASS, [-0.47, 0.803, 0.231], [-0.264, 0.793, 0.098], 0.009);
    g.rod("brass", BRASS, [-0.47, 0.803, 0.231], [-0.149, 0.794, 0.224], 0.009);
    g.box("paint", 0x963320, [-0.386, 0.411, -0.119], [0.561, 0.284, 0.349]);
    g.box("paint", POST, [-0.386, 0.572, -0.119], [0.599, 0.076, 0.376]);
    g.box("iron", IRON, [-0.386, 0.638, -0.119], [0.221, 0.055, 0.059]);
    for (const x of [-0.579, -0.192]) g.box("brass", BRASS, [x, 0.528, 0.068], [0.05, 0.1, 0.029]);
    g.contact([0, 0.023, 0], 1.292, 0.716, 0.762);
  });
  crate(g, r, [7.316, -0.02, -9.25], 0.768, -0.408);
}

/** The zero line on the paving runs from the lift toward the transit circle. */
function meridian(g: Batch) {
  const y = 0.009;
  g.local([11, y, -8.247], O, () => {
    g.cylinder("slate", 0x485a65, [0, -0.045, 0], 1.02, 0.083, 48);
    g.hoop("brass", 0x9d7743, [0, -0.021, 0], 1.018, 0.033, 48);
    g.hoop("brass", BRASS, [0, -0.013, 0], 0.773, 0.018, 48);
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48;
      g.local(O, [0, a, 0], () => {
        g.box(
          "brass",
          i % 3 === 0 ? BRASS : 0xb59062,
          [0, 0, 0.911],
          [0.029, 0.008, i % 3 === 0 ? 0.112 : 0.048],
        );
        if (i % 3) return;
        const len = i % 6 === 0 ? 0.742 : 0.409;
        const start: XYZ = [0, 0.001, 0.156],
          tip: XYZ = [0, 0.003, len];
        g.face("brass", 0xd7ab5d, [start, [-0.056, 0.003, 0.257], tip]);
        g.face("brass", 0x95623c, [start, tip, [0.056, 0.003, 0.257]]);
      });
    }
    g.cylinder("brass", 0xe9bc6d, O, 0.132, 0.014, 21);
    g.cylinder("copper", 0x3d746a, [0, 0.008, 0], 0.093, 0.007, 17);
  });
}

export function observatory(
  town: T.Group,
  model: T.Group,
  palette: Finishes,
  g: Batch,
  close: Batch,
  r: Random,
) {
  const dome = new T.Group();
  dome.name = "Transit telescope";
  dome.position.set(...at);
  town.add(dome);
  pivot(dome, component(model, "TransitDome"), palette);
  g.mesh("iron", 0x13212a, new T.SphereGeometry(1.317, 18, 7, 0, TAU, 0, Math.PI / 2), [
    at[0],
    at[1] + 2.36,
    at[2],
  ]);
  const shutter = pivot(dome, component(model, "TransitShutter"), palette);
  const scope = pivot(dome, component(model, "Refractor"), palette);
  g.local(at, [0, heading, 0], () => {
    g.import(component(model, "ObservatoryMasonry"));
    g.contact([0, 0.013, 0.041], 2.31, 2.381, 0.902);
  });
  const clock = siderealClock(town, palette);
  serviceStair(g, close);
  steamPlant(g, close);
  workbench(g, r);
  meridian(g);
  const planets = orrery(town, palette, g);
  fence(
    g,
    r,
    [
      [7.478, -6.845],
      [7.903, -6.073],
      [8.716, -5.886],
      [9.343, -6.104],
    ],
    true,
    0.38,
  );
  fence(
    g,
    r,
    [
      [12.504, -5.937],
      [13.202, -5.878],
      [13.786, -5.912],
      [13.981, -6.618],
    ],
    true,
    0.418,
  );
  for (const [x, z] of [
    [8.404, -11.047],
    [9.768, -11.047],
    [11.661, -10.908],
    [12.273, -10.943],
    [10.241, -13.815],
    [13.461, -10.975],
    [7.405, -6.775],
    [13.771, -6.26],
  ] as const) {
    shrub(g, r, x, z, r.between(0.23, 0.477));
  }
  flowerpot(g, r, [11.782, -0.023, -10.901], 0.252, 0x8a7fb9);
  tree(g, r, 12.47, -12.849, 0.966);
  tree(g, r, 7.743, -10.925, 0.692);
  lantern(g, 13.237, -10.971, 1.446);
  for (let i = 0; i < 5; i++)
    ivy(g, r, [12.135 - i * 0.135, 0.017, -11.908 + i * 0.237], r.between(0.48, 1.262), true);
  return (frame: Frame) => {
    const t = frame.reduced ? 0 : frame.time;
    const observing = T.MathUtils.smoothstep(frame.dusk, 0.235, 0.816);
    clock(frame.dusk);
    planets(t);
    dome.rotation.y = 0.078 + 0.34 * Math.sin(t * 0.106) - 0.097 * observing;
    shutter.rotation.x = -(0.737 + 0.752 * observing);
    scope.rotation.x = -(0.377 + 0.199 * observing + 0.073 * Math.sin(t * 0.157 + 0.29));
  };
}

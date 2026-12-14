import * as T from "three";
import { LEVEL, LIFT_X, LIFT_Z, type XYZ } from "../layout.ts";
import type { Frame } from "../types";
import { charge } from "./energy.ts";
import { BOTH, N, TAU, type Workshop, conduit, gear, group, line, mix, smooth } from "./workshop.ts";

const lower = LEVEL[1];
const upper = LEVEL[2];
const sheaveRadius = 0.217;
const head = upper + 1.748;

export function createLift(shop: Workshop, parent: T.Group) {
  const lift = group(parent, "Garden lift", [LIFT_X, 0, LIFT_Z]);
  const tower = shop.batch(lift);
  const car = group(lift, "Travelling floor");
  const deck = shop.batch(car);
  const detail = shop.fine(car);
  const weight = group(lift, "Counterweight");
  const ballast = shop.batch(weight);
  const lamp = shop.materials.glow("#fff3af", 0.1);
  const latchLamp = shop.materials.glow("#83ffd1", 0.2);
  const cableMetal = shop.materials.get("iron", "#293035");

  // Two telescoping sections expose equal lengths of polished piston rod
  // and brass sleeve, with a visible packing gland at the sliding joint.
  tower.drum("jade", [0, lower - 2.65, 0], 0.267, 4.52, "y", 18);
  tower.drum("brass", [0, lower - 0.444, 0], 0.327, 0.146);
  const ram = group(lift, "Hydraulic piston");
  const sleeve = group(lift, "Telescoping sleeve", [0, lower - 0.459, 0]);
  const gland = group(lift, "Packing gland");
  shop.batch(ram).drum("steel", [0, -0.5, 0], 0.138, 1);
  shop.batch(sleeve).drum("brass", [0, 0.5, 0], 0.21, 1);
  shop.batch(gland).drum("iron", [0, 0, 0], 0.249, 0.112);
  shop.batch(gland).drum("gold", [0, 0.062, 0], 0.221, 0.052, "y", 16, 0.19);
  for (let i = 0; i < 5; i++) {
    tower.drum("bronze", [0, lower - 0.702 - 0.816 * i, 0], 0.288, 0.064);
  }
  deck.drum("iron", [0, -0.212, 0], 0.47, 0.184, "y", 20, 0.841);
  deck.drum("jade", [0, -0.119, 0], 1.018, 0.151, "y", 32);
  deck.drum("bronze", [0, -0.051, 0], 1.03, 0.033, "y", 32);
  deck.drum("timber", [0, -0.035, 0], 0.934, 0.046, "y", 32);
  for (let i = 0; i < 11; i++) {
    const z = (i - 5) * 0.159;
    const span = Math.sqrt(0.927 ** 2 - (Math.abs(z) + 0.064) ** 2);
    deck.box("oak", [0, -0.012, z], [span * 2, 0.027, 0.146]);
  }
  deck.rim("gold", [0, -0.018, 0], 0.901, 0.032, "y", 48);
  deck.rim(lamp, [0, -0.109, 0], 1.014, 0.019, "y", 44);
  deck.rim("iron", [0, 0.003, 0], 0.409, 0.017, "y", 32);
  const supply: XYZ[] = [[0.69, 0.153, 0.109], [0.703, 0.079, 0.301], [0.786, 0.062, 0.482],
    [0.888, -0.035, 0.566], [0.884, -0.166, 0.573], [0.746, -0.227, 0.487], [0.226, -0.286, 0.134]];
  deck.tube("bronze", supply, 0.026, 64);
  const feed = conduit(car, supply, 0.029);
  for (let i = 0; i < 20; i++) {
    const a = TAU * i / 20;
    detail.drum("iron", [Math.cos(a) * 0.84, 0.012, Math.sin(a) * 0.84], 0.022, 0.012, "y", 6);
    detail.box("gold", [Math.cos(a) * 0.458, 0.006, Math.sin(a) * 0.458],
      [i % 5 === 0 ? 0.117 : 0.057, 0.011, 0.021], [0, -a, 0]);
  }

  const sets = BOTH.map((side) => {
    // Stagger the two ropes on either side of each guide. Their vertical
    // lengths add to a constant, including when the player reverses travel.
    const x = side * 1.11;
    const fixed = side * 1.286;
    const z = sheaveRadius;
    const rim = group(lift, "Sheave spindle", [x, head, 0]);
    rim.rotation.y = N;
    const wheel = gear(shop, rim, [0, 0, side * 0.078], 0.218, 18, 0.054);
    const pinion = gear(shop, rim, [0, -0.327, side * 0.078], 0.109, 9, 0.054);
    const roller = shop.batch(wheel);
    const depth = -side * 0.078;
    roller.drum("bronze", [0, 0, depth], sheaveRadius, 0.084, "z", 18);
    roller.rim("gold", [0, 0, depth * 1.57], sheaveRadius, 0.021, "z", 20);
    roller.drum("brass", [0, 0, depth * 1.49], 0.079, 0.052, "z", 12);
    for (let i = 0; i < 6; i++) {
      const a = TAU * i / 6;
      roller.box("gold", [0.131 * Math.cos(a), 0.131 * Math.sin(a), depth * 1.63],
        [0.137, 0.031, 0.021], [0, 0, a]);
    }
    tower.drum("brass", [x + side * 0.071, head, 0], 0.052, 0.344, "x", 10);
    tower.drum("brass", [x + side * 0.071, head - 0.327, 0], 0.039, 0.273, "x", 10);
    tower.drum("bronze", [x - side * 0.093, head, 0], 0.066, 0.045, "x", 6);
    tower.box("jade", [fixed, (head - 1.4) * 0.5, 0], [0.13, head + 1.4, 0.236]);
    tower.drum("gold", [fixed, head + 0.014, 0], 0.147, 0.086, "y", 10);
    tower.drum("red", [fixed, head + 0.117, 0], 0.117, 0.125, "y", 10, 0.061);
    tower.drum(lamp, [fixed, head + 0.199, 0], 0.055, 0.056, "y", 10);
    tower.bar("brass", [fixed, lower - 0.9, -0.122], [fixed, head, -0.122], 0.042);
    tower.bar("bronze", [fixed, lower - 0.9, 0.122], [fixed, head, 0.122], 0.041);
    tower.bar("steel", [x + side * 0.074, lower - 0.9, 0], [x + side * 0.074, head - 0.477, 0], 0.041);
    for (let i = 0; i < 7; i++) {
      tower.box("brass", [fixed, -0.517 + i * 0.935, 0], [0.163, 0.067, 0.335]);
    }
    for (const y of [lower, upper]) {
      tower.box("iron", [fixed, y - 0.215, 0], [0.258, 0.219, 0.401]);
      tower.box("brass", [fixed, y - 0.125, 0], [0.253, 0.052, 0.414]);
      const direction = y === upper ? -1 : 1;
      tower.bar("iron", [fixed, y - 0.486, 0], [fixed, y - 0.167, 1.488 * direction], 0.067, 6);
      tower.bar("jade", [fixed, y - 0.087, 0], [fixed, y - 0.167, 1.488 * direction], 0.059, 6);
    }
    deck.box("jade", [x - side * 0.095, 0.024, -z], [0.173, 0.287, 0.192]);
    deck.box("iron", [x - side * 0.083, 0.211, -z], [0.193, 0.118, 0.17]);
    deck.drum("gold", [x, 0.31, -z], 0.082, 0.116, "y", 10, 0.048);
    deck.box("gold", [x - side * 0.135, 0.021, 0.016], [0.077, 0.084, 0.394]);
    const pawl = group(car, "Locking pawl", [x - side * 0.089, -0.076, 0]);
    shop.batch(pawl).box("gold", [side * 0.122, 0, 0], [0.286, 0.052, 0.114]);
    shop.batch(pawl).box(latchLamp, [side * 0.221, 0.037, 0], [0.049, 0.031, 0.124]);
    for (let i = 0; i < 5; i++) {
      ballast.box(i % 2 ? "bronze" : "iron", [x, i * 0.12, z], [0.135, 0.109, 0.15]);
    }
    ballast.drum("brass", [x, 0.579, z], 0.075, 0.098, "y", 8, 0.052);
    const from = new T.Vector3(x, head, -z);
    const end = new T.Vector3(x, 0, -z);
    const tail = new T.Vector3(x, head, z);
    const block = new T.Vector3(x, 0, z);
    const first = line(lift, cableMetal, 0.018), second = line(lift, cableMetal, 0.018);
    return (y: number, held: number) => {
      end.y = y + 0.36;
      block.y = weight.position.y + 0.619;
      first(from, end);
      second(tail, block);
      wheel.rotation.z = (y - lower) / sheaveRadius;
      pinion.rotation.z = -wheel.rotation.z * 2 + N;
      pawl.rotation.z = -side * (1 - held) * 1.28;
    };
  });

  for (const [level, sign] of [[lower, 1], [upper, -1]] as const) {
    // Cut the apron to the circular car so it can pass either landing.
    const cut = (x: number) => Math.sqrt(1.053 ** 2 - x ** 2);
    const board = (left: number, right: number, start: number, end: number) => {
      const plank = new T.Shape();
      plank.moveTo(left, -sign * end);
      plank.lineTo(right, -sign * end);
      for (let i = 0; i <= 12; i++) {
        const x = mix(right, left, i / 12);
        plank.lineTo(x, -sign * Math.max(start, cut(x)));
      }
      plank.closePath();
      tower.add("oak", new T.ExtrudeGeometry(plank, {
        depth: 0.094, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1,
      }), [0, level - 0.098, 0], [1, 1, 1], [-N, 0, 0]);
    };
    board(-0.614, -0.335, 0.85, 1.005);
    board(0.335, 0.614, 0.85, 1.005);
    board(-0.614, 0.614, 1.021, 1.185);
    tower.box("oak", [0, level - 0.051, sign * 1.284], [1.235, 0.101, 0.182]);
    for (const side of BOTH) {
      tower.box("iron", [side * 0.56, level - 0.124, sign * 1.17], [0.114, 0.106, 0.474]);
    }
    const rail: XYZ[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = mix(-0.604, 0.604, i / 16);
      rail.push([x, level - 0.011, sign * (cut(x) + 0.003)]);
    }
    tower.tube("brass", rail, 0.021, 20);
  }
  return (f: Frame) => {
    const y = f.liftY;
    const level = charge(f, "lift");
    feed(level);
    const held = f.motion?.id === "ride"
      ? 1 - smooth(f.motion.progress, 0.03, 0.117) + smooth(f.motion.progress, 0.879, 0.988)
      : 1;
    car.position.y = y;
    weight.position.y = upper + lower - y - 0.066;
    ram.position.y = y - 0.263;
    sleeve.scale.y = 0.089 + (y - lower) * 0.5;
    gland.position.y = sleeve.position.y + sleeve.scale.y;
    ram.scale.y = ram.position.y - gland.position.y + 0.055;
    lamp.emissiveIntensity = 0.07 + level * 2.25;
    latchLamp.emissiveIntensity = 0.03 + held * 1.79;
    for (const update of sets) update(y, held);
  };
}

import * as T from "three";
import type { Game } from "../../game";
import { DRAW_X, FITTINGS, LEVEL, SPAN, TURN_X, TURN_Z, type XYZ } from "../layout.ts";
import type { Frame } from "../types";
import { charge } from "./energy.ts";
import { BOTH, N, TAU, type Workshop, conduit, gear, group, line, mix, smooth } from "./workshop.ts";

const rise = LEVEL[1] - LEVEL[0];
const down = Math.atan2(rise, SPAN);
const length = Math.hypot(rise, SPAN);
const raised = 1.137;
const notch = 34 * Math.PI / 180;

function planks(shop: Workshop, parent: T.Group, turning: boolean) {
  const frame = shop.batch(parent);
  const fittings = shop.fine(parent);
  const start = turning ? 0.682 : 0;
  const span = length - start;
  const count = 16;
  const pitch = span / count;
  for (let i = 0; i < count; i++) {
    const x = start + pitch * (i + 0.5);
    const width = 0.604 + 0.009 * Math.cos(13.83 * i);
    const half = pitch / 2 - 0.019;
    const plank = new T.Shape();
    plank.moveTo(-width, -half);
    plank.lineTo(width, -half);
    plank.lineTo(width, half);
    plank.lineTo(-width, half);
    plank.closePath();
    const geo = new T.ExtrudeGeometry(plank, {
      depth: 0.076, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1,
    });
    frame.add("oak", geo, [x, -0.088, 0], [1, 1, 1], [-N, 0, N]);
    for (const side of BOTH) {
      fittings.drum("iron", [x, 0.003, side * 0.467], 0.021, 0.01, "y", 6);
      if (i % 3 === 1) {
        fittings.box("brass", [x, 0.008, side * 0.518], [0.095, 0.012, 0.054]);
      }
    }
  }
  for (const side of BOTH) {
    const z = side * 0.599;
    const mid = start + span * 0.5;
    frame.box(turning ? "jade" : "timber", [mid, -0.143, z * 0.81], [span, 0.14, 0.164]);
    frame.box("iron", [mid, -0.11, z], [span, 0.083, 0.061]);
    frame.box("brass", [mid, -0.065, z], [span, 0.016, 0.067]);
    for (let i = 0; i < 4; i++) {
      const x = start + (i + 0.5) * span / 4;
      frame.box("iron", [x, -0.219, z * 0.39], [span * 0.291, 0.046, 0.077],
        [0, (i % 2 ? 1 : -1) * side * 0.44, 0]);
    }
    const rail = turning ? 0.794 : 0.48;
    const step = (length - 0.23 - rail) / 4;
    for (let i = 0; i <= 4; i++) {
      const x = rail + step * i;
      frame.box(turning ? "iron" : "timber", [x, 0.208, z], [0.071, 0.71, 0.075]);
      frame.drum("gold", [x, 0.548, z], 0.062, 0.056, "y", 8, 0.049);
      frame.box("brass", [x, 0.063, z], [0.102, 0.113, 0.088]);
      fittings.drum("iron", [x, 0.062, z * 1.083], 0.026, 0.022, "z", 6);
      if (!i) continue;
      if (turning) {
        frame.bar("brass", [x - step, 0.496, z], [x, 0.496, z], 0.033, 8);
        frame.bar("jade", [x - step, 0.086, z], [x, 0.432, z], 0.021, 5);
        frame.bar("jade", [x - step, 0.432, z], [x, 0.086, z], 0.021, 5);
      } else {
        frame.tube("hemp", [[x - step, 0.487, z], [x - step / 2, 0.409, z], [x, 0.487, z]], 0.028, 8);
        fittings.tube("hemp", [[x - step, 0.317, z], [x - step / 2, 0.239, z], [x, 0.317, z]], 0.017, 8);
        fittings.drum("hemp", [x, 0.484, z], 0.059, 0.066, "y", 8);
      }
    }
    for (const x of [start + 0.094, length - 0.094]) {
      frame.box("bronze", [x, -0.143, z * 0.568], [0.073, 0.17, 0.62]);
    }
    // Each eye settles over the matching locating pin on the far bank.
    frame.box("iron", [length - 0.084, -0.021, side * 0.632], [0.104, 0.053, 0.109]);
    frame.rim("brass", [length - 0.069, -0.021, side * 0.696], 0.098, 0.021, "y", 16);
  }
}

function landing(shop: Workshop, parent: T.Group, turning: boolean) {
  const key = turning ? "lockTurn" : "lockBridge";
  const [x, y, z] = FITTINGS[key];
  const dock = group(parent, "Landing and latch", [x, y, z]);
  const offset = turning ? -1.25 : 1.25;
  const base = shop.batch(dock);
  const details = shop.fine(dock);
  const lamp = shop.materials.glow("#ff7635", 0);
  const pawls = group(dock, "Locating pins");
  const pins = shop.batch(pawls);
  base.box("iron", [0.023, -0.075, 0], [0.702, 0.142, 0.632]);
  base.bar("bronze", [-0.261, -0.103, 0], [0.222, -0.631, 0], 0.073);
  base.drum("iron", [0, 0.058, 0], 0.31, 0.124, "y", 12, 0.262);
  base.drum("brass", [0, 0.143, 0], 0.235, 0.063, "y", 12);
  base.drum("iron", [0, 0.248, 0], 0.148, 0.269, "z", 14);
  base.drum("brass", [0, 0.248, 0], 0.117, 0.302, "z", 14);
  base.drum(lamp, [0, 0.248, 0], 0.068, 0.32, "z", 14);
  base.drum("iron", [0, -0.091, offset * 0.5], 0.043, Math.abs(offset), "z", 8);
  base.box("jade", [-0.103, -0.27, offset], [0.162, 0.153, 1.546]);
  base.box("brass", [-0.201, -0.281, offset], [0.051, 0.062, 1.517]);
  for (let i = -5; i <= 5; i++) {
    const angle = i * 0.263;
    const x = Math.sin(angle) * 0.251, z = Math.cos(angle) * 0.251;
    details.box("gold", [x, 0.117, z], [0.018, 0.027, 0.052], [0, angle, 0]);
    details.box("gold", [-x, 0.117, -z], [0.018, 0.027, 0.052], [0, angle, 0]);
  }
  for (const side of BOTH) {
    const p = offset + side * 0.696;
    base.box("iron", [-0.123, -0.291, p * 0.93], [0.459, 0.126, 0.321]);
    base.box("jade", [0, -0.197, p], [0.235, 0.273, 0.193]);
    base.drum("brass", [-0.115, -0.144, p], 0.121, 0.144, "y", 12);
    base.drum("iron", [-0.115, -0.063, p], 0.116, 0.037, "y", 12);
    pins.drum("gold", [-0.115, 0.058, p], 0.064, 0.414, "y", 10);
    pins.drum(lamp, [-0.115, 0.272, p], 0.068, 0.035, "y", 10);
    details.bar("bronze", [-0.315, -0.324, p * 0.93], [0.224, -0.844, p * 0.93], 0.054);
    details.bar("brass", [0, 0.024, side * 0.218], [0.115, 0.015, side * 0.187], 0.024);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.41 - 1.23;
      details.box("gold", [Math.sin(a) * 0.098, 0.248 + Math.cos(a) * 0.098, side * 0.154],
        [0.011, 0.024, 0.013], [0, 0, -a]);
    }
  }
  const lever = group(dock, "Brake lever", [0, 0.255, 0]);
  const grip = group(lever, "Grip", [0, 0.44, 0]);
  const arm = shop.batch(lever);
  arm.drum("brass", [0, 0.213, 0], 0.041, 0.418, "y", 10, 0.03);
  arm.drum("iron", [0, 0.25, 0], 0.036, 0.11, "y", 10);
  arm.drum("bronze", [0, 0.358, 0], 0.061, 0.095, "y", 10, 0.047);
  arm.drum("red", [0, 0.44, 0], 0.053, 0.286, "z", 12);
  for (const side of BOTH) arm.drum("gold", [0, 0.44, side * 0.137], 0.058, 0.024, "z", 12);
  const arc = Math.asin(0.115 / 0.44);
  const active = new T.Color("#76ffd6");
  const ready = new T.Color("#ffb542");
  const idle = new T.Color("#ad3422");
  return {
    grip,
    update(f: Frame, seated: number) {
      const aligned = seated >= 0.94;
      const locked = (s: Game) => turning ? s.turnLocked : s.bridgeLocked;
      const travel = f.motion?.id === (turning ? "lock-turn" : "lock-bridge")
        ? smooth(f.motion.progress, 0.25, 0.69) : Number(locked(f.game));
      lever.rotation.z = mix(-arc, arc, travel);
      pawls.position.y = -0.288 + 0.18 * seated + 0.132 * travel;
      lamp.emissive.copy(travel > 0.76 ? active : aligned ? ready : idle);
      lamp.color.copy(lamp.emissive);
      lamp.emissiveIntensity = aligned ? 1.77 + (f.reduced ? 0 : 0.17 * Math.sin(f.time * 3.9)) : 0.21;
    },
  };
}

function manometer(shop: Workshop, parent: T.Group, at: XYZ) {
  const dial = group(parent, "Steam pressure", at);
  const base = shop.batch(dial);
  const fine = shop.fine(dial);
  base.drum("iron", [0, 0, 0], 0.187, 0.09, "z", 24);
  base.drum("white", [0, 0, 0.052], 0.162, 0.014, "z", 24);
  base.rim("brass", [0, 0, 0.051], 0.171, 0.023, "z");
  for (let i = 0; i <= 14; i++) {
    const a = i * 0.255 - 1.785;
    fine.box(i < 11 ? "dark" : "red", [0.131 * Math.sin(a), 0.131 * Math.cos(a), 0.061],
      [0.011, i % 2 === 0 ? 0.041 : 0.023, 0.004], [0, 0, -a]);
  }
  const hand = group(dial, "Pressure needle", [0, 0, 0.067]);
  shop.batch(hand).box("red", [0, 0.049, 0], [0.014, 0.154, 0.008]);
  base.drum("gold", [0, 0, 0.076], 0.023, 0.016, "z", 8);
  return hand;
}

export function createDrawbridge(shop: Workshop, parent: T.Group) {
  const root = group(parent, "Postal drawbridge", [DRAW_X, LEVEL[0], 0]);
  const deck = group(root, "Hinged timber span");
  planks(shop, deck, false);
  const frame = shop.batch(root);
  const fine = shop.fine(root);
  const landingLock = landing(shop, parent, false);
  frame.drum("iron", [0, -0.088, 0], 0.088, 1.355, "z");
  frame.box("iron", [-0.075, -0.072, -1.25], [0.676, 0.135, 0.639]);
  frame.bar("bronze", [0.187, -0.104, -1.25], [-0.286, -0.601, -1.25], 0.072);
  const winchX = 0.264;
  const spool = 0.144;
  const guideX = 0.309;
  const feedAngle = Math.atan2(2.255 - 0.613, guideX - winchX) + N;
  const winch = group(root, "Winding drum", [winchX, 0.613, 0]);
  const winding = shop.batch(winch);
  const axis = new T.Vector3(0, 0, 1);
  const cables = BOTH.map((side) => {
    const z = 0.827 * side;
    frame.box("iron", [0.092, -0.022, z], [0.551, 0.44, 0.289]);
    frame.box("jade", [0, 1.263, z], [0.151, 2.38, 0.178]);
    frame.box("iron", [-0.075, 1.27, z], [0.071, 2.38, 0.217]);
    frame.box("brass", [-0.106, 1.32, z], [0.029, 1.94, 0.131]);
    if (side < 0) {
      // Brace the control side forward to leave the operator's bay clear.
      frame.bar("iron", [0.527, -0.005, z + 0.124], [0.032, 1.85, z + 0.124], 0.044);
      frame.box("bronze", [0.489, 0.058, z + 0.124], [0.159, 0.184, 0.119]);
      frame.bar("jade", [0.491, 0.018, z + 0.124], [-0.133, -0.562, z], 0.061);
    } else {
      frame.bar("iron", [-0.386, -0.015, z], [-0.039, 1.85, z], 0.055);
      frame.box("bronze", [-0.36, 0.058, z], [0.161, 0.184, 0.134]);
    }
    frame.bar("brass", [0.019, 1.087, z], [0.192, 1.076, z], 0.027);
    frame.drum("brass", [0, 2.444, z], 0.165, 0.112, "y", 10, 0.133);
    frame.drum("red", [0, 2.573, z], 0.126, 0.152, "y", 10, 0.025);
    frame.drum("gold", [0, 2.649, z], 0.044, 0.05, "y", 8);
    const sheave = group(root, "Guide pulley", [guideX, 2.255, z]);
    const roller = shop.batch(sheave);
    roller.drum("bronze", [0, 0, 0], spool, 0.14, "z");
    roller.rim("steel", [0, 0, 0], spool, 0.023, "z", 16);
    for (const edge of BOTH) {
      const out = z + edge * 0.102;
      frame.box("iron", [0.144, 2.255, out], [0.352, 0.087, 0.036]);
      frame.box("jade", [0.131, 0.429, out], [0.321, 0.496, 0.034]);
      roller.drum("brass", [0, 0, edge * 0.072], 0.164, 0.018, "z");
      for (let i = 0; i < 4; i++) {
        const a = i * N;
        roller.drum("bronze", [0.119 * Math.cos(a), 0.119 * Math.sin(a), edge * 0.081], 0.019, 0.007, "z", 6);
      }
    }
    frame.drum("brass", [guideX, 2.255, z], 0.062, 0.269, "z", 8);
    frame.drum("iron", [guideX, 2.255, z], 0.036, 0.284, "z", 6);
    // Both pins lie on the deck's local Z rotation axis. The central
    // threshold stays flush with the walking surface between the pins.
    frame.drum("bronze", [0, 0, z], 0.096, 0.432, "z");
    shop.batch(deck).drum("brass", [0, 0, side * 1.049], 0.068, 0.033, "z", 6);
    frame.drum("brass", [winchX, 0.252, z], 0.053, 0.273, "z", 8);
    frame.drum("brass", [winchX, 0.613, z], 0.065, 0.278, "z", 8);
    const dx = spool * Math.cos(feedAngle), dy = spool * Math.sin(feedAngle);
    frame.bar("dark", [winchX + dx, 0.613 + dy, z], [guideX + dx, 2.255 + dy, z], 0.023);
    for (let j = 0; j < 5; j++) {
      fine.drum("gold", [-0.023, 0.958 + j * 0.24, z * 1.119], 0.022, 0.028, "z", 6);
    }
    winding.drum("bronze", [0, 0, z], spool, 0.174, "z", 12);
    for (let i = 0; i < 6; i++) {
      winding.rim("steel", [0, 0, z + (i - 2.5) * 0.026], 0.143, 0.015, "z", 12, 4);
    }
    const end = new T.Vector3(length - 0.234, 0.436, 0.634 * side);
    const from = new T.Vector3();
    const to = end.clone();
    const cable = line(root, shop.materials.get("iron", "#43454a"), 0.024);
    shop.batch(deck).drum("gold", [end.x, end.y, end.z], 0.057, 0.085, "z", 8);
    return (angle: number) => {
      to.copy(end).applyAxisAngle(axis, angle);
      // Solve the outgoing tangent as the span lowers. Count the changing
      // length wrapped around the guide in the winding drum's payout.
      const x = to.x - guideX, y = to.y - 2.255;
      const tangent = Math.atan2(y, x) + Math.acos(spool / Math.hypot(x, y));
      from.set(guideX + spool * Math.cos(tangent), 2.255 + spool * Math.sin(tangent), z);
      cable(from, to);
      const length = from.distanceTo(to) + (feedAngle - tangent) * spool;
      sheave.rotation.z = -length / spool;
      return length;
    };
  });
  const longGear = gear(shop, root, [winchX, 0.613, 0.972], 0.24, 24, 0.063);
  const shortGear = gear(shop, root, [winchX, 0.253, 0.972], 0.12, 12, 0.063);
  const hand = manometer(shop, root, [0.014, 1.113, 0.971]);
  frame.tube("bronze", [[0.024, 1.082, 0.984], [-0.11, 0.866, 0.983], [-0.112, 0.362, 0.973],
    [0.027, 0.272, 0.978], [winchX, 0.24, 0.988]], 0.033);
  const wire: XYZ[] = [[0.059, 0.19, -1.25], [0.272, 0.179, -1.24], [0.371, 0.052, -1.045],
    [0.396, -0.279, -0.961], [0.346, -0.319, 0.937], [0.426, -0.219, 0.992],
    [0.421, 0.153, 0.986], [winchX, 0.249, 0.984]];
  frame.tube("bronze", wire, 0.039, 64);
  const feed = conduit(root, wire, 0.042);
  const connected = (s: Game) => s.bridgeLocked || s.core === "bridge";
  const startingLength = cables[0]?.(raised) ?? 0;
  return {
    grip: landingLock.grip,
    update(f: Frame) {
      const action = f.motion;
      const pressure = charge(f, "bridge");
      let lowered = Number(connected(f.game));
      let settle = 0;
      if (action && connected(action.from) !== connected(action.to)) {
        if (connected(action.to)) {
          lowered = smooth(action.progress, 0.54, 0.946);
          const impact = smooth(action.progress, 0.946, 1);
          settle = Math.sin(Math.PI * impact) * (1 - impact) * 0.018;
        } else lowered = 1 - smooth(action.progress, 0.31, 0.978);
      }
      const angle = mix(raised, down, lowered) + settle;
      deck.rotation.z = angle;
      let paid = 0;
      for (const cable of cables) paid = cable(angle) - startingLength;
      // The exposed pinion has twelve teeth, the winding drum twenty-four.
      winch.rotation.z = longGear.rotation.z = -paid / spool;
      shortGear.rotation.z = Math.PI / 12 - 2 * longGear.rotation.z;
      const gauge = smooth(pressure, 0.43, 1);
      hand.rotation.z = mix(1.66, -1.192, gauge) + (f.reduced ? 0 : 0.034 * gauge * Math.sin(24 * f.time));
      feed(pressure);
      const approach = action && connected(action.to) && !connected(action.from)
        ? smooth(action.progress, 0.947, 1)
        : action && connected(action.from) && !connected(action.to)
          ? 1 - smooth(action.progress, 0.191, 0.31) : lowered;
      landingLock.update(f, approach);
    },
  };
}

// The turntable has a bounded sector. Sweeping another full quarter-turn
// would put a disconnected span through the observatory path.
function turnAngle(s: Game) {
  return s.turnLocked ? 0 : (2 - (s.core === "turntable" ? s.turn : 0)) * notch;
}

export function createTurnbridge(shop: Workshop, parent: T.Group) {
  const root = group(parent, "Indexing bridge", [TURN_X, LEVEL[2], TURN_Z]);
  const track = shop.batch(root);
  const base = group(root, "Rotary bearing");
  const deck = group(base, "Steel truss span");
  deck.rotation.z = down;
  planks(shop, deck, true);
  const drive = 0.99 / Math.SQRT2;
  const wheel = gear(shop, root, [0, -0.241, 0], 0.792, 40, 0.106, "y");
  const pinion = gear(shop, root, [drive, -0.241, drive], 0.198, 10, 0.106, "y");
  const lock = landing(shop, parent, true);
  const hub = shop.batch(base);
  const lamp = shop.materials.glow("#ed8c32", 0);
  track.drum("iron", [0, -0.398, 0], 0.871, 0.177, "y", 36);
  track.drum("jade", [0, -0.544, 0], 0.533, 0.184, "y", 24, 0.828);
  track.drum("brass", [0, -0.647, 0], 0.538, 0.043, "y", 24);
  track.rim("brass", [0, -0.327, 0], 0.861, 0.029, "y", 36);
  track.drum("iron", [drive, -0.326, drive], 0.053, 0.36, "y", 10);
  track.drum("gold", [drive, -0.155, drive], 0.072, 0.042, "y", 10);
  track.box("iron", [0.419, -0.398, 0.835], [1.254, 0.12, 0.445], [0, 0.605, 0]);
  track.box("jade", [0, -0.086, 1.266], [0.49, 0.171, 0.683]);
  const path: XYZ[] = [[0.028, 0.209, 1.245], [0.237, 0.152, 1.22], [0.323, -0.046, 1.153],
    [0.379, -0.264, 1.079], [0.731, -0.313, 0.89], [drive, -0.301, drive]];
  track.tube("bronze", path, 0.032, 64);
  const feed = conduit(root, path, 0.035);
  const detent = group(root, "Indexing pawl", [0.391, 0, 1.227]);
  track.box("jade", [0.31, -0.367, 1.125], [0.23, 0.151, 0.438], [0, 0.44, 0]);
  track.drum("iron", [0.391, -0.278, 1.227], 0.094, 0.219, "y", 12);
  track.drum("brass", [0.391, -0.177, 1.227], 0.111, 0.055, "y", 12);
  shop.batch(detent).drum("gold", [0, -0.134, 0], 0.075, 0.362, "y", 10);
  shop.batch(detent).drum(lamp, [0, 0.051, 0], 0.077, 0.035, "y", 10);

  // The rear half of the bearing lies flat on the island. Its front half
  // follows the deck's incline, as do the brass heading marks.
  hub.add("jade", new T.CylinderGeometry(0.657, 0.657, 0.152, 16, 1, false, Math.PI, Math.PI), [0, -0.073, 0]);
  hub.drum("iron", [0, -0.157, 0], 0.257, 0.128, "y", 24);
  const table = shop.batch(deck);
  table.box("jade", [0.336, -0.073, 0], [0.698, 0.152, 1.314]);
  const ring = new T.TorusGeometry(0.596, 0.022, 6, 32).rotateX(-N);
  const vertices = ring.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    vertices.setY(i, vertices.getY(i) + Math.max(0, vertices.getX(i)) * rise / SPAN);
  }
  ring.computeVertexNormals();
  hub.add("gold", ring, [0, 0.009, 0]);
  hub.drum("iron", [0, 0.012, 0], 0.244, 0.05, "y", 24);
  hub.drum("brass", [0, 0.041, 0], 0.165, 0.015, "y", 12);
  const marks = shop.fine(base), front = shop.fine(deck);
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    const scale = i < 12 ? front : marks;
    scale.box("gold", [0.535 * Math.sin(a), 0.012, 0.535 * Math.cos(a)],
      [0.027, 0.012, i % 3 ? 0.055 : 0.129], [0, a, 0]);
  }
  for (const side of BOTH) {
    table.box(lamp, [0.366, 0.016, 0.071 * side], [0.209, 0.02, 0.042], [0, side * 0.782, 0]);
    table.drum(lamp, [length - 0.23, 0.599, 0.6 * side], 0.047, 0.068, "y", 8);
    track.bar("bronze", [0.362, -0.487, 0.267 * side], [-0.329, -1.31, 0.267 * side], 0.071);
  }
  return {
    grip: lock.grip,
    update(f: Frame) {
      let angle = turnAngle(f.game);
      let seated = Number(angle === 0), held = 1;
      const action = f.motion;
      if (action) {
        const begin = turnAngle(action.from), end = turnAngle(action.to);
        if (begin !== end) {
          const start = action.id === "insert-turn" ? 0.52 : 0.24;
          const t = smooth(action.progress, start, 0.91);
          const settle = smooth(action.progress, 0.91, 1);
          angle = mix(begin, end, t) + 0.004 * Math.sign(end - begin) * Math.sin(Math.PI * settle);
          const release = 1 - smooth(action.progress, start - 0.077, start);
          held = release + settle;
          seated = begin === 0 ? release : end === 0 ? settle : 0;
        }
      }
      base.rotation.y = wheel.rotation.z = angle;
      pinion.rotation.z = Math.PI / 20 - angle * 4;
      detent.position.y = -0.17 * (1 - held);
      const aligned = seated > 0.96;
      const level = charge(f, "turntable");
      feed(level);
      lamp.color.set(aligned ? "#77ffc5" : "#ff9744");
      lamp.emissive.copy(lamp.color);
      lamp.emissiveIntensity = aligned ? 2.7 : 0.18 + (1.629 - held) * level;
      lock.update(f, seated);
    },
  };
}

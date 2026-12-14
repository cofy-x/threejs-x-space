import { Euler, Group, MathUtils, Mesh, Quaternion, Vector3, type Material } from "three";
import type { Frame, RunCycle } from "./types";

const { smoothstep: ease, lerp } = MathUtils;
const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const BACK = new Vector3(0, 0, -1);
const TAU = Math.PI * 2;
const HIP = 0.431;
const ANKLE = 0.105;
const TRAY = new Vector3(0, 0.025, -0.525);
const DOCK = new Vector3(0, 0.298, -0.525);

// Fit the two rigid housings between a socket and a target. The pole picks
// the side of the bend. The short sliding collars absorb the last bit of reach.
function linkage(rig: Group, upper: Mesh, lower: Mesh, end: Mesh, length: number) {
  const pivot = upper.position.clone();
  const a = -lower.position.y;
  const b = -end.position.y;
  const axis = new Vector3();
  const bend = new Vector3();
  const segment = new Vector3();
  // Solve in the same space as the boots. Scaling a telescoping elbow must
  // never squash the palm or change the length of the opposing section.
  rig.add(upper, lower, end);
  return (body: Mesh, target: Vector3, pole: Vector3) => {
    upper.position.copy(pivot).applyQuaternion(body.quaternion).add(body.position);
    axis.subVectors(target, upper.position);
    const half = axis.length() * 0.5;
    axis.normalize();
    bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
    const flex = Math.sqrt(Math.max(0.00004, length * length - half * half));
    lower.position.copy(upper.position).addScaledVector(axis, half).addScaledVector(bend, flex);
    end.position.copy(target);
    segment.subVectors(lower.position, upper.position);
    upper.scale.y = segment.length() / a;
    upper.quaternion.setFromUnitVectors(DOWN, segment.normalize());
    segment.subVectors(target, lower.position);
    lower.scale.y = segment.length() / b;
    lower.quaternion.setFromUnitVectors(DOWN, segment.normalize());
  };
}

export function createPip(model: Group) {
  const root = new Group();
  const rig = model.clone(true);
  root.add(rig);
  // Weather shaders bind this visit's uniforms. Preserve the loader's copy.
  const finishes = new Map<Material, Material>();
  rig.traverse((node) => {
    if (node instanceof Mesh) {
      const source = node.material as Material;
      const local = finishes.get(source) ?? source.clone();
      finishes.set(source, local);
      node.material = local;
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  const joint = (name: string) => {
    const node = rig.getObjectByName(name);
    if (!(node instanceof Mesh)) throw new Error(`Missing courier joint ${name}`);
    return node;
  };
  const body = joint("Body");
  const head = joint("Head");
  const eyes = joint("LightEyes");
  const key = joint("Key");
  const bag = joint("Satchel");
  const tray = joint("Tray");
  const rail = joint("Carriage");
  const slider = joint("Slider");
  const baseEyes = eyes.position.clone();
  const limbs = ([-1, 1] as const).map((side) => {
    const tag = side < 0 ? "L" : "R";
    const boot = joint("Boot" + tag);
    const palm = joint("Palm" + tag);
    return {
      side, boot, palm,
      fingers: joint("Fingers" + tag),
      gripPose: new Quaternion().setFromEuler(new Euler(-1.745, -side * 1.455, 0)),
      leg: linkage(rig, joint("Thigh" + tag), joint("Shin" + tag), boot, 0.167),
      arm: linkage(rig, joint("Upper" + tag), joint("Fore" + tag), palm, 0.201),
    };
  });

  const socket = new Vector3();
  const sun = new Vector3();
  const rest = new Vector3();
  const target = new Vector3();
  const pole = new Vector3();
  const axis = new Vector3();
  const inverse = new Quaternion();
  const angles = new Euler(0, 0, 0, "YXZ");
  const pose = new Quaternion();
  let previousDistance = 0;
  let steps = 0;
  let greeting = 0;

  function update(f: Frame, cycle: RunCycle, cargo: Group) {
    const { motion, reduced, finale } = f;
    const id = motion?.id;
    const p = motion?.progress ?? 0;
    const pick = id === "pick" || id?.startsWith("take-");
    const insert = id === "deliver" || id?.startsWith("insert-");
    const transfer = insert || pick;
    const grip = id?.startsWith("lock-") ? ease(p, 0.04, 0.2) * (1 - ease(p, 0.8, 0.96)) : 0;
    const press = id === "rotate" ? ease(p, 0, 0.14) * (1 - ease(p, 0.28, 0.47)) : 0;
    const balance = id === "ride" ? Math.sin(p * Math.PI) : 0;
    const wave = reduced ? 0 : ease(finale, 10.3, 11.45) * (1 - ease(finale, 14.9, 16.3));
    const smile = ease(finale, 10.55, 11.25);
    const t = reduced ? 0 : f.time;
    const move = reduced ? 0 : Math.abs(cycle.speed);
    const direction = cycle.backward ? -1 : 1;
    greeting = f.game.phase === "ready" ? 1 : reduced ? 0 : greeting * Math.exp(-f.dt * 5);
    const turn = reduced ? 0 : cycle.turn;
    const look = !motion && !reduced && cycle.edge && finale < 0
      ? (1 - move) * ease(Math.sin(t * 1.59), -0.2, 0.76)
      : 0;

    // A single reversible transfer path. Contact is exact at both ends even
    // when the courier approaches from a different compass direction.
    const load = pick
      ? MathUtils.clamp((p - 0.18) / 0.52, 0, 1)
      : insert
        ? MathUtils.clamp((0.45 - p) / 0.43, 0, 1)
        : Number(f.game.core === "carried");
    const hands = pick ? ease(p, 0.015, 0.18) : insert ? 1 - ease(p, 0.45, 0.60) : 0;
    const angle = ease(load, 0.13, 0.96) * Math.PI;
    const burden = ease(load, 0.62, 0.99);
    const lean = hands * (1 - ease(load, 0.1, 0.43));
    const reach = Math.sin(angle);
    rig.rotation.y = cycle.heading;
    inverse.copy(rig.quaternion).invert();
    socket.subVectors(cycle.contact, root.position).applyQuaternion(inverse);

    // Turn distance into a planted stance, a toe roll and a free swing.
    // A new step is a little shorter under the weight of the core.
    const stride = lerp(0.81, 0.724, burden);
    if (previousDistance > cycle.distance) steps = 0;
    steps = (steps + Math.max(0, cycle.distance - previousDistance) / stride) % 1;
    previousDistance = cycle.distance;
    const beat = Math.sin(TAU * steps) * move;
    const fall = move * (1 - Math.cos(2 * TAU * steps));
    const idle = reduced ? 0 : (1 - move) * (1 - hands) * (1 - grip) * (1 - press);
    const breath = idle * Math.sin(t * 2.53);
    const bob = 0.004 * breath - 0.012 * fall - 0.013 * burden;
    const brace = grip * (1 - ease(p, 0.25, 0.69));
    const bow = 0.208 * lean + 0.122 * grip - 0.143 * brace + 0.247 * press + 0.085 * look;
    body.position.set(
      0.021 * beat - 0.025 * reach + 0.013 * wave + 0.005 * breath - 0.076 * press,
      HIP + bob - 0.041 * lean - 0.012 * grip + 0.014 * brace - 0.046 * press - 0.022 * balance,
      0.022 * burden + 0.035 * lean + 0.036 * grip - 0.092 * brace - 0.094 * press,
    );
    body.rotation.set(
      bow + 0.078 * move + 0.065 * burden + 0.028 * balance * Math.sin(TAU * p),
      0.11 * beat + 0.105 * reach + 0.038 * turn - 0.6 * press,
      -0.073 * turn - 0.043 * beat + 0.062 * reach + 0.048 * wave,
    );

    // Once the beacon has caught the mailship, follow its turn into port
    // instead of letting the idle glance pull Pip's gaze off the flight path.
    const tracking = ease(finale, 6.7, 10.6);
    const shipYaw = 0.02 * tracking - 0.213 * ease(finale, 11.1, 15.1)
      + 0.109 * ease(finale, 16, 18);
    const glance = (Math.sin(t * 1.19) + 0.35 * Math.sin(t * 2.63)) * (1 - tracking);
    const observe = idle * ease(Math.sin(t * 0.8), 0.22, 0.83);
    head.rotation.set(
      -0.171 + bow * 0.38 + 0.26 * look + 0.03 * breath
        + 0.125 * brace + 0.09 * grip + 0.14 * press - 0.21 * ease(finale, 2.5, 6.7) - 0.014 * fall,
      0.20 * observe * glance + 0.24 * turn + 0.49 * reach + 0.58 * press + shipYaw - 0.245 * greeting,
      0.053 * observe + 0.053 * glance * idle - 0.05 * wave + 0.028 * beat,
    );
    const lid = Math.min(
      Math.abs((t + 1.29) % 4.42 - 2.21),
      Math.abs((t + 4.81) % 7.8 - 3.9),
    );
    eyes.position.copy(baseEyes);
    eyes.position.x += 0.013 * observe * glance + 0.009 * reach;
    eyes.position.y -= 0.018 * look + 0.009 * (lean + grip + press);
    eyes.scale.y = reduced ? 1 : lerp(0.07 + 0.93 * ease(lid, 0, 0.096), 1, smile);
    if (eyes.morphTargetInfluences) eyes.morphTargetInfluences[0] = smile;
    key.rotation.set(
      0.082 * beat + 0.028 * breath - 0.094 * bow,
      reduced ? 0.19 : 0.19 + 0.24 * Math.sin(0.73 * t) + 0.67 * cycle.distance + 0.18 * reach,
      0.13 * turn + 0.112 * move * Math.sin(2 * TAU * steps - 0.48),
    );
    bag.rotation.set(
      (0.15 - burden * 0.043) * move * Math.sin(TAU * steps - 0.95) - 0.45 * bow,
      0.069 * beat - 0.055 * turn,
      -0.056 + 0.061 * move * Math.cos(2 * TAU * steps - 0.86),
    );

    // Lift the sun clear of its socket, pass it around the free hip, then
    // let the telescoping rails catch the tray under the supporting hand.
    inverse.copy(body.quaternion).invert();
    sun.copy(socket).sub(body.position).applyQuaternion(inverse);
    sun.y += 0.125 * ease(load, 0, 0.2);
    target.set(0.65 * reach, DOCK.y + 0.025 * reach * (1 - ease(load, 0.45, 0.6)),
               -DOCK.z * Math.cos(angle));
    sun.lerp(target, ease(load, 0.1, 0.29));
    sun.y += 0.074 * ease(load, 0.1, 0.225) * (1 - ease(load, 0.225, 0.38));
    if (load === 1) sun.copy(DOCK);
    const catchTray = ease(load, 0.47, 0.625);
    tray.position.set(
      catchTray * sun.x,
      TRAY.y - 0.097 * (1 - ease(load, 0.61, 0.66)) * ease(load, 0.39, 0.5),
      lerp(-0.411 - 0.069 * ease(load, 0.31, 0.52),
           Math.min(-0.164, sun.z), ease(load, 0.548, 0.625)),
    );
    tray.rotation.x = -1.16 * (1 - ease(load, 0.21, 0.47));
    slider.position.copy(tray.position);
    axis.subVectors(tray.position, rail.position);
    rail.scale.z = slider.scale.z = Math.min(1, axis.length() / 0.234);
    rail.quaternion.setFromUnitVectors(BACK, axis.normalize());
    slider.quaternion.copy(rail.quaternion);
    if (transfer || load === 1) {
      cargo.position.copy(sun).applyQuaternion(body.quaternion).add(body.position)
        .applyQuaternion(rig.quaternion).add(root.position);
      // A shoulder twist can cross 180° at a north-facing socket. Interpolate
      // the fixed approach yaw separately so the cage cannot reverse mid-lift.
      const hold = ease(load, 0.01, 0.6);
      if (hold === 1) cargo.quaternion.multiplyQuaternions(rig.quaternion, body.quaternion);
      else {
        const yaw = Math.atan2(Math.sin(cycle.heading), Math.cos(cycle.heading));
        cargo.quaternion.setFromAxisAngle(UP, yaw * hold)
          .multiply(pose.identity().slerp(body.quaternion, hold));
      }
    }

    for (const limb of limbs) {
      const { side, boot, palm, fingers } = limb;
      const phase = (steps + (side < 0 ? 0.5 : 0)) % 1;
      const swing = Math.max(0, (phase - 0.5) * 2);
      const lift = Math.sin(swing * Math.PI) * move;
      const z = direction * move * stride * (swing > 0
        ? -0.25 * Math.cos(swing * Math.PI)
        : 0.25 - phase);
      const roll = direction * 0.36 * lift * Math.cos(swing * Math.PI) - Math.atan(cycle.slope);
      const c = Math.cos(roll), s = Math.sin(roll);
      const toe = cycle.slope * c + s;
      const heel = ANKLE * (c - cycle.slope * s) + Math.max(0.157 * toe, -0.075 * toe);
      target.set(side * (0.126 + balance * 0.032),
        heel + lift * 0.091 + cycle.slope * z, z);
      limb.leg(body, target, pole.set(0.12 * side, 0, 1));
      boot.rotation.set(roll, side * (1 - move) * 0.083, 0);

      // The bag occupies Pip's left hip, so that arm swings a shorter arc.
      const arc = -z * (side < 0 ? 0.58 : 0.86);
      rest.set(
        side * (0.344 + balance * 0.15 + 0.019 * move),
        0.382 + 0.039 * move + 0.095 * balance + 0.009 * breath,
        (side < 0 ? 0.103 : 0.066) + arc,
      );
      palm.rotation.set(-0.26 - arc * 1.5, side * 0.13, side * (0.067 + balance * 0.51));
      let curl = 0.19;
      if (transfer) {
        const contact = hands * (side < 0
          ? 1 - ease(load, 0.261, 0.403)
          : 1 - ease(load, 0.644, 0.785));
        const around = side < 0 ? 0 : angle + 0.38 * ease(load, 0.455, 0.634);
        const sin = Math.sin(around), cos = Math.cos(around);
        const reachX = side * (0.31 + 0.027 * ease(load, 0.59, 0.665));
        target.set(reachX * cos - 0.122 * sin, -0.073, -reachX * sin - 0.122 * cos);
        target.add(sun).applyQuaternion(body.quaternion).add(body.position);
        rest.lerp(target, contact);
        pose.setFromEuler(angles.set(-1.164, around + body.rotation.y, -side * 0.17));
        palm.quaternion.slerp(pose, contact);
        curl += 0.31 * contact;
      } else if (grip) {
        target.copy(socket);
        target.x += side * 0.082;
        target.y += 0.121;
        target.z -= 0.096;
        rest.lerp(target, grip);
        // Lift both gloves over the handle before closing on its brass ends.
        const overhead = Math.sin(Math.PI * grip);
        rest.y += 0.165 * overhead;
        rest.z -= 0.073 * overhead;
        palm.quaternion.slerp(limb.gripPose, grip);
        curl += 0.57 * grip;
      } else if (press && side > 0) {
        const depth = 0.04 * ease(p, 0.14, 0.21) * (1 - ease(p, 0.21, 0.28));
        target.set(socket.x + 0.047, socket.y - 0.25, socket.z - 0.414 + depth);
        rest.lerp(target, press);
        pose.setFromEuler(angles.set(-1.38, 0, 0));
        palm.quaternion.slerp(pose, press);
      } else if (press) {
        rest.x -= 0.075 * press;
      } else if (wave && side > 0) {
        const sway = Math.sin((finale - 11) * 6.9);
        rest.lerp(target.set(0.557 + 0.051 * sway, 1.016 - 0.019 * sway, 0.124), wave);
        palm.rotation.z += wave * (2.91 - 0.38 * sway);
        palm.rotateY(wave * 1.15);
        curl *= 1 - wave;
      }
      const room = side < 0 ? 1.45 : 0.88 - 2.14 * reach;
      limb.arm(body, rest, pole.set(side * room, -0.58 - wave, -0.68 + (side > 0 ? press : 0)));
      fingers.rotation.z = -side * curl;
    }
  }

  return { root, update };
}

import { MathUtils, Quaternion, Vector3 } from "three";
import type { Pose } from "./timeline";

export type ArmPose = Pick<
  Pose,
  | "move"
  | "fraction"
  | "turn"
  | "ambient"
  | "inspection"
  | "cubePosition"
  | "cubeRotation"
  | "index"
>;

const { PI, sin, cos } = Math;
const { lerp, clamp, smoothstep } = MathUtils;
const RIGHT = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const FORWARD = new Vector3(0, 0, 1);
const EYE_LINE = new Vector3(-0.48, 0.13, 0.87);
const AXES = { x: RIGHT, y: UP, z: FORWARD };
const ANGLES = [-0.37, 0.37, -1.1, 1.1, -1.92, 1.92, -2.63, 2.63];
// The flexible shaft ends in a short contact patch, then a free curling tip.
export const RINGS = 96;
export const PATCH = 74;
const HALF_PIECE = 0.129;
// The soft sealing rims compress two ten-thousandths into the sticker plane.
const REACH = 3 * HALF_PIECE - 0.0002;
export const PAD_HEIGHT = 0.082;
const PATCH_START = PATCH - 9;
const PATCH_END = PATCH + 9;

export function at<T>(array: T[], index: number) {
  const value = array[index];
  if (value === undefined) throw new RangeError("Invalid arm sample");
  return value;
}

type Point = [number, number, number];

// The near arm rolls upward, presenting its suckers. The other three spread
// across the sand in much flatter, unequally spaced curves.
const anchors: Point[][] = [
  [
    [-0.28, 0.73, -0.1],
    [-0.52, 0.43, -0.19],
    [-0.85, 0.21, -0.16],
    [-1.06, 0.114, 0.09],
    [-1.12, 0.113, 0.47],
    [-1.32, 0.091, 0.72],
  ],
  [
    [0.28, 0.73, -0.1],
    [0.52, 0.43, -0.19],
    [0.8, 0.21, -0.14],
    [1.21, 0.17, 0.09],
    [1.53, 0.16, 0.08],
    [1.91, 0.15, 0.2],
    [2.052, 0.134, 0.54],
    [2.11, 0.12, 0.921],
    [1.973, 0.097, 1.411],
    [1.739, 0.078, 1.701],
    [1.47, 0.083, 1.773],
    [1.228, 0.14, 1.693],
    [1.056, 0.261, 1.65],
    [1.072, 0.451, 1.669],
    [1.25, 0.529, 1.791],
    [1.38, 0.491, 1.852],
    [1.397, 0.373, 1.86],
    [1.315, 0.333, 1.865],
  ],
  [
    [-0.15, 0.73, -0.26],
    [-0.27, 0.49, -0.48],
    [-0.5, 0.24, -0.84],
    [-0.96, 0.18, -1.09],
    [-1.41, 0.15, -1.15],
    [-1.82, 0.12, -0.94],
    [-2.11, 0.11, -0.59],
    [-2.14, 0.08, -0.19],
    [-1.99, 0.08, 0.01],
    [-1.8, 0.13, -0.01],
    [-1.71, 0.2, -0.15],
    [-1.79, 0.2, -0.24],
    [-1.86, 0.16, -0.23],
  ],
  [
    [0.15, 0.73, -0.26],
    [0.27, 0.49, -0.48],
    [0.51, 0.25, -0.81],
    [0.92, 0.2, -0.97],
    [1.32, 0.15, -1.22],
    [1.67, 0.16, -1.23],
    [1.96, 0.34, -1.05],
    [2.02, 0.58, -0.84],
    [1.85, 0.71, -0.65],
    [1.61, 0.64, -0.61],
    [1.43, 0.42, -0.68],
    [1.31, 0.35, -0.59],
    [1.36, 0.46, -0.52],
  ],
];
for (let i = 0; i <= 24; ++i) {
  const t = i / 24;
  const radius =
    (0.477 * (1 - t) ** 1.24 + 0.057) * (1 + 0.087 * sin(27.1 * t - 0.95) * sin(PI * t));
  const theta = -PI * (0.5 + 3.06 * t);
  at(anchors, 0).push([
    -1.585 +
      radius * cos(theta) * 0.94 +
      0.055 * sin(7 * t) -
      0.006 * smoothstep(t, 0.42, 1) +
      0.109 * radius * sin(theta),
    0.672 + radius * sin(theta) * 1.064 + 0.073 * sin(10.3 * t) + 0.031 * t,
    0.73 + radius * cos(theta) * 0.27 + 0.151 * sin(t * 6.07) + 0.158 * t,
  ]);
}

/** Uniform cubic B-spline. Continuous curvature keeps the inside of bends soft. */
function spline(points: Vector3[], t: number, result: Vector3) {
  const k = Math.floor(t),
    f = t - k,
    g = 1 - f;
  const a = points[k - 1] ?? at(points, 0);
  const b = at(points, k);
  const c = points[k + 1] ?? b;
  const d = points[k + 2] ?? c;
  result
    .copy(a)
    .multiplyScalar(g ** 3 / 6)
    .addScaledVector(b, (4 - 6 * f * f + 3 * f ** 3) / 6)
    .addScaledVector(c, (4 - 6 * g * g + 3 * g ** 3) / 6)
    .addScaledVector(d, f ** 3 / 6);
}

function restArc(points: Vector3[]) {
  const samples = Array.from({ length: RINGS * 3 + 1 }, () => new Vector3());
  const distance: number[] = [];
  let length = 0;
  samples.forEach((p, i) => {
    spline(points, ((points.length - 1) * i) / (samples.length - 1), p);
    length += p.distanceTo(samples[i - 1] ?? p);
    distance.push(length);
  });
  let j = 0;
  return Array.from({ length: RINGS + 1 }, (_, i) => {
    const goal = (length * i) / RINGS;
    while (j < samples.length - 2 && at(distance, j + 1) < goal) j++;
    const mix = (goal - at(distance, j)) / (at(distance, j + 1) - at(distance, j));
    return at(samples, j)
      .clone()
      .lerp(at(samples, j + 1), mix);
  });
}

function createArm(angle: number, id: number) {
  const working = id < 4;
  const points = working
    ? Array.from({ length: 10 }, () => new Vector3())
    : at(anchors, id - 4).map((p) => new Vector3(...p));
  const rest = working ? [] : restArc(points);
  const frames = Array.from({ length: RINGS + 1 }, (_, i) => {
    const t = i / RINGS;
    const taper = working
      ? 0.244 - 0.166 * (1 - Math.max(0, 1 - i / PATCH) ** 1.65)
      : 0.238 * (1 - t) ** 0.82;
    const radius = working
      ? taper *
        Math.max(0, 1 - Math.max(0, (i - 79) / 17) ** 1.47) ** 0.84 *
        (1 + (id > 1 ? 0.133 : 0.043) * (1 - smoothstep(i, 12, 43)))
      : taper * (1 + (id === 5 ? 0.185 : 0.06) * smoothstep(i, 28, 85));
    return {
      center: new Vector3(),
      tangent: new Vector3(),
      normal: new Vector3(),
      side: new Vector3(),
      radius,
      restRadius: radius,
      elastic: smoothstep(i, 7, 18) * (1 - smoothstep(i, 45, 62)),
      pad: working ? smoothstep(i, 57, PATCH_START) * (1 - smoothstep(i, PATCH_END, 95)) : 0,
    };
  });
  return {
    id,
    angle,
    points,
    frames,
    rest,
    working,
    sign: Math.sign(angle),
    grip: 0,
    handNormal: new Vector3(),
    winding: 0,
    reverse: 0,
    front: 0,
    withdrawn: 0,
  };
}

export type Arm = ReturnType<typeof createArm>;

/** Assign one driver. Other arms keep the two stationary layers supported. */
function driver(pose: ArmPose) {
  const move = pose.move;
  if (!move) return -1;
  if (move.axis === "x") return move.layer < 0 ? 0 : 1;
  if (move.axis === "y") return move.layer < 0 ? 3 : 1;
  return 0;
}

export function createArmRig() {
  const arms = ANGLES.map(createArm);
  const axis = new Vector3(),
    face = new Vector3(),
    normal = new Vector3();
  const home = new Vector3(),
    target = new Vector3(),
    tangent = new Vector3();
  const direction = new Vector3(),
    contact = new Vector3(),
    lateral = new Vector3();
  const offset = new Vector3(),
    temp = new Vector3(),
    desired = new Vector3();
  const rotation = new Quaternion(),
    inverse = new Quaternion(),
    undo = new Quaternion();
  const guide = new Vector3(),
    knee = new Vector3();

  function support(arm: Arm, seconds: number) {
    arm.frames.forEach((f, i) => {
      const t = i / RINGS;
      const wave = seconds * (0.63 + 0.12 * (arm.id % 3)) - t * 4.7 + arm.id * 2.1;
      const sway = 0.01 * smoothstep(t, 0.08, 0.38) + 0.043 * smoothstep(t, 0.58, 1);
      f.center.copy(at(arm.rest, i));
      f.center.x += sway * sin(wave) * 0.54;
      f.center.y += sway * cos(wave * 1.18) * 0.66;
      f.center.z += sway * sin(wave * 0.98 - 1.3);
      f.center.y = Math.max(f.center.y, f.radius * 0.87 + 0.003);
    });
  }

  // Rotate the attached patch about the layer axis in the cube's coordinates.
  // Positional offsets and row directions share the same rotation, including
  // the full 180° stroke. Neither the previous frame nor a solver cache is used.
  function grip(arm: Arm, pose: ArmPose) {
    const { id, sign } = arm;
    const { fraction, turn, inspection, move } = pose;
    const driving = id === driver(pose);
    const lower = id >= 2;
    normal.set(lower ? 0 : sign, lower ? -1 : 0, 0);
    tangent.set(0, lower ? 0 : id === 0 ? -0.357 : -0.66, lower ? 1 : 0.7).normalize();
    home.set(
      lower ? sign * 0.176 : sign * (REACH + PAD_HEIGHT),
      lower ? -REACH - PAD_HEIGHT : id === 0 ? 0.064 : 0.055,
      lower ? -0.02 * sign : id === 0 ? 0.035 : 0.006,
    );
    face.copy(normal);
    direction.copy(tangent);
    target.copy(home);
    const lift = driving ? 0.055 : 0.031;
    let spin = 0;
    // Only the driver takes the full stroke. Transfer the other three pads
    // one at a time, keeping at least two attached throughout every handoff.
    const bottom = move?.axis === "y" && move.layer < 0;
    const withdrawn = bottom && id === 2;
    let enter = 0.045,
      grasp = 0.319,
      releaseAt = 0.74,
      recover = 0.989;
    if (!driving) {
      if (move?.axis === "z") {
        const slot = lower ? id - 2 : 2;
        enter = 0.01 + 0.11 * slot;
        grasp = enter + 0.089;
        releaseAt = 0.74 + (2 - slot) * 0.09;
        recover = releaseAt + 0.07;
      } else {
        const early = id === 2;
        enter = early ? 0.01 : 0.17;
        grasp = early ? 0.145 : 0.319;
        releaseAt = early ? 0.866 : 0.74;
        recover = early ? 0.99 : 0.848;
      }
    }
    const travel =
      smoothstep(fraction, enter, grasp) * (1 - smoothstep(fraction, releaseAt, recover));
    const open =
      smoothstep(fraction, enter - 0.009, lerp(enter, grasp, 0.29)) *
        (1 - smoothstep(fraction, lerp(enter, grasp, 0.72), grasp + 0.008)) +
      smoothstep(fraction, releaseAt - 0.006, lerp(releaseAt, recover, 0.27)) *
        (1 - smoothstep(fraction, lerp(releaseAt, recover, 0.68), recover + 0.009));
    const tap =
      id === 0 ? smoothstep(inspection, 0.33, 0.47) * (1 - smoothstep(inspection, 0.5, 0.59)) : 0;
    if (move && driving) {
      // Meet the middle of the stroke with a comfortable wrist orientation.
      // Entering and leaving at half angles avoids a full half-twist on approach.
      const twist = (turn - 0.5) * move.turns * PI * 0.5;
      axis.copy(AXES[move.axis]);
      face.copy(axis).multiplyScalar(move.layer);
      if (move.axis === "y" && move.layer === 1) direction.set(-0.57, 0, 0.822).normalize();
      if (move.axis === "y" && move.layer < 0) direction.set(-0.78, 0, 0.626).normalize();
      if (move.axis === "z") {
        if (move.layer > 0) direction.set(0.487, 0.873, 0).normalize();
        else direction.set(0.628, -0.776, 0).normalize();
      }
      spin = twist * move.layer;
      target
        .copy(face)
        .multiplyScalar(REACH + PAD_HEIGHT)
        .addScaledVector(temp.copy(direction).applyAxisAngle(face, spin), 0.146);
    } else if (move) {
      // Keep the braces off the moving third, including its swept corners.
      if (move.axis === "x" && lower) target.x = sign === move.layer ? 0 : sign * 0.235;
      if (move.axis === "z")
        target.z = lower ? (move.layer > 0 ? -0.176 : 0.215) : -move.layer * 0.128;
      if (move.axis === "y" && !lower && !bottom) {
        target.y = move.layer * -0.119;
        direction.set(0, -0.39, 0.92).normalize();
      }
      if (withdrawn) target.set(-0.804, -0.47, 0.224);
    }
    const release = open * clamp(home.distanceTo(target) * 18 + (driving ? 1 : 0), 0, 1);
    arm.withdrawn = withdrawn ? travel : 0;
    arm.grip = 1 - Math.max(release, tap, arm.withdrawn);
    // Carry the pad around a corner in the supporting plane of the box.
    axis.crossVectors(normal, face);
    if (axis.lengthSq() > 0.5) {
      normal.applyAxisAngle(axis, PI * 0.5 * travel);
      tangent.applyAxisAngle(axis, PI * 0.5);
    }
    const roll = Math.atan2(
      face.dot(temp.crossVectors(tangent, direction)),
      tangent.dot(direction),
    );
    if (axis.lengthSq() > 0.5) tangent.applyAxisAngle(axis, PI * 0.5 * (travel - 1));
    tangent.applyAxisAngle(normal, (roll + spin) * travel);
    contact.copy(home).lerp(target, travel);
    const bound = REACH * (Math.abs(normal.x) + Math.abs(normal.y) + Math.abs(normal.z));
    contact.addScaledVector(
      normal,
      bound + PAD_HEIGHT - contact.dot(normal) + lift * release + 0.102 * tap,
    );
    contact.y += 0.093 * tap;

    arm.handNormal.copy(normal).negate().applyQuaternion(pose.cubeRotation);
    // The elbow detours around whichever corner the hand has to cross.
    if (!lower) {
      guide.set(id === 0 ? -1.157 : 1.052, id === 0 ? 0.154 : 0.23, id === 0 ? -0.127 : -0.322);
      if (face.y > 0.5) guide.lerp(temp.set(0.665, 0.757, -0.247), travel);

      if (face.z < -0.5) guide.lerp(temp.set(-0.84, 0.392, -0.49), travel);
      if (face.z > 0.5) guide.lerp(temp.set(-0.623, -0.172, 0.534), travel);
    } else {
      guide.set(sign * 0.604, -0.644, -0.304);
      if (move?.axis === "z" && move.layer < 0)
        guide.lerp(temp.set(sign * 0.571, -0.695, -0.05), travel);

      if (withdrawn) guide.lerp(temp.set(-1.007, -0.592, -0.208), travel);
    }
    knee
      .copy(contact)
      .addScaledVector(tangent, -0.243)
      .addScaledVector(normal, 0.168 - Math.max(-normal.y, 0) * 0.065);
    if (move?.axis === "z" && move.layer < 0 && lower) knee.z += 0.029 * travel;
    arm.reverse = face.z < -0.5 ? travel : 0;
    arm.front = face.z > 0.5 ? travel : 0;
    return move?.axis === "z" && move.layer < 0 ? travel : 0;
  }

  function reach(arm: Arm, pose: ArmPose) {
    const { sign, angle, id, points, frames } = arm;
    const lower = id >= 2;
    const wave = Math.sin(pose.ambient * (0.78 + id * 0.082) + id * 4.7);
    const rear = grip(arm, pose);
    at(points, 0).set(0.3 * sin(angle), 0.73, 0.3 * cos(angle));
    at(points, 1).set(0.55 * sin(angle), lower ? 0.47 : 0.65, 0.55 * cos(angle));
    if (lower) {
      at(points, 2).set(
        sign * (id === 2 ? 0.77 : 0.831) + 0.017 * arm.withdrawn,
        0.157 + 0.009 * wave,
        0.384,
      );
      at(points, 3).set(sign * (id === 2 ? 0.794 : 1.236), 0.101, 0.887);
    } else {
      at(points, 2).set(
        sign * 0.453,
        (id === 0 ? 0.53 : 0.622) + 0.018 * wave,
        id === 0 ? 0.679 : 0.591,
      );
      at(points, 3).set(
        id === 0 ? -0.812 : 1.102,
        (id === 0 ? 0.584 : 0.78) + 0.024 * wave,
        id === 0 ? 0.927 : 0.68,
      );
    }
    if (id === 0) {
      at(points, 3).lerp(temp.set(-0.855, 0.684, 0.887), rear);
      at(points, 3).lerp(temp.set(-0.783, 0.601, 1.188), arm.front);
    }
    if (id === 1) at(points, 2).lerp(temp.set(0.427, 0.526, 0.534), rear);
    if (id === 3) {
      const look =
        smoothstep(pose.inspection, 0.07, 0.5) * (1 - smoothstep(pose.inspection, 0.66, 1));
      at(points, 2).lerp(temp.set(0.779, 0.273, 0.325), look);
      at(points, 3).lerp(temp.set(1.18, 0.163, 0.536), look);
      guide.z += 0.224 * look;
      guide.x += 0.109 * look;
      knee.x += 0.127 * look;
    }
    for (let i = 0; i < 4; i++) at(points, i).sub(pose.cubePosition).applyQuaternion(inverse);
    at(points, 4).copy(guide);
    at(points, 5).copy(knee).lerp(guide, 0.37).addScaledVector(normal, 0.047);
    at(points, 5).y -= 0.202 * arm.front;
    at(points, 6).copy(knee);
    at(points, 7).copy(contact).addScaledVector(tangent, -0.221).addScaledVector(normal, 0.0086);
    if (lower) at(points, 7).z += 0.02 * rear;
    at(points, 8).copy(contact).addScaledVector(tangent, -0.096);
    at(points, 9).copy(contact).addScaledVector(tangent, 0.008);
    frames.forEach((f, i) => {
      if (i < PATCH_START) {
        spline(points, (i * 8) / PATCH_START, f.center);
      } else {
        // Ease the final four rings onto a rounded pole.
        const end = i - Math.max(0, i - (RINGS - 4)) ** 2 / 8;
        const tip = Math.max(0, (end - PATCH_END) / (RINGS - PATCH_END));
        const length = (RINGS - PATCH_END) * 0.01133;
        const curl = (lower ? 0.968 : 1.114) + 0.131 * wave;
        const bend = (length * (1 - cos(tip * curl))) / curl;
        const roll = lower ? 1.114 + 0.172 * wave : 0.439;
        const stroke =
          (Math.min(i, PATCH_END) - PATCH) * 0.01133 + (length * sin(tip * curl)) / curl;
        f.center
          .copy(contact)
          .addScaledVector(tangent, stroke)
          .addScaledVector(normal, bend * cos(roll))
          .addScaledVector(lateral.crossVectors(normal, tangent), bend * sin(roll) * sign);
      }
      f.radius = f.restRadius;
      f.center.applyQuaternion(pose.cubeRotation).add(pose.cubePosition);
    });
  }

  // Restrict soft tissue to the exterior of each block, in that block's own
  // rotating frame. A static bounding cube misses the protruding layer corners.
  const half = new Vector3(),
    local = new Vector3(),
    other = new Vector3();
  function outside(point: Vector3, margin: number) {
    offset.set(
      point.x - clamp(point.x, -half.x, half.x),
      point.y - clamp(point.y, -half.y, half.y),
      point.z - clamp(point.z, -half.z, half.z),
    );
    const d = offset.length();
    if (d >= margin) return;
    if (d > 1e-7) point.addScaledVector(offset, (margin - d) / d);
    else {
      const scale = Math.max(
        Math.abs(point.x) / (half.x + margin),
        Math.abs(point.y) / (half.y + margin),
        Math.abs(point.z) / (half.z + margin),
      );
      point.multiplyScalar(1 / Math.max(1e-5, scale));
    }
  }

  function clear(arm: Arm, pose: ArmPose) {
    const move = pose.move;
    for (let i = 8; i <= RINGS; i++) {
      const f = at(arm.frames, i);
      const margin = lerp(
        f.radius * 1.311,
        PAD_HEIGHT,
        smoothstep(i, 54, 65) * (1 - smoothstep(i, 84, 94)),
      );
      local.copy(f.center).sub(pose.cubePosition).applyQuaternion(inverse);
      if (move && pose.turn > 0 && pose.turn < 1) {
        half.setScalar(REACH);
        half[move.axis] -= HALF_PIECE;
        local[move.axis] += move.layer * HALF_PIECE;
        outside(local, margin);
        local[move.axis] -= move.layer * HALF_PIECE;
        half[move.axis] -= HALF_PIECE;
        other.copy(local).applyQuaternion(undo);
        other[move.axis] -= move.layer * 2 * HALF_PIECE;
        outside(other, margin);
        other[move.axis] += move.layer * 2 * HALF_PIECE;
        local.copy(other).applyQuaternion(rotation);
      } else {
        half.setScalar(REACH);
        outside(local, margin);
      }
      f.center.copy(local).applyQuaternion(pose.cubeRotation).add(pose.cubePosition);
      f.center.y = Math.max(f.center.y, f.radius * 0.873 + 0.003);
      if (arm.id > 1) {
        const weight = smoothstep(i, 8, 27) * (1 - smoothstep(i, 32, 47));
        f.center.y = lerp(f.center.y, f.radius * 0.842, weight * 0.88);
      }
    }
  }

  const samples = Array.from({ length: PATCH_START + 1 }, () => new Vector3());
  const lengths = new Float32Array(samples.length);
  function respace(arm: Arm) {
    const base = 10;
    let length = 0;
    for (let i = base; i <= PATCH_START; i++) {
      const p = at(samples, i).copy(at(arm.frames, i).center);
      if (i > base) length += p.distanceTo(at(samples, i - 1));
      lengths[i] = length;
    }
    let j = base;
    for (let i = base + 1; i < PATCH_START; i++) {
      const t = (i - base) / (PATCH_START - base);
      const d = length * (t + 0.551 * t * (1 - t));
      while (j < PATCH_START - 1 && (lengths[j + 1] ?? 0) < d) ++j;
      const start = lengths[j] ?? 0,
        end = lengths[j + 1] ?? start;
      at(arm.frames, i)
        .center.copy(at(samples, j))
        .lerp(at(samples, j + 1), (d - start) / Math.max(1e-5, end - start));
    }
  }

  // Muscle volume is approximately conserved. Integrate the swept cross
  // sections (omitting a common factor of pi), then reduce radius only in
  // the elastic part of the shaft. The collar and the sealed pad stay put.
  const restVolume = [0.061, 0.0605, 0.0757, 0.0732];
  function stretch(arm: Arm) {
    const { frames } = arm;
    let volume = 0,
      flexible = 0;
    for (let i = 1; i <= RINGS; i++) {
      const a = at(frames, i - 1),
        b = at(frames, i);
      const half = 0.5 * a.center.distanceTo(b.center);
      volume += half * (a.radius ** 2 + b.radius ** 2);
      flexible += half * (a.radius ** 2 * a.elastic + b.radius ** 2 * b.elastic);
    }
    const strain = clamp(
      (at(restVolume, arm.id) - volume) / flexible,
      -0.39,
      0.14 + 0.059 * arm.withdrawn,
    );
    for (const f of frames) f.radius *= Math.sqrt(1 + strain * f.elastic);
  }

  function smooth(arm: Arm) {
    const frames = arm.frames;
    for (let i = 1; i < PATCH_START; i++) {
      const center = at(frames, i).center;
      const p = at(frames, i - 1).center,
        q = at(frames, i + 1).center;
      temp.addVectors(p, q).multiplyScalar(0.5);
      center.lerp(temp, 0.71 * smoothstep(i, 0, 12) * (1 - smoothstep(i, 51, 65)));
    }
  }

  // Parallel transport is well-defined even through a straight segment. Spread
  // the final wrist roll over the length of the shaft, away from the locked pad.
  const spin = new Quaternion(),
    cross = new Vector3();
  function frames(arm: Arm) {
    const list = arm.frames;
    list.forEach((f, i) => {
      const span = arm.working ? clamp(Math.min(i, PATCH_START + 1 - i), 1, 3) : 1;
      const a = list[i - span] ?? f,
        b = list[i + span] ?? f;
      f.tangent.subVectors(b.center, a.center).normalize();
    });

    // Keep adjacent swept sections from folding over one another on the
    // inside of the bend. Work back from the first fully locked section.
    if (arm.working) {
      for (let i = PATCH_START; i > 0; i--) {
        const a = at(list, i),
          b = at(list, i + 1);
        const limit = (0.86 * a.center.distanceTo(b.center)) / a.radius;
        const slope = a.tangent.distanceTo(b.tangent);
        if (slope > limit) a.tangent.lerp(b.tangent, 1 - limit / slope).normalize();
      }
    }
    list.forEach((f, i) => {
      const a = list[i - 1] ?? f;
      if (i === 0) f.normal.copy(DOWN);
      else f.normal.copy(a.normal).applyQuaternion(spin.setFromUnitVectors(a.tangent, f.tangent));
      f.normal.addScaledVector(f.tangent, -f.tangent.dot(f.normal)).normalize();
    });
    const station = arm.working ? PATCH : arm.id === 4 ? 61 : 79;
    const end = at(list, station);
    desired.copy(arm.working ? arm.handNormal : EYE_LINE);
    desired.addScaledVector(end.tangent, -end.tangent.dot(desired)).normalize();
    const twist = Math.atan2(
      end.tangent.dot(cross.crossVectors(end.normal, desired)),
      end.normal.dot(desired),
    );
    // Select the winding closest to the anatomical rest orientation. This
    // chooses the same continuous branch on a direct seek as during playback.
    let branch = 0,
      origin = 0;
    if (arm.working) {
      branch = -arm.sign * (arm.id < 2 ? 3 : 1.91);
      origin = -arm.sign * (arm.id < 2 ? 1.01 : 0.37);
      if (arm.id === 0) {
        branch += 3.72 * arm.reverse - 2.7 * arm.front - 2 * PI;
        origin = -1.131 + 1.024 * arm.reverse - 0.312 * arm.front;
      }
    }
    arm.winding = twist + Math.round((branch - twist) / (2 * PI)) * (2 * PI);
    const roll = arm.id === 0 ? 0.54 * (1 - arm.front) * (1 - arm.reverse) : 0;
    list.forEach((f, i) => {
      const t = smoothstep(i, 6 + 17 * arm.front, station - 9);
      f.normal.applyAxisAngle(f.tangent, lerp(origin, arm.winding, t) + roll * sin(t * PI));
      f.side.crossVectors(f.tangent, f.normal).normalize();
    });
  }

  function update(pose: ArmPose) {
    inverse.copy(pose.cubeRotation).invert();
    if (pose.move) {
      rotation.setFromAxisAngle(AXES[pose.move.axis], pose.turn * pose.move.turns * PI * 0.5);
      undo.copy(rotation).invert();
    }
    for (const arm of arms) {
      if (arm.working) {
        reach(arm, pose);
        clear(arm, pose);
        for (let pass = 0; pass < 10; pass++) {
          if (pass === 1 || pass === 5) respace(arm);
          smooth(arm);
          if (pass === 4) stretch(arm);
          if (pass === 4 || pass === 9) clear(arm, pose);
        }
      } else support(arm, pose.ambient);
      frames(arm);
    }
  }
  return { arms, update };
}

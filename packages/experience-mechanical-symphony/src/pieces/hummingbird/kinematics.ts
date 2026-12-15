import { MathUtils, Quaternion, Vector3 } from "three";
import layout from "./layout.json" with { type: "json" };

const { sin, cos, sqrt, atan2, PI } = Math;
const { lerp, smoothstep } = MathUtils;
const { body, arm, flower, drum, axes, period } = layout;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const zero = new Vector3();
export const turn = 2 * PI;
export const positive = (value: number, span: number) => value - span * Math.floor(value / span);
export const noteSpacing = period / drum.steps;

const direction = (v: number[]) => new Vector3().fromArray(v);
const Xturn = (a: number) => new Quaternion().setFromAxisAngle(X, a);
const Yturn = (a: number) => new Quaternion().setFromAxisAngle(Y, a);
const Zturn = (a: number) => new Quaternion().setFromAxisAngle(Z, a);

const slope = (arm.endY - arm.startY) / (arm.endX - arm.startX);
const axisX = (arm.startX + arm.endX + slope * (arm.startY + arm.endY - 2 * arm.bottomY)) / 2;
export const lowerPin = new Vector3(axisX, arm.bottomY, arm.z);
const armPoint = (x: number, y: number) => new Vector3(x, y, arm.z).sub(lowerPin);
const restingArm = armPoint(arm.startX, arm.startY);
const flyingArm = armPoint(arm.endX, arm.endY);
const angle = (p: Vector3) => atan2(p.y, p.x);
const initialAngle = angle(restingArm);
export const armTravel = initialAngle - angle(flyingArm);
export const armLength = restingArm.length();

export const tracks = {
  ...layout.followers,
  Lift: [axisX - arm.radius, .191, armTravel * arm.radius],
};

const saddle = direction(body.pin), neck = direction(body.neck), tip = direction(body.tip);
export const flowerAxis = direction(flower.axis).normalize();
const finalEye = new Vector3(arm.endX, arm.endY, arm.z);
const finalNeck = neck.clone().sub(saddle).applyAxisAngle(Z, body.hover).add(finalEye);
export const pollen = tip.clone().applyAxisAngle(Y, body.yaw).applyAxisAngle(Z, body.dip).add(finalNeck);
export const flowerBase = pollen.clone().addScaledVector(flowerAxis, -flower.reach - flower.pearl);
export const mount = new Quaternion().setFromUnitVectors(Y, flowerAxis);
export const axleY = axes.Cylinder[0] as number;
export const cylinderZ = axes.Cylinder[1] as number;
export const camZ = axes.Camshaft[1] as number;

const enter = (t: number, a: number, b: number) => smoothstep(t, a, b);
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  enter(t, a, b) * (1 - enter(t, c, d));

export function controls(seconds: number) {
  const t = positive(seconds, period);
  return {
    Head: pulse(t, .35, 1.97, 13.64, 15.91),
    Tail: pulse(t, 1.64, 3.85, 13.32, 15.7),
    Spread: pulse(t, 2.83, 5.17, 13.56, 15.65),
    Lift: pulse(t, 5.49, 8.71, 12.23, 14.71),
    Bloom: pulse(t, 4.46, 9.35, 12.12, 15.77),
  };
}

export const reedX = (index: number) => (index - 3.5) * drum.spacing;
export const reedLength = (pitch: number) => drum.reedLength * 2 ** ((74 - pitch) / 24);
export const reedEdge = cylinderZ + drum.tip * cos(drum.release);
export const freeLift = drum.tip * sin(drum.release) - drum.reedHeight;
export const leadTime = (drum.release - Math.asin(drum.reedHeight / drum.tip)) * period / turn;
export const pinAngle = (column: number) => drum.release - turn * column / drum.steps;

/**
 * A pin first raises the tongue. Its tip crosses the free edge on the tick.
 * Show the ring-down slowed for inspection, retaining the pitch ratios.
 */
export function reedLift(seconds: number, pitch: number, index: number, pattern: readonly number[]) {
  const beat = Math.floor(seconds / noteSpacing);
  const struck = (offset: number) => ((pattern[positive(beat + offset, drum.steps)] ?? 0) & (1 << index)) !== 0;
  const until = (beat + 1) * noteSpacing - seconds;
  if (until <= leadTime && struck(1)) {
    const a = drum.release - turn * until / period;
    const rise = drum.tip * sin(a) - drum.reedHeight;
    const inset = drum.tip * (cos(a) - cos(drum.release));
    const length = reedLength(pitch);
    // Before release the pin is a little inside the free edge. Solve for
    // its point on the underside, allowing the root to slip under its clamp.
    let lift = rise;
    for (let k = 0; k < 4; k++) lift = rise + inset * lift / sqrt(length ** 2 - lift ** 2);
    return lift;
  }
  for (let past = 0; past < 4; past++) {
    if (!struck(-past)) continue;
    const age = seconds - (beat - past) * noteSpacing;
    const seat = struck(1) ? smoothstep(until, leadTime, leadTime + .028) : 1;
    return freeLift * seat * Math.exp(-14 * age) * cos(turn * 4 * 2 ** ((pitch - 74) / 12) * age);
  }
  return 0;
}

export function gearAngles(seconds: number) {
  const barrelAngle = -2 * turn * seconds / period;
  const angles: Record<string, number> = { Barrel: barrelAngle };
  for (const [driver, driven, n, m] of layout.pairs) {
    angles[String(driven)] = -(angles[String(driver)] as number) * Number(n) / Number(m);
  }
  return angles as Record<keyof typeof axes, number>;
}

/**
 * The tail cam engages the breast clutch after the head rises. Integrating
 * the smooth slip ramps gives an exact phase even when the timeline reverses.
 * Each ramp runs for half a second. The output makes 26 complete turns.
 */
export function clutch(seconds: number) {
  const t = positive(seconds, period);
  function run(since: number) {
    const u = MathUtils.clamp(2 * since, 0, 1);
    return .5 * u ** 3 * (1 - .5 * u) + Math.max(0, since - .5);
  }
  return {
    travel: pulse(t, 1.955, 2.25, 15.75, 15.962),
    elapsed: run(t - 2.25) - run(t - 15.25),
  };
}

export interface Pose {
  name: string;
  parent: string;
  position: Vector3;
  quaternion: Quaternion;
  scale: Vector3;
}

interface Follower {
  name: keyof ReturnType<typeof controls>;
  x: number;
  base: number;
  rise: number;
}

const followers = Object.entries(tracks).map(([name, [x, base, rise]]) =>
  ({ name, x, base, rise }) as Follower);
const sides = [["Right", 1], ["Left", -1]] as const;
export const petals = ["outer", "inner", "calyx"] as const;

export function createMovement() {
  const nodes = new Map<string, Pose>();
  const put = (name: string, parent: string, pos: Vector3, orientation?: Quaternion, length = 1) => {
    let pose = nodes.get(name);
    if (!pose) {
      pose = { name, parent, position: new Vector3(), quaternion: new Quaternion(), scale: new Vector3() };
      nodes.set(name, pose);
    }
    pose.position.copy(pos);
    if (orientation) pose.quaternion.copy(orientation);
    else pose.quaternion.identity();
    pose.scale.set(1, length, 1);
    return pose;
  };
  const rod = (name: string, parent: string, start: Vector3, end: Vector3) => {
    const line = end.clone().sub(start);
    const length = line.length();
    return put(name, parent, start, new Quaternion().setFromUnitVectors(Y, line.normalize()), length);
  };

  function mechanism(seconds: number, wind: number, pitches: readonly number[], pattern: readonly number[]) {
    const drive = gearAngles(seconds);
    const t = positive(seconds, period);
    const lift = controls(t);

    for (const key of ["Cabinet", "Canopy", "Glazing", "Bearings", "Comb", "Branch", "Perch"]) put(key, "", zero);
    put("Key", "", new Vector3(0, axleY, cylinderZ), Xturn(-wind * turn));
    const latchPhase = positive(wind * 36, 1);
    const tooth = .102 * pulse(latchPhase, 0, .84, .9, 1);
    put("Click", "", new Vector3(0, axleY - .193, cylinderZ + .293), Xturn(tooth));
    for (const key of Object.keys(axes) as (keyof typeof axes)[]) {
      const [y, z] = axes[key];
      put(key, "", new Vector3(0, y, z), Xturn(drive[key]));
    }
    put("Transfer", "", new Vector3(layout.spindleX, axleY, axes.Takeoff[1]), Yturn(drive.Takeoff));
    put("Pins", "Cylinder", zero);
    put("Coil", "Barrel", zero);
    for (let index = 0; index < pitches.length; index++) {
      const pitch = pitches[index] as number;
      const length = reedLength(pitch);
      const pivot = new Vector3(reedX(index), axleY + drum.reedHeight, reedEdge + length);
      const deflect = Math.asin(reedLift(seconds, pitch, index, pattern) / length);
      pivot.z = reedEdge + length * cos(deflect);
      put("Reed" + index, "", pivot, Xturn(deflect));
    }

    const engagement = clutch(t);
    const coupled = gearAngles(engagement.elapsed);
    const stroke = coupled.Takeoff;
    const spin = coupled.Regulator;
    for (const [side, sign] of sides) {
      const splay = .33;
      put("Brake" + side, "Regulator", new Vector3(-1.866, .132 * sign, 0), Xturn(splay));
    }
    for (const { name, x, base, rise } of followers)
      put(name + "Follower", "", new Vector3(x, axleY + base + rise * lift[name], camZ));

    // Rack displacement and arm rotation share the sector pitch radius.
    const theta = initialAngle - armTravel * lift.Lift;
    const upperPin = new Vector3(armLength, 0, 0).applyAxisAngle(Z, theta).add(lowerPin);
    put("Sector", "", new Vector3(axisX, arm.bottomY, camZ), Zturn(theta - initialAngle));
    put("Arm", "", lowerPin, Zturn(theta));
    put("ReturnArm", "", lowerPin.clone().addScaledVector(X, arm.twin), Zturn(theta));
    put("Yoke", "", upperPin);
    const approach = pulse(t, 7.36, 10.25, 11.75, 13.58);
    const banking = pulse(t, 4.92, 6.47, 8.75, 9.95) - pulse(t, 11.97, 13.44, 13.9, 15.64);
    const trunk = lerp(.683, body.hover, lift.Lift) + .066 * lift.Tail * (1 - lift.Lift) - .096 * banking;
    const rotation = Zturn(trunk);
    const center = upperPin.clone().sub(saddle.clone().applyQuaternion(rotation));
    put("Body", "", center, rotation);

    const yaw = lerp(-.186 + .195 * sin(t * 1.481) * lift.Head * (1 - lift.Lift), body.yaw, approach);
    const nod = lerp(.027 + .192 * lift.Head - .133 * lift.Lift, body.dip, approach);
    put("Head", "Body", neck, Zturn(nod - trunk).multiply(Yturn(yaw)));
    const tailAngle = lerp(.745, .634, lift.Lift) - .24 * lift.Tail * (1 - lift.Lift) + .148 * banking;
    put("Tail", "Body", direction(body.tail), Zturn(tailAngle - trunk));
    for (let i = 0; i < 5; i++) {
      const amount = smoothstep(lift.Tail, i * .085, .66 + i * .085);
      put("TailFan" + i, "Tail", new Vector3(0, -.006 * i, 0), Yturn((i - 2) * (.053 + .138 * amount)));
    }
    return { t, lift, spin, stroke, trunk, travel: engagement.travel };
  }


  function oscillator({ t, lift, spin, stroke, trunk, travel: engagement }: ReturnType<typeof mechanism>) {
    const drive = new Vector3(-.012, -.084, 0);
    put("Clutch", "Body", saddle.clone().addScaledVector(Z, .085 + .021*engagement), Zturn(stroke));
    put("Heart", "Body", drive, Zturn(stroke));
    put("Pinion", "Body", new Vector3(-.185, -.084, 0), Zturn(spin));
    const beat = smoothstep(lift.Spread, .82, 1) * pulse(t, 4.74, 5.97, 13.27, 14.54);
    const toe = smoothstep(lift.Lift, .128, .551);
    const back = smoothstep(lift.Spread, .04, .85);
    // At hovering speed the tip sweeps 116 degrees in a slightly tilted plane.
    // A second harmonic adds the crossing of the tip path at mid-stroke.
    const phase = stroke - PI * .5;
    const arc = -1.016 * cos(phase);
    const sweep = lerp(lerp(-1.425, -.927, back), arc, beat);
    const elevation = lerp(lerp(-.313, .706, back),
      .088 - .235 * sin(arc) + .104 * sin(2 * phase), beat);
    const flip = Math.tanh(3.24 * sin(phase));
    const roll = lerp(lerp(.096, .147, back), -1.095 * flip, beat);

    for (const [side, sign] of sides) {
      const crank = new Vector3(.061, 0, sign * .179).applyAxisAngle(Z, stroke).add(drive);
      const travel = sqrt(.158 ** 2 - (crank.x - .017) ** 2);
      const slider = new Vector3(.017, crank.y + travel, sign * .179);
      put("Slider" + side, "Body", slider);
      rod("Piston" + side, "Body", crank, slider);
      const fulcrum = direction(body.rocker);
      fulcrum.z *= sign;
      const cant = atan2(fulcrum.y - slider.y - body.crosshead, fulcrum.x - slider.x);
      put("Rocker" + side, "Body", fulcrum, Zturn(cant));
      put("Foot" + side, "Body", new Vector3(-.239, -.203, sign * .104), Zturn(-trunk - .96 * toe));

      // Local +X follows the span. The chord starts along +Y and rolls about
      // that span, with the two shoulders driven in mirror symmetry.
      const attitude = Zturn(-trunk)
        .multiply(Yturn(-sign * (PI/2 - sweep)))
        .multiply(Zturn(elevation))
        .multiply(Xturn(sign * roll));
      const shoulder = direction(body.wing);
      shoulder.z *= sign;
      put("Wing" + side, "Body", shoulder, attitude);
      const wrist = direction(body.hinge);
      const flex = smoothstep(lift.Spread, .23, .97);
      put("Wrist" + side, "Wing" + side, wrist,
        Zturn(-.135 * (1 - flex) + .037 * beat * sin(phase - .33))
          .multiply(Xturn(sign * .122 * beat * cos(phase))));
      for (let i = 0; i < 3; i++) {
        const vane = smoothstep(lift.Spread, .12 + i * .159, .682 + i * .159);
        const rake = (1 - vane) * (.034 + .125 * i) + .019 * beat * i * sin(phase + .22 * i);
        put("Plume" + side + i, "Wrist" + side, zero, Zturn(rake));
      }
    }
  }

  function botany({ lift }: ReturnType<typeof mechanism>) {
    put("Flower", "", flowerBase, mount);
    for (const row of petals) {
      const [count, radius, y, , lever, length] = flower[row] as [number, number, number, number, number, number];
      const offset = row === "outer" ? .19 : row === "inner" ? .39 : 0;
      const phase = smoothstep(lift.Bloom, offset, offset + .61);
      const max = row === "inner" ? 1.035 : row === "outer" ? 1.319 : 1.63;
      const open = lerp(row === "calyx" ? .315 : .124, max, phase);
      const radial = lever * sin(open);
      // The little stay has a fixed length. Solve for the sliding collar.
      const travel = sqrt(length ** 2 - radial ** 2) - lever * cos(open);
      put(row + "Collar", "Flower", new Vector3(0, y - travel, 0));
      for (let j = 0; j < count; j++) {
        const name = row + j;
        const azimuth = turn * (j + (row === "outer" ? .5 : 0)) / count;
        const radialFrame = Yturn(azimuth);
        const root = new Vector3(radius, y, 0).applyQuaternion(radialFrame);
        const joint = new Vector3(radius + radial, y + lever * cos(open), 0).applyQuaternion(radialFrame);
        const anchor = new Vector3(radius, y - travel, 0).applyQuaternion(radialFrame);
        put(name, "Flower", root, radialFrame.multiply(Zturn(-open)));
        rod(name + "Stay", "Flower", anchor, joint);
      }
    }
  }

  function sample(seconds: number, wind: number, pitches: readonly number[], pattern: readonly number[]) {
    const phase = mechanism(seconds, wind, pitches, pattern);
    oscillator(phase);
    botany(phase);
    return nodes;
  }
  return { sample, nodes };
}

import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { melody, notesAt, pitches, Transport } from "../../src/motion.ts";
import { springPoint } from "../../src/pieces/tourbillon/movement.ts";
import {
  armLength, axleY, camZ, clutch, controls, createMovement, cylinderZ,
  flowerAxis, flowerBase, freeLift, gearAngles, leadTime, lowerPin, noteSpacing,
  petals, pinAngle, pollen, reedEdge, reedLength, reedLift, reedX, tracks, turn,
} from "../../src/pieces/hummingbird/kinematics.ts";
import layout from "../../src/pieces/hummingbird/layout.json" with { type: "json" };

const { arm, body, drum, flower, motor, period } = layout;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const vec = a => new Vector3().fromArray(a);
const pose = (time, wind = 0, pattern = melody) => createMovement().sample(time, wind, pitches, pattern);
const apply = (joint, p) => p.clone().multiply(joint.scale).applyQuaternion(joint.quaternion).add(joint.position);
function near(a, b, epsilon = 2e-8) {
  assert.ok(Math.abs(a-b) < epsilon, `Expected ${b}, got ${a}`);
}
const same = (a, b) => near(a.distanceTo(b), 0);

test("Life · The six gear pairs close on their pitch circles and on the music clock", () => {
  for (const time of [-31.15, -16, -.001, 0, .12, 4, 7.625, 15.9, 16, 113]) {
    const rotation = gearAngles(time);
    for (const [a, b, n, m] of layout.pairs) {
      const [y, z] = layout.axes[a], [v, w] = layout.axes[b];
      const module = 2 * Math.hypot(v-y, w-z) / (n+m);
      const radius = module*n/2;
      const pinion = module*m/2;
      near(rotation[a]*radius + rotation[b]*pinion, 0);
    }
    near(rotation.Barrel, -2 * turn * time / period);
    near(rotation.Camshaft, turn * time / period);
    near(rotation.Cylinder, -turn * time / period);
    near(rotation.Takeoff, 2 * turn * time);
    near(rotation.Regulator, -6 * turn * time);
  }
  const clock = new Transport("hummingbird");
  clock.start();
  clock.advance(48);
  near(clock.time, period);
  near(clock.reserve, 0);
  near(clock.wind(7), 6);
  near(clock.reserve, 1);
  clock.start();
  clock.advance(64);
  near(clock.time, 4*period);
  near(clock.reserve, 0);
  assert.equal(clock.playing, false);
});

test("Life · The barrel unwinds around a fixed arbor and the strip clears each turn", () => {
  for (let i = 0; i <= 96; i++) {
    const remaining = 1 - i/96;
    const time = (1-remaining)*48;
    const turns = motor.turns + 6*remaining;
    const inner = springPoint(motor, turns, 0);
    const outer = springPoint(motor, turns, 1);
    near(inner.radius, motor.inner);
    near(outer.radius, motor.outer);
    near(inner.angle - gearAngles(time).Barrel, motor.angle + (motor.turns+6)*turn);
    near(outer.angle, motor.angle);
    for (let j = 0; j < 48; j++) {
      const s = j/48 * (1-1/turns);
      const delta = springPoint(motor, turns, s + 1/turns).radius - springPoint(motor, turns, s).radius;
      assert.ok(delta > motor.gauge);
    }
  }
  const wind = .25/36;
  const rig = pose(0, wind);
  same(X.clone().applyQuaternion(rig.get("Key").quaternion), X);
  near(rig.get("Key").quaternion.x, Math.sin(-wind*turn/2));
  assert.ok(rig.get("Click").quaternion.x > 0);
  near(pose(0, 1/36).get("Click").quaternion.x, 0);
});

test("Life · Every score bit lifts the same reed that the audio tick releases", () => {
  near(drum.steps, melody.length);
  near(noteSpacing, .25);
  const pattern = Array.from({ length: drum.steps }, (_, j) => (103*j+27) & 255);
  pattern[0] = 255;
  pattern[1] = 255;
  pattern[2] = 0;
  pattern[63] = 255;
  const sequence = createMovement();
  for (let col = 0; col < drum.steps; col++) {
    const strike = col * noteSpacing;
    const mask = notesAt(pattern, col);
    for (const fraction of [1, .8, .35, .003, 0]) {
      const t = strike - fraction * leadTime;
      const joints = sequence.sample(t, 0, pitches, pattern);
      const cylinder = joints.get("Cylinder");
      for (const [i, pitch] of pitches.entries()) {
        const reed = joints.get("Reed"+i);
        const blade = reedLength(pitch);
        const root = reed.position;
        const tip = apply(reed, new Vector3(0, 0, -blade));
        near(tip.z, reedEdge);
        near(root.distanceTo(tip), blade);
        near(tip.x, reedX(i));
        if (!(mask & (1<<i))) {
          if (fraction === 0) assert.ok(tip.y - root.y < .04 * freeLift);
          continue;
        }
        const a = pinAngle(col);
        const pin = apply(cylinder, new Vector3(reedX(i), drum.tip*Math.sin(a), drum.tip*Math.cos(a)));
        const point = tip.clone().lerp(root, (pin.z-reedEdge)/(root.z-reedEdge));
        same(pin, point);
        if (fraction === 0) {
          near(pin.z, reedEdge);
          near(tip.y-root.y, freeLift);
          near(reedLift(t-period, pitch, i, pattern), freeLift);
        }
      }
    }
  }
  pattern.fill(0);
  for (const [i, pitch] of pitches.entries()) {
    near(reedLift(.25, pitch, i, pattern), 0);
    pattern[1] = 1<<i;
    near(reedLift(.25, pitch, i, pattern), freeLift);
    pattern[1] = 0;
  }
  near(cylinderZ + drum.tip*Math.cos(drum.release), reedEdge);
});

test("Life · Five cam followers and both equal arms close throughout lift and return", () => {
  const movement = createMovement();
  for (let i = 0; i <= 512; i++) {
    const t = period*i/512;
    const joints = movement.sample(t, 0, pitches, melody);
    const values = controls(t);
    for (const [name, [x, base, travel]] of Object.entries(tracks)) {
      same(joints.get(name+"Follower").position,
        new Vector3(x, axleY + base + travel*values[name], camZ));
    }
    const slide = joints.get("LiftFollower").position.y - axleY - tracks.Lift[1];
    const wheel = joints.get("Sector").quaternion;
    near(-2*Math.atan2(wheel.z, wheel.w)*arm.radius, slide);
    const out = X.clone().multiplyScalar(armLength);
    const saddle = joints.get("Yoke").position;
    same(apply(joints.get("Arm"), out), saddle);
    same(apply(joints.get("ReturnArm"), out), saddle.clone().addScaledVector(X, arm.twin));
    same(apply(joints.get("Body"), vec(body.pin)), saddle);
    same(joints.get("Arm").position, lowerPin);
  }
  near(controls(1).Tail, 0);
  assert.ok(controls(1).Head > 0);
  near(controls(2.5).Spread, 0);
  near(controls(5).Lift, 0);
  near(controls(9.5).Bloom, 1);
});

test("Life · A slipping clutch couples the two cranks and the moving pins stay in their slots", () => {
  near(clutch(2.25).elapsed, 0);
  near(clutch(15.75).elapsed*2, 26);
  for (const t of [2.75, 5.03, 11.43, 15.25]) near(clutch(t).elapsed, t-2.5);
  const movement = createMovement();
  for (let i = 0; i < 1024; i++) {
    const joints = movement.sample(i/64, 0, pitches, melody);
    for (const [side, sign] of [["Right", 1], ["Left", -1]]) {
      const rod = joints.get("Piston"+side);
      const pin = joints.get("Slider"+side);
      const rocker = joints.get("Rocker"+side);
      near(rod.scale.y, .158);
      same(apply(rod, Y), pin.position);
      same(apply(joints.get("Heart"), new Vector3(.061, 0, .179*sign)), rod.position);
      const pivot = pin.position.clone().addScaledVector(Y, body.crosshead).addScaledVector(Z, .015*sign);
      const local = pivot.sub(rocker.position).applyQuaternion(rocker.quaternion.clone().invert());
      near(local.y, 0);
      near(local.z, 0);
      assert.ok(local.x >= -.159 && local.x <= -.112);
    }
  }
});

test("Life · Hovering wings mirror the tilted sweep and the bill holds the central pearl", () => {
  const headings = [];
  const heights = [];
  const pitchesAtMidstroke = [];
  for (let i = 0; i <= 192; i++) {
    const joints = pose(10.25 + i/128);
    const trunk = joints.get("Body");
    const neck = joints.get("Head");
    same(apply(trunk, apply(neck, vec(body.tip))), pollen);
    same(apply(joints.get("Flower"), new Vector3(0, flower.reach+flower.pearl, 0)), pollen);
    same(flowerBase.clone().addScaledVector(flowerAxis, flower.reach+flower.pearl), pollen);
    const basis = (side, axis) => axis.clone().applyQuaternion(joints.get("Wing"+side).quaternion)
      .applyQuaternion(trunk.quaternion);
    const right = basis("Right", X);
    const left = basis("Left", X);
    near(right.x, left.x);
    near(right.y, left.y);
    near(right.z, -left.z);
    headings.push(Math.atan2(right.x, right.z));
    heights.push(Math.asin(right.y));
    if (i%32 === 0) pitchesAtMidstroke.push(basis("Right", Y).x);
  }
  const width = Math.max(...headings) - Math.min(...headings);
  near(width * 360 / turn, 116.4, .04);
  near(heights[48] - heights[16], 2 * .235 * Math.sin(1.016));
  for (let i = 1; i < pitchesAtMidstroke.length; i++)
    assert.ok(pitchesAtMidstroke[i]*pitchesAtMidstroke[i-1] < 0);
});

test("Life · Each of fifteen flower stays spans two moving joints at constant length", () => {
  for (let i = 0; i <= 128; i++) {
    const joints = pose(i/8);
    for (const key of petals) {
      const [count, radius, , , lever, length] = flower[key];
      const collar = joints.get(key+"Collar").position;
      for (let k = 0; k < count; k++) {
        const name = key+k;
        const link = joints.get(name+"Stay");
        near(link.scale.y, length);
        near(link.position.distanceTo(collar), radius);
        near(link.position.y, collar.y);
        same(apply(link, Y), apply(joints.get(name), Y.clone().multiplyScalar(lever)));
      }
    }
  }
});

test("Life · Reversing and jumping across full performances preserves every pivot", () => {
  const movement = createMovement();
  for (const t of [0, .246, 2.593, 7.53, 8.73, 11.36, 15.91, -.002]) {
    const first = pose(t);
    for (const delta of [0, 32, -16, 160]) {
      const repeated = movement.sample(t+delta, 0, pitches, melody);
      for (const [name, joint] of first) {
        const other = repeated.get(name);
        same(joint.position, other.position);
        same(joint.scale, other.scale);
        near(Math.abs(joint.quaternion.dot(other.quaternion)), 1);
      }
    }
  }
});

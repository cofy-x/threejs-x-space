// Sample the same analytic rig as the gallery, including the current score.
import { writeFileSync } from "node:fs";
import { pitches, melody } from "../../src/motion.ts";
import {
  createMovement, flowerBase, flowerAxis, pollen, lowerPin, tracks,
  armLength, controls, reedLength, reedX, reedEdge, pinAngle, turn,
} from "../../src/pieces/hummingbird/kinematics.ts";
import spec from "../../src/pieces/hummingbird/layout.json" with { type: "json" };

const destination = process.argv[2];
if (!destination) throw Error("Supply a temporary timeline path");
const fps = 48;
const count = spec.period * fps;
const sequence = createMovement();
const joints = {};
const rounded = n => Math.round(n * 1e7) / 1e7;
const numberOfSamples = process.argv.includes("--static") ? 0 : count;

for (let frame = 0; frame <= numberOfSamples; frame++) {
  const sample = sequence.sample(frame / fps, 0, pitches, melody);
  for (const { name, parent, position, quaternion, scale } of sample.values()) {
    const channels = joints[name] ??= { parent, curves: Array.from({ length: 8 }, () => []) };
    const { x, y, z, w } = quaternion;
    const values = [...position.toArray(), w, x, y, z, scale.y];
    for (let c = 0; c < 8; c++) channels.curves[c].push(rounded(values[c]));
  }
}

for (const { curves } of Object.values(joints)) {
  for (const curve of curves) {
    if (curve.every(v => v === curve[0])) curve.length = 1;
  }
}

const cams = {};
for (const [name, [x, start, travel]] of Object.entries(tracks)) {
  const pitchCurve = Array.from({length: 288}, (_, j) => {
    const r = start + travel * controls(j / 288 * spec.period)[name];
    return [r * Math.cos(turn*j/288), -r * Math.sin(turn*j/288)].map(rounded);
  });
  cams[name] = { x, start, travel, pitchCurve };
}

const comb = pitches.map((pitch, i) => ({ x: reedX(i), length: reedLength(pitch), edge: reedEdge }));
const pins = melody.flatMap((mask, i) => comb.flatMap(({ x }, bit) =>
  (mask & (1 << bit)) ? [{ x, angle: pinAngle(i) }] : []));
const design = {
  spec, fps, frames: count + 1, joints, cams, comb, pins,
  flowerBase: flowerBase.toArray(), flowerAxis: flowerAxis.toArray(), pollen: pollen.toArray(),
  lowerPin: lowerPin.toArray(), armLength,
};
writeFileSync(destination, JSON.stringify(design));

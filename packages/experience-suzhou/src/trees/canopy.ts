import { Color, Vector3 } from "three";
import { bank, center, type Side } from "../layout";
import { stream } from "./atlas";
import { radial, up, type Growth } from "./growth";

const wood = new Color(0xffeed9);

function roots(bed: Growth, base: Vector3, sign: Side, scale: number, pick: ReturnType<typeof stream>) {
  bed.contact(base, 1.37 * scale, up, 1.57 * scale, 0.93);
  for (let i = 0; i < 9; i++) {
    const azimuth = i * 2.399;
    const length = pick(0.82, 1.25) * scale;
    const spread = radial(azimuth);
    const joint = base.clone().addScaledVector(spread, 0.42 * length);
    joint.y += pick(0.03, 0.104);
    const end = base.clone().addScaledVector(spread, length);
    end.y -= 0.093;
    if ((end.x - bank(sign, end.z)) * sign < 0) {
      // Continue a root over the protruding coping to the damp mortar.
      end.x = bank(sign, end.z) - sign * 0.089;
      end.y = 1.021;
      const stem = end.clone().add(new Vector3(sign * 0.19, -pick(0.25, 0.68), pick(-0.47, 0.47)));
      stem.x = bank(sign, stem.z) + sign * 0.09;
      const middle = end
        .clone()
        .lerp(stem, 0.54)
        .add(new Vector3(-sign * 0.088, 0, pick(-0.19, 0.19)));
      const elbow = end.clone().lerp(middle, 0.41);
      elbow.x -= sign * 0.048;
      elbow.z += Math.sin(i * 2.4) * 0.098;
      bed.limb([end, elbow, middle, stem], 0.044 * scale, 0.013, wood, 8);
      bed.limb([middle, stem.clone().add(new Vector3(0, 0.077, pick(-0.33, 0.33)))], 0.034, 0.008, wood, 4);
    }
    const pivot = base.clone().addScaledVector(up, pick(0.35, 0.98));
    bed.limb([pivot, joint, end], pick(0.085, 0.162) * scale, 0.02, wood, 8);
    bed.contact(joint.clone().setY(1), 0.37);
  }
}

export function tree(bed: Growth, base: Vector3, sign: Side, scale: number, willow: boolean, alley = false) {
  const pick = stream(Math.round(base.z * 971 + base.x * 732));
  const far = Math.abs(base.z) > 40;
  const turn = alley ? -Math.PI * 0.5 : (sign === 1 ? Math.PI : 0) + pick(-0.51, 0.51);
  const lean = radial(turn);
  const reach = pick(0.62, 1.34);
  const trunk = [base.clone().addScaledVector(up, -0.1)];
  const point = (dir: Vector3, r: number, h: number) =>
    base
      .clone()
      .addScaledVector(dir, r * scale)
      .addScaledVector(up, h * scale);
  const shoulder = point(lean, 0.15, 0.93);
  const crook = point(lean, reach * 0.6, 2.22);
  const crown = point(lean, reach, 3.96);
  const tip = point(lean, reach + 0.37, 6.46);
  shoulder.z += pick(-0.18, 0.18);
  crook.x += pick(-0.18, 0.18);
  crown.z += pick(-0.32, 0.32);
  trunk.push(shoulder, crook, crown, tip);
  if (!far && !alley) roots(bed, base, sign, scale, pick);
  bed.limb(trunk, scale * 0.385, 0.089, wood, far ? 8 : 13);
  const preTint = willow ? new Color(0xb8d078) : new Color(0x89b068);
  const sprays = far ? 4 : willow ? 7 : 10;
  const clusters = far ? 3 : 6;
  const arms = far ? 7 : 11;

  function crownSpray(p: Vector3, size: number) {
    for (let i = 0; i < sprays; i++) {
      const a = i * 2.4 + pick(-0.36, 0.36);
      const dir = radial(a, pick(-0.82, 1.15)).normalize();
      const length = pick(0.68, 1.28) * size;
      const side = radial(a + Math.PI * 0.5)
        .multiplyScalar(length * 0.53)
        .applyAxisAngle(dir, pick(-1.37, 1.37));
      const shade = pick(0.65, 1.21) + dir.y * 0.32;
      const tint = preTint.clone().multiplyScalar(shade);
      bed.leaf(p, p.clone().addScaledVector(dir, length), side, 0.16 * length, tint, 0, pick(0.024, 0.063));
    }
  }
  function whips(p: Vector3, size: number) {
    const channel = Math.abs(p.x - center(p.z));
    const overWater = (p.x - bank(sign, p.z)) * sign < -0.35;
    const nearLanding = p.z > -17.8 && p.z < -9;
    const nearLane = p.z > 26 && p.z < 32;
    const floor =
      nearLane || nearLanding
        ? pick(3.18, 4.83)
        : overWater && channel > 2.87
          ? pick(1.87, 3.16)
          : pick(3.92, 4.64);
    if (channel < 1.8 && base.z < 9) return;
    if (p.y < floor + 0.61) return;
    // Three fine branchlets on each twisted blade. Their descent is
    // limited over both the towpath and the center of the fairway.
    for (let i = 0; i < (far ? 2 : 5); i++) {
      const a = i * 2.399 + pick(-0.38, 0.38);
      const away = radial(a);
      const r = pick(0.133, 0.713) * size;
      const h = Math.min((p.y - floor) * pick(0.62, 1), pick(1.03, 3.69) * scale);
      const tint = preTint.clone().multiplyScalar(pick(0.67, 1.42));
      const side = radial(a + 1.57).multiplyScalar(pick(0.118, 0.253) * size);
      const first = p
        .clone()
        .addScaledVector(away, r * 0.56)
        .addScaledVector(up, pick(0.03, 0.274));
      const end = p.clone().addScaledVector(away, r).addScaledVector(up, -h);
      const linking = p.clone().lerp(first, 0.44).addScaledVector(up, 0.13);
      bed.limb([p, linking, first], 0.011, 0.004, wood, 3);
      const middle = first.clone().lerp(end, 0.48).addScaledVector(away, pick(0.05, 0.29));
      middle.z += pick(-0.081, 0.12);
      end.x += pick(-0.08, 0.09);
      bed.leaf(first, middle, side, 0.085, tint, 1, 0.036);
      bed.leaf(middle, end, side.multiplyScalar(0.77), 0.115, tint, 1, 0.082, 0.036);
    }
  }

  for (let i = 0; i < arms; i++) {
    const low = i < 3;
    const root = alley || !low ? (i % 2 ? crown : tip) : crook;
    const az = low ? turn + (i - 1) * 1.17 : turn + i * 2.399;
    const radius = pick(1.97, 3.67) * scale;
    const rise = pick(low ? 2.27 : 0.41, low ? 3.87 : 2.96) * scale;
    const limbEnd = root.clone().addScaledVector(radial(az), radius).addScaledVector(up, rise);
    const first = root
      .clone()
      .lerp(limbEnd, 0.27)
      .add(new Vector3(0.23, 0.62, -0.11));
    const split = root
      .clone()
      .lerp(limbEnd, 0.54)
      .add(new Vector3(0, 0.52, 0.15));
    const third = root
      .clone()
      .lerp(limbEnd, 0.78)
      .add(new Vector3(-0.08, 0.33, 0.13));
    bed.limb([root, first, split, third, limbEnd], pick(0.094, 0.173) * scale, 0.021, wood, far ? 4 : 7);
    for (let j = 0; j < clusters; j++) {
      const p = j < 2 ? split : j < 4 ? third : limbEnd;
      const bearing = az + pick(0.46, 1.38) * (j % 2 ? 1 : -1);
      const dir = radial(bearing, pick(-0.39, 0.96));
      const size = pick(0.83, 1.41) * scale;
      const fork = p.clone().addScaledVector(dir, 0.46 * size);
      fork.y += 0.17;
      const end = p.clone().addScaledVector(dir, size);
      if (!alley) {
        const nearEdge = Math.abs(end.x - center(end.z));
        if (nearEdge < 2.74) end.y += 2.4 * (1 - nearEdge / 2.74);
        const overHouse = sign * (end.x - bank(sign, end.z));
        if (sign * base.z < 0 && overHouse > 0) end.x -= sign * overHouse;
      }
      bed.limb([p, fork, end], 0.031, 0.008, wood, 4);
      crownSpray(end, size);
      if (willow && (j > 2 || i < 3)) whips(end, size);
    }
  }
}

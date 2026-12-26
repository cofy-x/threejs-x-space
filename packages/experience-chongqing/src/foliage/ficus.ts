import { Color, Vector3 } from "three";
import { floorAt } from "../route";
import { type Growth, radial, tau, up } from "./growth";
import { stream } from "./surfaces";

const wood = new Color(0xa8a192);
const vine = new Color(0x998261);

function boughs(bed: Growth, base: Vector3, scale: number, seed: number, terrace: boolean) {
  const pick = stream(seed);
  const radius = 0.46 * scale;
  const trunk = [
    base.clone().addScaledVector(up, -0.12),
    base.clone().add(new Vector3(-0.09, 0.65, 0.08).multiplyScalar(scale)),
    base.clone().add(new Vector3(0.14, 1.43, 0.26).multiplyScalar(scale)),
    base.clone().add(new Vector3(0.26, 2.21, 0.16).multiplyScalar(scale)),
    base.clone().add(new Vector3(0.22, 3.06, 0.25).multiplyScalar(scale)),
    base.clone().add(new Vector3(-0.3, 4.07, 0.41).multiplyScalar(scale)),
    base.clone().add(new Vector3(-0.5, 5.71, 0.92).multiplyScalar(scale)),
  ];
  bed.limb(trunk, radius, 0.08, wood, 15);
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8;
    const path = trunk
      .slice(0, 5)
      .map((p, i) => p.clone().addScaledVector(radial(a + 0.36 * Math.sin(i + j)), radius * (0.98 - 0.15 * i)));
    bed.limb(path, radius * pick(0.23, 0.58), 0.029, wood, 8);
  }

  function spray(center: Vector3, size: number, shade: number) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + pick(-0.33, 0.33);
      const r = size * pick(0.81, 1.56);
      const tilt = pick(-0.61, 1.22);
      const dir = radial(a, tilt).normalize();
      const side = radial(a + Math.PI * 0.5).applyAxisAngle(dir, pick(-1.31, 1.31));
      const tint = new Color(0x74b147).lerp(new Color(0xc7d65d), pick(0, 0.63));
      tint.multiplyScalar(shade * (0.7 + (tilt + 0.5) * 0.49));
      bed.leaf(
        center,
        center.clone().addScaledVector(dir, r),
        side.multiplyScalar(r * 0.51),
        r * 0.14,
        tint,
        pick() > 0.49 ? 0 : 1,
        pick(0.015, 0.052),
      );
    }
  }

  const count = terrace ? 10 : 7;
  for (let i = 0; i < count; i++) {
    const a = i === 0 ? (terrace ? -0.85 : 1.21) : i * 2.4 + pick(-0.37, 0.35);
    const start = trunk[i === 0 ? 3 : 2 + (i % 4)] ?? base;
    const run = i === 0 ? (terrace ? 6.03 : 4.24) : scale * pick(2.12, 4.3);
    const lift = i === 0 ? (terrace ? 1.41 : base.z > 40 ? -1.96 : 0.25) : scale * pick(1.73, 3.68);
    const middle = start
      .clone()
      .addScaledVector(radial(a - 0.24), run * 0.53)
      .addScaledVector(up, lift * 0.82);
    const tip = start.clone().addScaledVector(radial(a), run).addScaledVector(up, lift);
    const limb = [
      start,
      start
        .clone()
        .lerp(middle, 0.43)
        .add(new Vector3(0.1, 0.23, 0.07)),
      middle,
      middle
        .clone()
        .lerp(tip, 0.62)
        .add(new Vector3(0.16, -0.1, 0.06)),
      tip,
    ];
    bed.limb(limb, pick(0.123, 0.224) * scale, 0.027, wood, 8);
    for (let j = 0; j < 5; j++) {
      const pivot = limb[2 + (j % 3)] ?? tip;
      const az = a + pick(0.43, 1.53) * (j % 2 ? -1 : 1);
      const elbow = pivot.clone().addScaledVector(radial(az, pick(-0.15, 0.85)), scale * 0.58);
      const end = elbow.clone().addScaledVector(radial(az + 0.53, pick(-0.23, 1.05)), scale * 0.8);
      bed.limb([pivot, elbow, end], 0.039, 0.009, wood, 4);
      spray(end, pick(0.74, 1.21), pick(0.7, 1.55));
      if (j % 2 === 0) spray(elbow, 0.81, 0.72);
    }

    // Pendent roots form sparse curtains along the thicker horizontal limbs.
    if (i % 2 === 0) {
      const length = Math.min(pick(0.61, 2.16), middle.y - floorAt(middle.x, middle.z) - 2.26);
      if (length < 0.36) continue;
      for (let j = 0; j < 13; j++) {
        const node = middle.clone().lerp(limb[3] ?? tip, pick(0, 0.35));
        const h = length * pick(0.42, 1);
        const path = [node];
        for (let k = 1; k <= 4; k++) {
          path.push(node.clone().add(new Vector3(pick(-0.034, 0.034), (-h * k) / 4, pick(-0.04, 0.04))));
        }
        bed.limb(path, pick(0.004, 0.013), 0.001, vine, 3);
      }
    }
  }
  spray(trunk[6] ?? base, 1.09, 0.97);
}

export function courtyardTree(bed: Growth, base: Vector3, scale: number, seed: number) {
  const pick = stream(seed);
  boughs(bed, base, scale, seed, base.z < 0);
  bed.contact(base, 2.18 * scale, up, scale * 1.82, 0.89);
  for (let j = 0; j < 21; j++) {
    const a = j * 2.4;
    const width = pick(0.076, 0.225) * scale;
    const h = pick(0.37, 1.53) * scale;
    const root = (theta: number, r: number, y: number) =>
      base
        .clone()
        .addScaledVector(radial(theta), scale * r)
        .addScaledVector(up, y);
    const curve = pick(-0.28, 0.28);
    const shoulder = root(a + curve, 0.5, h * 0.33);
    const joint = root(a - curve * 0.24, 0.71, width * 0.35);
    const toe = root(a + curve * 0.19, pick(0.92, 1.09), width * 0.16);
    bed.limb(
      [root(a, 0.035, h), shoulder, joint, toe, root(a - curve * 0.21, pick(1.18, 1.57), -0.068)],
      width,
      0.026,
      wood,
      8,
    );
    bed.contact(joint.clone().setY(base.y), width * 2.3);
    if (j % 2) bed.limb([joint, toe, root(a + curve, pick(1.12, 1.65), -0.04)], 0.05, 0.01, vine);
  }
}

// The trunk rests just behind the coping. Main roots fan down the exposed
// stonework and smaller roots spread sideways along nearby mortar lines.
export function wallTree(bed: Growth, edge: Vector3, seed: number, scale: number) {
  const pick = stream(seed);
  boughs(bed, edge.clone().add(new Vector3(-0.38, 0, 0)), scale, seed, false);
  const normal = new Vector3(1, 0, 0);
  for (let i = 0; i < 14; i++) {
    const spread = pick(-1.95, 1.95);
    const width = pick(0.052, 0.215) * scale;
    const atGround = edge.y - floorAt(edge.x, edge.z + spread);
    const h = i % 5 === 0 ? atGround + 0.11 : atGround * pick(0.27, 0.93);
    const frequency = pick(5, 11);
    const chain = [
      edge.clone().add(new Vector3(-0.42, pick(0.21, 0.83), spread * 0.06)),
      edge.clone().add(new Vector3(-0.24, 0.094, spread * 0.18)),
      edge.clone().add(new Vector3(0.052, 0.022, spread * 0.23)),
    ];
    for (let j = 1; j <= 9; j++) {
      const t = j / 9;
      const offset = j === 9 ? -0.08 : width * 0.18 + pick(-0.011, 0.072);
      const sway = Math.sin(t * frequency + i) * 0.14 + Math.sin(t * 14 + i * 3) * 0.057;
      const p = edge.clone().add(new Vector3(offset, -h * t, spread * (0.23 + 0.77 * t) + sway));
      chain.push(p);
      if (j === 2 || j === 5) {
        const end = p.clone().add(new Vector3(0, -0.38, pick(-0.46, 0.46)));
        const side = end.clone().add(new Vector3(0, pick(-0.51, -0.18), pick(-0.16, 0.16)));
        const arch = p
          .clone()
          .lerp(end, 0.47)
          .add(new Vector3(0.034, 0.064, 0.014));
        bed.limb(
          [p, arch, end, side, side.clone().add(new Vector3(-0.25, -0.18, 0.12))],
          width * 0.42,
          0.009,
          vine,
          5,
        );
      }
      if (j % 2 && i % 2) bed.contact(p.clone().setX(edge.x), 0.49, normal, 0.55, 0.54);
    }
    bed.limb(chain, width, 0.019, wood, 8);
    if (i % 2 === 0) {
      const strand = chain
        .slice(1, 10)
        .map((p, j) =>
          p.clone().add(new Vector3(Math.sin(1.37 * j) * width * 0.64, 0, Math.cos(1.37 * j) * width * 1.04)),
        );
      const last = strand[strand.length - 1];
      if (last) strand.push(last.clone().add(new Vector3(-0.22, -0.21, 0.05)));
      bed.limb(strand, 0.031, 0.004, vine, 4);
    }
  }
}

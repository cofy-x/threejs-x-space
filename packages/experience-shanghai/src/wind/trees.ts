import { CatmullRomCurve3, Color, Vector3 } from "three";
import type { World } from "../world";
import { Bed } from "./geometry";
import { random, surface, type Air } from "./material";
import { bark, leaves } from "./atlas";

const up = new Vector3(0, 1, 0);
const radial = (a: number, y = 0) => new Vector3(Math.cos(a), y, Math.sin(a));
const tau = Math.PI * 2;

class Planting {
  readonly bark = new Bed();
  readonly leaves = new Bed();

  // Transport a cross section along the branch. Gently ridged buttresses
  // continue through bends, and narrow creases stay darker than outer faces.
  limb(chain: Vector3[], start: number, end: number, color: Color, sides = 6) {
    const path =
      sides < 8 ? chain : new CatmullRomCurve3(chain).getPoints((chain.length - 1) * (sides > 10 ? 4 : 2));
    let last = 0,
      distance = 0;
    const tangent = new Vector3(0.68, 0.05, 1).normalize();
    for (const [j, center] of path.entries()) {
      const prev = path[j - 1] ?? center;
      const axis = (path[j + 1] ?? center).clone().sub(prev).normalize();
      const cross = axis.clone().cross(tangent).normalize();
      tangent.crossVectors(cross, axis);
      const t = j / (path.length - 1);
      const width = (start * (1 - t) + end * t) * (1 + 0.114 * Math.sin(t * 19 + center.z * 14));
      distance += center.distanceTo(prev);
      let index = 0;
      for (let i = 0; i <= sides; i++) {
        const a = (tau * i) / sides;
        const ridge = Math.sin(5 * a + t * 1.7) + 0.5 * Math.sin(3 * a - t * 4.1);
        const r = width * (1 + 0.112 * ridge + 0.046 * Math.sin(18 * t));
        const p = center
          .clone()
          .addScaledVector(tangent, r * Math.cos(a))
          .addScaledVector(cross, r * Math.sin(a));
        const shade = Math.min(1.17, 0.81 + 0.34 * ridge + 0.08 * Math.sin(a * 11 + t * 6));
        const repeats = Math.max(1, Math.round(start * 6));
        index = this.bark.vertex(
          p,
          color,
          shade,
          (repeats * i) / sides,
          distance * 0.92,
          center.y > 2.8 ? Math.max(0, 0.06 - width) * 0.93 : 0,
        );
        if (i && j) this.bark.quad(last + i - 1, last + i, index, index - 1);
      }
      last = index - sides;
    }
  }

  blade(origin: Vector3, axis: Vector3, side: Vector3, tint: Color, garden = false, flex = 0.052) {
    const twist = side
      .clone()
      .cross(axis)
      .normalize()
      .multiplyScalar(0.16 * side.length());
    const base = garden ? 0.506 : 0.006;
    for (let i = 0; i < 3; i++) {
      const t = i * 0.5;
      const center = origin
        .clone()
        .addScaledVector(axis, t)
        .addScaledVector(twist, i === 1 ? 1.26 : 0);
      const a = center.clone().addScaledVector(side, -1).addScaledVector(twist, t);
      const b = center.clone().add(side).addScaledVector(twist, -t);
      const index = this.leaves.vertex(
        a,
        tint,
        0.76 + t * 0.32,
        base,
        0.016 + 0.97 * t,
        flex,
        flex * t * 0.37,
      );
      this.leaves.vertex(b, tint, 0.89 + t * 0.19, base + 0.488, 0.016 + 0.97 * t, flex, flex * t * 0.43);
      if (i) this.leaves.quad(index - 2, index - 1, index + 1, index);
    }
  }
}

function tree(w: World, bed: Planting, x: number, s: number, scale: number) {
  const rng = random(s * 1009);
  const base = new Vector3(x, 0, -s);
  const barkTint = new Color(0xeee2cc);
  const tall = s === 57;
  const sign = x < 0 ? 1 : -1;
  w.block(x, -s, 0.49 * scale);
  const point = (r: number, h: number, z: number) =>
    base.clone().add(new Vector3(r * sign, h, z).multiplyScalar(scale));
  const heel = point(0.03, 0.61, 0.032);
  const shoulder = point(0.28, 2.45, 0.095);
  const fork = point(0.26, 3.15, -0.32);
  const stem = point(0.93, 5.27, -0.05);
  const top = point(1.24, s === 72 ? 6.42 : 7.81, 0.31);
  bed.limb([point(0, -0.11, 0), heel, shoulder, fork, stem, top], 0.428 * scale, 0.078, barkTint, 17);
  for (let i = 0; i < 11; i++) {
    const d = radial(i * 2.399);
    const reach = rng(0.77, 1.38) * scale;
    const knee = base
      .clone()
      .addScaledVector(d, reach * 0.42)
      .setY(rng(0.04, 0.12));
    const ankle = base
      .clone()
      .addScaledVector(d, reach * 0.82)
      .setY(rng(-0.03, 0.035));
    const toe = base.clone().addScaledVector(d, reach).setY(-0.072);
    bed.limb([heel, knee, ankle, toe], rng(0.121, 0.178) * scale, 0.016, barkTint, 8);
  }

  function spray(a: Vector3, b: Vector3, az: number) {
    const count = tall ? 15 : 12;
    const twist = rng(-2.1, 2.1);
    for (let k = 0; k < count; k++) {
      const r = az + twist + k * 2.4;
      const pitch = rng(-0.81, 0.75);
      const d = radial(r, pitch).normalize();
      const p = a.clone().lerp(b, (k + 0.31) / count);
      const size = rng(0.14, 0.32);
      const span = radial(r + 1.571)
        .applyAxisAngle(d, rng(-0.91, 0.91))
        .multiplyScalar(size * 0.48);
      const green = rng();
      const pigment = green < 0.025 ? 0xe3bd4b : green < 0.21 ? 0xbcd24f : green < 0.64 ? 0x84ad42 : 0x62943e;
      const shade = rng(0.56, 1.17) * (1 + 0.18 * pitch);
      const tint = new Color(pigment).multiplyScalar(shade);
      bed.blade(p, d.multiplyScalar(size), span, tint);
    }
  }

  // The tree at 72 m has been pollarded below the upper windows.
  function prune(p: Vector3) {
    if (s === 72) p.y = Math.min(p.y, 0.36 * (-p.z - 54) - 0.46);
    return p;
  }
  if (tall) {
    // One low, spreading branch catches the sun over the linen.
    const end = new Vector3(1.78, 4.59, -59.13);
    const elbow = new Vector3(-0.54, 4.28, -58.5);
    bed.limb([fork, elbow, end], 0.086, 0.017, barkTint, 8);
    for (let i = 0; i < 10; i++) {
      const p = elbow.clone().lerp(end, 0.52 + 0.047 * i);
      const t = p.clone().addScaledVector(radial(i * 2.4, -0.74), 0.74);
      bed.limb([p, t], 0.012, 0.003, barkTint, 4);
      spray(p, t, 2.4 * i);
    }
  }
  const branches = tall ? 12 : 9;
  for (let i = 0; i < branches; i++) {
    const low = i < 3;
    const start = low ? fork : i < 8 ? stem : top;
    const direction = low ? (i - 1) * 1.22 + (sign < 0 ? Math.PI : 0) : 2.4 * i;
    const span = rng(2.82, 4.73) * scale;
    const extent = radial(direction).multiplyScalar(span);
    extent.x += sign * 0.34;
    const rise = rng(low ? 0.91 : 1.4, low ? 2.18 : 3.66) * scale;
    const tip = prune(start.clone().add(extent).addScaledVector(up, rise));
    if (tall && i === 0) tip.y -= 0.55;
    const knuckle = start
      .clone()
      .lerp(tip, 0.33)
      .add(new Vector3(0.13, 0.46, -0.18));
    const elbow = start
      .clone()
      .lerp(tip, 0.68)
      .add(new Vector3(-0.17, 0.31, 0.09));
    bed.limb([start, knuckle, elbow, tip], rng(0.119, 0.193) * scale, 0.028, barkTint, 8);
    for (let j = 0; j < 7; j++) {
      const root = j < 2 ? knuckle : j < 4 ? elbow : tip;
      const az = direction + rng(0.38, 1.38) * (j % 2 ? -1 : 1);
      const crown = prune(
        root.clone().addScaledVector(radial(az, rng(-0.43, 0.92)), rng(0.91, 1.84) * scale),
      );
      const split = root.clone().lerp(crown, 0.45).addScaledVector(up, 0.22);
      bed.limb([root, split, crown], 0.042, 0.009, barkTint, 5);
      for (let f = 0; f < 6; f++) {
        const a = az + 2.4 * f;
        const p = f < 2 ? split : crown;
        const d = radial(a, rng(-0.96, 0.98));
        const t = prune(p.clone().addScaledVector(d, rng(0.42, 0.98) * scale));
        if (t.y < 3.02) t.y = 3.02;
        const middle = p.clone().lerp(t, 0.52).addScaledVector(up, 0.105);
        bed.limb([p, middle, t], 0.011, 0.003, barkTint, 3);
        spray(p, t, a);
      }
    }
  }
}

function debris(bed: Planting) {
  const pick = random(2513);
  for (let i = 0; i < 97; i++) {
    const s = pick() < 0.5 ? pick(6.5, 14.91) : pick() < 0.58 ? pick(49, 60) : pick(63, 85);
    const x = pick(-1.42, 2.26);
    const a = pick(0, tau);
    const size = pick(0.078, 0.166);
    const p = new Vector3(x, 0.018, -s);
    bed.blade(
      p,
      radial(a).multiplyScalar(size),
      radial(a + 1.571).multiplyScalar(0.51 * size),
      new Color(pick() < 0.5 ? 0xa68648 : 0x9d7932).multiplyScalar(pick(0.63, 1.27)),
      false,
      0,
    );
  }
}

function pots(w: World, bed: Planting) {
  const pick = random(43381);
  const pots: [number, number][] = [
    [-2.08, 7.93],
    [-2.04, 8.39],
    [2.11, 10.78],
    [2.15, 11.21],
    [-2.07, 14.11],
    [1.98, 19.11],
    [2.17, 19.65],
    [-1.58, 23.92],
    [-7.71, 31.54],
    [-7.71, 31.93],
    [-6.32, 38.55],
    [-1.39, 30.4],
    [2.62, 33.96],
    [-1.39, 39.2],
    [-1.45, 39.69],
    [-3.2, 48.23],
    [-5.51, 50.68],
    [-5.49, 51.28],
    [5.67, 56.94],
    [5.67, 57.53],
    [5.61, 58.12],
    [-1.16, 63.42],
    [4.46, 67.45],
    [4.46, 68.05],
    [-1.33, 70.89],
    [-1.14, 74.53],
    [2.97, 84.04],
    [2.98, 84.51],
    [-1.28, 89.44],
    [-1.28, 89.88],
  ];
  for (const [x, s] of pots) {
    const r = pick(0.118, 0.216);
    const h = pick(1.38, 2.18) * r;
    const glaze = pick() < 0.26 ? 0x597567 : pick() < 0.61 ? 0xac5839 : 0x83593f;
    w.block(x, -s, r);
    w.rod([x, 0, -s], [x, h, -s], r * 0.69, glaze, r);
    w.rod([x, h - 0.042, -s], [x, h, -s], r * 1.055, glaze);
    w.rod([x, h, -s], [x, h + 0.003, -s], r * 0.88, 0x463325);
    const flowers = pick() < 0.44;
    const shoot = pick(0.21, 0.81);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399;
      const root = new Vector3(x, h, -s).addScaledVector(radial(a), 0.041);
      const end = root
        .clone()
        .addScaledVector(radial(a), pick(0.081, 0.247))
        .addScaledVector(up, pick(0.08, shoot));
      w.rod(root.toArray(), end.toArray(), 0.004, 0x516529, 0.0025);
      for (let j = 0; j < 7; j++) {
        const angle = a + 2.4 * j;
        const start = root.clone().lerp(end, (j + 1) / 7);
        const size = pick(0.087, 0.183);
        const d = radial(angle, pick(-0.33, 0.56)).multiplyScalar(size);
        const span = radial(angle + 1.571).multiplyScalar(size * 0.27);
        bed.blade(start, d, span, new Color(pick() < 0.36 ? 0x82a44a : 0x618a48), true, 0.008);
      }
      if (flowers && pick() < 0.4) {
        for (let j = 0; j < 6; j++) {
          const petal = end.clone().addScaledVector(radial(j * 1.05), 0.014);
          w.ball(petal.toArray(), [0.028, 0.021, 0.032], s % 3 < 1.5 ? 0xea856b : 0xfff2cb);
        }
        w.ball(end.toArray(), [0.024, 0.028, 0.024], 0xdfb045);
      }
    }
  }
}

export function planting(w: World, air: Air) {
  const wood = surface(air, "bark", bark());
  const leaf = surface(air, "leaf", leaves());
  for (const [x, s, scale] of [
    [-2.86, 15.8, 0.88],
    [-3.9, 57, 1.14],
    [4, 72, 0.66],
    [-2.25, 78, 0.7],
  ] as const) {
    const bed = new Planting();
    tree(w, bed, x, s, scale);
    bed.bark.commit(w.scene, wood, "Plane tree, trunk and branches");
    bed.leaves.commit(w.scene, leaf, "Plane tree canopy");
  }
  const bed = new Planting();
  pots(w, bed);
  debris(bed);
  bed.leaves.commit(w.scene, leaf, "Potted flowers and fallen leaves");
}

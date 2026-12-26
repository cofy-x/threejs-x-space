import { Color, Vector3 } from "three";
import { bank } from "./layout";
import { tree } from "./trees/canopy";
import { tinted, type Surfaces } from "./surfaces";
import type { World } from "./world";
import { Growth, radial, surfaces, up } from "./trees/growth";
import { blade, fern, monstera, pothos, stream } from "./trees/atlas";

type Pick = ReturnType<typeof stream>;

function tuft(bed: Growth, pick: Pick, root: Vector3, size: number, kind: number, yaw?: number) {
  const narrow = kind === blade;
  const split = kind === monstera;
  const shade = new Color(split ? 0x9ebd93 : narrow ? 0xb6bd75 : 0xbac78e);
  const count = split ? 8 : narrow ? 16 : 11;
  for (let i = 0; i < count; i++) {
    const a = yaw === undefined ? i * 2.4 + pick(-0.25, 0.25) : yaw + pick(-1.34, 1.34);
    const t = (i + 0.32) / count;
    const r = size * pick(0.81, 1.39);
    const reach = (narrow ? 0.66 : 0.93) * r;
    const side = radial(a + Math.PI / 2).multiplyScalar(r * (split ? 0.29 : narrow ? 0.066 : 0.201));
    side.y += side.length() * pick(-0.51, 0.51);
    const from = root.clone().addScaledVector(radial(a), r * 0.081);
    const end = from
      .clone()
      .addScaledVector(radial(a), reach * Math.sqrt(t))
      .addScaledVector(up, (1.04 - t ** 1.6) * r);
    bed.leaf(
      from,
      end,
      side,
      r * (0.11 + 0.21 * t),
      shade.clone().multiplyScalar(pick(0.91, 1.91)),
      kind,
      Math.min(0.009, r * 0.028),
    );
  }
}

function trailing(bed: Growth, pick: Pick, root: Vector3, normal: Vector3, span: Vector3, h: number) {
  const stem = [root.clone().addScaledVector(normal, -0.13)];
  const sway = pick(-0.21, 0.21);
  const count = Math.ceil(h * 8);
  for (let j = 0; j <= count; j++) {
    const t = j / count;
    const p = root
      .clone()
      .addScaledVector(up, -h * t)
      .addScaledVector(normal, 0.074 + 0.042 * Math.sin(t * 5))
      .addScaledVector(span, sway * t + 0.037 * Math.sin(t * 8));
    stem.push(p);
    const r = pick(0.085, 0.253) * (1.3 - t * 0.64);
    const sign = j % 2 ? 1 : -1;
    const end = p
      .clone()
      .addScaledVector(span, sign * r * pick(0.29, 0.98))
      .addScaledVector(normal, r * pick(0.16, 0.45))
      .addScaledVector(up, -r * 0.83);
    const axis = end.clone().sub(p).normalize();
    const side = axis
      .clone()
      .cross(normal)
      .multiplyScalar(r * pick(0.32, 0.57));
    side.applyAxisAngle(axis, pick(-0.58, 0.58));
    bed.leaf(p, end, side, r * 0.13, new Color(0x9bb892).multiplyScalar(pick(0.65, 1.82)), pothos, 0.005);
  }
  bed.limb(stem, 0.008, 0.0021, new Color(0x91a456), 3);
}

export function buildTrees(w: World, s: Surfaces) {
  const time = { value: 0 };
  const mat = surfaces(time, tinted(s.bark));
  const pick = stream(9451);
  const sections = new Map<number, Growth>();
  function plants(x: number, z: number) {
    const id = x > 11.5 ? 100 : Math.floor(z / 20) + (x < 0 ? 20 : 0);
    let bed = sections.get(id);
    if (!bed) {
      bed = new Growth();
      sections.set(id, bed);
    }
    return bed;
  }
  const garden = plants(20, 32);
  for (const [i, p] of w.pots.entries()) {
    const root = new Vector3(...p);
    const planter = plants(root.x, root.z);
    if (i % 5 === 2 || (p[0] > 26 && p[2] < 32)) {
      tuft(planter, pick, root, 0.347, pothos);
      for (let k = 0; k < 4; k++) {
        const head = root
          .clone()
          .addScaledVector(radial(k * 2.4), 0.135)
          .addScaledVector(up, pick(0.29, 0.42));
        planter.limb([root, head], 0.007, 0.003, new Color(0x667236), 4);
        planter.flower(head, pick(0.051, 0.086), new Color(k % 2 ? 0xa5b2d6 : 0xc3bdcb));
      }
    } else
      tuft(planter, pick, root, pick(0.25, 0.47), pick() < 0.31 ? monstera : pick() < 0.53 ? fern : blade);
  }
  for (const x of [17.4, 27.4]) {
    for (let i = 0; i < 8; i++) {
      const p = new Vector3(x + pick(-0.56, 0.56), 4.12, 32.97);
      trailing(plants(p.x, p.z), pick, p, new Vector3(0, 0, -1), new Vector3(1, 0, 0), pick(0.55, 1.81));
    }
  }
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 105; i++) {
      const z = pick(-42, 42);
      if (Math.abs(z) < 1.6 || (Math.abs(z + 16) < 1.5 && side < 0) || (Math.abs(z - 34.5) < 1.5 && side > 0))
        continue;
      const p = new Vector3(
        bank(side, z) - side * 0.03,
        pick() < 0.33 ? 0.174 : pick() < 0.44 ? 0.497 : 0.818,
        z,
      );
      tuft(
        plants(p.x, p.z),
        pick,
        p,
        pick(0.092, 0.34),
        pick() < 0.61 ? fern : blade,
        side < 0 ? 0 : Math.PI,
      );
    }
  }
  for (const [side, z] of [
    [-1, 21.3],
    [-1, 22.26],
    [-1, 34.1],
    [1, -7.3],
    [1, -20.4],
    [1, -31.9],
  ] as const) {
    const normal = new Vector3(-side, 0, 0);
    const span = new Vector3(0, 0, 1);
    for (let j = 0; j < 5; j++) {
      const t = z + pick(-0.68, 0.68);
      const p = new Vector3(bank(side, t) - side * 0.064, 0.984, t);
      trailing(plants(p.x, p.z), pick, p, normal, span, pick(0.269, 0.83));
      tuft(plants(p.x, p.z), pick, p, pick(0.148, 0.334), fern, side > 0 ? Math.PI : 0);
    }
  }
  tree(garden, new Vector3(20, 1, 34.5), 1, 0.92, false, true);
  for (const [side, z, scale, willow] of [
    [1, 7.1, 1.07, true],
    [1, 18.76, 0.82, false],
    [1, 24.37, 0.96, true],
    [1, 38.5, 0.85, false],
    [-1, -6.55, 0.84, false],
    [-1, -12.1, 0.93, true],
    [-1, -21.3, 1.13, false],
    [-1, -29.91, 0.87, true],
    [-1, 8.04, 0.81, false],
    [-1, 33, 0.89, true],
    [1, -24.5, 0.8, true],
    [-1, 45, 0.97, false],
    [1, -42, 0.99, false],
    [1, 57, 1.03, true],
    [-1, -57, 1.06, false],
  ] as const) {
    const bed = new Growth();
    const street = side * z > 0 && Math.abs(z) < 38;
    const base = new Vector3(bank(side, z) + (street ? 0.48 : -0.087) * side, 1, z);
    if (!street) {
      base.x -= side * 0.36;
      w.box([base.x + side * 0.34, 0.318, z], [1.17, 1.37, 2.02], s.ashlar);
      w.box([base.x + side * 0.34, 0.91, z], [1.251, 0.183, 2.13], s.stone);
      for (let i = 0; i < 14; i++) {
        const p = base.clone().addScaledVector(radial(i * 2.399), pick(0.18, 0.46));
        tuft(bed, pick, p, pick(0.153, 0.34), i % 3 ? fern : blade);
      }
    }
    tree(bed, base, side, scale, willow);
    if (street) {
      w.block(base.x, z, 0.53 * scale);
      for (let i = 0; i < 14; i++) {
        const direction = radial(i * 2.399);
        const start = base.clone().addScaledVector(direction, 0.42 * scale);
        tuft(bed, pick, start, pick(0.126, 0.36), i % 3 ? fern : blade);
        for (let j = 0; j < 4; j++) {
          const pos = start.clone().addScaledVector(direction, pick(0.17, 1.16)).setY(1.009);
          if ((pos.x - bank(side, pos.z)) * side < 0.22) continue;
          const end = pos.clone().addScaledVector(radial(pick(0, 6.28)), pick(0.065, 0.137));
          bed.leaf(
            pos,
            end,
            radial(pick(0, 6.28)).multiplyScalar(0.032),
            0.006,
            new Color(0xb29846),
            blade,
            0,
          );
        }
      }
    }
    bed.commit(w.scene, mat);
  }
  for (const bed of sections.values()) bed.commit(w.scene, mat);
  return (t: number) => {
    time.value = t;
  };
}

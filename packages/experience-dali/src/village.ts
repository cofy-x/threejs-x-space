import type * as T from "three";
import { coast, height, lane, wind, random } from "./world.ts";
import { finishes, Mason, type Point } from "./village/build.ts";
import { house, wall, door, gate } from "./village/houses.ts";
import { seat, tea, basket, pot, vine } from "./village/garden.ts";
import { gardener, contacts, villageDog } from "./village/life.ts";
import { well, store, drying, vat, meter } from "./village/work.ts";
import { farm, growth } from "./village/farm.ts";
import { laundry } from "./village/indigo.ts";

export function village(
  scene: T.Scene,
  block: (x: number, z: number, w: number, d: number, yaw?: number) => void,
  tree: (x: number, z: number, h: number) => void,
) {
  const clock = { value: 0 },
    { material, depth } = finishes(clock),
    m = new Mason(),
    rng = random(335);
  const groups: { mesh: T.Mesh; x: number; z: number; r: number }[] = [];
  function batch(name: string, x: number, z: number, r: number) {
    const mesh = m.finish(material, name, scene);
    mesh.customDepthMaterial = depth;
    groups.push({ mesh, x, z, r });
    return mesh;
  }
  function obstacle(u: number, d: number, w: number, depth: number) {
    const [x, , z] = m.at(u, 0, d);
    block(x, z, w, depth, m.yaw);
  }

  // The eastern hall, two wings and a western screen surround the drying yard.
  const cloth = laundry(scene, m, block);
  const shadows = contacts(scene);
  const tend = gardener(m, batch, block);
  let dog: ReturnType<typeof villageDog> | undefined;
  m.place(0, 13, 0);
  m.box(0, -0.07, -0.95, 13.4, 0.17, 14.22, 0x635f58);
  for (let j = 0; j < 26; j++) {
    const z = -7.78 + j * 0.541;
    let x = -6.6;
    while (x < 6.5) {
      const w = Math.min(6.6 - x, 0.631 + 0.65 * rng());
      const light = rng();
      const color = light < 0.18 ? 0xa19a8d : light < 0.43 ? 0xbfb7a3 : light < 0.65 ? 0xb8b5ad : 0xb0a897;
      m.box(x + w * 0.5, 0.003 + rng() * 0.003, z, w - 0.009, 0.065, 0.534, color, 2, 0, 0.003 * rng());
      x += w;
    }
  }
  for (let j = 0; j < 188; j++) {
    const d = rng() * 10 - 5,
      x = 4.14 * Math.sign(d) - d * 0.72;
    m.plane(
      x,
      0.044,
      rng() * 12 - 7,
      0.029 + 0.056 * rng(),
      0.043,
      rng() < 0.63 ? 0x97592c : 0xf0536f,
      -Math.PI / 2,
      rng() * 3,
      0,
      4,
    );
  }
  // The soil is set into an irregular ring of reused stone around the old tree.
  m.rod([4.43, 0.01, 0.38], [4.43, 0.086, 0.38], 0.851, 0x5b472e);
  for (let j = 0; j < 17; j++) {
    const a = (j * 2 * Math.PI) / 17;
    m.box(
      4.43 + 0.833 * Math.sin(a),
      0.097,
      0.38 + 0.833 * Math.cos(a),
      0.32,
      0.184 + 0.042 * m.random(),
      0.195,
      0x958774,
      2,
      0.038 * m.random(),
      0,
      a,
    );
  }
  pot(m, 3.59, 1.241, 0.414, 0xa95e36);
  pot(m, 3.243, 0.801, 0.293, 0xbd7642, false);
  pot(m, 3.792, 1.853, 0.291, 0xa14e41);
  block(4.43, 0.38, 1.954, 1.944);
  block(3.621, 1.343, 0.864, 1.157);
  basket(m, 1.87, -5.943);
  tea(m, -4.37, -4.12);
  block(-4.37, -4.12, 2.4, 1.02);
  basket(m, -4.42, -0.341, true);
  basket(m, -4.86, -0.775);
  m.place(0, 13, 6.52, Math.PI);
  house(m, 12.92, 5.284, true);
  for (const side of [-1, 1]) {
    m.place(6.48 * side, 13, -0.77, (-side * Math.PI) / 2);
    house(m, 14.27, side === 1 ? 5.085 : 3.22, side === 1);
    obstacle(0, 0.183, 14.188, 0.62);
    m.place(3.861 * side, 13, -7.98);
    wall(m, 5.04, side === 1 ? 3.157 : 2.81, 0.09, true);
    obstacle(0, 0, 5.12, 0.42);
    for (const u of [-2.004, -1.27, 0.273, 1.281, 2.11]) growth(m, u, 0.058, 0.284, 0.812, 0.16 + m.random() * 0.179);
    m.place(0, 13, -7.98);
    for (let j = 0; j < 5; j++)
      pot(m, side * (1.76 + j * 0.62), 0.78 + rng() * 0.32, 0.23 + rng() * 0.25, j % 2 ? 0x865332 : 0xc96e33, j < 2);
  }
  m.place(0, 13, -7.98);
  gate(m, true);
  // Traditional split-bamboo drying tray and pegs by the doorway.
  m.rod([-2.194, 0.521, 0.541], [-2.194, 0.583, 0.686], 0.552, 0xae814c, 0.524);
  for (let i = 0; i < 5; i++) m.ring(-2.194, 0.583, 0.681, 0.145 + i * 0.087, 0xd1a971, -0.394);
  m.rod([-1.921, 0.042, 0.804], [-1.573, 1.773, 0.437], 0.022, 0xbc8a51);
  m.rod([-1.921, 0.042, 0.804], [-1.856, 0.371, 0.734], 0.136, 0xba8a52, 0.046);
  m.place(0, 13, 0);
  for (const side of [-1, 1]) {
    block(3.119 * side, -6.968, 3.473, 0.741);
    pot(m, side * 5.485, -1.824, 0.389, 0x91512e, false);
    pot(m, side * 5.235, -2.412, 0.352, 0x9d6237);
  }
  m.place(-6, 13, 0);
  m.rod([0, 2.87, 0], [1.59, 2.78, 0], 0.036, 0x6d4527);
  batch("Sun yard", 0, 0, 31);
  for (const side of [-1, 1]) {
    m.place(5.884 * side, 13, -4.81, (-side * Math.PI) / 2);
    vine(m, 0.052, 3.12, 0.074, 2.68, true);
    if (side === -1) drying(m, 2.68);
    m.place(side * 4.22, 13, -7.68);
    vine(m, 0, 3.01, 0.088, 2.04, true);
    batch("Bougainvillea", 4 * side, -6, 25);
  }
  tree(4.43, 0.38, 8.51);
  tree(-5.44, -10.17, 6.4);
  const gates = [-1, 1].map((side) => {
    m.place(0, 0, 0);
    door(m, 0, 0, side);
    const part = batch("Courtyard doors", 0, -8, 44);
    part.position.set(side * 1.058, 13, -7.876);
    return part;
  });
  m.place(0, 0, 0);
  m.rod([0, 0, 0], [0, -0.174, 0], 0.003, 0x77502f);
  m.rod([0, -0.249, 0], [0, -0.171, 0], 0.062, 0xaa7131, 0.031);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const x = 0.053 * Math.cos(a),
      z = 0.053 * Math.sin(a);
    m.rod([x, -0.249, z], [x, -0.416 + i * 0.009, z], 0.009, 0xe7c26f);
  }
  m.rod([0, -0.196, 0], [0, -0.53, 0], 0.004, 0x392a1b);
  m.box(0, -0.591, 0, 0.044, 0.121, 0.005, 0x1b4c68);
  const chime = batch("Brass chime", -4.41, 0, 24);
  chime.position.set(-4.41, 15.78, 0);

  // Frontages follow chords through the turning lane. At the tree the
  // western row opens out, leaving a wall behind the bicycle opposite.
  for (const side of [-1, 1]) {
    let s = 8;
    let count = 0;
    let wire: Point | undefined;
    let edge = lane(s) + side * 1.74;
    while (s <= (side === 1 ? 223 : 217)) {
      const limit = side === 1 ? 224 : 218;
      const plaza = s === 140;
      const boundary = s < 140 ? 140 : limit;
      let end = plaza ? 160 : Math.min(boundary, s + 5.76 + rng() * 3.53);
      if (boundary - end < 4) end = boundary;
      const mid = (s + end) * 0.5;
      const next = lane(end) + side * (1.68 + rng() * 0.521);
      const a = Math.atan2(end - s, next - edge) + (side === 1 ? Math.PI : 0);
      const x = (edge + next) * 0.5;
      const w = Math.hypot(next - edge, end - s);
      const y = height(x, -mid);
      const drop = Math.abs(height(edge, -s) - height(next, -end)) * 0.6 + 0.131;
      if (!plaza) {
        m.place(x, y, -mid, a);
        const hall = mid < 186 && (count + (side === 1 ? 2 : 0)) % 4 === 1;
        const portal = mid < 191 && !hall && count % 3 === 0;
        if (hall) {
          const style = (count + side + 3) % 3;
          const tall = style !== 1 || side < 0;
          house(m, w + 0.081, (tall ? 4.866 : 2.984) + rng() * 0.72, tall, true, drop, style);
        } else {
          const h = 2.365 + rng() * 0.78;
          wall(m, w + 0.179, h, drop, count % 7 === 4);
          if (portal) gate(m, false, (count / 3 + side + 3) % 3);
          if (count % 2 === 1 && mid < 210) {
            const [tx, , tz] = m.at(0, 0, -4.56);
            tree(tx, tz, 5.88 + 3.1 * rng());
          } else if (count % 3 === 0 && mid < 188) {
            m.place(...m.at(0, -0.15, -4.77), a);
            house(m, w + 0.17, 4.96 + rng() * 0.58, true, false, 0.75);
            m.place(x, y, -mid, a);
          }
        }
        obstacle(0, -0.115, w + 0.162, hall || portal ? 1.072 : 0.685);
        if (!hall && !portal && count % 3 === 2) vine(m, w * 0.196, 2.95, 0.331, w * 0.236);
        if (mid < 189 && count % 2 === 0) {
          const u = -w * 0.37;
          const [bx, , bz] = m.at(u, 0, 0.5);
          m.place(x, height(bx, bz), -mid, a);
          pot(m, u, 0.525, 0.271 + rng() * 0.19, 0xb8724b, count % 4 === 0);
          if (count % 4 === 2) basket(m, u + 0.452, 0.464);
          obstacle(u, 0.465, 0.51, 0.371);
        }
        m.place(x, y, -mid, a);
        if (side === -1 && count === 4) {
          m.rod([-2.61, 2.54, 0.47], [2.61, 2.54, 0.47], 0.029, 0xb1894c);
          for (const sign of [-1, 1]) m.rod([sign * 2.56, 2.53, 0.165], [sign * 2.56, 2.53, 0.556], 0.029, 0x925839);
          for (let i = 0; i < 3; i++)
            for (let j = 0; j <= 3; j++)
              m.box(i * 1.441 - 2.082 + j * 0.434, 2.559, 0.511, 0.021, 0.097, 0.043, 0xd1ac72);
          for (const u of [-0.76, 0.951]) {
            const [xx, , zz] = m.at(u, 0, 0.633);
            m.place(xx, height(xx, zz), zz, a);
            vat(m);
            obstacle(0, 0, 0.645, 0.644);
            m.place(x, y, -mid, a);
          }
        } else if (side === -1 && count === 7) {
          store(m);
          obstacle(0, 0.658, 3.193, 0.552);
        } else if (side === 1 && count === 13) {
          well(m);
          obstacle(0, 0.637, 0.976, 0.916);
        } else if ((count === 3 || count === 9 || count === 15) && portal) {
          drying(m, 2.288);
        }
        if (count % 5 === 1 && mid < 186 && !hall) meter(m, -w * 0.317);
        for (let j = 0; j < 5; j++) {
          const u = ((j + m.random() * 0.81) / 5 - 0.491) * w;
          if (portal && Math.abs(u) < 1.28) continue;
          const [xx, , zz] = m.at(u, 0, 0.31);
          growth(m, u, height(xx, zz) - y + 0.028, 0.31, 0.522, 0.114 + 0.137 * m.random());
        }
        if (side === 1 && count % 3 === 1) {
          const [u, , v] = m.at(-1.11, 0, 0.463);
          const h = height(u, v);
          m.place(0, 0, 0);
          m.rod([u, h - 0.13, v], [u, h + 5.84, v], 0.071, 0x847766, 0.048);
          m.rod([u - 0.62, h + 5.69, v], [u + 0.14, h + 5.69, v], 0.035, 0x514238);
          const head: Point = [u, h + 5.732, v];
          if (wire)
            for (let line = 0; line < 3; line++) {
              let last: Point = [wire[0] - 0.25 * line, wire[1], wire[2]];
              for (let j = 1; j <= 14; j++) {
                const t = j / 14;
                const point: Point = [
                  wire[0] + t * (head[0] - wire[0]) - 0.25 * line,
                  wire[1] + t * (head[1] - wire[1]) - (2.43 + 0.312 * line) * t * (1 - t),
                  wire[2] + t * (head[2] - wire[2]),
                ];
                m.rod(last, point, 0.009, 0x322f2b);
                last = point;
              }
            }
          wire = head;
        }
        batch("Lane house", x, -mid, 48);
        if (side === -1 && count === 3) {
          const [dx, , dz] = m.at(0.322, 0, 0.815);
          dog = villageDog(m, batch, block, dx, height(dx, dz) + 0.026, dz, a - 1.428);
        }
      }
      count++;
      s = end;
      edge = next;
    }
  }
  const px = lane(149) - 3;
  m.place(px, height(px, -149), -149);
  for (let j = 0; j < 11; j++) {
    const t = (2 * Math.PI * j) / 11;
    const x = px + 1.084 * Math.sin(t),
      z = -149 + 1.084 * Math.cos(t);
    m.box(x - px, 0.23, z + 149, 0.58, 0.462, 0.455, 0x908b7d, 2, 0, 0, t);
    block(x, z, 0.586, 0.455, t);
  }
  tea(m, -0.57, 2.13);
  obstacle(-0.57, 2.13, 2.34, 1.1);
  seat(m, -0.735, -1.677, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const s = 143.33 + 6.666 * i;
      const edge = (station: number) =>
        side === -1 ? px - 3.1 : lane(station) + (i === 0 && station < 141 ? 1.88 : 2.36);
      const start = edge(s - 3.333),
        end = edge(s + 3.333);
      const x = (start + end) * 0.5;
      const length = Math.hypot(end - start, 6.666) + 0.12;
      m.place(x, height(x, -s), -s, (-side * Math.PI) / 2 - Math.atan((end - start) / 6.666));
      wall(m, length, i === 1 ? 3.075 : 2.505, 0.374, i === 1);
      obstacle(0, 0, length, 0.587);
      for (const u of [-2.91, -1.7, 0.154, 1.192, 2.316]) {
        const [xx, , zz] = m.at(u, 0, 0.286);
        growth(m, u, height(xx, zz) - height(x, -s) + 0.03, 0.286, 0.71, 0.121 + m.random() * 0.174);
      }
      if (i !== 1) vine(m, 0, 2.77, 0.29, 2.65);
    }
  }
  for (const s of [140, 160]) {
    const w = lane(s) - 1.95 - (px - 3.1);
    m.place(px - 3.1 + w * 0.5, height(px, -s), -s, s === 140 ? Math.PI : 0);
    wall(m, w + 0.17, 2.611, 0.151);
    obstacle(0, 0, w, 0.41);
  }
  batch("Tea under the tree", px, -149, 74);

  for (const x of [359, 367, 376, 386, 624, 633, 644]) {
    const z = coast(x) + 5.124;
    const a = Math.PI + Math.atan(coast(x) - coast(x + 1));
    m.place(x, height(x, z), z, a);
    farm(m, x, 5.238 + rng() * 0.941);
    obstacle(0, -2.49, 7.91, 6.27);
    batch("Farmstead", x, z, 210);
  }

  let hinge = 0;
  function update(time: number, dt: number, camera: T.PerspectiveCamera) {
    clock.value = time;
    const { x, z } = camera.position;
    for (const group of groups) group.mesh.visible = (group.x - x) ** 2 + (group.z - z) ** 2 < group.r * group.r;
    shadows.visible = z > -18;
    cloth(time, dt, x, z);
    tend(time);
    dog?.(dt, x, z);
    const goal = Math.hypot(x, z + 8) < 3.4 ? 1 : 0;
    hinge += (goal - hinge) * -Math.expm1(-5 * dt);
    gates.forEach((door, i) => (door.rotation.y = (1 - 2 * i) * 1.491 * hinge));
    chime.rotation.x = -0.24 * wind(-4.41, 15.49, 0, time) * (0.92 + 0.67 * Math.sin(6 * time));
    chime.rotation.z = 0.057 * Math.sin(time * 5.71);
  }
  return { update, dispose: () => depth.dispose() };
}

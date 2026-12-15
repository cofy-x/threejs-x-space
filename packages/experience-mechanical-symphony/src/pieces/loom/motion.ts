import d from "./dimensions.json" with { type: "json" };
import design from "./design.json" with { type: "json" };

const tau = 2 * Math.PI;
const { ends, picks, width, repeat } = design;
export const course = repeat / picks;
export const spacing = width / ends;
export const radius = repeat / tau;
export const drape = d.breast - d.fell + radius * Math.PI / 4;
export const front = d.breast + radius / 2;
export const takeUp = drape + d.warp - radius / 2 - d.roller;
export const shaftY = d.swordY - Math.sqrt(d.sword ** 2 - d.throw ** 2);
export const shaftZ = d.swordZ - d.pitman;
export const wrap = (v: number, n: number) => v - n * Math.floor(v / n);
export const pickRow = (pick: number) => wrap(d.bias - pick, picks);
export const gate = (u: number, a: number, b: number) => {
  const t = Math.min(Math.max((u - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Each file of eight cords passes through a staggered row in the comber board. */
export const tie = Array.from({ length: ends }, (_, i) => {
  const bank = i % d.banks - (d.banks - 1) * .5;
  const file = Math.floor(i / d.banks) - (ends / d.banks - 1) * .5;
  return {
    x: (i - (ends - 1) * .5) * spacing,
    z: d.head - d.eyePitch * bank,
    hookX: d.hookPitch * bank,
    hookZ: d.head + d.filePitch * file,
    needleY: d.drumY + d.needlePitch * bank,
  };
});

/** Exact lower branch of the rocker / pitman intersection in the YZ plane. */
function sley(u: number) {
  const angle = tau * (u - .75);
  const pinY = shaftY - d.throw * Math.sin(angle);
  const pinZ = shaftZ + d.throw * Math.cos(angle);
  const dy = d.swordY - pinY, dz = d.swordZ - pinZ;
  const span = Math.hypot(dy, dz);
  const p = (span ** 2 + d.pitman ** 2 - d.sword ** 2) / (2 * span);
  const q = Math.sqrt(d.pitman ** 2 - p ** 2);
  const y = pinY + (p * dy - q * dz) / span;
  const z = pinZ + (p * dz + q * dy) / span;
  return {
    angle, pinY, pinZ, y, z,
    pitman: Math.atan2(pinY - y, z - pinZ),
    sword: Math.atan2(d.swordZ - z, d.swordY - y),
  };
}

/** One turn, one pick. No events or accumulated angles are needed when seeking. */
export function pose(time: number) {
  const phase = wrap(time * 2, picks);
  const pick = Math.floor(phase), u = phase - pick;
  const reed = sley(u);
  const press = gate(u, 0, .105) * (1 - gate(u, .68, .776));
  const lift = d.stroke * gate(u, .107, .231) * (1 - gate(u, .504, .674));
  const index = gate(u, .78, .995);
  const cross = gate(u, .237, .487);
  const direction = pick % 2 === 0 ? 1 : -1;
  const shuttle = direction * d.shuttle * (2 * cross - 1);
  const advance = gate(u, .761, .996);
  const travel = pick + advance;
  const roll = tau * travel / picks;
  const lock = gate(u, .495, .75);
  const unload = gate(u, .112, .216) * (1 - gate(u, .528, .693));
  const pawlY = unload * .027;
  const pawlZ = .239 * tau * (1 - gate(u, .216, .528) + advance) / picks;
  const pawlLever = Math.atan2(pawlZ - .008, .241 + pawlY);
  return {
    pick, u, reed, lift, press, index, cross, direction, shuttle, advance, travel, roll, lock,
    pawlY, pawlZ, pawlLever,
    drumAngle: -(pick + index) * Math.PI / 2,
    drumX: d.drumX - d.withdraw * (1 - press),
    slide: Math.max(0, d.needleThrow - d.withdraw * (1 - press)),
    shuttleZ: reed.z + .058,
    shuttleY: d.warp + .029,
  };
}
export type Pose = ReturnType<typeof pose>;

export const cards = Array.from({ length: 28 }, (_, i) => i - 12);
export const fold = .376;

interface Point { x: number; y: number }
/** Travel over two quarter-turn guides, then down into the folded stack. */
function guide(start: Point, offset: number, outer: boolean): Point {
  const r = .248;
  const tangent = outer ? -1.928 : -1.472;
  const s = tangent - start.x + d.drum * offset;
  if (s <= 0) return { x: tangent - s, y: start.y };
  const a = Math.min(s / r, Math.PI / 2);
  return {
    x: tangent - r * Math.sin(a),
    y: start.y + r * (Math.cos(a) - 1) - Math.max(0, s - r * Math.PI / 2),
  };
}

/** The two right-hand faces advance by a quarter turn only after withdrawal.
 * Adjacent laced cards join continuously, including at the index boundary. */
export function cardPosition(pose: Pose, offset: number) {
  const h = d.drum / 2;
  const a = pose.index * Math.PI / 2;
  const c = h * Math.cos(a), s = h * Math.sin(a);
  const point = (i: number): Point => {
    if (i === 1) return { x: pose.drumX + c + s, y: d.drumY + c - s };
    const side = i > 1 ? 1 : -1;
    return guide({
      x: pose.drumX + side * (s - c),
      y: d.drumY + side * (c + s),
    }, Math.abs(i - 1) - 1, side > 0);
  };
  const start = point(offset), end = point(offset + 1);
  const dx = end.x - start.x, dy = end.y - start.y;
  return {
    x: (start.x + end.x) * .5, y: (start.y + end.y) * .5,
    angle: Math.atan2(-dx, dy), length: Math.hypot(dx, dy),
  };
}

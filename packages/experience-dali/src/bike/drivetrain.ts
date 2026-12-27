import * as T from "three";
import { axle, radius, throwLength } from "./frame.ts";
import { Model, tau, type Finishes } from "./model.ts";

const ring = 44,
  cog = 20,
  pitch = 0.0127,
  chrome = 0xdeddd6;
export const ratio = ring / cog;

// Set tooth pitch by the half-inch link grid. Only the chain, rear cog and
// crank spin as a unit. The back wheel can overrun this assembly freely.
function sprocket(parent: T.Group, s: Finishes, count: number) {
  const part = new Model(),
    r = (count * pitch) / tau;
  part.ring([0, 0, 0.064], r - 0.008, 0.007, chrome);
  part.rod([0, 0, -0.076], [0, 0, 0.078], count === ring ? 0.023 : 0.015, 0x857b6b);
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    part.box([r * Math.cos(a), r * Math.sin(a), 0.064], [0.009, 0.006, 0.004], 0x8d8070, 0, a);
  }
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    const x = (r - 0.011) * Math.cos(a),
      y = (r - 0.011) * Math.sin(a);
    part.rod([0, 0, 0.064], [x, y, 0.064], 0.012, chrome, 0.007);
    part.rod([x, y, 0.064], [x, y, 0.074], 0.005, 0x675849, 0.005, 6);
  }
  if (count === ring) {
    for (const d of [-1, 1]) {
      part.rod([0, 0, 0.079 * d], [0, -throwLength * d, 0.1 * d], 0.015, chrome, 0.011);
      part.rod([0, -throwLength * d, 0.093 * d], [0, -throwLength * d, 0.184 * d], 0.009, 0x978c7e);
    }
  }
  return part.mesh(s.steel, parent, count === ring ? axle : [-0.55, radius, 0]);
}

function chain(parent: T.Group) {
  const path: T.Vector3[] = [];
  for (const teeth of [ring, cog]) {
    const r = (teeth * pitch) / tau;
    for (let i = 0; i <= 22; i++) {
      const a = (teeth === ring ? 0 : Math.PI) + Math.PI * (0.5 - i / 22);
      const x = teeth === ring ? axle[0] : -0.55,
        y = teeth === ring ? axle[1] : radius;
      path.push(new T.Vector3(x + r * Math.cos(a), y + r * Math.sin(a), 0.064));
      if (i === 22) {
        const sign = teeth === ring ? -1 : 1;
        const dy = ((sign * (ring - cog) * pitch) / tau) * 0.5 - (radius - axle[1]) * 0.5;
        for (let j = 1; j <= 5; j++) {
          const t = sign * (j / 3 - 1);
          path.push(
            new T.Vector3(
              (axle[0] - 0.55) / 2 + (axle[0] + 0.55) * 0.5 * t,
              (axle[1] + radius) / 2 + ((sign * (ring + cog) * pitch) / tau) * 0.5 + t * dy,
              0.064,
            ),
          );
        }
      }
    }
  }
  const line = new T.CatmullRomCurve3(path, true);
  const count = Math.round(line.getLength() / pitch);
  const links = new T.InstancedMesh(
    new T.BoxGeometry(pitch * 0.99, 0.008, 0.009),
    new T.MeshStandardMaterial({ metalness: 0.52, roughness: 0.49 }),
    count,
  );
  const matrix = new T.Matrix4(),
    a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < count; i++) links.setColorAt(i, new T.Color(i % 2 ? 0x4d4840 : 0x242422));
  links.castShadow = links.receiveShadow = true;
  links.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(links);
  let last = -Infinity;
  return (angle: number) => {
    if (angle === last) return;
    last = angle;
    const shift = (angle * ring) / (tau * count);
    line.getPointAt(shift % 1, a);
    for (let i = 0; i < count; i++) {
      line.getPointAt((shift + (i + 1) / count) % 1, b);
      matrix.makeRotationZ(Math.atan2(b.y - a.y, b.x - a.x));
      matrix.setPosition((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.064);
      links.setMatrixAt(i, matrix);
      a.copy(b);
    }
    links.instanceMatrix.needsUpdate = true;
  };
}

export function drivetrain(parent: T.Group, s: Finishes) {
  const cranks = sprocket(parent, s, ring),
    freewheel = sprocket(parent, s, cog);
  const rotateChain = chain(parent);
  const pedals = [-1, 1].map((d) => {
    const p = new Model();
    p.box([0, 0, 0], [0.072, 0.022, 0.09], 0x302b25);
    p.box([0, 0, 0.05 * d], [0.07, 0.018, 0.008], chrome);
    p.box([0, 0, 0.055 * d], [0.047, 0.014, 0.005], 0xd17f21);
    return p.mesh(s.steel, cranks, [0, -d * throwLength, 0.142 * d]);
  });
  return (angle: number) => {
    cranks.rotation.z = -angle;
    freewheel.rotation.z = -angle * ratio;
    rotateChain(angle);
    for (const pedal of pedals) pedal.rotation.z = angle;
  };
}

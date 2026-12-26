import * as T from "three";
import type { World, Point } from "../world";
import { Model, tau, type Surfaces } from "./model.ts";

const ivory = 0xe0d3b4,
  lacquer = 0x85bbad,
  black = 0x3c3a32,
  steel = 0xb8b8a8;

function pedestal(w: World, s: Surfaces, group: T.Group) {
  const base = new Model();
  base.skin(
    [
      [0, 0.205, 0.205],
      [0.022, 0.207, 0.207],
      [0.031, 0.199, 0.199],
      [0.051, 0.099, 0.099],
      [0.062, 0.087, 0.087],
    ],
    ivory,
    0,
    40,
  );
  base.ring([0, 0.018, 0], 0.206, 0.004, 0xb3a487, "y", 40);
  base.rod([0, 0.055, 0], [0, 0.113, 0], 0.065, black, 0.045);
  base.rod([0, 0.1, 0], [0, 0.585, 0], 0.03, ivory);
  base.rod([0, 0.465, 0], [0, 0.545, 0], 0.037, 0x837c6d);
  base.rod([0, 0.53, 0], [0, 0.746, 0], 0.022, steel);
  base.box([0, 0.721, 0], [0.105, 0.294, 0.102], ivory);
  base.box([0, 0.729, 0.055], [0.094, 0.24, 0.014], 0x67513b);
  base.box([0, 0.68, 0.065], [0.059, 0.121, 0.006], 0x352d26);
  base.box([0, 0.612, 0.066], [0.05, 0.009, 0.004], 0xceb685);
  base.rod([0, 0.796, 0.06], [0, 0.796, 0.074], 0.035, 0xc9b893);
  base.rod([0, 0.796, 0.064], [0, 0.796, 0.087], 0.024, black);
  base.box([0, 0.796, 0.088], [0.04, 0.008, 0.007], ivory, 0, 0.66);
  base.rod([0, 0.85, 0], [0, 1.101, 0], 0.024, black);
  base.rod([0, 0.861, 0], [0, 0.91, 0], 0.037, ivory);
  base.curve(
    [
      [0.043, 0.672, -0.046],
      [0.074, 0.463, 0],
      [0.09, 0.067, 0.024],
      [0.185, 0.032, 0.119],
      [0.241, 0.005, 0.077],
      [0.335, 0.005, -0.118],
      [0.297, 0.005, -0.323],
      [0.355, 0.005, -0.504],
    ],
    0.004,
    0x76634b,
    22,
  );
  base.mesh(s.lacquer, group);
  w.block(group.position.x, group.position.z, 0.207);
  return [0, 1, 2].map((i) => {
    const button = new Model();
    button.box([0, 0, 0], [0.04, 0.018, 0.016], i ? ivory : 0xbf492b);
    return button.mesh(s.lacquer, group, [0, 0.706 - i * 0.028, 0.075]);
  });
}

function motor(s: Surfaces, head: T.Group) {
  const cast = new Model(),
    steelwork = new Model();
  cast.rod([0, 0, -0.105], [0, 0, 0.073], 0.066, lacquer, 0.079);
  cast.ball([0, 0, -0.1], [0.067, 0.067, 0.058], lacquer, 18);
  cast.rod([0, 0, -0.048], [0, 0, -0.034], 0.072, 0x50786b);
  cast.rod([0, 0.06, -0.083], [0, 0.089, -0.083], 0.008, black);
  cast.rod([0, 0.08, -0.083], [0, 0.098, -0.083], 0.012, ivory);
  cast.rod([0, -0.127, 0], [0, -0.045, 0], 0.035, ivory);
  cast.rod([-0.042, -0.087, 0], [0.042, -0.087, 0], 0.016, steel);
  for (let i = -4; i <= 4; i++) {
    const x = 0.011 * i;
    cast.box([x, 0, -0.145 + 7 * x * x], [0.005, 0.045, 0.02], black);
  }
  // Front and rear grilles curve clear of the full propeller disc.
  for (const z of [0.106, 0.122]) steelwork.ring([0, 0, z], 0.214, 0.0036, 0x8e8f83, "z", 56);
  for (const side of [-1, 1]) {
    steelwork.ring([0, 0, 0.115 + side * 0.056], 0.063, 0.0028, steel);
    for (let i = 0; i < 52; i++) {
      const at = (r: number, z: number, k: number): Point => {
        const a = (i / 52 + k) * tau;
        return [Math.sin(a) * r, Math.cos(a) * r, 0.115 + z * side];
      };
      steelwork.curve(
        [
          at(0.045, 0.061, 0),
          at(0.086, 0.055, 0.009),
          at(0.179, 0.04, 0.016),
          at(0.21, 0.024, 0.017),
          at(0.214, 0, 0.017),
        ],
        0.00155,
        steel,
        6,
        4,
      );
    }
  }
  steelwork.rod([0, 0, 0.172], [0, 0, 0.182], 0.047, steel);
  steelwork.rod([0, 0, 0.181], [0, 0, 0.184], 0.029, 0xb86234);
  steelwork.ring([0, 0, 0.185], 0.017, 0.002, ivory);
  for (let i = 0; i < 6; i++)
    steelwork.ball(
      [0.009 * Math.cos((i * tau) / 6), 0.009 * Math.sin((i * tau) / 6), 0.185],
      [0.004, 0.004, 0.002],
      ivory,
      5,
    );
  cast.mesh(s.lacquer, head);
  steelwork.mesh(s.metal, head);
}

function rotor(head: T.Group) {
  const shape = new T.Shape();
  shape.moveTo(-0.011, 0.015);
  shape.bezierCurveTo(-0.041, 0.066, -0.084, 0.156, -0.035, 0.188);
  shape.bezierCurveTo(0.055, 0.213, 0.12, 0.12, 0.077, 0.082);
  shape.quadraticCurveTo(0.039, 0.07, 0.02, 0.014);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { bevelEnabled: false, depth: 0.003, curveSegments: 9 });
  const positions = geo.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i);
    positions.setZ(i, positions.getZ(i) + x * (0.48 - 1.85 * y) + 1.3 * x * x);
  }
  geo.computeVertexNormals();
  const color = 0x5ead99;
  const blade = new T.MeshStandardMaterial({ color, roughness: 0.38 });
  const blur = new T.MeshStandardMaterial({ color, roughness: 0.38, transparent: true, depthWrite: false });
  const rotor = new T.Group();
  head.add(rotor);
  rotor.position.z = 0.111;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const part = new T.Mesh(geo, j ? blur : blade);
      part.rotation.z = (i * tau) / 3 - j * 0.126;
      part.castShadow = !j;
      part.receiveShadow = true;
      rotor.add(part);
    }
  }
  return { rotor, blur };
}

export function fan(w: World, s: Surfaces) {
  const group = new T.Group();
  group.position.set(-1.1, 0, -81.3);
  group.rotation.y = 2.22;
  w.scene.add(group);
  const buttons = pedestal(w, s, group);
  const swivel = new T.Group(),
    head = new T.Group();
  group.add(swivel);
  swivel.position.y = 1.084;
  head.rotation.x = 0.13;
  swivel.add(head);
  motor(s, head);
  const blades = rotor(head);
  let phase = 0,
    speed = 0,
    yaw = 0.4,
    last = 0;
  return (time: number, level: number) => {
    const dt = T.MathUtils.clamp(time - last, 0, 0.25);
    last = time;
    speed = T.MathUtils.damp(speed, [0, 16, 29][level] ?? 0, level ? 2.7 : 1.62, dt);
    phase += dt * speed;
    yaw += dt * speed * 0.036;
    swivel.rotation.y = 0.704 * Math.sin(yaw);
    blades.rotor.rotation.z = phase;
    blades.blur.opacity = speed * 0.0075;
    for (let i = 0; i < blades.rotor.children.length; i++) {
      const part = blades.rotor.children[i];
      if (part && i % 4) part.visible = speed > 0.9;
    }
    buttons.forEach((button, index) => (button.position.z = index === level ? 0.069 : 0.078));
  };
}

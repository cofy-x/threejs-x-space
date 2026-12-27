import * as T from "three";
import type { World } from "../world";
import { rng } from "../surfaces";
import { Bay, painted } from "./craft";

// Several generations of utilities cross the older timber bays.
export function utilities(w: World) {
  const metal = w.mat("metal", 0x6c706a),
    insulator = 0xe1ded3;
  const f = new Bay(w, 20, -98);
  for (const s of [-1, 1]) {
    const u = 4.617 * s;
    f.box(u, 1.967, 0.176, 0.316, 0.454, 0.151, w.mat("paint", s < 0 ? 0x53594f : 0x74756a));
    f.box(u, 1.978, 0.261, 0.273, 0.409, 0.038, 0x373a35);
    f.box(u, 2.043, 0.282, 0.219, 0.175, 0.022, 0x282827);
    f.box(u, 2.087, 0.293, 0.17, 0.054, 0.009, insulator);
    for (let i = -2; i <= 2; i++)
      f.box(u + i * 0.028, 2.09, 0.301, 0.02, 0.034, 0.007, i === 2 ? 0xb44524 : 0x342f29);
    f.box(u, 2.202, 0.221, 0.369, 0.022, 0.229, metal);
    for (const side of [-1, 1]) {
      const x = u + 0.074 * side;
      f.rod([x, 2.193, 0.194], [x, 2.856, 0.194], 0.012, 0x2a2724);
      f.rod([x, 2.873, 0.154], [x, 2.873, 0.234], 0.027, insulator);
      for (let j = 0; j < 15; j++) {
        const v = j / 15,
          a = (j + 1) / 15;
        f.rod(
          [x * (1 - v), 2.882 - 0.088 * Math.sin(v * 3.14) + side * 0.022, 0.224],
          [x * (1 - a), 2.882 - 0.088 * Math.sin(a * 3.14) + side * 0.022, 0.224],
          0.008,
          0x292623,
        );
      }
    }
  }
  const tap = new Bay(w, 14.7, -91.341, Math.PI * 0.5);
  const stone = w.mat("stone", 0x918f86);
  tap.rod([0, 0.126, 0.164], [0, 1.106, 0.164], 0.027, metal);
  tap.rod([0, 1.083, 0.164], [0, 1.083, 0.386], 0.028, metal);
  tap.rod([0, 1.086, 0.382], [0, 1.017, 0.382], 0.031, metal);
  tap.rod([0, 1.097, 0.311], [0, 1.161, 0.311], 0.015, 0x906340);
  tap.rod([-0.067, 1.16, 0.311], [0.067, 1.16, 0.311], 0.012, 0x835437);
  tap.box(0, 0.528, 0.38, 0.723, 0.087, 0.568, stone);
  for (const s of [-1, 1]) {
    tap.box(s * 0.324, 0.671, 0.383, 0.076, 0.218, 0.568, stone);
    tap.box(s * 0.267, 0.274, 0.38, 0.118, 0.519, 0.353, w.mat("brick", 0x878680));
    tap.box(0, 0.671, 0.383 + s * 0.246, 0.602, 0.221, 0.076, stone);
  }
  tap.box(0.216, 0.806, 0.615, 0.151, 0.044, 0.096, 0xb8a67e);
  w.wall(15.103, -91.341, 0.58, 0.733);
  // Plaster from partial wall repairs leaves the original grey bricks visible below.
  const random = rng(264);
  const map = painted(256, 512, (c) => {
    c.fillStyle = "#b3aa96";
    c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 20500; i++) {
      c.fillStyle = i % 3 ? "#bda68e44" : "#5f544c29";
      c.fillRect(random() * 256, random() * 512, 1, random() * 4);
    }
    c.globalCompositeOperation = "destination-out";
    for (let j = 0; j < 125; j++) {
      const x = random() * 256,
        y = j < 20 ? random() * 512 : j % 2 ? 487 : 8;
      const r = 5 + random() * 20;
      for (let k = 0; k < 65; k++)
        c.fillRect(
          x + r * (random() - 0.5),
          y + r * (random() - 0.5),
          random() * 13,
          random() * 13,
        );
    }
    for (let i = 0; i < 51; i++) c.fillRect(0, i * 10, random() * 40, 10);
  });
  const coat = new T.MeshStandardMaterial({ map, roughness: 1, alphaTest: 0.49 });
  function patch(x: number, y: number, z: number, b: number, h: number, yaw: number) {
    const mesh = new T.Mesh(new T.PlaneGeometry(b, h), coat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    w.scene.add(mesh);
  }
  patch(14.71, 1.536, -91.341, 0.797, 2.018, Math.PI / 2);
  patch(25.292, 1.172, -93.706, 0.742, 1.493, -Math.PI / 2);
  patch(21.142, 1.368, -84.239, 1.095, 1.483, Math.PI);
  for (const t of [0, 1]) {
    const x = 20.887 + 0.346 * t;
    w.box([x, 1.319, -84.245], [0.268, 0.354, 0.013], 0xcabda4, 0, 0, 0.094 * t - 0.045);
    for (let j = 0; j < 12; j++)
      w.box(
        [x, 1.452 - j * 0.021, -84.254],
        [j === 0 ? 0.154 : 0.218, j === 0 ? 0.017 : 0.005, 0.004],
        j === 0 ? 0x923326 : 0x8c8075,
      );
  }
}

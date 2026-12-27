import { indoorContacts } from "./contacts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Point, World } from "../world";
import { lamp, painted, picture } from "./craft";
import { dinner, mug, stove, thermos, vessel } from "./dinner";

function inkMountain(c: CanvasRenderingContext2D) {
  const g = c.createLinearGradient(0, 0, 0, 295);
  g.addColorStop(0, "#b6b8ac");
  g.addColorStop(0.27, "#ecddc8");
  g.addColorStop(1, "#ecdfc7");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 295);
  c.fillStyle = "#ce5631";
  c.beginPath();
  c.arc(335, 96, 42, 0, Math.PI * 2);
  c.fill();
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.moveTo(0, 295);
    for (let x = 0; x <= 512; x++) {
      const y =
        72 +
        j * 51 +
        35 * Math.sin(x * 0.014 + j) +
        20 * Math.sin(x * 0.033 + 2 * j) +
        9 * Math.cos(0.1 * x + j) +
        6 * Math.cos(x * 13.8);
      c.lineTo(x, y);
    }
    c.lineTo(512, 295);
    c.closePath();
    c.fillStyle = ["#a1a198", "#727a76", "#515b59", "#2b3535"][j] ?? "#2b3535";
    c.fill();
  }
  for (let j = 0; j < 26; j++) {
    c.fillStyle = "#202d2c";
    const x = 16 + j * 4,
      h = 100 + 34 * Math.sin(j * 12.34);
    c.fillRect(x, 295 - h, 2, h);
    for (let i = 0; i < 9; i++) c.fillRect(x - i, 295 - h + 4 * i, i * 2 + 2, 2.8);
  }
}

function calendar(w: World, x: number, z: number) {
  const map = painted(512, 736, (c) => {
    inkMountain(c);
    c.fillStyle = "#eee4ce";
    c.fillRect(0, 295, 512, 441);
    c.textAlign = "center";
    c.font = "bold 41px serif";
    c.fillStyle = "#ac3021";
    c.fillText("1992   十一月", 256, 351);
    c.fillRect(34, 367, 444, 3);
    c.font = "bold 34px sans-serif";
    for (let i = 0; i < 37; i++) {
      c.fillStyle = i % 7 === 0 ? "#b32c1e" : "#312820";
      c.fillText(
        i < 7 ? "日一二三四五六".charAt(i) : String(i - 6),
        66 + (i % 7) * 63,
        413 + Math.floor(i / 7) * 55,
      );
    }
  });
  w.box([x, 2.212, z], [0.53, 0.755, 0.027], 0xbdb098);
  picture(w, [x, 2.212, z + 0.015], 0.524, 0.747, map);
  w.box([x, 2.595, z + 0.009], [0.552, 0.022, 0.021], 0x73593e);
  for (const s of [-1, 1]) w.rod([x, 2.752, z], [x + 0.181 * s, 2.592, z], 0.003, 0x76543c);
  w.ball([x, 2.752, z], [0.018, 0.018, 0.039], 0x65523e);
}

function familyPhoto(w: World, x: number, y: number, z: number) {
  const map = painted(384, 288, (c) => {
    c.fillStyle = "#dad0b8";
    c.fillRect(0, 0, 384, 288);
    c.fillStyle = "#9f9883";
    c.fillRect(25, 21, 334, 246);
    c.fillStyle = "#8a8273";
    c.fillRect(25, 218, 334, 49);
    c.save();
    c.beginPath();
    c.rect(25, 21, 334, 246);
    c.clip();
    for (let i = 0; i < 5; i++) {
      const px = [92, 201, 299, 250, 141][i] ?? 0,
        py = [115, 88, 102, 168, 173][i] ?? 0;
      function oval(dx: number, dy: number, rx: number, ry: number, color: string) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(px + dx, py + dy, rx, ry, 0, 0, 6.283);
        c.fill();
      }
      const suit = ["#5c5647", "#27251f", "#463d36", "#76644f", "#393327"][i] ?? "#393327";
      oval(0, 134, 66, 94, suit);
      oval(0, 3, 37, 48, "#231f19");
      oval(0, 9, 31, 41, "#d2ab89");
      oval(-3, -25, 32, 17, "#29231a");
      oval(-13, 6, 6, 2, "#413428");
      oval(13, 6, 6, 2, "#413428");
      oval(0, 32, 9, 2, "#804f39");
      oval(3, 19, 4, 3, "#b08b6a");
      for (let j = 0; j < 5; j++) oval(0, 62 + j * 21, 2, 2, "#d0b99d");
    }
    c.restore();
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? "#c5ab913c" : "#29241b26";
      c.fillRect(192 + 191 * Math.sin(i * 14.232), 144 + 144 * Math.cos(i * 53.963), 2, 2);
    }
  });
  const b = 0.706;
  w.box([x, y, z], [b, b * 0.79, 0.045], w.mat("wood", 0x593427));
  w.box([x, y, z + 0.025], [b - 0.054, b * 0.79 - 0.053, 0.021], 0xb59a62);
  picture(w, [x, y, z + 0.037], b - 0.069, b * 0.79 - 0.068, map);
}

function clock(w: World) {
  const x = 19.369,
    y = 2.463,
    z = -103.564;
  w.box([x, y - 0.227, z - 0.05], [0.406, 0.832, 0.158], w.mat("wood", 0x593427));
  w.box([x, y - 0.45, z + 0.043], [0.289, 0.333, 0.018], 0x332419);
  w.box([x, y - 0.629, z + 0.01], [0.466, 0.054, 0.188], w.mat("wood", 0x593427));
  w.rod([x, y, z + 0.04], [x, y, z + 0.082], 0.199, 0x715237);
  const dial = painted(256, 256, (c) => {
    c.fillStyle = "#473a2b";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#d1be87";
    c.beginPath();
    c.arc(128, 128, 127, 0, 6.29);
    c.fill();
    c.fillStyle = "#eae2ce";
    c.beginPath();
    c.arc(128, 128, 121, 0, 6.29);
    c.fill();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 27px serif";
    c.fillStyle = "#342e26";
    for (let i = 1; i <= 60; i++) {
      const a = (i * Math.PI) / 30;
      c.fillRect(127 + 114 * Math.sin(a), 126 - 114 * Math.cos(a), 2, 4);
      if (i % 5 === 0) c.fillText(String(i / 5), 128 + 93 * Math.sin(a), 128 - 93 * Math.cos(a));
    }
  });
  picture(w, [x, y, z + 0.083], 0.362, 0.362, dial);
  const hands = [0.083, 0.126, 0.142].map((length, i) => {
    const hand = new T.Mesh(
      new T.BoxGeometry(i === 0 ? 0.013 : i === 1 ? 0.009 : 0.003, length, 0.006).translate(
        0,
        length * 0.42,
        0,
      ),
      new T.MeshStandardMaterial({ color: i === 2 ? 0xa83327 : 0x211f1b }),
    );
    hand.position.set(x, y, z + 0.089 + i * 0.007);
    w.scene.add(hand);
    return hand;
  });
  const pendulum = new T.Group();
  pendulum.position.set(x, y - 0.245, z + 0.061);
  const brass = w.mat("metal", 0xb99254);
  const bob = new T.Mesh(
    new T.CylinderGeometry(0.056, 0.056, 0.027, 24).rotateX(Math.PI / 2),
    brass,
  );
  bob.position.y = -0.253;
  const rod = new T.Mesh(new T.BoxGeometry(0.013, 0.254, 0.014), brass);
  rod.position.y = -0.127;
  pendulum.add(rod, bob);
  w.scene.add(pendulum);
  return (time: number) => {
    const t = 4.5 * 3600 + time;
    hands.forEach((hand, i) => {
      hand.rotation.z =
        i === 0
          ? (-t * Math.PI) / 21600
          : i === 1
            ? (-t * Math.PI) / 1800
            : (-Math.floor(t) * Math.PI) / 30;
    });
    pendulum.rotation.z = 0.19 * Math.sin(time * Math.PI);
  };
}

function padded(w: World, at: Point, scale: Point, color: number, r = 0.057, tilt = 0) {
  const m = new T.Mesh(new RoundedBoxGeometry(...scale, 3, r), w.mat("fabric", color));
  m.position.set(...at);
  m.rotation.z = tilt;
  m.castShadow = m.receiveShadow = true;
  w.scene.add(m);
  return m;
}

function chair(w: World, x: number, z: number, seat = false, coat = false) {
  const wood = w.mat("wood", 0x623928);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      w.box([x + s * 0.195, 0.476, z + t * 0.182], [0.036, 0.441, 0.036], wood);
    w.box([x + s * 0.195, 0.926, z - 0.214], [0.036, 0.566, 0.038], wood, 0, -0.103);
    w.box([x, 0.417, z + s * 0.18], [0.393, 0.026, 0.032], wood);
    w.box([x + s * 0.195, 0.372, z], [0.034, 0.027, 0.381], wood);
  }
  w.box([x, 0.685, z], [0.472, 0.047, 0.441], wood);
  w.box([x, 1.132, z - 0.233], [0.432, 0.149, 0.031], wood, 0, -0.103);
  for (const t of [-1, 0, 1])
    w.box([x + t * 0.092, 0.899, z - 0.213], [0.042, 0.363, 0.024], wood, 0, -0.103);
  if (seat) padded(w, [x, 0.725, z], [0.438, 0.048, 0.411], 0x803934, 0.019);
  else w.wall(x, z, 0.467, 0.418);
  if (coat) {
    padded(w, [x, 0.861, z - 0.319], [0.51, 0.757, 0.176], 0x3b403b, 0.101);
    padded(w, [x, 1.201, z - 0.246], [0.482, 0.112, 0.247], 0x41443b, 0.067);
    padded(w, [x, 1.145, z - 0.129], [0.246, 0.197, 0.092], 0x434438);
    for (const t of [-1, 1]) {
      padded(
        w,
        [x + t * 0.283, 0.874, z - 0.203],
        [0.151, 0.683, 0.182],
        0x3b403b,
        0.091,
        t * 0.109,
      );
      padded(w, [x + t * 0.313, 1.04, z - 0.185], [0.15, 0.139, 0.185], 0x41443b);
    }
  }
}

function television(w: World) {
  const x = 20.15,
    z = -103.439;
  const wood = w.mat("wood", 0x603829);
  w.box([x, 0.633, z], [1.044, 0.711, 0.496], wood);
  for (const s of [-1, 1]) {
    w.box([x + s * 0.247, 0.632, z + 0.258], [0.469, 0.648, 0.037], 0x46291c);
    w.box([x + s * 0.247, 0.63, z + 0.278], [0.421, 0.593, 0.018], wood);
    w.rod([x + s * 0.069, 0.822, z + 0.277], [x + s * 0.069, 0.822, z + 0.314], 0.021, 0xaf8547);
  }
  w.box([x, 0.993, z], [1.074, 0.052, 0.554], wood);
  w.wall(x, z, 1.072, 0.63);
  w.box([x, 1.314, z], [0.853, 0.57, 0.437], 0x372a20);
  w.box([x, 1.314, z + 0.221], [0.827, 0.547, 0.031], 0xb5a693);
  w.box([x, 1.314, z + 0.241], [0.804, 0.526, 0.029], 0x211f1b);
  w.box([x - 0.057, 1.314, z + 0.258], [0.643, 0.484, 0.023], 0x554e41);
  for (let i = 0; i < 29; i++)
    w.box([x + 0.324, 1.345 + i * 0.007, z + 0.264], [0.114, 0.003, 0.012], 0x766e61);
  for (const y of [1.14, 1.268]) {
    w.rod([x + 0.322, y, z + 0.252], [x + 0.322, y, z + 0.291], 0.049, 0xb1a386);
    w.rod([x + 0.322, y, z + 0.277], [x + 0.322, y, z + 0.312], 0.038, 0x3b3931);
    w.box([x + 0.322, y, z + 0.315], [0.012, 0.065, 0.01], 0x867754, 0, 0, 0.64);
  }
  const screen = new T.PlaneGeometry(0.622, 0.454, 32, 18),
    p = screen.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 0.311,
      v = p.getY(i) / 0.227;
    p.setXYZ(
      i,
      p.getX(i) * (1 - 0.061 * v ** 6),
      p.getY(i) * (1 - 0.074 * u ** 6),
      0.039 * (1 - u * u) * (1 - v * v),
    );
  }
  const map = painted(512, 295, inkMountain);
  const m = new T.Mesh(
    screen,
    new T.MeshBasicMaterial({ map, color: new T.Color(0.563, 0.84, 1.41) }),
  );
  m.position.set(x - 0.057, 1.314, z + 0.271);
  w.scene.add(m);
  w.glow([x - 0.064, 1.295, z + 0.321], 0x7ec1ff, 0.919, 0.142);
  const fabric = w.mat("fabric", 0xe1d3b6);
  w.box([x, 1.617, z], [0.912, 0.026, 0.492], fabric);
  for (let i = 0; i < 20; i++) {
    const u = x - 0.43 + 0.045 * i;
    w.ball([u, 1.598, z + 0.244], [0.054, 0.056, 0.018], fabric);
    w.ball([u, 1.604, z + 0.253], [0.021, 0.019, 0.006], 0x8f755a);
  }
  thermos(w, x - 0.291, 1.63, z);
  mug(w, x + 0.241, 1.63, z + 0.074);
  return (time: number) => {
    const flash = 0.641 + 0.057 * Math.sin(27 * time) + 0.073 * Math.cos(time * 3);
    m.material.color.setRGB(0.81 * flash, 1.23 * flash, 2.22 * flash);
  };
}

function cabinet(w: World) {
  const wooden = w.mat("wood", 0x603829),
    drawer = w.mat("wood", 0x80523b);
  const pane = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.142,
    color: 0xb0bbaa,
    roughness: 0.156,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const x = 21.319 + i * 0.73,
      z = -103.421;
    w.box([x, 1.361, z - 0.19], [0.725, 2.117, 0.058], wooden);
    w.box([x, 0.732, z], [0.727, 0.956, 0.441], wooden);
    w.box([x, 2.467, z], [0.733, 0.075, 0.487], wooden);
    for (let j = 0; j < 3; j++) {
      const y = 0.469 + 0.275 * j;
      w.box([x, y, z + 0.248], [0.657, 0.241, 0.037], drawer);
      w.box([x, y, z + 0.292], [0.149, 0.027, 0.042], 0xb99455);
      w.box([x, y + 0.079, z + 0.268], [0.582, 0.007, 0.006], 0x543627);
    }
    for (const t of [-1, 1]) {
      w.box([x + t * 0.339, 1.817, z], [0.053, 1.276, 0.45], wooden);
      w.box([x + t * 0.317, 1.812, z + 0.243], [0.05, 1.218, 0.048], drawer);
    }
    for (let j = 0; j < 4; j++) {
      const y = 1.211 + 0.397 * j;
      w.box([x, y, z], [0.639, 0.027, 0.455], wooden);
      if (j === 3) continue;
      for (let l = 0; l < 3; l++) {
        const a = x + (l - 1) * 0.192;
        if ((j + i) % 3 === 0) mug(w, a, y + 0.014, z + 0.043);
        else if ((j + i) % 3 === 1) {
          w.rod([a, y + 0.014, z], [a, y + 0.196, z], 0.065, 0xb48a55);
          w.rod([a, y + 0.051, z], [a, y + 0.156, z], 0.067, l === 1 ? 0xa9382b : 0xdcd4b9);
          w.rod([a, y + 0.196, z], [a, y + 0.202, z], 0.069, 0xb49a69);
        } else {
          for (let k = 0; k < 4; k++)
            w.rod(
              [a, y + 0.014 + 0.034 * k, z],
              [a, y + 0.067 + 0.034 * k, z],
              0.039,
              0xe0d7c7,
              0.07,
            );
        }
      }
    }
    w.box([x, 1.811, z + 0.238], [0.618, 1.162, 0.01], pane);
  }
  w.wall(22.043, -103.421, 2.202, 0.489);
}

function radio(w: World) {
  const x = 23.822,
    z = -103.023;
  w.box([x, 0.65, z], [0.862, 0.792, 0.462], w.mat("wood", 0x603829));
  w.wall(x, z, 0.873, 0.467);
  w.box([x, 1.223, z], [0.611, 0.365, 0.177], 0x423428);
  w.box([x, 1.218, z + 0.084], [0.586, 0.338, 0.028], 0xb09f7e);
  w.box([x - 0.087, 1.218, z + 0.103], [0.366, 0.285, 0.018], 0x47433a);
  for (let i = 0; i < 26; i++)
    w.box([x - 0.087, 1.081 + i * 0.011, z + 0.117], [0.345, 0.004, 0.014], 0x927e59);
  for (let i = 0; i < 2; i++)
    w.rod(
      [x + 0.191, 1.14 + i * 0.121, z + 0.104],
      [x + 0.191, 1.14 + i * 0.121, z + 0.135],
      0.043,
      0x35312b,
    );
  for (const t of [-1, 1]) w.box([x + t * 0.189, 1.449, z], [0.024, 0.109, 0.022], 0x37322a);
  w.box([x, 1.499, z], [0.411, 0.027, 0.031], 0x37322a);
  w.rod([x + 0.268, 1.393, z], [x + 0.493, 1.991, z - 0.154], 0.006, 0xb7b8b1);
}

function kitchen(w: World) {
  const stone = w.mat("stone", 0xb7aa91),
    wood = w.mat("wood", 0x905029);
  const x = 15.339,
    z = -100.174;
  w.box([x, 0.679, z], [0.603, 0.863, 2.468], wood);
  w.box([x, 1.11, z], [0.688, 0.065, 2.534], stone);
  w.wall(x, z, 0.702, 2.543);
  for (let i = 0; i < 4; i++) {
    w.box([x + 0.32, 0.709, z - 0.911 + i * 0.608], [0.031, 0.711, 0.56], 0x623928);
    w.box([x + 0.341, 0.709, z - 0.911 + i * 0.608], [0.012, 0.631, 0.481], wood);
    w.rod(
      [x + 0.348, 0.93, z - 0.728 + i * 0.608],
      [x + 0.381, 0.93, z - 0.728 + i * 0.608],
      0.027,
      0xba924d,
    );
  }
  w.box([x, 1.162, z + 0.308], [0.541, 0.052, 0.82], w.mat("wood", 0xd2af7d));
  w.rod([x - 0.119, 1.215, z - 0.009], [x - 0.176, 1.215, z + 0.649], 0.029, 0xab8150);
  for (let j = 0; j < 15; j++) {
    const px = x + 0.023 + 0.113 * (j % 2),
      pz = z + 0.009 + 0.092 * Math.floor(j / 2);
    w.rod([px, 1.19, pz], [px, 1.193, pz], 0.047, 0xede0c9);
  }
  vessel(
    w,
    [x, 1.146, z - 0.621],
    [
      [0, 0],
      [0.121, 0.002],
      [0.211, 0.062],
      [0.224, 0.17],
      [0.211, 0.17],
      [0.176, 0.071],
      [0, 0.023],
    ],
    w.mat("metal", 0x514e49),
  );
  w.rod([x, 1.272, z - 0.621], [x, 1.277, z - 0.621], 0.202, 0xaaa294);
  for (let i = 0; i < 21; i++)
    w.ball(
      [x + 0.149 * Math.sin(i * 3.461), 1.275, z - 0.621 + 0.115 * Math.cos(i)],
      [0.027, 0.014, 0.029],
      0xe0d9c7,
    );
  w.smoke([x, 1.29, z - 0.621], "steam", 0.84);
  mug(w, x, 1.141, z + 0.911);
  thermos(w, x - 0.18, 1.141, z + 0.97);
  w.box([15.169, 1.929, z - 0.085], [0.378, 0.047, 1.901], wood);
  for (let j = 0; j < 6; j++) mug(w, 15.212, 1.953, z - 0.804 + j * 0.276);
}

export function room(w: World) {
  lamp(w, 18.116, 2.363, -101.356, 3.281, 0.194, 6.1);
  lamp(w, 22.046, 2.548, -100.643, 3.281, 0.143, 4.6);
  dinner(w);
  stove(w);
  kitchen(w);
  const tick = clock(w),
    pictureTube = television(w);
  cabinet(w);
  radio(w);
  chair(w, 21.6, -101.5, true);
  chair(w, 17.854, -102.158, false, true);
  chair(w, 18.327, -102.179);
  calendar(w, 18.424, -103.567);
  familyPhoto(w, 17.161, 2.181, -103.637);
  indoorContacts(w);
  // Cream crochet antimacassars on the sofa and a power lead under the television.
  const lace = painted(128, 128, (c) => {
    c.fillStyle = "#e6d2ad";
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const dx = i * 16 + 8,
          dy = j * 16 + 8;
        c.strokeStyle = "#efdebd";
        c.lineWidth = 4.9;
        c.beginPath();
        c.arc(dx, dy, 7.9, 0, 6.3);
        c.stroke();
        if ((i + j) % 3 === 0) c.fillRect(dx - 5, dy - 5, 10, 10);
      }
  });
  lace.wrapT = lace.wrapS = T.RepeatWrapping;
  lace.repeat.set(3, 2);
  const crochet = new T.MeshStandardMaterial({
    map: lace,
    side: T.DoubleSide,
    roughness: 1,
    alphaTest: 0.35,
  });
  for (let i = 0; i < 3; i++) {
    const shape = new T.PlaneGeometry(0.491, 0.538, 14, 21);
    const p = shape.getAttribute("position");
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = p.getY(j) / 0.538 + 0.5;
      p.setXYZ(
        j,
        v < 0.56 ? -0.033 * v + 0.008 * Math.sin(u * 45) : -0.021 + (0.275 * (v - 0.56)) / 0.44,
        Math.min(0.296, v * 0.525) + 0.009 * Math.sin(v * 5),
        u,
      );
    }
    shape.computeVertexNormals();
    const cloth = new T.Mesh(shape, crochet);
    cloth.position.set(24.646, 1.081, -101.52 + 0.686 * i);
    w.scene.add(cloth);
  }
  for (let i = 0; i < 14; i++) {
    const a = i / 14,
      b = (i + 1) / 14;
    w.rod(
      [20.44 + 0.287 * a, 1.179 - 0.446 * a - 0.39 * Math.sin(a * Math.PI), -103.627],
      [20.44 + 0.287 * b, 1.179 - 0.446 * b - 0.39 * Math.sin(b * Math.PI), -103.627],
      0.008,
      0x271d18,
    );
  }
  w.box([20.727, 0.733, -103.616], [0.089, 0.121, 0.024], 0xc2ae92);
  for (const s of [-1, 1])
    w.box([20.727 + s * 0.013, 0.754, -103.601], [0.005, 0.018, 0.007], 0x2f2924, 0, 0, s * 0.3);

  w.box([24.523, 0.461, -100.827], [0.859, 0.354, 2.312], w.mat("wood", 0x542e24));
  w.wall(24.523, -100.827, 0.854, 2.309);
  padded(w, [24.793, 0.942, -100.827], [0.291, 0.861, 2.312], 0x764633, 0.115, -0.145);
  for (let i = 0; i < 3; i++)
    padded(w, [24.39, 0.682, -101.525 + i * 0.687], [0.746, 0.171, 0.676], 0x976142, 0.093);
  for (const s of [-1, 1])
    padded(w, [24.474, 0.762, -100.827 + s * 1.081], [0.932, 0.431, 0.217], 0x764633, 0.11);
  padded(w, [24.445, 0.849, -100.156], [0.482, 0.141, 0.618], 0x49635a, 0.082);
  padded(w, [24.394, 0.966, -100.162], [0.451, 0.145, 0.544], 0x788c7a, 0.071);
  for (const s of [-1, 1]) {
    w.ball([24.29 + s * 0.087, 0.305, -99.39], [0.122, 0.119, 0.27], 0x4c4539);
    w.ball([24.29 + s * 0.087, 0.367, -99.426], [0.088, 0.031, 0.129], 0x211c13);
  }
  return (time: number) => {
    tick(time);
    pictureTube(time);
  };
}

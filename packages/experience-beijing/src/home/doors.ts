import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Point, World } from "../world";
import { Bay, lamp, painted, picture, roof } from "./craft";
import { rng } from "../surfaces";

// Paint damage is registered on the wood in hinge-local space. Each board
// has a separate grain trajectory and chipping at its wet lower edge.
function vermilion(side: number) {
  const random = rng(92 + side);
  const map = painted(512, 1024, (c) => {
    c.fillStyle = "#9f3625";
    c.fillRect(0, 0, 512, 1024);
    const pw = 512 / 6;
    for (let j = 0; j < 6; j++) {
      const u = j * pw;
      c.fillStyle = j % 2 ? "#68180f2b" : "#c98d5d12";
      c.fillRect(u, 0, pw, 1024);
      const x0 = u + pw * random(),
        y0 = 1024 * random();
      for (let i = 0; i < 900; i++) {
        const x = u + random() * pw,
          y = random() * 1024;
        c.beginPath();
        c.strokeStyle = i % 2 ? "#b9987124" : "#481c141c";
        c.lineWidth = 0.18 + 0.71 * random();
        for (let k = 0; k < 33; k++) {
          const v = y + k * 3;
          const knot = Math.exp(-(((x - x0) * 0.075) ** 2 + ((v - y0) * 0.024) ** 2));
          c.lineTo(
            x + Math.sign(x - x0) * 4 * knot + 0.55 * Math.cos(0.071 * v + j) + 0.31 * random(),
            v,
          );
        }
        c.stroke();
      }
      for (let i = 0; i < 190; i++) {
        let x = u + (i % 2 ? pw - 1 : 1) + (random() - 0.5) * 5,
          y = random() * 1024;
        c.fillStyle = i % 3 ? "#69352290" : "#d3975e96";
        for (let k = 0; k < 4; k++) {
          c.fillRect(x, y, 0.5 + random() * 1.5, 1 + random() * 4);
          x += random() - 0.5;
          y += random() * 4;
        }
      }
      for (let i = 0; i < 35; i++) {
        let x = u + random() * pw,
          y = i < 12 ? 1021 - random() * 37 : random() * 1024;
        const n = i < 12 ? 52 : 9;
        for (let k = 0; k < n; k++) {
          c.fillStyle = k % 3 ? "#522f1b7a" : "#bd845a86";
          c.fillRect(x, y, 1 + random() * 2, random() * 3);
          x += (random() - 0.5) * 3;
          y += (random() - 0.62) * 5;
        }
      }
    }
    const worn = c.createRadialGradient(430, 574, 37, 430, 574, 144);
    worn.addColorStop(0, "#3c1a1371");
    worn.addColorStop(1, "#76362a00");
    c.fillStyle = worn;
    c.fillRect(0, 0, 512, 1024);
    const age = c.createLinearGradient(0, 0, 0, 1024);
    age.addColorStop(0, "#2e1714a6");
    age.addColorStop(0.18, "#9a482200");
    age.addColorStop(0.67, "#915d2200");
    age.addColorStop(0.93, "#351b1068");
    age.addColorStop(1, "#24160cb2");
    c.fillStyle = age;
    c.fillRect(0, 0, 512, 1024);
  });
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.002, roughness: 0.72 });
}

function leaf(w: World, at: Point, s: number, front: boolean) {
  const g = new T.Group();
  w.scene.add(g);
  g.position.set(...at);
  const width = front ? 1.35 : 0.994,
    h = front ? 2.23 : 2.33,
    base = front ? 0.27 : 0.187;
  const timber: T.BufferGeometry[] = [],
    iron: T.BufferGeometry[] = [];
  function board(x: number, y: number, z: number, l: number, h: number, d: number, metal = false) {
    const b = new RoundedBoxGeometry(l, h, d, 1, 0.005);
    b.translate(x * s, y, z);
    (metal ? iron : timber).push(b);
  }
  const n = front ? 7 : 6;
  for (let i = 0; i < n; i++)
    board((width * (i + 0.5)) / n, base + h / 2, 0, width / n + 0.0007, h, 0.078);
  for (const y of [base + 0.15, base + h - 0.17, base + h * 0.45]) {
    board(width * 0.5, y, -0.07, width + 0.008, 0.126, 0.062);
    board(0.116, y, -0.11, 0.256, 0.073, 0.018, true);
    for (const x of [0.11, width - 0.11, width * 0.5]) {
      const pin = new T.SphereGeometry(0.023, 9, 5).toNonIndexed().scale(1, 1, 0.65);
      pin.translate(x * s, y, 0.04);
      iron.push(pin);
    }
  }
  if (front) {
    for (const z of [-0.06, 0.06]) {
      for (const x of [0.06, 0.675, 1.29]) board(x, 1.385, z, 0.09, 2.21, 0.05);
      for (const y of [0.35, 1.17, 2.4]) board(0.675, y, z, 1.34, 0.15, 0.05);
      board(1.2, 1.32, z * 1.16, 0.049, 0.214, 0.049, true);
    }
  } else {
    board(0.68, 1.49, -0.123, 0.11, 0.19, 0.063, true);
    board(0.74, 1.49, -0.151, 0.41, 0.067, 0.054);
  }
  const timberShape = mergeGeometries(timber);
  const position = timberShape.getAttribute("position"),
    uv = timberShape.getAttribute("uv");
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, Math.abs(position.getX(i)) / width, (position.getY(i) - base) / h);
  const wood = new T.Mesh(timberShape, front ? w.mat("paint", 0x66422a) : vermilion(s));
  wood.castShadow = wood.receiveShadow = true;
  g.add(wood);
  const bronze = w.mat("metal", 0x927048);
  const ring = new T.Group();
  if (!front) {
    const x = s * (width - 0.163),
      y = 1.33;
    for (const [r, z] of [
      [0.12, 0.041],
      [0.102, 0.057],
      [0.058, 0.069],
    ] as const) {
      const badge = new T.CylinderGeometry(r * 0.93, r, 0.019, 12)
        .rotateX(Math.PI / 2)
        .toNonIndexed();
      badge.translate(x, y, z);
      iron.push(badge);
    }
    iron.push(new T.SphereGeometry(0.046, 10, 6).toNonIndexed().translate(x, y, 0.093));
    for (let i = 0; i < 10; i++) {
      const a = i * 0.2 * Math.PI;
      iron.push(
        new T.SphereGeometry(0.009, 6, 4)
          .toNonIndexed()
          .translate(x + Math.sin(a) * 0.084, y + Math.cos(a) * 0.084, 0.07),
      );
    }
    const ringMesh = new T.Mesh(new T.TorusGeometry(0.094, 0.013, 8, 28), bronze);
    ringMesh.position.y = -0.094;
    ring.position.set(x, y, 0.119);
    ring.add(ringMesh);
    g.add(ring);
  }
  g.add(new T.Mesh(mergeGeometries(iron), bronze));
  let speed = 0,
    last = 0,
    angle = 0;
  return (dt: number, fraction: number) => {
    g.rotation.y = fraction * s * (front ? 1.57 : 1.52);
    if (front) return;
    speed += Math.abs(last - fraction) * 2.1;
    last = fraction;
    speed -= angle * 142 * dt;
    speed *= Math.exp(-3 * dt);
    angle += dt * speed;
    if (angle < 0) {
      angle = 0;
      speed *= -0.51;
    }
    ring.rotation.x = -angle;
  };
}

function screen(w: World) {
  const f = new Bay(w, 24, -87);
  const outer = w.mat("brick", 0x878680);
  const stone = w.mat("stone", 0x918f86);
  const dark = w.mat("tile", 0x515250);
  w.wall(24, -87, 4, 0.56);
  f.box(0, 1.22, 0, 4, 2.44, 0.32, outer);
  f.box(0, 0.26, 0, 4.04, 0.52, 0.49, stone);
  f.box(0, 1.425, 0.161, 3.44, 1.62, 0.028, w.mat("plaster", 0xc2b7a6));
  for (const y of [0.095, 0.41, 0.55, 2.26, 2.4]) {
    f.box(0, y, 0, 4.115, 0.074, 0.544, dark);
    f.box(0, y + 0.055, 0, 4.065, 0.044, 0.469, stone);
  }
  for (const s of [-1, 1]) {
    f.box(1.854 * s, 1.42, 0, 0.29, 1.63, 0.45, outer);
    f.box(1.687 * s, 1.42, 0.196, 0.06, 1.63, 0.054, dark);
    f.box(0, 1.42 + s * 0.75, 0.184, 3.4, 0.061, 0.069, dark);
    for (const t of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const u = 1.625 - i * 0.065;
        f.box(s * u, 1.42 + t * (u - 1.08), 0.204, 0.045, 0.27, 0.073, dark);
        f.box(s * (u - 0.113), 1.42 + t * (u - 0.965), 0.204, 0.22, 0.045, 0.073, dark);
      }
    }
  }
  for (let i = 0; i < 3; i++)
    f.box(
      0,
      1.42,
      0.193 + i * 0.025,
      0.852 - i * 0.096,
      0.852 - i * 0.096,
      0.06,
      i % 2 ? stone : dark,
      0,
      0.7854,
    );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    f.box(
      0.199 * Math.sin(a),
      1.42 + 0.199 * Math.cos(a),
      0.277,
      0.129,
      0.129,
      0.084,
      stone,
      0,
      -a + 0.7854,
    );
  }
  f.rod([0, 1.42, 0.255], [0, 1.42, 0.342], 0.115, stone, 0.079);
  roof(f, 4.26, 0.895, 2.61, 0.35);
}

function gate(w: World) {
  const f = new Bay(w, 24, -84);
  const stone = w.mat("stone", 0x807f78),
    upper = w.mat("stone", 0xa29d91),
    snow = w.mat("snow", 0xf4f5f4);
  const dark = w.mat("wood", 0x472920),
    red = w.mat("paint", 0x7e2e21),
    brick = w.mat("brick", 0x837e75);
  f.box(0, 0.041, 0.05, 2.77, 0.118, 1.1, stone);
  f.box(0, 0.13, 0, 2.25, 0.1, 0.24, dark);
  for (const s of [-1, 1]) {
    f.box(s * 1.53, 1.51, -0.085, 0.736, 3.02, 1.11, brick);
    f.box(s * 1.53, 0.282, -0.085, 0.845, 0.58, 1.197, stone);
    f.box(s * 1.52, 2.59, 0.206, 0.794, 0.177, 0.681, stone);
    f.box(s * 1.52, 2.77, 0.206, 0.903, 0.105, 0.756, upper);
    f.box(s * 1.093, 1.326, 0.041, 0.177, 2.5, 0.311, red);
    f.box(s * 1.015, 1.282, 0.128, 0.047, 2.42, 0.17, dark);
    f.rod([s, 0, -0.044], [s, 2.61, -0.044], 0.052, dark);
    // Stone drum and stepped base, with a hollow relief disc on each face.
    const x = s * 1.139;
    w.wall(24 + x, -83.55, 0.344, 0.69);
    f.box(x, 0.284, 0.381, 0.38, 0.37, 0.713, stone);
    f.box(x, 0.451, 0.38, 0.405, 0.088, 0.768, upper);
    f.box(x, 0.159, 0.38, 0.416, 0.108, 0.771, upper);
    for (const t of [-1, 1]) {
      for (const [r, offset] of [
        [0.261, 0.14],
        [0.227, 0.15],
        [0.198, 0.166],
        [0.148, 0.173],
        [0.065, 0.182],
      ] as const) {
        f.rod([x, 0.659, 0.432], [x + t * offset, 0.659, 0.432], r, r === 0.198 ? stone : upper);
      }
    }
    w.ball(f.p(x, 0.915, 0.441), [0.327, 0.051, 0.336], snow);
    f.box(s * 1.422, 2.934, 0, 0.19, 0.236, 1.99, dark);
    for (const y of [2.732, 2.833]) f.box(s * 1.422, y, 0.505, 0.259, 0.09, 0.43, red);
    f.rod([s * 0.312, 2.721, 0.24], [s * 0.312, 2.721, 0.455], 0.085, red);
    f.rod([s * 0.312, 2.721, 0.451], [s * 0.312, 2.721, 0.46], 0.063, 0x482b1d);
  }
  f.box(0, 2.762, 0.058, 2.49, 0.486, 0.49, red);
  f.box(0, 2.553, 0.132, 2.467, 0.104, 0.391, dark);
  f.box(0, 2.943, 0.348, 3.89, 0.168, 0.235, dark);
  f.box(0, 3.065, -0.266, 3.91, 0.139, 1.45, dark);
  f.box(3.44, 1.3, 0, 3.12, 2.6, 0.455, brick);
  roof(new Bay(w, 27.44, -84), 3.12, 0.768, 2.68, 0.3);
  roof(new Bay(w, 24, -84.35), 4.02, 2.74, 3.275, 0.434);
  const plate = painted(384, 256, (c) => {
    c.fillStyle = "#1e3c60";
    c.fillRect(0, 0, 384, 256);
    c.strokeStyle = c.fillStyle = "#e6dec6";
    c.lineWidth = 5;
    c.strokeRect(9, 9, 366, 238);
    c.font = "bold 58px sans-serif";
    c.textAlign = "center";
    c.fillText("东四四条", 192, 76);
    c.font = "bold 169px sans-serif";
    c.fillText("23", 192, 222);
    for (const x of [26, 358])
      for (const y of [25, 231]) {
        c.fillStyle = "#7d795e";
        c.beginPath();
        c.arc(x, y, 6, 0, 6.3);
        c.fill();
      }
  });
  f.box(1.51, 1.97, 0.483, 0.406, 0.271, 0.024, 0x384357);
  picture(w, f.p(1.51, 1.97, 0.496), 0.398, 0.265, plate);
  f.box(-1.54, 1.23, 0.534, 0.423, 0.347, 0.144, w.mat("paint", 0x425c4a));
  f.box(-1.54, 1.312, 0.608, 0.284, 0.023, 0.012, 0x1e201e);
  f.box(-1.54, 1.345, 0.628, 0.347, 0.024, 0.08, 0x314335, 0.21);
  f.box(-1.54, 1.413, 0.543, 0.431, 0.023, 0.177, snow);
  lamp(w, 24, 2.574, -84.73, 3, 0.103, 2.1);
  screen(w);
  return [leaf(w, [23, 0, -84], 1, false), leaf(w, [25, 0, -84], -1, false)];
}

function paddedCurtain(w: World) {
  const map = painted(512, 768, (c) => {
    c.fillStyle = "#504e3b";
    c.fillRect(0, 0, 512, 768);
    c.lineWidth = 2;
    for (let i = -12; i <= 12; i++)
      for (const s of [-1, 1]) {
        c.strokeStyle = "#353328";
        c.beginPath();
        c.moveTo(i * 72, 0);
        c.lineTo(i * 72 + s * 512, 768);
        c.stroke();
        c.strokeStyle = "#78725a";
        c.beginPath();
        c.moveTo(i * 72 + 1, 2);
        c.lineTo(i * 72 + 1 + s * 512, 770);
        c.stroke();
      }
    c.lineWidth = 15;
    c.strokeStyle = "#312e26";
    c.strokeRect(5, 5, 502, 758);
  });
  const columns = 40,
    rows = 34;
  const g = new T.PlaneGeometry(1, 1, columns, rows);
  // Visibility preparation runs before the first animation step.
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -1.106, 0.09), 1.48);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide }));
  m.position.set(20, 2.505, -97.828);
  m.castShadow = m.receiveShadow = true;
  w.scene.add(m);
  const p = g.getAttribute("position");
  const lift = new Float32Array(rows + 1),
    velocity = lift.slice();
  let settled = false;
  return (dt: number, open: number) => {
    if (settled && Math.abs((lift[rows] ?? 0) - open) < 0.0002) return;
    // Parallel damped rows. The free hem trails the lift at arm height.
    const steps = Math.max(1, Math.ceil(dt * 96)),
      t = dt / steps;
    settled = true;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const k = 225 / (1 + 2.5 * Math.abs(v - 0.32));
      let u = lift[j] ?? 0,
        speed = velocity[j] ?? 0;
      for (let i = 0; i < steps; i++) {
        speed += ((open - u) * k - 1.49 * Math.sqrt(k) * speed) * t;
        u += speed * t;
      }
      velocity[j] = speed;
      lift[j] = u;
      if (Math.abs(u - open) + Math.abs(speed) > 0.0002) settled = false;
      for (let i = 0; i <= columns; i++) {
        const a = i / columns,
          fold = Math.sin(34 * a + v * 1.4 + u * Math.sin(8 * v + 2 * a));
        const draw = u * Math.min(1, 3.21 * v);
        const x =
          1.47 * (a - 0.5) -
          draw *
            (1.27 * a + 0.028 * Math.sin(7 * v) - 0.103 * Math.exp(-((v - 0.38) ** 2) * 64) * a);
        const y = -v * 2.212 + draw * (0.202 * a + 0.024 * fold);
        const z =
          0.034 * fold +
          0.012 * Math.sin(a * 47 + v * 8) +
          draw * (0.132 + 0.073 * fold + 0.059 * Math.sin(7 * v));
        p.setXYZ(j * (columns + 1) + i, x, y, z);
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
}

export function doors(w: World) {
  const panels = gate(w);
  const door = leaf(w, [19.32, 0, -98], 1, true);
  const fabric = paddedCurtain(w);
  return (dt: number, open: number, front: number, lift: number) => {
    for (const panel of panels) panel(dt, open);
    door(dt, front);
    fabric(dt, lift);
  };
}

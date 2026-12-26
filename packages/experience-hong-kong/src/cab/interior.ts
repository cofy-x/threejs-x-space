import * as T from "three";
import { decal, luminous, Parts, plate } from "./parts";

const plastic = 0x363536;
const vinyl = 0x494547;
const rubber = 0x171615;
const stitch = 0x8a7865;

function meter(parts: Parts) {
  const map = decal(512, 168, (c) => {
    c.fillStyle = "#151418";
    c.fillRect(0, 0, 512, 168);
    c.strokeStyle = "#776b55";
    c.strokeRect(4, 4, 504, 160);
    c.fillStyle = "#dbca8c";
    c.font = "bold 26px Arial";
    c.fillText("FARE   HK$", 24, 38);
    c.fillText("EXTRAS", 363, 38);
    c.fillStyle = "#931820";
    c.fillRect(19, 52, 25, 25);
    c.fillStyle = "#f04c37";
    c.font = "bold 75px monospace";
    c.fillText("0", 437, 130);
    c.fillStyle = "#241a13";
    c.fillRect(63, 49, 269, 103);
  });
  const mat = luminous(0xfff1e8, 1.67, map);
  parts.box([-0.016, 0.903, -0.704], [0.27, 0.114, 0.105], 0x1a1719, 0.012);
  parts.add(new T.PlaneGeometry(0.244, 0.08).translate(-0.016, 0.911, -0.65), mat);
  for (let i = 0; i < 5; i++)
    parts.box([-0.097 + i * 0.044, 0.861, -0.647], [0.029, 0.009, 0.009], i === 4 ? 0x8b4531 : 0x423c33);
  const ctx = map.image.getContext("2d");
  let last = -1;
  return (metres: number) => {
    const amount = 140 + Math.floor(metres / 74) * 12;
    if (last === amount || !ctx) return;
    last = amount;
    ctx.fillStyle = "#241a13";
    ctx.fillRect(63, 49, 269, 103);
    ctx.fillStyle = "#ff5135";
    ctx.textAlign = "right";
    ctx.font = "bold 97px monospace";
    ctx.fillText((amount / 10).toFixed(1), 320, 137, 255);
    map.needsUpdate = true;
  };
}

function instruments(parts: Parts) {
  const map = decal(512, 160, (c) => {
    c.fillStyle = "#111313";
    c.fillRect(0, 0, 512, 160);
    for (const [x, r] of [
      [94, 66],
      [256, 83],
      [419, 63],
    ] as const) {
      c.save();
      c.translate(x, 94);
      c.fillStyle = "#fbcc85";
      c.textAlign = "center";
      c.font = "13px Arial";
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36 - 0.5) * 4.34;
        c.save();
        c.rotate(a);
        c.fillRect(-1, -r, i % 4 ? 1 : 2, i % 4 ? 5 : 10);
        c.restore();
        if (i % 4 === 0)
          c.fillText(String(i * (x === 256 ? 5 : 0.25)), Math.sin(a) * (r - 20), -Math.cos(a) * (r - 20) + 4);
      }
      c.fillStyle = "#b65131";
      c.save();
      if (x !== 256) c.rotate(x === 94 ? -0.49 : 0.73);
      if (x !== 256) c.fillRect(-1.5, -r, 3, r);
      c.restore();
      c.fillStyle = "#a7ce95";
      c.fillText(x === 256 ? "km/h" : x === 94 ? "x1000" : "FUEL", 0, 37);
      c.restore();
    }
  });
  parts.box([0.393, 0.815, -0.789], [0.477, 0.186, 0.21], plastic, 0.044);
  parts.add(new T.PlaneGeometry(0.406, 0.128).translate(0.393, 0.815, -0.681), luminous(0xffe7d2, 2.1, map));
  const needle = new T.Mesh(new T.BoxGeometry(0.003, 0.057, 0.002).translate(0, 0.025, 0), luminous(0xff4224, 1.67));
  needle.position.set(0.393, 0.804, -0.679);
  return needle;
}

function front(parts: Parts) {
  const display = luminous(0xf8b766, 1.16);
  parts.box([0, 0.657, -0.923], [1.535, 0.398, 0.467], plastic, 0.071);
  parts.box([0, 0.814, -0.886], [1.528, 0.105, 0.404], 0x29282b, 0.041);
  parts.box([-0.422, 0.627, -0.674], [0.562, 0.177, 0.052], vinyl, 0.021);
  parts.box([-0.416, 0.681, -0.644], [0.079, 0.019, 0.008], rubber);
  parts.box([0, 0.576, -0.683], [0.325, 0.403, 0.111], 0x211b1d, 0.029);
  for (const x of [-0.626, -0.071, 0.065, 0.646]) {
    parts.box([x, 0.777, -0.669], [0.131, 0.062, 0.036], rubber, 0.01);
    for (let i = 0; i < 5; i++) parts.box([x, 0.757 + i * 0.01, -0.648], [0.115, 0.003, 0.009], vinyl);
    parts.box([x - 0.021, 0.777, -0.644], [0.009, 0.053, 0.009], vinyl);
  }
  parts.box([0, 0.669, -0.622], [0.231, 0.066, 0.033], 0x332d2c, 0.006);
  for (let i = 0; i < 6; i++) parts.box([-0.065 + 0.026 * i, 0.654, -0.601], [0.022, 0.013, 0.018], 0x554c49, 0.003);
  parts.add(
    new T.PlaneGeometry(0.119, 0.026).translate(0, 0.681, -0.603),
    plate("FM  93.8", "#101505", "#b6e886", 1.4),
  );
  for (const x of [-0.096, 0.095]) {
    parts.rod([x, 0.672, -0.609], [x, 0.672, -0.591], 0.018, plastic, 0.017, 16);
    parts.rod([x, 0.672, -0.591], [x, 0.672, -0.588], 0.014, rubber);
    parts.box([x, 0.68, -0.585], [0.002, 0.009, 0.002], display);
  }
  for (const x of [-0.082, 0, 0.082]) {
    parts.rod([x, 0.58, -0.626], [x, 0.58, -0.606], 0.031, display, 0.031, 20);
    parts.rod([x, 0.58, -0.605], [x, 0.58, -0.578], 0.028, plastic, 0.025, 16);
    parts.box([x, 0.592, -0.577], [0.003, 0.019, 0.002], display);
  }
  parts.box([0, 0.497, -0.62], [0.172, 0.049, 0.036], rubber, 0.01);
  parts.box([0, 0.497, -0.594], [0.162, 0.041, 0.02], vinyl, 0.007);
  parts.rod([0.385, 0.704, -0.598], [0.167, 0.84, -0.512], 0.014, 0x464347, 0.008);
  parts.oval([0.164, 0.841, -0.509], [0.019, 0.021, 0.04], 0x251d1b);
  // Laminated permit, dispatch handpiece, coiled cord and radio clip.
  const permit = decal(384, 192, (c) => {
    c.fillStyle = "#ddbb61";
    c.fillRect(0, 0, 384, 192);
    c.fillStyle = "#a32112";
    c.fillRect(0, 0, 384, 43);
    c.fillStyle = "#fff5de";
    c.textAlign = "center";
    c.font = "bold 29px Arial";
    c.fillText("TAXI DRIVER IDENTITY", 192, 34);
    c.fillStyle = "#453329";
    c.font = "bold 36px Arial";
    c.fillText("CHAN   K. W.", 229, 95);
    c.fillText("43826", 220, 148);
    c.fillStyle = "#e2d6ae";
    c.fillRect(14, 56, 86, 117);
    c.fillStyle = "#856350";
    c.beginPath();
    c.arc(57, 96, 27, 0, Math.PI * 2);
    c.fill();
    c.fillRect(26, 128, 62, 41);
  });
  parts.add(new T.PlaneGeometry(0.226, 0.113).translate(-0.316, 0.737, -0.632), luminous(0xffedca, 0.426, permit));
  parts.box([-0.186, 0.641, -0.609], [0.05, 0.137, 0.032], rubber, 0.012);
  parts.box([-0.186, 0.699, -0.591], [0.057, 0.062, 0.039], vinyl, 0.012);
  for (let i = 0; i < 6; i++) parts.box([-0.186, 0.681 + i * 0.007, -0.569], [0.037, 0.003, 0.003], rubber);
  parts.line(
    [
      [-0.186, 0.578, -0.6],
      [-0.19, 0.444, -0.534],
      [-0.179, 0.384, -0.532],
      [-0.132, 0.37, -0.592],
    ],
    0.005,
    rubber,
  );
  for (let i = 0; i < 17; i++)
    parts.add(
      new T.TorusGeometry(0.009, 0.0025, 4, 8)
        .rotateX(1.57)
        .translate(-0.188, 0.567 - 0.006 * i, -0.591 + 0.0029 * i),
      rubber,
    );
}

// Folded cotton over the passenger head restraint. The red thread is woven
// into the edge of the cloth, a small personal detail visible from the back.
function cover(parts: Parts) {
  const width = 28,
    height = 18;
  const cloth = new T.PlaneGeometry(1, 1, width, height);
  const pos = cloth.getAttribute("position");
  const seam = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.027, 0.083),
    new T.Vector3(0, 1.099, 0.095),
    new T.Vector3(0, 1.121, 0.144),
    new T.Vector3(0, 1.119, 0.204),
    new T.Vector3(0, 1.082, 0.232),
    new T.Vector3(0, 1.013, 0.245),
    new T.Vector3(0, 0.974, 0.244),
  ]);
  for (let j = 0; j <= height; j++) {
    const t = j / height;
    const row = seam.getPoint(t);
    for (let i = 0; i <= width; i++) {
      const u = i / width - 0.5;
      const fold = 0.003 * Math.sin(31 * u + t) + 0.0017 * Math.sin(79 * u + 2 * t);
      pos.setXYZ(
        j * (width + 1) + i,
        -0.448 + u * 0.242,
        row.y - 0.077 * u ** 4 + fold,
        row.z + 0.004 + fold - 0.076 * u ** 4,
      );
    }
  }
  cloth.computeVertexNormals();
  const weave = decal(256, 256, (c) => {
    c.fillStyle = "#a4927d";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#711f18";
    for (const x of [7, 13, 238, 245]) c.fillRect(x, 0, 3, 256);
    c.fillRect(0, 11, 256, 5);
    c.fillRect(0, 19, 256, 2);
    c.textAlign = "center";
    c.font = "bold 17px Georgia, serif";
    c.fillText("Good Morning", 128, 44);
    c.fillStyle = "#2015084a";
    for (let x = 0; x < 256; x += 3) for (let y = 0; y < 256; y += 3) c.fillRect(x, y, 1.4, 1.4);
  });
  const textile = new T.MeshStandardMaterial({ map: weave, roughness: 0.95, side: T.DoubleSide, color: 0x81888c });
  parts.add(cloth, textile);
}

function furnishings(parts: Parts, fabric: T.Material) {
  cover(parts);
  parts.box([0, 0.303, 0.147], [1.498, 0.071, 1.916], 0x232224, 0.028);
  parts.box([0, 0.351, 0.074], [0.281, 0.185, 1.473], 0x312b28, 0.045);
  parts.box([0, 0.468, 0.807], [1.39, 0.202, 0.506], vinyl, 0.072);
  parts.box([0, 0.805, 1.061], [1.389, 0.55, 0.182], vinyl, 0.061, -0.17);
  parts.box([0, 0.9, 1.322], [1.494, 0.074, 0.552], plastic, 0.021);
  parts.box([0, 1.461, 0.263], [1.371, 0.058, 1.554], 0x615a53, 0.022);
  for (const side of [-1, 1]) {
    parts.box([side * 0.439, 0.494, 0.804], [0.439, 0.169, 0.459], fabric, 0.043);
    parts.box([side * 0.453, 0.797, 1.016], [0.461, 0.483, 0.118], fabric, 0.04, -0.17);
    const x = side < 0 ? -0.448 : 0.397;
    parts.box([x, 0.441, -0.136], [0.541, 0.199, 0.487], vinyl, 0.056);
    parts.box([x, 0.726, 0.093], [0.528, 0.562, 0.155], fabric, 0.061, -0.158);
    for (const s of [-1, 1]) {
      parts.box([x + s * 0.218, 0.726, 0.086], [0.119, 0.553, 0.178], vinyl, 0.056, -0.158);
      parts.line(
        [
          [x + s * 0.209, 0.499, 0.142],
          [x + s * 0.18, 0.701, 0.175],
          [x + s * 0.18, 0.936, 0.213],
          [x + s * 0.147, 0.995, 0.19],
        ],
        0.0015,
        stitch,
      );
      parts.rod([x + s * 0.077, 0.932, 0.122], [x + s * 0.077, 1.097, 0.175], 0.008, 0x948d7d);
    }
    parts.box([x, 0.64, 0.184], [0.371, 0.172, 0.043], vinyl, 0.021, -0.091);
    parts.box([x, 0.721, 0.194], [0.358, 0.008, 0.031], stitch, 0.003);
    const h = side < 0 ? 1.039 : 1.099;
    parts.box([x, h, 0.164], [0.301, 0.157, 0.135], vinyl, 0.063, -0.128);
    parts.line(
      [
        [x - 0.141, h - 0.037, 0.186],
        [x - 0.119, h + 0.06, 0.189],
        [x, h + 0.07, 0.183],
        [x + 0.122, h + 0.06, 0.19],
        [x + 0.136, h - 0.034, 0.192],
      ],
      0.0017,
      stitch,
    );
    parts.rod([side * 0.68, 1.392, 0.775], [side * 0.618, 1.357, 0.775], 0.015, 0x8b8378);
    parts.rod([side * 0.68, 1.392, 0.545], [side * 0.618, 1.357, 0.545], 0.015, 0x8b8378);
    parts.rod([side * 0.618, 1.357, 0.545], [side * 0.618, 1.357, 0.775], 0.012, 0x887c71);
    parts.line(
      [
        [side * 0.66, 1.401, 0.938],
        [side * 0.71, 1.155, 0.986],
        [side * 0.684, 0.676, 0.948],
        [side * 0.592, 0.462, 0.657],
      ],
      0.021,
      plastic,
    );
    parts.box([side * 0.397, 1.443, -0.327], [0.461, 0.037, 0.201], 0x6a6157, 0.017);
    parts.box([side * 0.625, 0.346, 0.338], [0.162, 0.014, 0.398], rubber, 0.004);
  }
}

function mirror(root: T.Group, parts: Parts, base: T.Material) {
  parts.rod([0, 1.456, -0.465], [0, 1.39, -0.375], 0.019, plastic);
  parts.box([0, 1.382, -0.366], [0.282, 0.084, 0.039], rubber, 0.015, 0.08, 0.11);
  const charm = new T.Group();
  charm.position.set(0.098, 1.408, -0.356);
  root.add(charm);
  const cord = new Parts(base);
  cord.line(
    [
      [0.011, 0, 0.01],
      [0.011, -0.045, 0.012],
      [0, -0.105, 0],
      [-0.009, -0.061, -0.035],
      [-0.016, -0.028, -0.034],
    ],
    0.0014,
    0xab3c22,
  );
  cord.oval([0, -0.111, 0], [0.006, 0.006, 0.005], 0xf9ae43);
  cord.add(new T.TorusGeometry(0.015, 0.005, 6, 18).translate(0, -0.133, 0), 0x477957);
  cord.oval([0, -0.153, 0], [0.005, 0.007, 0.006], 0xe69b32);
  cord.rod([0, -0.157, 0], [0, -0.21, 0], 0.003, 0xb22119, 0.009);
  for (let i = 0; i < 6; i++)
    cord.rod([0, -0.157, 0], [(i - 3) * 0.003, -0.215 + 0.003 * Math.sin(i), 0.007], 0.0013, 0xe23518);
  cord.finish(charm);
  return charm;
}

export function interior(scene: T.Scene, root: T.Group, base: T.Material, noise: T.Texture) {
  const cabin = new T.Group();
  cabin.userData.noReflection = true;
  root.add(cabin);
  const parts = new Parts(base);
  const fabric = new T.MeshStandardMaterial({ color: 0x303332, bumpMap: noise, bumpScale: 0.00091, roughness: 0.83 });
  furnishings(parts, fabric);
  const charm = mirror(cabin, parts, base);
  front(parts);
  const needle = instruments(parts);
  cabin.add(needle);
  const fare = meter(parts);
  const diffuser = luminous(0xffcf92, 1);
  parts.box([0, 1.422, 0.238], [0.169, 0.037, 0.091], plastic, 0.015);
  parts.box([0, 1.404, 0.238], [0.129, 0.013, 0.073], diffuser, 0.006);
  const lamp = new T.PointLight(0xffc989, 0, 1.68, 1.75);
  scene.add(lamp);
  parts.finish(cabin);
  // Approximate occlusion of the lower dashboard and seats by the shell.
  // Leave self-luminous meters, warning lamps and the radio untouched.
  for (const part of cabin.children) {
    if (!(part instanceof T.Mesh)) continue;
    const geometry = part.geometry as T.BufferGeometry;
    const points = geometry.getAttribute("position"),
      colors = geometry.getAttribute("color");
    if (!colors) continue;
    for (let i = 0; i < points.count; i++) {
      const x = Math.abs(points.getX(i)),
        y = points.getY(i),
        z = points.getZ(i);
      const floor = 0.29 + 0.71 * T.MathUtils.smoothstep(y, 0.35, 1.16);
      const roof = 1 - 0.48 * T.MathUtils.smoothstep(y, 1.2, 1.45);
      const bolster = 0.42 * Math.exp(-((x - 0.441) ** 2 * 42 + (z - 0.174) ** 2 * 75 + (y - 0.957) ** 2 * 123));
      const ao = floor * roof * (1 - bolster);
      colors.setXYZ(i, colors.getX(i) * ao, colors.getY(i) * ao, colors.getZ(i) * ao);
    }
  }
  let start = 0;
  return (time: number, distance: number, speed: number, steer: number, dome: number, inside: boolean) => {
    if (!inside) start = distance;
    fare(Math.max(0, distance - start));
    needle.rotation.z = 2.17 - speed * 0.087;
    root.localToWorld(lamp.position.set(0, 1.344, 0.238));
    lamp.intensity = 1.12 * dome;
    diffuser.color.setHex(0xffcd92).multiplyScalar(0.024 + 3.6 * dome);
    charm.rotation.z = 0.038 * Math.sin(time * 4.1) + 0.88 * steer;
    charm.rotation.x = 0.025 * Math.cos(time * 3);
  };
}

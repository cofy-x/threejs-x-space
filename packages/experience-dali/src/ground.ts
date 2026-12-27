import * as T from "three";
import { coast, deck, ease, end, height, pier, random, route, shore, tangent } from "./world.ts";
import type { Collisions } from "./motion.ts";

export function surface(kind: "stone" | "earth" | "track" | "bark" | "plank") {
  const side = kind === "stone" ? 1024 : 512;
  const rand = random(607);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const c = canvas.getContext("2d");
  if (!c) throw Error("Texture painting failed");
  c.fillStyle = kind === "stone" ? "#555049" : kind === "plank" ? "#af9371" : "#c8b898";
  c.fillRect(0, 0, side, side);
  if (kind === "stone") {
    for (let row = 0; row < 10; row++) {
      const h = side / 10;
      let x = -rand() * 140;
      while (x < side) {
        const w = side * (0.13 + 0.14 * rand());
        c.save();
        c.translate(x, row * h);
        const k = 113 + rand() * 67;
        c.fillStyle = `rgb(${k + 7},${k + 3},${k - 5})`;
        c.beginPath();
        for (let j = 0; j < 2; j++) {
          for (let i = 0; i <= 18; i++) {
            const cut = i === 0 || i === 18 ? rand() * 7 : rand() ** 6 * 3;
            c.lineTo(2 + ((w - 4) * (j ? 18 - i : i)) / 18, (j ? h - 2 : 2) + (j ? -1 : 1) * (cut + rand()));
          }
        }
        c.closePath();
        c.fill();
        c.strokeStyle = "#857e6f";
        c.lineWidth = 1.7;
        c.stroke();
        c.translate(0, 1.4);
        c.strokeStyle = "rgba(255,255,252,.38)";
        c.stroke();
        c.restore();
        x += w;
      }
    }
  }
  const wood = kind === "bark" || kind === "plank";
  for (let j = 0; j < (wood ? 2300 : 18000); j++) {
    const x = rand() * side,
      y = rand() * side;
    c.fillStyle = rand() < 0.44 ? "#32251266" : "#fff9eb82";
    c.fillRect(x, y, wood ? rand() * 4 : rand() * 1.7, wood ? rand() * 76 : rand() * 2.5);
  }
  if (kind === "track") {
    // A split face, lighter top and a small umbra give the loose gravel
    // depth at grazing angles. The shader blends another scale over this.
    for (let i = 0; i < 1500; i++) {
      const x = rand() * side,
        y = rand() * side,
        r = 0.32 + rand() ** 5 * 2.12;
      c.fillStyle = "#54432899";
      c.beginPath();
      c.ellipse(x, y, r, r * 0.66, rand() * 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rand() < 0.7 ? "#ede2c0ca" : "#b3a083ab";
      c.fillRect(x - r * 0.48, y - r * 0.23, r * 0.84, r * 0.91);
    }
    for (let k = 0; k < 11; k++) {
      let x = rand() * side,
        y = rand() * side;
      c.strokeStyle = "#4d423653";
      c.lineWidth = 0.35 + 0.75 * rand();
      c.beginPath();
      c.moveTo(x, y);
      const dir = rand() * 6.28;
      for (let j = 0; j < 13; j++) {
        x += 6 * Math.sin(dir) + 10 * rand() - 5;
        y += 6 * Math.cos(dir) + 10 * rand() - 5;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }
  if (kind === "plank") {
    for (let k = 0; k < 26; k++) {
      const x = side * rand(),
        y = side * rand();
      for (let n = 0; n < 7; n++) {
        c.beginPath();
        c.ellipse(x, y, 1 + n * 0.95, 2 + n * 2.7, 0.04 * rand(), 0, Math.PI * 2);
        c.strokeStyle = n < 2 ? "#3c2e22a0" : "#563a193b";
        c.lineWidth = rand() * 1.6;
        c.stroke();
      }
    }
  }
  const img = c.getImageData(0, 0, side, side);
  // Tileable value noise. Compress the horizontal wavelength along wood grain.
  const fields = new Float32Array(side * side);
  for (let f = 4; f <= side; f *= 2) {
    const rows = wood ? Math.max(2, f / 8) : f;
    const values = Float32Array.from({ length: f * rows }, () => rand() - 0.5);
    const v = (x: number, y: number) => values[(x % f) + f * (y % rows)] ?? 0;
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const a = (x * f) / side,
          b = (y * rows) / side,
          i = a | 0,
          j = b | 0;
        const sample = (q: number) => v(i, q) * (1 - a + i) + v(i + 1, q) * (a - i);
        fields[y * side + x] =
          (fields[y * side + x] ?? 0) +
          (sample(j) * (1 - b + j) + sample(j + 1) * (b - j)) * (wood ? 42 : f === side ? 51 : 24);
      }
  }
  for (let j = 0; j < fields.length; j++) {
    for (let i = 0; i < 3; i++) img.data[j * 4 + i] = (img.data[j * 4 + i] ?? 0) + (fields[j] ?? 0);
  }
  c.putImageData(img, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = kind === "stone" || kind === "track" ? 4 : 2;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

type Point = [number, number, number, number, number, T.Color];
function grid(scene: T.Scene, mat: T.Material, n: number, m: number, at: (i: number, j: number) => Point) {
  const pos: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const [x, y, z, u, v, c] = at(i, j);
      const k = pos.length / 3;
      pos.push(x, y, z);
      colors.push(c.r, c.g, c.b);
      uv.push(u, v);
      if (i < n && j < m) indices.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1);
    }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, mat);
  mesh.receiveShadow = true;
  // The road and inland relief are occluded from the reflection camera
  // by the raised bank. A narrow skirt preserves the waterline there.
  mesh.layers.set(1);
  scene.add(mesh);
  return mesh;
}

// Bake a soft foot around trunks, walls and masonry once. The spatial
// hash also handles rotated footprints without scanning the entire route.
function contact(mesh: T.Mesh, map: Collisions) {
  const { position, color } = mesh.geometry.attributes;
  if (!position || !color) return;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const solids = map.nearby(x, z);
    if (!solids) continue;
    let occ = 0;
    for (const b of solids) {
      const u = x - b.x,
        v = z - b.z;
      const dx = Math.max(0, Math.abs(u * b.c - v * b.s) - b.w),
        dz = Math.max(0, Math.abs(v * b.c + u * b.s) - b.d);
      const dist = dx * dx + dz * dz;
      occ = Math.max(occ, 0.48 / (1 + dist * 10) + 0.15 / (1 + dist * 1.4));
    }
    const k = 1 - occ;
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
}

// World-locked second scale with independent UV rotation, compressed
// shoulder tracks, or narrow cultivated furrows beyond the gravel path.
const cover = /* glsl */ `
  vec2 field=vMapUv * 3.;
  vec3 patchColor=texture2D(map,mat2(.31,.12,-.12,.31)*vMapUv).rgb;
  float mottling=patchColor.g-.46;
  float course=field.x*.89 + field.y*.32 + mottling*.62;
  float rows=.5+.5*sin(12.4*course);
  float resolved=1.-smoothstep(.085,.51,fwidth(course));
  float inland=smoothstep(-251.,-222.,field.y);
  float strip=smoothstep(.48,.56,fract(.024*field.x+.008*field.y+mottling*.13));
  diffuseColor.rgb*=vec3(.97,.96,.94)+mottling*.83;
  diffuseColor.rgb*=1.-inland*(rows*.18*resolved+.095*strip);
`;

const tracks = /* glsl */ `
  vec2 road=vMapUv*3.5;
  vec3 stains=texture2D(map,mat2(.44,-.18,.18,.44)*vMapUv).rgb;
  float stain=clamp(stains.g-.45,-.35,.35);
  float offset=abs(road.x+.08*sin(road.y*.27)+stain*.39);
  float rut=abs(offset-.71-.06*sin(road.y*.107));
  float washed=1.-smoothstep(.026,.23,rut);
  float shoulder=smoothstep(1.12,1.69,offset+stain*.9);
  float seams=smoothstep(.2,.88,.51+.28*sin(road.y*.19)+.23*sin(road.y*.72)+stain);
  float seam=seams*(1.-smoothstep(.015,.41,offset));
  diffuseColor.rgb*=vec3(.93,.91,.89)+stain*.63+vec3(.08,.083,.067)*washed;
  diffuseColor.rgb*=1.-vec3(.365,.278,.505)*min(1.,.65*seam+.94*shoulder);
`;

export function ground(scene: T.Scene, map: Collisions) {
  const rand = random(8027);
  const tiles: { mesh: T.Mesh; x: number; z: number; far?: T.Mesh }[] = [];
  function finish(kind: "stone" | "earth" | "track") {
    const map = surface(kind);
    const material = new T.MeshStandardMaterial({
      map,
      bumpMap: kind === "earth" ? null : map,
      bumpScale: kind === "stone" ? 0.018 : 0.012,
      vertexColors: true,
      roughness: 0.89,
    });
    if (kind !== "stone") {
      material.customProgramCacheKey = () => kind;
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n" + (kind === "track" ? tracks : cover),
        );
      };
    }
    return material;
  }
  const soil = finish("earth"),
    stones = finish("stone"),
    path = finish("track");
  const rows = [
    -32, -10, -4, -2, -1, -0.5, 0, 0.42, 0.83, 1.31, 1.93, 2.6, 3.4, 4.3, 5.25, 6.2, 7.25, 8.5, 9.95, 11.85,
    14, 17, 20, 23, 27, 31, 37, 45, 53, 65, 80, 110, 150, 200, 280, 350, 600,
  ];
  for (let base = -450; base < 1350; base += 60) {
    const x = base + 30;
    const slope = base >= -90 && base <= 990;
    const strip = (n: number) =>
      grid(scene, soil, n, rows.length - 1, (i, j) => {
        const X = base + (i * 60) / n,
          d = rows[j] ?? 0,
          z = shore(X) + d;
        const y = height(X, z) - (z > -235 && Math.abs(X) < 12 ? 0.64 : 0);
        const wet = ease(0.04, 0.71, y);
        const color = new T.Color(0x705741).lerp(new T.Color(0x909947), ease(0.5, 3, d));
        color.lerp(
          new T.Color(0x594a2c),
          0.3 + 0.23 * Math.sin(X * 0.21 - z * 0.2) + 0.08 * Math.cos(X * 0.47 + z * 0.87),
        );
        if (z > coast(X) + 8) {
          const field = Math.sin(Math.floor(X / 21) * 68 + Math.floor(z / 13) * 7);
          color.lerp(new T.Color(field > 0.45 ? 0xcaac58 : field > 0 ? 0x7e973c : 0x758b55), 0.68);
        }
        if (X < 9 && z < -227 && d > 1.5) color.lerp(new T.Color(0x968044), 0.56);
        color.multiplyScalar(0.56 + wet * 0.44);
        return [X, y - 0.025, z, X / 3, z / 3, color];
      });
    // Both meshes have identical boundaries. Only interior cross sections
    // thin out beyond the reeds, where the shore undulations are subpixel.
    const mesh = strip(slope ? 100 : 10);
    const far = slope && Math.abs(x) > 30 ? strip(16) : undefined;
    tiles.push({ mesh, x, z: coast(x), far });
    // Reflect only the low shore silhouette. Index order follows grid().
    if (slope) {
      const bank = grid(scene, soil, 30, 3, (i, j) => {
        const X = base + i * 2,
          z = shore(X) + ([-0.58, 1, 3, 7][j] ?? 0);
        return [X, height(X, z) - 0.032, z, X / 3, z / 3, new T.Color(j > 1 ? 0x807a38 : 0x65513a)];
      });
      bank.layers.set(2);
    }
  }
  // A separate ribbon supports the steep parts and keeps the paving flush
  // even where the coarse inland mesh spans several changes of gradient.
  grid(scene, soil, 248, 22, (i, j) => {
    const x = j - 11,
      z = 10 - i;
    return [x, height(x, z) - 0.02, z, x / 3, z / 3, new T.Color(0xc7b494)];
  });
  for (let base = 7; base < end + 40; base += 32) {
    const paving = base < 231,
      gravel = base > 660 && base < 850;
    const mesh = grid(scene, paving ? stones : path, 64, 10, (i, j) => {
      const u = base + i * 0.5,
        p = route(u),
        a = tangent(u);
      const width =
        (paving ? 1.98 : 1.73) +
        0.08 * Math.sin(0.33 * u) +
        (paving ? 0.035 : 0.125) * rand() +
        4.6 * ease(137, 141, u) * (1 - ease(157, 162, u));
      const q = (j / 5 - 1) * width;
      const x = p.x + q * Math.cos(a),
        z = p.z + q * Math.sin(a);
      const color = new T.Color(paving ? 0xf8f9f7 : gravel ? 0xc4ac88 : 0xd2d1cf);
      const verge = ease(3, 5, Math.abs(j - 5));
      if (!paving) {
        color.lerp(new T.Color(0x8d804e), verge * (0.59 + 0.32 * rand()));
        color.multiplyScalar(
          0.95 + 0.07 * Math.sin(0.12 * u + 0.8 * j) + 0.07 * Math.cos(0.39 * u) + 0.05 * Math.sin(2.6 * j),
        );
      }
      color.multiplyScalar((0.96 + 0.05 * rand()) * (1 - 0.32 * verge));
      return [x, height(x, z) + 0.032 - 0.012 * (q / width) ** 2, z, q / 3.5, u / 3.5, color];
    });
    tiles.push({ mesh, ...route(base + 16) });
  }
  // Walled terraces and the stone culvert on the northern lane.
  const block = new T.BoxGeometry();
  const mat = new T.MeshStandardMaterial({ map: stones.map, bumpMap: stones.map, bumpScale: 0.014 });
  for (const [from, to, side] of [
    [277, 306, 1],
    [442, 467, -1],
    [492, 534, 1],
    [574, 585, 1],
    [574, 585, -1],
    [810, 865, 1],
  ] as const) {
    const wall = new T.InstancedMesh(block, mat, (to - from) * 6);
    const p = new T.Object3D();
    let k = 0;
    for (let x = from; x < to; x++) {
      const a = Math.atan(coast(x) - coast(x + 1));
      const z = coast(x) + side * 2.32;
      map.add(x, z, 1.12, 0.42, a);
      for (let row = 0; row < 3; row++)
        for (let b = 0; b < 2; b++) {
          p.position.set(
            x + b * 0.5 + (row % 2) * 0.21,
            height(x, z) + 0.08 + 0.21 * row,
            z - Math.tan(a) * (b * 0.5 + (row % 2) * 0.21),
          );
          p.rotation.set(0.04 * rand(), a, 0.035 * (rand() - 0.5));
          p.scale.set(0.5 / Math.cos(a), 0.207, 0.42 + rand() * 0.06);
          p.updateMatrix();
          wall.setMatrixAt(k, p.matrix);
          wall.setColorAt(k++, new T.Color(0xd2cec5).multiplyScalar(0.51 + rand() * 0.6));
        }
    }
    wall.layers.set(1);
    wall.castShadow = wall.receiveShadow = true;
    scene.add(wall);
  }
  const planks = new T.InstancedMesh(block, new T.MeshStandardMaterial({ map: surface("plank") }), 70);
  const part = new T.Object3D();
  let id = 0;
  function timber(x: number, y: number, z: number, w: number, h: number, d: number) {
    part.position.set(x, y, z);
    part.rotation.set(0, rand() * 0.018 - 0.009, 0);
    part.scale.set(w, h, d);
    part.updateMatrix();
    planks.setMatrixAt(id, part.matrix);
    planks.setColorAt(id++, new T.Color(0xab825b).multiplyScalar(0.66 + 0.43 * rand()));
  }
  for (let i = 0; i < 54; i++) timber(pier, 0.77, deck - i * 0.225, 2.36 + rand() * 0.09, 0.105, 0.212);
  for (const side of [-1, 1]) {
    timber(pier + side * 0.84, 0.62, deck - 6, 0.15, 0.22, 12.23);
    for (let i = 0; i < 7; i++) timber(pier + side * 1.14, 0.15, deck - i * 1.99, 0.17, 2.52, 0.17);
  }
  planks.castShadow = planks.receiveShadow = true;
  scene.add(planks);
  let baked = false;
  return (x: number, z: number) => {
    if (!baked) {
      for (const { mesh } of tiles) contact(mesh, map);
      baked = true;
    }
    for (const tile of tiles) {
      const dx = tile.x - x;
      if (tile.mesh.material === soil && z > -147 && Math.abs(dx) > 110) {
        tile.mesh.visible = false;
        if (tile.far) tile.far.visible = false;
      } else if (tile.far) {
        const near = Math.abs(dx) < 119;
        tile.mesh.visible = near;
        tile.far.visible = !near;
      } else if (tile.mesh.material === soil) {
        tile.mesh.visible = true;
      } else {
        tile.mesh.visible = dx * dx + (tile.z - z) ** 2 < (z > -170 ? 104 : 285) ** 2;
      }
    }
  };
}

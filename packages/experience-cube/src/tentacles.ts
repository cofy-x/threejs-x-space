import * as T from "three";
import { at, createArmRig, PAD_HEIGHT, PATCH, RINGS, type Arm, type ArmPose } from "./arm-rig";

export type { ArmPose } from "./arm-rig";

const { lerp, smoothstep } = T.MathUtils;
const { sin, cos, PI } = Math;
const COLLAR = new T.Vector3(0, 0.56, 0);

function surface(
  rows: number,
  columns: number,
  material: T.MeshStandardMaterial,
  name: string,
  pointed = false,
) {
  const count = (rows + 1) * (columns + 1);
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const normals = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const uv = new T.BufferAttribute(new Float32Array(count * 2), 2);
  const color = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("normal", normals);
  geometry.setAttribute("color", color);
  geometry.setAttribute("uv", uv);
  const indices: number[] = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j,
        b = a + 1,
        c = a + columns + 1,
        d = c + 1;
      indices.push(a, b, c);
      if (!pointed || i < rows - 1) indices.push(b, d, c);
    }
  }
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = name;
  return { mesh, positions, normals, color, uv };
}

const red = new T.Color("#b6462b"),
  rust = new T.Color("#853527");
const copper = new T.Color("#df804d"),
  flesh = new T.Color("#cf7774");
const pink = new T.Color("#e0a1a2");

function pigment(result: T.Color, length: number, phi: number, seed: number) {
  const a = length * 5.8 + seed * 1.37;
  const b =
    sin(a + 1.84 * sin(phi + seed)) * 0.49 +
    cos(2.3 * a + phi * 3 + 0.32 * seed) * 0.31 +
    sin(5.8 * a - phi * 4) * 0.23 +
    0.11 * sin(8.1 * a + 3 * phi);
  return result.copy(red).lerp(b < 0 ? rust : copper, Math.abs(b) * 0.8);
}

function armSurface(arm: Arm, material: T.MeshStandardMaterial, mobile: boolean) {
  const { id, working, frames } = arm;
  const name = "Arm" + (id + 1) + (working ? "_Manipulation" : "_Support");
  const sides = mobile ? 16 : 24,
    stride = sides + 1;
  const { mesh, positions, normals, color, uv } = surface(RINGS, sides, material, name, true);
  const profile = new T.Vector3(),
    tone = new T.Color();
  const collar = new T.Vector3();
  const contours: T.Vector2[] = [];
  const length = working
    ? id === 0
      ? 2.08
      : 2.31
    : at(arm.rest, 0).distanceTo(at(arm.rest, 1)) * RINGS;
  frames.forEach((f, i) => {
    const t = i / RINGS,
      v = length * (working ? t + 0.4 * t * (1 - t) : t);
    for (let j = 0; j <= sides; j++) {
      const phi = (2 * PI * j) / sides;
      const c = cos(phi),
        s = sin(phi);
      const edge = c + 0.056 * sin(v * 17.3 + id + s);
      const belly = smoothstep(edge, 0.26, 0.78) * smoothstep(i, 8, 19);
      const vertex = i * stride + j;
      const scale =
        1 +
        (0.014 * sin(v * 16 + 4 * phi) * cos(v * 21 - id) +
          0.016 * sin(v * 37 - 7 * phi + id) +
          0.028 * Math.max(0, cos(13 * phi + v * 41)) ** 4) *
          (1 - belly);
      // A pair of shallow channels recess the sockets below the surrounding
      // flesh, so the skin cannot cap the narrow cup openings on a tight bend.
      const groove = belly * (1 - smoothstep(Math.abs(Math.abs(s) - 0.49), 0.08, 0.325));
      // A broad, slightly flattened ventral pad and a narrower dorsal ridge.
      contours.push(
        new T.Vector2(
          c * (1 - Math.max(0, c) * (0.047 + f.pad * 0.078)) * scale -
            groove * (0.107 - 0.082 * f.pad),
          s * (1 + 0.062 * c + f.pad * 0.042) * scale,
        ),
      );
      pigment(tone, v, phi, id)
        .lerp(flesh, belly)
        .lerp(pink, belly * smoothstep(edge, 0.7, 1));
      tone.multiplyScalar(1 - 0.25 * groove);
      color.setXYZ(vertex, tone.r, tone.g, tone.b);
      uv.setXY(vertex, v + id * 0.267, j / sides);
    }
  });

  function update() {
    frames.forEach((f, i) => {
      const { center, radius, normal, side, tangent } = f;
      const a = frames[i - 1] ?? f,
        b = frames[i + 1] ?? f;
      const slope = (a.radius - b.radius) / a.center.distanceTo(b.center);
      for (let j = 0; j <= sides; j++) {
        const vertex = i * stride + j;
        const p = at(contours, vertex);
        profile.copy(normal).multiplyScalar(p.x).addScaledVector(side, p.y);
        const y = center.y + profile.y * radius;
        positions.setXYZ(
          vertex,
          center.x + profile.x * radius,
          Math.max(0.002, y),
          center.z + profile.z * radius,
        );
        if (i === RINGS) profile.copy(tangent);
        else profile.addScaledVector(tangent, slope).normalize();
        if (i < 22) {
          collar.fromBufferAttribute(positions, vertex).sub(COLLAR).normalize();
          const basal = 1 - smoothstep(i, 7, 22);
          profile.lerp(collar, 0.84 * basal).normalize();
        }
        normals.setXYZ(vertex, profile.x, profile.y, profile.z);
      }
    });
    positions.needsUpdate = normals.needsUpdate = true;
  }
  return { mesh, update };
}

// One continuous skirt around the eight shoulders. The upper side follows
// the rising arm ridges, dips into soft folds, then turns under the collar.
function web(arms: Arm[], material: T.MeshStandardMaterial, mobile: boolean) {
  const order = [7, 5, 3, 1, 0, 2, 4, 6].map((id) => at(arms, id));
  const bands = mobile ? 20 : 26,
    spans = mobile ? 11 : 16,
    columns = spans * order.length;
  const { mesh, positions, normals, uv, color } = surface(
    bands,
    columns,
    material,
    "InterbrachialWeb",
  );
  const from = new T.Vector3(),
    to = new T.Vector3(),
    point = new T.Vector3();
  const tone = new T.Color();
  const samples = Array.from({ length: (bands + 1) * (columns + 1) }, (_, k) => {
    const s = Math.floor(k / (columns + 1)) / bands;
    const angle = (k % (columns + 1)) / spans;
    const pair = Math.floor(angle),
      t = angle - pair;
    const a = at(order, pair % order.length),
      b = at(order, (pair + 1) % order.length);
    const bowed = sin(PI * t);
    const spread = sin(Math.min(1, s * 1.69) * PI * 0.5);
    const fall = smoothstep(s, 0.412, 1);
    const fold = sin(PI * 3 * t + 0.25 * sin(11 * s + angle)) * bowed;
    const height = 0.883 - spread * (0.418 * bowed + 0.079 * fold) - 0.831 * fall;
    const reach =
      spread * (1 - 0.171 * bowed + fold * 0.031) * (1 - 0.325 * fall) +
      0.011 * bowed * cos(17 * s);
    pigment(tone, s * 1.118, angle * 0.75 * PI, 3);
    tone.multiplyScalar(1 - fall * 0.415);
    color.setXYZ(k, tone.r, tone.g, tone.b);
    uv.setXY(k, s * 1.12, angle * 0.625);
    return { a, b, t, height, reach, fall };
  });

  function edge(arm: Arm, reach: number, height: number, result: T.Vector3) {
    const index = reach * (arm.working ? 19 : 21) + 3;
    const i = Math.floor(index);
    const f = at(arm.frames, i),
      g = at(arm.frames, i + 1);
    result.copy(f.center).lerp(g.center, index - i);
    result.y += height * lerp(f.radius, g.radius, index - i);
  }

  function update() {
    samples.forEach(({ a, b, reach, height, t, fall }, k) => {
      edge(a, reach, height, from);
      edge(b, reach, height, to);
      point.lerpVectors(from, to, t);
      point.y = lerp(point.y, -0.013, fall);
      positions.setXYZ(k, point.x, point.y, point.z);
    });
    mesh.geometry.computeVertexNormals();
    positions.needsUpdate = normals.needsUpdate = true;
  }
  return { mesh, update };
}

// A ruddy stalk, pale folded rim, inward-sloping infundibulum and deep pore.
// Y=1 is the sealing plane. Changing the instance height squashes the wall
// without changing the diameter or the contact location on a turning tile.
function suckerGeometry(small: boolean, mobile: boolean) {
  const profile: [number, number, string][] = [
    [1.075, -0.58, "#a34a47"],
    [1.38, 0.278, "#b15b55"],
    [1.294, 0.492, "#c76b60"],
    [1.112, 0.617, "#d28072"],
    [0.919, 0.698, "#c9685b"],
    [0.927, 0.783, "#df8f80"],
    [1, 0.895, "#d77a6d"],
    [0.962, 0.971, "#eca28e"],
    [0.89, 1, "#f7c6b2"],
    [0.826, 0.968, "#ffdbc5"],
    [0.766, 0.852, "#d99d91"],
    [0.542, 0.741, "#f4cebc"],
    [0.296, 0.723, "#f6dbc8"],
    [0.182, 0.683, "#c98a7d"],
    [0.114, 0.604, "#8a4339"],
    [0, 0.542, "#67302c"],
  ];
  const skip = small
    ? mobile
      ? [2, 4, 5, 7, 9, 11, 13]
      : [2, 5, 7, 9, 11, 13]
    : mobile
      ? [2, 5, 7, 13]
      : [];
  const rings = profile.filter((_, i) => !skip.includes(i));
  const sides = small ? (mobile ? 8 : 12) : mobile ? 12 : 20;
  const model = new T.LatheGeometry(
    rings.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  );
  const position = model.getAttribute("position"),
    uv = model.getAttribute("uv");
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const color = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const angle = 2 * PI * uv.getX(i);
    const ring = at(rings, i % rings.length);
    const v = profile.indexOf(ring) / (profile.length - 1);
    uv.setY(i, v);
    // The broad foot rolls down over the outside of the cylindrical arm.
    // Local Z faces the outer edge of each row, including the mirrored one.
    const side = cos(angle);
    const base = 1 - smoothstep(ring[1], 0.33, 0.818);
    const fold = (0.115 - 0.357 * side * side - 0.26 * side) * base;
    const lip = smoothstep(ring[1], 0.731, 0.855) * (1 - smoothstep(ring[1], 0.96, 0.992));
    position.setY(i, ring[1] + fold + 0.035 * sin(7 * angle + 4 * v) * lip);
    const r =
      1 + 0.022 * sin(angle * 4) + 0.042 * cos(angle * 3 + v * 1.85) - 0.109 * side * side * base;
    position.setX(i, position.getX(i) * r);
    position.setZ(i, position.getZ(i) * r);
    color.set(ring[2]).multiplyScalar(1 + 0.054 * sin(4 * angle + 0.59 * uv.getY(i)));
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  // At the pole the second triangle in each lathe quad has zero area.
  const indices = model.getIndex();
  const stride = 6 * (rings.length - 1);
  if (indices) model.setIndex(Array.from(indices.array).filter((_, i) => i % stride < stride - 3));
  model.computeVertexNormals();
  const normal = model.getAttribute("normal"),
    a = new T.Vector3(),
    b = new T.Vector3();
  const seam = rings.length * sides;
  for (let i = 0; i < rings.length; i++) {
    a.fromBufferAttribute(normal, i)
      .add(b.fromBufferAttribute(normal, i + seam))
      .normalize();
    for (const k of [i, i + seam]) normal.setXYZ(k, a.x, a.y, a.z);
  }
  for (let i = rings.length - 1; i < normal.count; i += rings.length) normal.setXYZ(i, 0, 1, 0);
  model.setAttribute("color", colors);
  return model;
}

function suckerRelief() {
  const width = 192,
    height = 64;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    const wall = smoothstep(t, 0.51, 0.691) * (1 - smoothstep(t, 0.855, 0.978));
    const rim = smoothstep(t, 0.08, 0.2) * (1 - smoothstep(t, 0.41, 0.51));
    for (let x = 0; x < width; x++) {
      const theta = (2 * PI * x) / width;
      const a = 18 * theta + 0.44 * sin(5 * theta + 1.89 * t);
      const rib = 0.51 + 0.272 * cos(a) + 0.15 * cos(2 * a - theta) + 0.064 * sin(7 * theta);
      const d = (wall + 0.26 * rim) * rib;
      const i = (x + y * width) * 4;
      data[i] = 255 - d * 57;
      data[i + 1] = 255 - d * 83;
      data[i + 2] = 255 - d * 91;
      data[i + 3] = 255;
    }
  }
  const map = new T.DataTexture(data, width, height);
  map.wrapS = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

function stations(arm: Arm) {
  if (arm.working)
    return [17, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 62, 67.65, 73.9, 80.1, 86.1, 90.4, 93.2];
  const spacing = at(arm.rest, 0).distanceTo(at(arm.rest, 1));
  const indices: number[] = [];
  for (let i = 17; i < 94;) {
    indices.push(i);
    i += (at(arm.frames, Math.floor(i)).radius * 0.997 + 0.0047) / spacing;
  }
  return indices;
}

function suckers(arms: Arm[], mobile: boolean) {
  const relief = suckerRelief();
  const material = new T.MeshStandardMaterial({
    name: "Rosy suction discs",
    vertexColors: true,
    roughness: 0.382,
    map: relief,
    bumpMap: relief,
    bumpScale: 0.0028,
  });
  const cups = arms.flatMap((arm) => {
    const samples = stations(arm);
    return samples.flatMap((along, i) =>
      [-1, 1].map((row) => {
        const interval = (samples[i + 1] ?? along + 1) - along;
        const station = along + 0.225 * row * interval;
        const a = at(arm.frames, Math.floor(station)),
          b = at(arm.frames, Math.ceil(station));
        const phase = 1.7 * arm.id + row * 3.68 + i * 2.62;
        const ratio = 0.444 + 0.033 * sin(phase);
        const size = ratio * lerp(a.radius, b.radius, station % 1);
        return { arm, row, station, a, b, size, ratio, phase, mix: station % 1 };
      }),
    );
  });
  const direction = new T.Vector3(),
    normal = new T.Vector3(),
    side = new T.Vector3();
  const along = new T.Vector3(),
    across = new T.Vector3(),
    foot = new T.Vector3();
  const offset = new T.Vector3();
  const matrix = new T.Matrix4();
  return [false, true].map((small) => {
    const group = cups.filter((cup) => small === cup.size < 0.043);
    const mesh = new T.InstancedMesh(suckerGeometry(small, mobile), material, group.length);
    mesh.name = small ? "TerminalSuckers" : "DoubleRowSuctionCups";
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.castShadow = !small;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const color = new T.Color();
    group.forEach(({ phase }, i) => {
      const light = 0.936 + 0.064 * sin(phase);
      mesh.setColorAt(i, color.setRGB(light, light * (0.95 + 0.04 * cos(phase)), light));
    });
    function update() {
      group.forEach(({ arm, row, a, b, mix, ratio, station }, i) => {
        const radius = lerp(a.radius, b.radius, mix);
        const pad = lerp(a.pad, b.pad, mix);
        const order = smoothstep(station, 61, 84);
        const pressure = pad * smoothstep(arm.grip, 0.318 * order, 0.682 + 0.318 * order);
        normal.lerpVectors(a.normal, b.normal, mix).normalize();
        side.lerpVectors(a.side, b.side, mix).normalize();
        direction
          .copy(normal)
          .addScaledVector(side, row * (arm.working ? 0.519 : 0.402) * (1 - pad))
          .normalize();
        foot
          .lerpVectors(a.center, b.center, mix)
          .addScaledVector(side, radius * row * lerp(0.394, 0.415, pad))
          .addScaledVector(normal, radius * lerp(arm.working ? 0.528 : 0.534, 0.574, pad));
        const free = radius * lerp(arm.working ? 0.473 : 0.468, 0.575, pad);
        let depth = lerp(free, Math.min(free, PAD_HEIGHT - radius * 0.574), pressure);
        const width = ratio * radius * (1 + 0.075 * pressure);
        // Just beyond the attached patch, a tilted rim touches before its
        // center. Shorten its wall by the overlap with the supporting plane.
        if (pad > 0 && pad < 1) {
          const dot = direction.dot(arm.handNormal);
          const cross = Math.sqrt(Math.max(0, 1 - dot * dot));
          const reach = offset.subVectors(foot, at(arm.frames, PATCH).center).dot(arm.handNormal);
          const room = PAD_HEIGHT + 0.031 * (1 - arm.grip) - reach - 1.04 * width * cross;
          if (dot > 0) depth = Math.min(depth, Math.max(depth * 0.7, room / dot));
        }
        const floor =
          foot.y + direction.y * depth - width * Math.sqrt(Math.max(0, 1 - direction.y ** 2));
        if (floor < 0) foot.y -= floor * 0.48;
        // Transport the full disc basis with the tissue. Aligning just its axis
        // could spin the asymmetric rim near a downward-facing contact.
        along.lerpVectors(a.tangent, b.tangent, mix);
        across.crossVectors(along, direction).setLength(row * width);
        along.crossVectors(direction, across).setLength(width);
        matrix.makeBasis(along, direction.multiplyScalar(depth), across).setPosition(foot);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    return { mesh, update };
  });
}

export function createTentacles(armMaterial: T.MeshStandardMaterial, mobile = false) {
  const root = new T.Group();
  root.name = "OctoArms";
  const rig = createArmRig();
  const arms = rig.arms.map((arm) => armSurface(arm, armMaterial, mobile));
  const cups = suckers(rig.arms, mobile);
  const parts = [...arms, web(rig.arms, armMaterial, mobile), ...cups];
  root.add(...parts.map(({ mesh }) => mesh));
  return {
    root,
    pads: rig.arms.filter((arm) => arm.working).map((arm) => at(arm.frames, PATCH)),
    update(pose: ArmPose) {
      rig.update(pose);
      for (const part of parts) part.update();
    },
    dispose() {
      parts.forEach(({ mesh }) => mesh.geometry.dispose());
      for (const { mesh } of cups) mesh.dispose();
      const material = at(cups, 0).mesh.material;
      material.bumpMap?.dispose();
      material.dispose();
    },
  };
}

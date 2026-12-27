import * as T from "three";
import { Model, tau, type Point } from "./bike/model.ts";
import { deck, ease, pier, random, shore, wind } from "./world.ts";

const { sin, cos } = Math;

// Timber streaks follow the length of a bent board in its own UV space,
// preserving the wet grain as the hull pitches and yaws.
function timber() {
  const rand = random(512),
    lines = Array.from({ length: 128 }, rand);
  const pixels = new Uint8Array(512 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    let streak = 0.5;
    for (let x = 0; x < 512; x++) {
      const f = y + 2.1 * sin(0.025 * x + 0.19 * y) + 0.53 * sin(0.073 * x - 0.12 * y);
      streak = 0.86 * streak + 0.14 * rand();
      const value = Math.min(
        255,
        121 +
          74 * (lines[Math.floor(f) & 127] ?? 0.5) +
          117 * (streak - 0.5) +
          44 * rand() +
          21 * cos(f * 0.71),
      );
      pixels.set([value, value, value, 255], 4 * (y * 512 + x));
    }
  }
  const map = new T.DataTexture(pixels, 512, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({ vertexColors: true, map, roughnessMap: map, roughness: 0.77 });
}

function skiff(scene: T.Scene) {
  const root = new T.Group();
  const hull = new Model(),
    ropeColor = 0xc4a26e;
  scene.add(root);
  const beam = (v: number) => 0.714 * (1 - 0.76 * v * v + 0.19 * v ** 3);
  const lift = (v: number) => 0.22 * v * v - 0.036 * v;
  const boards = [0x382721, 0x564039, 0x784c32, 0xa36d46, 0x996140, 0x38645f, 0xb58552];
  for (const side of [-1, 1]) {
    boards.forEach((c, i) => {
      const board = new T.BoxGeometry(0.047, 0.089, 5, 1, 1, 26);
      const pos = board.getAttribute("position");
      for (let j = 0; j < pos.count; j++) {
        const v = pos.getZ(j) / 2.5;
        const h = pos.getY(j) + 0.091 * i;
        const w = beam(v) * (0.7 + h * 0.53);
        pos.setX(j, pos.getX(j) + side * (w + 0.005 * sin(i * 3)));
        pos.setY(j, h - 0.17 + lift(v));
      }
      hull.add(board, c);
    });
    const edge: Point[] = [];
    for (let j = 0; j <= 20; j++) {
      const v = j * 0.1 - 1;
      const x = side * beam(v),
        y = 0.416 + lift(v),
        z = v * 2.5;
      edge.push([x, y, z]);
      if (j % 2 === 0) {
        hull.rod([x * 0.72, -0.156 + lift(v), z], [x * 0.97, y, z], 0.025, 0x724027);
        hull.ball([x, y + 0.022, z], [0.008, 0.005, 0.009], 0x34312c, 7);
      }
    }
    hull.curve(edge, 0.027, 0xb38258, 48, 7);
    for (let i = 0; i < 7; i++) {
      const y = i * 0.091 - 0.17 + lift(side);
      hull.box([0, y, side * 2.48], [2 * beam(side) * (0.7 + i * 0.048) + 0.05, 0.089, 0.051], 0x825335);
    }
    for (let i = 0; i < 3; i++) {
      const z = 1.2 - i * 1.04;
      const x = side * (beam(z / 2.5) + 0.025);
      hull.ring([x, 0.19, z], 0.121, 0.025, 0x302e2b, "x");
      hull.rod([x, 0.302, z], [x - side * 0.041, 0.417 + lift(z / 2.5), z], 0.012, ropeColor);
    }
  }
  const floor = new T.BoxGeometry(2, 0.042, 5, 6, 1, 26);
  const pos = floor.getAttribute("position");
  for (let j = 0; j < pos.count; j++) {
    const v = pos.getZ(j) / 2.5;
    pos.setX(j, pos.getX(j) * beam(v) * 0.83);
    pos.setY(j, pos.getY(j) + 0.086 + lift(v));
  }
  hull.add(floor, 0x63412d);
  for (let i = 0; i < 17; i++) {
    const v = i * 0.09 - 0.72;
    hull.box(
      [0, 0.121 + lift(v), v * 2.5],
      [1.63 * beam(v), 0.047, 0.212],
      i % 3 === 0 ? 0x9d6640 : 0x815035,
    );
  }
  for (const z of [-1.44, -0.04, 1.42]) {
    hull.box([0, 0.238, z], [beam(z * 0.4) * 1.82, 0.058, 0.259], 0x9f6642);
    for (const d of [-1, 1])
      hull.ball([d * beam(z * 0.4) * 0.76, 0.267, z], [0.01, 0.006, 0.01], 0x48382c, 8);
  }
  hull.rod([-0.39, 0.302, 1.49], [0.31, 0.294, -1.54], 0.024, 0xc79054);
  hull.box([0.316, 0.303, -1.536], [0.149, 0.041, 0.6], 0xa57545, -0.22);
  for (let i = 0; i < 5; i++)
    hull.ring([-0.223, 0.186 + i * 0.019, -0.812], 0.189 + 0.016 * sin(i * 3), 0.014, ropeColor, "y");
  for (let k = 0; k < 3; k++) {
    const z = 1.82 + k * 0.24;
    hull.box([0, 0.398 + lift(z * 0.4), z], [beam(z * 0.4) * 1.87, 0.041, 0.234], 0x8b5932);
  }
  hull.rod([0, 0.53, 2.24], [0, 0.728, 2.24], 0.044, 0x5d3826);
  hull.ring([0, 0.672, 2.24], 0.053, 0.012, ropeColor, "y", 16);
  const material = timber();
  hull.mesh(material, root);
  const tether = new Model();
  for (let i = 0; i < 4; i++) tether.ring([0, i * 0.022, 0], 0.123, 0.014, ropeColor, "y", 12);
  const post = new T.Vector3(pier - 1.14, 1.024, deck - 11.94);
  const knot = tether.mesh(material, scene, [post.x, post.y, post.z]);
  const rope = new Model();
  const lineShape = new T.CylinderGeometry(0.014, 0.014, 1, 7, 21).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const y0: number[] = [];
  for (let i = 0; i < lineShape.getAttribute("position").count; i++)
    y0.push(lineShape.getAttribute("position").getY(i));
  rope.add(lineShape, ropeColor);
  const line = rope.mesh(material, scene);
  const end = new T.Vector3();
  return (time: number, eye: T.Vector3) => {
    const distance = eye.distanceToSquared(post);
    root.visible = distance < 200 ** 2;
    line.visible = distance < 60 ** 2;
    knot.visible = line.visible;
    if (!root.visible) return;
    const strength = wind(pier, 1, deck - 13, time);
    const phase = 2.1 * time + 0.35 * sin(1.13 * time);
    root.position.set(
      pier - 4.8 + 0.105 * sin(time * 0.37),
      0.018 * sin(phase) + 0.025 * strength * sin(phase * 1.86),
      deck - 15.4 + 0.13 * cos(time * 0.42),
    );
    root.rotation.set(
      0.012 * sin(phase - 1),
      0.1 + 0.032 * sin(0.74 * time),
      (0.017 + 0.023 * strength) * sin(phase * 1.09),
      "YXZ",
    );
    end.set(0, 0.669, 2.24).applyQuaternion(root.quaternion).add(root.position);
    line.position.copy(post);
    line.lookAt(end);
    const length = post.distanceTo(end);
    line.scale.set(1, 1, length);
    const points = line.geometry.getAttribute("position");
    const sag = 0.31 - 0.17 * (length - 3.76);
    for (let i = 0; i < points.count; i++) {
      const u = points.getZ(i);
      points.setY(i, (y0[i] ?? 0) - sag * 4 * u * (1 - u));
    }
    points.needsUpdate = true;
  };
}

function plumage() {
  const white = 0xf4f5f0,
    feather = 0xe1e4e1,
    dark = 0x312e26;
  const body = new Model(),
    leg = new Model(),
    neck = new Model(),
    wing = new Model(),
    tip = new Model();
  body.ball([0, 0, 0], [0.078, 0.078, 0.177], white, 12);
  body.ball([0, 0.014, 0.132], [0.061, 0.026, 0.121], feather, 10);
  neck.curve(
    [
      [0, 0, 0],
      [0, 0.048, -0.074],
      [0, 0.153, -0.029],
      [0, 0.248, -0.079],
    ],
    0.026,
    white,
    14,
    7,
  );
  neck.ball([0, 0.257, -0.088], [0.033, 0.038, 0.057], white, 12);
  neck.rod([0, 0.252, -0.122], [0, 0.244, -0.232], 0.014, dark, 0.001);
  for (const d of [-1, 1]) {
    neck.ball([0.028 * d, 0.26, -0.104], [0.007, 0.006, 0.006], dark, 7);
    leg.rod([0.03 * d, 0, 0], [0.031 * d, -0.278, 0.073], 0.0055, dark);
    leg.rod([0.031 * d, -0.278, 0.073], [0.034 * d, -0.289, 0.011], 0.005, 0xbe9031);
  }
  wing.ball([0.145, 0, 0.014], [0.177, 0.029, 0.103], white, 12);
  for (let i = 0; i < 8; i++) {
    const a = 0.083 * i;
    wing.ball([0.036 * i, 0, 0.074], [0.038, 0.013, 0.089], feather, 7);
    tip.add(
      new T.SphereGeometry(1, 8, 5)
        .scale(0.152, 0.014, 0.03)
        .rotateY(0.16 - a)
        .translate(0.108 - 0.088 * a, 0.013 * sin(i * 0.53), 0.031 * i - 0.079),
      i % 3 === 1 ? feather : white,
    );
  }
  return { body, leg, neck, wing, tip };
}

export const roosts = [38, 710];

// The live mixer and the offline capture both use this encounter schedule.
export function flightClock(x: number) {
  const z = shore(x);
  let takeoff = Infinity;
  return (time: number, eye: T.Vector3) => {
    const d = Math.hypot(eye.x - x, eye.z - z);
    if (d > 88) takeoff = Infinity;
    if (d < 28 && !Number.isFinite(takeoff)) takeoff = time + 0.21;
    return time - takeoff;
  };
}

function flock(scene: T.Scene, seed: number) {
  const rand = random(seed),
    count = 6;
  const station = new T.Group();
  scene.add(station);
  const parts = plumage();
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const dummy = new T.Object3D();
  const batch = (model: Model, n = count) => {
    const mesh = model.mesh(surface, dummy);
    const pack = new T.InstancedMesh(mesh.geometry, surface, n);
    pack.castShadow = true;
    pack.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // A single moving group is culled by its distance from the listener.
    pack.frustumCulled = false;
    station.add(pack);
    return pack;
  };
  const bodies = batch(parts.body),
    legs = batch(parts.leg),
    necks = batch(parts.neck),
    wings = batch(parts.wing, 2 * count),
    tips = batch(parts.tip, 2 * count);
  const ripples = new T.InstancedMesh(
    new T.RingGeometry(0.958, 1, 27).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xc8f3fd, transparent: true, opacity: 0.38, depthWrite: false }),
    count * 2,
  );
  ripples.frustumCulled = false;
  station.add(ripples);
  const sites = Array.from({ length: count }, (_, i) => ({
    x: i * 1.73 - 4.5 + rand() * 1.46,
    dz: -0.31 - rand() * 1.12,
    delay: i * 0.17 + rand() * 0.4,
    phase: rand() * tau,
    scale: 0.87 + 0.22 * rand(),
  }));
  const torso = new T.Object3D(),
    shoulder = new T.Object3D(),
    wrist = new T.Object3D();
  const matrix = new T.Matrix4();
  const x0 = seed,
    z0 = shore(x0);
  const elapsed = flightClock(x0);
  const drops = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xdbf3ff, transparent: true, opacity: 0.63 }),
    count * 6,
  );
  drops.frustumCulled = false;
  station.add(drops);
  return (time: number, eye: T.Vector3) => {
    const flight = elapsed(time, eye);
    const d = Math.hypot(eye.x - x0, eye.z - z0);
    station.visible = d < 78 && flight < 25;
    if (!station.visible) return;
    drops.visible = flight > 0 && flight < 2;
    sites.forEach(({ x, dz, delay, phase, scale }, i) => {
      const origin = x0 + x,
        water = shore(origin) + dz;
      const t = Math.max(0, flight - delay);
      if (drops.visible)
        for (let k = 0; k < 6; k++) {
          const u = t - 0.07 * k,
            h = (1.7 + 0.31 * cos(k + phase)) * u - 4.905 * u * u;
          dummy.position.set(
            origin + u * cos(k * 1.7) + k * 0.028,
            h + 0.02,
            water + 0.53 * u * sin(phase + k),
          );
          const r = h > 0 ? 0.015 + 0.009 * sin(k + phase) : 0;
          dummy.scale.set(r, 1.42 * r, r);
          dummy.updateMatrix();
          drops.setMatrixAt(i * 6 + k, dummy.matrix);
        }
      const t0 = Math.min(t, 1.8);
      const dist = (3.8 + 0.28 * sin(phase)) * t0 * t0 + 13.7 * (t - t0);
      const soar = ease(0.2, 1.4, t);
      const wingBeat = sin((14 + 0.36 * phase) * t) * ease(0, 0.15, t);
      const rise = 0.67 * soar + Math.max(0, t - 3.4) * (1.46 + 0.18 * sin(phase));
      torso.position.set(
        origin + dist * (0.55 + 0.057 * phase),
        0.26 * scale + rise + 0.059 * wingBeat + 0.016 * sin(time + phase),
        water - dist * (0.47 + 0.24 * sin(phase)),
      );
      torso.rotation.set(
        0.09 + 0.31 * sin(Math.min(t, 1.6) * 1.95),
        -0.94 + 0.23 * sin(time * 0.43 + phase),
        0.067 * cos(t * 1.8 + phase),
        "YXZ",
      );
      torso.scale.setScalar(scale);
      torso.updateMatrix();
      bodies.setMatrixAt(i, torso.matrix);
      dummy.scale.setScalar(1);
      dummy.position.set(0, 0.013, -0.099);
      dummy.rotation.set(
        -soar * 0.87 - 0.31 * Math.sin(time * 1.61 + phase) * (1 - soar),
        0.18 * sin(phase + time),
        0,
      );
      dummy.updateMatrix();
      necks.setMatrixAt(i, matrix.multiplyMatrices(torso.matrix, dummy.matrix));
      dummy.position.set(0, -0.03, 0.076);
      dummy.rotation.set(-1.21 * soar, 0, 0);
      dummy.updateMatrix();
      legs.setMatrixAt(i, matrix.multiplyMatrices(torso.matrix, dummy.matrix));
      for (let k = 0; k < 2; k++) {
        const side = k * 2 - 1,
          slot = i * 2 + k,
          folded = 1 - ease(0, 0.38, t);
        shoulder.position.set(side * 0.029, 0.024, -0.059);
        shoulder.rotation.set(0, -side * folded * 1.28, side * (0.16 + 0.86 * wingBeat), "YXZ");
        shoulder.scale.set(1, 1, 1 - 0.75 * folded);
        shoulder.updateMatrix();
        shoulder.matrix.premultiply(torso.matrix);
        matrix.copy(shoulder.matrix);
        if (side === -1) matrix.makeRotationZ(Math.PI).premultiply(shoulder.matrix);
        wings.setMatrixAt(slot, matrix);
        wrist.position.set(side * 0.275, 0, 0);
        wrist.rotation.set(0, side * folded * 2.86, side * (-0.34 + 0.38 * sin(13.2 * t - 1) * soar));
        wrist.updateMatrix();
        wrist.matrix.premultiply(shoulder.matrix);
        matrix.copy(wrist.matrix);
        if (side === -1) matrix.makeRotationZ(Math.PI).premultiply(wrist.matrix);
        tips.setMatrixAt(slot, matrix);
        const radius = t === 0 ? (time * 0.54 + phase + 0.5 * k) % 1 : t - 0.33 * k;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(origin + 0.28 * k * soar, 0.029, water);
        dummy.scale.setScalar(radius > 0 && radius < 1 ? 0.063 + radius * (t === 0 ? 0.44 : 0.83) : 0);
        dummy.updateMatrix();
        ripples.setMatrixAt(slot, dummy.matrix);
      }
    });
    if (drops.visible) drops.instanceMatrix.needsUpdate = true;
    for (const pack of [bodies, legs, necks, wings, tips, ripples]) pack.instanceMatrix.needsUpdate = true;
  };
}

export function wildlife(scene: T.Scene) {
  const boat = skiff(scene),
    flocks = roosts.map((x) => flock(scene, x));
  return (time: number, camera: T.PerspectiveCamera) => {
    const eye = camera.position;
    boat(time, eye);
    for (const update of flocks) update(time, eye);
  };
}

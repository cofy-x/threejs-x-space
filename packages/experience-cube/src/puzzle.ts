import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { applyMove, solvedCubies, type Move } from "./cube-state";
import type { Pose } from "./timeline";

export const STICKERS = ["#e9533a", "#f6731d", "#ffbd1a", "#f8e5bd", "#169876", "#2278ac"];
const PITCH = 0.258;
interface Pad {
  center: T.Vector3;
  tangent: T.Vector3;
}

// Round the lips, keeping the inner face on the suckers' contact plane.
function labelGeometry() {
  const corners = 6;
  const stride = (corners + 1) * 4;
  const vertices: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const sections = [
    [0.022, 0.12, 0],
    [0.022, 0.123, 0.16],
    [0.021, 0.1265, 0.68],
    [0.0185, 0.1284, 1.2],
    [0.015, PITCH / 2, Math.PI / 2],
  ] as const;
  for (const [level, [radius, z, slope]] of sections.entries()) {
    for (let corner = 0; corner < 4; corner++) {
      const cx = corner === 0 || corner === 3 ? 0.09 : -0.09;
      const cy = corner < 2 ? 0.09 : -0.09;
      for (let j = 0; j <= corners; ++j) {
        const a = ((corner + j / corners) * Math.PI) / 2;
        const x = cx + Math.cos(a) * radius;
        const y = cy + Math.sin(a) * radius;
        const i = vertices.length / 3;
        const next = level * stride + ((i + 1) % stride);
        vertices.push(x, y, z);
        uvs.push(x / 0.224 + 0.5, y / 0.224 + 0.5);
        if (level > 0) indices.push(i - stride, next - stride, i, i, next - stride, next);
        if (level === sections.length - 1) {
          // A slight crown in the shading softens the reflection at the rim.
          normals.push(0.23 * x, 0.23 * y, 1);
          indices.push(i, next, stride * sections.length);
        } else {
          normals.push(Math.cos(a) * Math.cos(slope), Math.sin(a) * Math.cos(slope), Math.sin(slope));
        }
      }
    }
  }
  vertices.push(0, 0, PITCH / 2);
  normals.push(0, 0, 1);
  uvs.push(0.5, 0.5);
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  return geometry;
}

function scuffMap(random: () => number) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    const grain = random();
    const x = (((i / 4) % size) * 2 * Math.PI) / size;
    const y = (Math.floor(i / 4 / size) * 2 * Math.PI) / size;
    const film =
      Math.sin(3 * x + 4 * y + 2 * Math.cos(x - 3 * y)) +
      0.6 * Math.cos(x * 7 - 5 * y + Math.sin(9 * y)) +
      0.25 * Math.sin(23 * x + 12 * y);
    data[i] = 127 + grain * 26;
    data[i + 1] = 141 + grain * 48 + 32 * film;
    data[i + 2] = grain * 12;
    data[i + 3] = 107 + film * 52 + grain * 39;
  }
  // Each score has a sunken groove, a raised edge and a broken tail.
  for (let i = 0; i < 109; i++) {
    const x = random() * size;
    const y = random() * size;
    const a = random() * Math.PI;
    const l = 2 + random() ** 3 * 37;
    for (let j = 0; j < l; j++) {
      const u = (x + Math.cos(a) * j + size) % size;
      const v = (y + Math.sin(a) * j) % size;
      const k = (Math.floor(v) * size + Math.floor(u)) * 4;
      if (random() < 0.14) continue;
      const strength = Math.sqrt(1 - j / l) * (0.45 + 0.55 * random());
      data[k] = 140 - strength * 130;
      data[(k + 4) % data.length] = 140 + strength * 110;
      data[k + 1] = 205 + strength * 50;
      data[k + 2] = 30 + strength * 220;
    }
  }
  const wear = new T.DataTexture(data, size, size);
  wear.wrapS = wear.wrapT = T.RepeatWrapping;
  wear.magFilter = T.LinearFilter;
  wear.minFilter = T.LinearMipmapLinearFilter;
  wear.generateMipmaps = true;
  wear.needsUpdate = true;
  return wear;
}

function labelMaterial(wear: T.DataTexture, pads: Pad[]) {
  const material = new T.MeshPhysicalMaterial({
    roughness: 0.67,
    roughnessMap: wear,
    bumpMap: wear,
    bumpScale: 0.00086,
    clearcoat: 0.16,
    clearcoatRoughness: 0.31,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.padCenter = { value: pads.map((pad) => pad.center) };
    shader.uniforms.padTangent = { value: pads.map((pad) => pad.tangent) };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `
      #include <uv_vertex>
      vec2 offset = fract(vec2(0.61803, 0.3199) * float(gl_InstanceID));
      vRoughnessMapUv += offset;
      vBumpMapUv += offset;
    `,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `
      #include <common>
      #if PAD_COUNT > 0
        uniform vec3 padCenter[PAD_COUNT];
        uniform vec3 padTangent[PAD_COUNT];
      #endif
    `,
      )
      .replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 edgeUV = abs(vUv - 0.5);
      vec2 corner = max(vec2(0.), edgeUV - 0.402);
      float edge = smoothstep(.055, .098, length(corner));
      vec4 score = texture2D(roughnessMap, vRoughnessMapUv);
      float film = smoothstep(.55,.94,score.a);
      float chip = edge * smoothstep(.052,.16,score.b + film * .095);
      float abrasion = smoothstep(.036,.38,score.b);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.69,.48,.25), .28*abrasion + .42*chip + .13*edge);
      diffuseColor.rgb *= 1. - .11*edge - .078*film;
    `,
      )
      .replace(
        "#include <lights_fragment_end>",
        `
      #include <lights_fragment_end>
      #if PAD_COUNT > 0
        // The animal is absent from the fixed light probe. Shade the flank
        // facing its body, with more open sky toward the top of the puzzle.
        vec3 point = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec3 den = mat3(viewMatrix) * vec3(-.8, 0., -.6);
        float shelter = saturate(dot(geometryNormal, den)) * saturate(1.1 - .47*point.y);
        reflectedLight.indirectDiffuse *= 1. - vec3(.72,.63,.57) * shelter;

        // A capsule follows each pair of sealing rows. Warm light from the
        // skin still reaches the label near the closest contact.
        float distanceSq = 1.;
        for(int i=0; i<PAD_COUNT; ++i) {
          vec3 delta = point - padCenter[i];
          delta -= padTangent[i] * clamp(dot(delta,padTangent[i]),-.093,.093);
          distanceSq = min(distanceSq,dot(delta,delta));
        }
        float covered = exp(-56.*max(0.,distanceSq-.0068));
        reflectedLight.indirectDiffuse *= 1. - vec3(.50,.72,.82) * covered;
        reflectedLight.indirectSpecular *= 1. - vec3(.16,.48,.62) * covered;
      #endif
    `,
      );
  };
  material.defines = { ...material.defines, USE_UV: "", PAD_COUNT: pads.length };
  return material;
}

export function createPuzzle(pads: Pad[] = []) {
  const root = new T.Group();
  root.name = "Lost cube";
  let seed = 421;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const wear = scuffMap(random);
  const blocks = new T.InstancedMesh(
    new RoundedBoxGeometry(0.248, 0.248, 0.248, 2, 0.023),
    new T.MeshStandardMaterial({
      color: "#3e3933",
      roughnessMap: wear,
      roughness: 0.66,
      bumpMap: wear,
      bumpScale: 0.00048,
    }),
    27,
  );
  const labels = new T.InstancedMesh(labelGeometry(), labelMaterial(wear, pads), 54);
  const sand = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.93 }),
    112,
  );
  root.add(blocks, labels, sand);
  for (const mesh of [blocks, labels, sand]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow = mesh !== sand;
    mesh.receiveShadow = true;
  }

  const home = solvedCubies();
  let snapshots = [home];
  function setSequence(scramble: Move[], solution: Move[]) {
    let state = scramble.reduce(applyMove, home);
    snapshots = [state];
    for (const move of solution) {
      state = applyMove(state, move);
      snapshots.push(state);
    }
  }

  const matrix = new T.Matrix4();
  const pieceTransform = home.map(() => new T.Matrix4());
  const front = new T.Vector3(0, 0, 1);
  const grains: { piece: number; local: T.Matrix4 }[] = [];
  const faces = home.flatMap(({ home }, piece) =>
    home.flatMap((side, axis) => {
      if (!side) return [];
      const normal = new T.Vector3().setComponent(axis, side);
      const local = new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(front, normal),
      );
      const color = new T.Color(STICKERS[axis * 2 + Number(side < 0)]).multiplyScalar(
        0.94 + random() * 0.06,
      );
      const count = random() < 0.31 ? 1 + Math.floor(random() * 6) : 0;
      for (let i = 0; i < count && grains.length < sand.count; i++) {
        const particle = new T.Object3D();
        const r = 0.002 + random() * 0.0035;
        particle.position.set((random() - 0.5) * 0.16, 0.111 + r * 0.64, 0.1246);
        particle.rotation.set(random(), random(), random());
        particle.scale.set(r * 1.2, r, r * 0.8);
        particle.updateMatrix();
        const side = new T.Matrix4().makeRotationZ((Math.floor(random() * 4) * Math.PI) / 2);
        sand.setColorAt(
          grains.length,
          new T.Color("#e5d0a4").multiplyScalar(0.45 + random() * 0.55),
        );
        grains.push({ piece, local: local.clone().multiply(side).multiply(particle.matrix) });
      }
      return [{ piece, local, color }];
    }),
  );
  sand.count = grains.length;
  faces.forEach((face, i) => labels.setColorAt(i, face.color));
  const position = new T.Vector3();
  const rotation = new T.Quaternion();
  const scale = new T.Vector3(1, 1, 1);

  function update({ index, move, cubePosition, cubeRotation, layerRotation }: Pose) {
    root.position.copy(cubePosition);
    root.quaternion.copy(cubeRotation);
    const state = snapshots[index];
    if (!state) return;
    for (const [i, piece] of state.entries()) {
      position.set(...piece.position);
      rotation.set(...piece.orientation);
      if (move && position[move.axis] === move.layer) {
        position.applyQuaternion(layerRotation);
        rotation.premultiply(layerRotation);
      }
      const transform = pieceTransform[i];
      if (!transform) continue;
      transform.compose(position.multiplyScalar(PITCH), rotation, scale);
      blocks.setMatrixAt(i, transform);
    }
    for (const [i, face] of faces.entries()) {
      const body = pieceTransform[face.piece];
      if (body) labels.setMatrixAt(i, matrix.multiplyMatrices(body, face.local));
    }
    for (const [i, grain] of grains.entries()) {
      const body = pieceTransform[grain.piece];
      if (body) sand.setMatrixAt(i, matrix.multiplyMatrices(body, grain.local));
    }
    blocks.instanceMatrix.needsUpdate =
      labels.instanceMatrix.needsUpdate =
      sand.instanceMatrix.needsUpdate =
        true;
  }

  return {
    root,
    setSequence,
    update,
    dispose() {
      wear.dispose();
      for (const mesh of [blocks, labels, sand]) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

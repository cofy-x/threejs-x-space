import * as T from "three";
import { coast, height, lane, pier, random, route, shore, tangent, windGLSL } from "./world.ts";
import { surface } from "./ground.ts";
import type { Collisions } from "./motion.ts";

import { spray, sedges } from "./flora/sprays.ts";
import { Wood } from "./flora/trees.ts";
import { gravel } from "./flora/gravel.ts";

const { sin, cos, PI } = Math;
const waving = /* glsl */ `
  vec3 root=instanceMatrix[3].xyz;
  float seed=fract(dot(root.xz,vec2(7.7921,3.5117)));
  #ifdef USE_MAP
  vMapUv=(vMapUv+vec2(step(.5,seed),step(.5,fract(2.*seed))))*.5;
  #endif
  float gust=breeze(root,plantTime-.16*weight-.09*uv.y);
  float phase=dot(root.xz,vec2(.98,1.91));
  float ripple=sin(plantTime*5.21+phase+position.x*2.6+seed*2.);
  float sway=(.05+gust)*(.73+.13*ripple+.21*seed+.16*sin(phase*2.73+plantTime*3.42));
  float span=length(instanceMatrix[1].xyz);
  float amount=uv.y*(.17+.83*uv.y)*span*sway*weight;
  vec3 offset=vec3((.23+.114*ripple)*amount,-.37*amount*sway,amount);
  mvPosition.xyz+=offset;
`;
function flexible(map: T.Texture | null, time: T.IUniform, amount: number) {
  const material = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.965,
    alphaTest: map ? 0.34 : 0,
  });
  const depth = new T.MeshDepthMaterial({
    map,
    alphaTest: map ? 0.34 : 0,
    side: T.DoubleSide,
    depthPacking: T.RGBADepthPacking,
  });
  for (const mat of [material, depth]) {
    mat.customProgramCacheKey = () => (amount > 0.34 ? "meadow" : "plant");
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.plantTime = time;
      shader.uniforms.weight = { value: amount };
      shader.vertexShader =
        windGLSL +
        `uniform float plantTime; uniform float weight;\n` +
        shader.vertexShader
          .replace(
            "#include <color_vertex>",
            `#include <color_vertex>
            #ifndef USE_MAP
              vColor.rgb*=(.21+.53*uv.y)*(.88+.25*sin(position.x*29.+position.z*16.));
            #endif
          `,
          )
          .replace(
            "#include <worldpos_vertex>",
            T.ShaderChunk.worldpos_vertex.replace(
              "worldPosition = instanceMatrix * worldPosition;",
              "worldPosition = instanceMatrix * worldPosition; worldPosition.xyz+=offset;",
            ),
          )
          .replace(
            "#include <project_vertex>",
            T.ShaderChunk.project_vertex.replace(
              "mvPosition = instanceMatrix * mvPosition;",
              "mvPosition = instanceMatrix * mvPosition;" + waving,
            ),
          );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <alphatest_fragment>",
          `#include <alphatest_fragment>
        diffuseColor.rgb*=1.+.26*(1.-diffuseColor.a);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
        normal=normalize(.84*normal*faceDirection+viewMatrix[1].xyz);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        outgoingLight+=diffuseColor.rgb*vec3(.16,.139,.084)*(.53+.47*abs(normal.z));
        outgoingLight*= ${amount > 0.34 ? ".724" : ".86"};
        #include <opaque_fragment>
      `,
        );
    };
  }
  return { material, depth };
}

export function garden(scene: T.Scene, map: Collisions) {
  const clock = { value: 0 };
  const rand = random(911);
  const trunks = new Map<string, Wood>();
  const near: { mesh: T.Mesh; dist: number; shadow: number; count: number }[] = [];
  const layers = new Map<
    string,
    {
      geometry: T.BufferGeometry;
      material: T.Material;
      depth?: T.MeshDepthMaterial;
      colors: T.Color[];
      matrices: T.Matrix4[];
      range: number;
    }
  >();
  const obj = new T.Object3D();
  const quad = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const stem = new T.PlaneGeometry(1, 1, 1, 2).translate(0, 0.5, 0);
  const sprayTip = stem.clone();
  const tips = sprayTip.getAttribute("position");
  for (let i = 0; i < tips.count; i++) {
    const y = tips.getY(i),
      x = tips.getX(i);
    tips.setZ(i, y * (0.29 + 0.16 * x - 0.44 * y));
  }
  sprayTip.computeVertexNormals();
  const { stone, rock, chip, shade, spot } = gravel();
  const leaf = flexible(spray("leaves"), clock, 0.18),
    reed = flexible(spray("reed"), clock, 0.36);
  const grainMap = spray("grain");
  const grain = flexible(grainMap, clock, 0.28);
  const tuft = sedges(),
    sedge = flexible(null, clock, 0.31);
  const flower = flexible(spray("flowers"), clock, 0.32);
  const grass = flexible(spray("meadow"), clock, 0.48);
  const barkMap = surface("bark");
  const bark = new T.MeshStandardMaterial({
    map: barkMap,
    bumpMap: barkMap,
    bumpScale: 0.021,
    vertexColors: true,
  });
  function add(
    geometry: T.BufferGeometry,
    m: { material: T.Material; depth?: T.MeshDepthMaterial },
    color: T.Color,
    range: number,
  ) {
    const { x, z } = obj.position;
    const span = geometry === tuft ? 14 : m.material === rock.material || m === shade ? 22 : 32;
    const key = [geometry.id, m.material.id, Math.floor((x + 12) / span), Math.floor((z + 12) / span)].join(
      "/",
    );
    let list = layers.get(key);
    if (!list) {
      list = { geometry, ...m, colors: [], matrices: [], range };
      layers.set(key, list);
    }
    obj.updateMatrix();
    list.matrices.push(obj.matrix.clone());
    list.colors.push(color);
  }
  function tree(x: number, z: number, h: number) {
    map.add(x, z, h * 0.055, h * 0.055);
    // Keep the original walkable footprints. Growth now has a separate stream
    // so changing branch counts cannot move any subsequent tree or plant.
    for (let i = 0; i < (z < -225 ? 3411 : 3412); i++) rand();
    const key = Math.floor((x + 12) / 32) + "/" + Math.floor((z + 12) / 32);
    let cell = trunks.get(key);
    if (!cell) {
      cell = new Wood();
      trunks.set(key, cell);
    }
    cell.grow(x, z, h, (point, a, elevation, roll, length, width, tint) => {
      obj.position.copy(point);
      obj.rotation.set(PI * 0.5 - elevation, PI * 0.5 - a, 0, "YXZ");
      obj.rotateY(roll);
      obj.scale.set(width, length, length);
      add(sprayTip, leaf, tint, 165);
    });
  }
  tree(lane(149) - 3, -149, 14);
  tree(-5.2, -231, 7.5);
  tree(6.2, -225, 9.2);
  tree(-8, -253, 6.3);
  tree(pier + 3.75, coast(pier) - 3.25, 12);
  for (let x = 38; x < 1000; x += 4 + 10 * rand()) {
    if (Math.abs(x - pier) < 13) continue;
    if ((x > 95 && x < 167) || (x > 472 && x < 492) || rand() < 0.19) {
      const side = rand() < 0.46 ? -1 : 1;
      tree(x, coast(x) + side * (2.65 + rand() * 0.62), 5 + rand() * 6);
    }
    if (rand() < 0.44) tree(x, coast(x) + 9 + rand() * 35, 6 + rand() * 9);
  }
  function patch(x: number, z: number, h: number, isReed: boolean) {
    const y = height(x, z);
    const patchiness = 0.5 + 0.27 * sin(x * 0.68 + z * 0.91) + 0.23 * cos(x * 0.21 - z * 2.57);
    const dry = (0.54 * patchiness + 0.46 * rand()) ** 2;
    const green = new T.Color(isReed ? 0x7c9146 : y < 0.03 ? 0x637e49 : 0x7f903f)
      .lerp(new T.Color(0xb9974d), dry)
      .multiplyScalar(0.61 + 0.47 * rand());
    const a = rand() * PI;
    const size = h * (0.84 + 0.44 * patchiness);
    const bank = !isReed && y < (Math.abs(x - pier) < 10 ? 0.55 : 0.29);
    for (let i = 0; i < 2; i++) {
      obj.position.set(x + i * 0.17, y - 0.071, z + i * 0.17 * cos(x * 2.7));
      const width = isReed ? size * 0.64 : (0.69 + rand() * 0.53) * Math.min(1.25, 0.53 + size);
      obj.scale.set(width, size * (1 - 0.16 * i) * (isReed ? 1 : 1.41), 1);
      obj.rotation.set((rand() - 0.5) * 0.26, a + i * 1.46, (rand() - 0.5) * 0.32, "YXZ");
      if (bank) {
        if (!i) {
          obj.scale.set(size * 0.81, size * 1.16, size * 0.81);
          obj.position.y = y - 0.031;
          add(tuft, sedge, green, 13);
        }
      } else if (i === 0 || isReed || size > 0.275) {
        add(isReed ? stem : quad, isReed ? reed : grass, green, isReed ? 81 : 39);
      }
    }
  }
  for (let x = -50; x < 978; x += 0.16) {
    const beach = shore(x),
      road = coast(x);
    const open = Math.abs(x - pier) < 1.45;
    const stand = sin(0.075 * x) + 0.71 * sin(0.257 * x) + 0.48 * cos(0.55 * x);
    const row = x > 32 || x < -2;
    if (!open) {
      for (let j = 0; j < 5; j++) {
        const zz = beach + rand() * (road - 1.88 - beach);
        if (!row && zz > road - 2.4) continue;
        const tall = stand > 0.13 && x > 17 && zz - beach < 2.84;
        patch(x, zz, tall ? 0.86 + 0.74 * rand() + 0.17 * stand : 0.22 + 0.44 * rand(), tall);
      }
      if (row && x > 31) {
        for (let j = 0; j < 4; j++) patch(x, road + 2.04 + rand() ** 2 * 5, 0.21 + rand() * 0.66, false);
      }
    }
    for (let j = 0; j < 3; j++) {
      const z = beach + rand() * 4.3 - 2.7;
      const y = height(x, z),
        r = 0.026 + rand() ** 3 * 0.31;
      obj.position.set(x, y - 0.015, z);
      obj.scale.set(r * 1.2, r * 0.75, r);
      obj.rotation.set(rand(), rand() * 6, rand() * 0.64);
      const color = new T.Color(0x9f8e78)
        .lerp(new T.Color(0x66717a), rand())
        .multiplyScalar(0.49 + rand() * 0.46);
      if (y < 0.075) color.multiplyScalar(0.7);
      add(stone, rock, color, 22);
      if (r > 0.066) {
        const slopeX = (height(x + r, z) - height(x - r, z)) / (2 * r);
        const slopeZ = (height(x, z + r) - height(x, z - r)) / (2 * r);
        obj.position.set(x, y + 0.02, z);
        obj.scale.set(r * 4, 1, r * 3.59);
        obj.rotation.set(-Math.atan(slopeZ), 0, Math.atan(slopeX));
        add(spot, shade, new T.Color(), 19);
      }
      if (j === 1 && y < 0) patch(x, z, 0.187 + rand() * 0.263, false);
    }
  }
  for (let u = 222; u < 275; u += 0.21) {
    const angle = Math.max(0, (u - 227) / 31);
    for (const side of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const r = 31 + side * (2.12 + rand() ** 1.5 * 6);
        patch(31 - r * cos(angle), -Math.min(227, u) - r * sin(angle), 0.27 + rand() * 0.46, false);
      }
  }
  // Staggered ribbons of crops, seed heads and wildflowers break up the
  // field edges without adding a draw for each plant.
  const edge = random(97287);
  function flowers(x: number, z: number) {
    const size = 0.35 + 0.52 * edge();
    obj.position.set(x, height(x, z) - 0.06, z);
    obj.rotation.set(0.18 * edge(), PI * edge(), 0.13 * edge());
    obj.scale.set(size, size, 1);
    add(quad, flower, new T.Color(edge() > 0.22 ? 0xfff8ec : 0xea7d9b), 54);
  }
  for (let u = 224; u < 1200; u += 0.28) {
    const a = tangent(u),
      p = route(u);
    const side = edge() < 0.5 ? -1 : 1;
    const d = side * (1.79 + 0.55 * edge());
    if (Math.abs(p.x - pier) < 1.7) continue;
    const row = Math.sin(u * 0.23) + Math.cos(u * 0.427 + side * 32);
    if (row > 0.47) flowers(p.x + d * cos(a), p.z + d * sin(a));
    if (u < 283) {
      flowers(p.x - d * cos(a), p.z - d * sin(a));
      for (let j = 0; j < 6; j++) {
        const r = 2 + edge() * 8;
        patch(p.x - r * cos(a), p.z - r * sin(a), 0.21 + edge() * 0.71, false);
      }
    }
    // Pebbles and leaf fragments embedded in the worn margins.
    for (let i = 0; i < 5; i++) {
      const r = side * (0.8 + 0.93 * edge() ** 0.27),
        x = p.x + r * cos(a),
        z = p.z + r * sin(a);
      const scale = 0.008 + edge() ** 3 * 0.071;
      obj.position.set(x, height(x, z) + 0.024, z);
      obj.scale.set(scale, scale * 0.33, scale * 0.69);
      obj.rotation.set(0, 6 * edge(), 0.14 * edge());
      add(chip, rock, new T.Color(edge() > 0.5 ? 0x887867 : 0x9f9786).multiplyScalar(0.5 + edge()), 19);
    }
  }
  const crops = random(201);
  for (let x = -36; x < 997; x += 1.25) {
    // The original field stream determines the position of the far trees.
    const band = ((x % 34) + 34) % 34;
    const rows = band < 7 ? 4 : band < 25 ? 10 : 6;
    for (let j = 0; j < rows; j++) {
      edge();
      if (x >= 31) edge();
    }
    const strip = (x + 7 * sin(x * 0.048) + 3 * cos(x * 0.092)) % 55;
    const width = strip < 12 ? 6 : strip < 35 ? 10 : 7;
    for (let j = 0; j < width; j++) {
      const z = coast(x) + 7 + 1.57 * j + crops() * 0.48;
      if (x < 31) continue;
      obj.position.set(x, height(x, z) - 0.085, z);
      obj.rotation.set(0.05, 0.2 * sin(x * 0.048) + 0.81 * (crops() - 0.5), 0.11 * (crops() - 0.5));
      obj.scale.set(2.38, (0.91 + crops() * 0.45) * (strip < 12 ? 0.69 : 1), 1);
      add(
        quad,
        grain,
        new T.Color(strip < 35 ? 0xcab663 : 0x86a555).multiplyScalar(0.77 + 0.35 * crops()),
        93,
      );
    }
  }
  for (let x = 74; x < 935; x += 27 + edge() * 53) {
    const z = coast(x) + 26 + edge() * 39;
    for (let i = 0; i < 4; i++) tree(x + i * 4.73, z + edge() * 9, 5 + edge() * 11);
  }
  function enqueue(mesh: T.Mesh, dist: number, shadow: number, detail: boolean) {
    if (detail) mesh.layers.set(1);
    mesh.receiveShadow = shadow > 0;
    scene.add(mesh);
    near.push({ mesh, dist, shadow, count: mesh instanceof T.InstancedMesh ? mesh.count : 0 });
  }
  function finish() {
    const shuffle = random(890);
    for (const wood of trunks.values()) {
      const trunk = new T.Mesh(wood.geometry(), bark);
      enqueue(trunk, 163, 23, false);
    }
    trunks.clear();
    for (const { material, geometry, depth, matrices, colors, range } of layers.values()) {
      const mesh = new T.InstancedMesh(geometry, material, matrices.length);
      // A random permutation lets distance thinning remove scattered tips
      // gradually without reallocating, sorting or uploading matrices in play.
      const order = matrices.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(shuffle() * (i + 1));
        [order[i], order[j]] = [order[j] ?? j, order[i] ?? i];
      }
      order.forEach((idx, i) => {
        mesh.setMatrixAt(i, matrices[idx] ?? obj.matrix);
        mesh.setColorAt(i, colors[idx] ?? new T.Color());
      });
      if (depth) mesh.customDepthMaterial = depth;
      mesh.computeBoundingSphere();
      const tree = material === leaf.material;
      const casts = tree
        ? 23
        : material === shade.material || geometry === chip
          ? 0
          : material === reed.material
            ? 14
            : 9;
      enqueue(mesh, range, casts, !tree);
    }
    layers.clear();
  }
  function update(t: number, eye: T.Vector3, compact: boolean) {
    clock.value = t;
    for (const { mesh, dist, shadow, count } of near) {
      const d =
        (mesh instanceof T.InstancedMesh
          ? mesh.boundingSphere
          : mesh.geometry.boundingSphere
        )?.distanceToPoint(eye) ?? 0;
      const detail = mesh.layers.mask === 2;
      mesh.visible = d < (compact && detail ? dist * 0.58 : dist);
      if (mesh.visible && mesh instanceof T.InstancedMesh) {
        const canopy = mesh.material === leaf.material;
        const density = canopy
          ? Math.max(0.69, 1 - Math.max(0, d - 36) * 0.006)
          : Math.max(0.37, 1 - Math.max(0, d - 5) * 0.019);
        mesh.count = Math.ceil(density * count);
      }
      mesh.castShadow = shadow > 0 && d < (compact && detail ? shadow * 0.54 : shadow);
    }
  }
  return {
    tree,
    grainMap,
    finish,
    update,
    dispose() {
      leaf.depth.dispose();
      reed.depth.dispose();
      grass.depth.dispose();
      flower.depth.dispose();
      grain.depth.dispose();
      sedge.depth.dispose();
    },
  };
}

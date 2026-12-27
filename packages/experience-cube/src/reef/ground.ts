import * as T from "three";

/** Independent streams keep large features fixed when minor detail is reduced. */
export function sequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const { cos, sin } = Math;

// The cleared patch at the mouth is shared with the support-arm contact rig.
export function sandHeight(x: number, z: number) {
  const open = T.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 2.45, 6);
  const swell = 0.28 * cos(1.1 * z - 0.27 * x) + 0.13 * sin(1.7 * x + 0.55 * z);
  const ripple = sin(5.8 * z + 1.9 * x + 0.46 * sin(1.8 * x));
  return (
    open * (swell + 0.067 * ripple) + 0.004 * cos(x * 9 - z * 6) + 0.003 * sin(x * 13 + z * 15)
  );
}

/** [X, Z, width, height, depth, yaw]. Half extents in the common scene frame. */
const stones: [number, number, number, number, number, number][] = [
  [-2.82, 0.36, 0.48, 0.57, 0.61, -0.26],
  [-2.61, 1.22, 0.33, 0.26, 0.41, 0.59],
  [-2.36, 2.38, 0.55, 0.6, 0.28, -0.23],
  [-1.98, 2.67, 0.39, 0.32, 0.48, 1.7],
  [1.28, 2.78, 0.69, 0.38, 0.4, 0.23],
  [0.81, 3.05, 0.35, 0.24, 0.37, 1.4],
  [1.83, 2.57, 0.33, 0.24, 0.28, 2],
  [3.76, 0.54, 1.12, 0.75, 0.87, 1.35],
  [2.98, -0.13, 0.54, 0.41, 0.36, -0.55],
  [4.48, -0.57, 0.74, 0.86, 1.12, 0.2],
  [5.13, 0.42, 1.38, 1.45, 1.29, 0.93],
  [2.35, -2.52, 0.71, 0.72, 0.73, 0.48],
  [2.94, -2.29, 0.63, 0.43, 0.52, 1.76],
  [3.17, -3.85, 1.25, 0.81, 1.73, -0.67],
  [3.47, -3.49, 1, 0.76, 0.82, -0.19],
];

/** Static occlusion on the sand, sampled from the geometry below each object. */
function contactField() {
  const n = 512,
    density = n / 9;
  const data = new Uint8Array(n * n).fill(255);
  const texture = new T.DataTexture(data, n, n, T.RedFormat);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  function deposit(x: number, z: number, radius: number, opacity: number) {
    const cx = x * density + n * 0.5 - 0.5,
      cz = z * density + n * 0.5 - 0.5;
    const r = Math.max(1.5, radius * density);
    for (let j = Math.max(1, Math.floor(cz - r)); j <= Math.min(n - 2, cz + r); j++) {
      for (let i = Math.max(1, Math.floor(cx - r)); i <= Math.min(n - 2, cx + r); i++) {
        const d = Math.max(0, 1 - ((i - cx) ** 2 + (j - cz) ** 2) / (r * r));
        const index = j * n + i;
        data[index] = Math.min(data[index] ?? 255, 255 * (1 - opacity * d * d));
      }
    }
  }
  return { texture, deposit };
}

export type ContactField = ReturnType<typeof contactField>;

function seabed(mobile: boolean, color: T.Texture, relief: T.Texture, contact: ContactField) {
  const half = mobile ? 33 : 50;
  // Put most of the vertices within a few arm lengths of the den.
  const line = Array.from({ length: half * 2 + 1 }, (_, i) => {
    const u = (i - half) / half;
    return 5.15 * u + 14 * u ** 7 + 60 * u ** 23;
  });
  const shape = new T.PlaneGeometry(1, 1, half * 2, half * 2);
  const positions = shape.getAttribute("position");
  const uv = shape.getAttribute("uv");
  const pigments = new Float32Array(positions.count * 3);
  let i = 0;
  for (const z of line) {
    for (const x of line) {
      const y = sandHeight(x, z);
      positions.setXYZ(i, x, y, z);
      uv.setXY(i, x / 2.16, -z / 2.16);
      // Open sand reflects warm light. The lip and loose boulders shelter
      // increasingly dark deposits of silt at their contact with the floor.
      let occlusion = T.MathUtils.smoothstep(-z - x * 0.26, 0.75, 3.5);
      for (const [cx, cz, w, , d] of stones) {
        const radius2 = ((x - cx) / w) ** 2 + ((z - cz) / d) ** 2;
        occlusion = Math.max(occlusion, 0.96 * Math.exp(-0.76 * radius2));
      }
      const tint =
        (0.94 + 0.05 * sin(x * 3 + z) - 0.075 * cos(6.45 * z + x * 1.7)) * (1 - 0.85 * occlusion);
      pigments.set([tint * 1.29, tint * 0.81, tint * 0.675], i * 3);
      i++;
    }
  }
  shape.setAttribute("color", new T.BufferAttribute(pigments, 3));
  shape.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    map: color,
    roughness: 0.84,
    vertexColors: true,
  });
  // Relief textures share the limestone packing. Blue stores roughness.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sandSlopes = { value: relief };
    shader.uniforms.sandContact = { value: contact.texture };
    shader.fragmentShader =
      `uniform sampler2D sandContact;
      uniform sampler2D sandSlopes;\n` +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
        // Pale shell dust fills the grooves between the larger grains.
        diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * vec3(.74,.62,.53), .48);
        diffuseColor.rgb *= texture2D(sandContact, .5 + vec2(.24,-.24) * vMapUv).r;
        vec3 grain = texture2D(sandSlopes, vMapUv).rgb;
        vec2 slope = (grain.xy * 2.0 - 1.0) * .78;
        vec3 bump = mat3(viewMatrix) * vec3(slope.x, 0.0, -slope.y);
        normal = normalize(normal + bump);
        roughnessFactor = grain.z;
      `,
      );
  };
  material.customProgramCacheKey = () => "calcareous-sand";
  const mesh = new T.Mesh(shape, material);
  mesh.name = "Sand apron";
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Erosion cuts across bedding and into the underside of the arch. Project the
 * stone in three planes, then combine slopes in a common world-space frame.
 */
function limestone(color: T.Texture, relief: T.Texture, painted: boolean) {
  const material = new T.MeshStandardMaterial({ vertexColors: painted, roughness: 0.78 });
  material.customProgramCacheKey = () => "coralline-limestone";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.reefColor = { value: color };
    shader.uniforms.reefSlopes = { value: relief };
    shader.vertexShader =
      "varying vec3 reefUV;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
        #include <project_vertex>
        vec4 anchor = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          anchor = instanceMatrix * anchor;
        #endif
        reefUV = (modelMatrix * anchor).xyz * .425;
      `,
      );
    shader.fragmentShader =
      `
      varying vec3 reefUV;
      uniform sampler2D reefColor;
      uniform sampler2D reefSlopes;
    ` +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
      vec3 reefN = inverseTransformDirection(normal, viewMatrix);
      vec3 w = reefN * reefN;
      w *= w;
      w /= max(.001, w.x + w.y + w.z);
      vec3 chalk = texture2D(reefColor, reefUV.zy).rgb * w.x
        + texture2D(reefColor, reefUV.xz).rgb * w.y
        + texture2D(reefColor, reefUV.xy).rgb * w.z;
      diffuseColor.rgb *= mix(vec3(.065,.09,.10), chalk, .52);
      vec3 dx = texture2D(reefSlopes, reefUV.zy).rgb;
      vec3 dy = texture2D(reefSlopes, reefUV.xz).rgb;
      vec3 dz = texture2D(reefSlopes, reefUV.xy).rgb;
      roughnessFactor = dot(vec3(dx.z, dy.z, dz.z), w);
      vec3 delta = vec3(0.0, dx.yx - .5) * w.x
        + vec3(dy.x - .5, 0.0, dy.y - .5) * w.y
        + vec3(dz.xy - .5, 0.0) * w.z;
      reefN = normalize(reefN + 1.57 * (delta - reefN * dot(reefN, delta)));
      normal = mat3(viewMatrix) * reefN;
    `,
      );
  };
  return material;
}

function stoneModel(source: T.Group, name: string) {
  const mesh = source.getObjectByName(name)?.children[0];
  if (!(mesh instanceof T.Mesh)) throw new Error(`Missing reef mesh ${name}`);
  mesh.material.dispose();
  return mesh;
}

export interface Anchor {
  point: T.Vector3;
  normal: T.Vector3;
}

/** Take attachment points directly from the mesh, including its GLB decode transform. */
function attachments(
  anchors: Anchor[],
  contact: ContactField,
  shape: T.BufferGeometry,
  matrix: T.Matrix4,
  step: number,
) {
  const positions = shape.getAttribute("position");
  const normals = shape.getAttribute("normal");
  const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
  const p = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < positions.count; i += step) {
    p.fromBufferAttribute(positions, i).applyMatrix4(matrix);
    if (Math.abs(p.y) < 0.55 && Math.abs(p.x) < 4.5 && Math.abs(p.z) < 4.5) {
      const gap = Math.abs(p.y - sandHeight(p.x, p.z));
      if (gap < 0.15) contact.deposit(p.x, p.z, 0.16 + gap * 0.33, 0.89 * (1 - gap / 0.15));
    }
    if (p.y < 0.07 || p.y > 3 || p.x < -2.8 || p.x > 5.1 || p.z < -2.94) continue;
    n.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
    if (n.z + n.y * 0.74 > 0.11) anchors.push({ point: p.clone(), normal: n.clone() });
  }
}

export function createGround(
  root: T.Group,
  mobile: boolean,
  source: T.Group,
  rockColor: T.Texture,
  rockRelief: T.Texture,
  sandColor: T.Texture,
  sandRelief: T.Texture,
) {
  const contact = contactField();
  root.add(seabed(mobile, sandColor, sandRelief, contact));

  const anchors: Anchor[] = [];
  const arch = stoneModel(source, "Shelf");
  const stone = limestone(rockColor, rockRelief, true);
  arch.material = stone;
  arch.name = "Undercut limestone";
  arch.castShadow = arch.receiveShadow = true;
  // Raise the overhang from the sand plane and leave dark water between
  // the sponge colony and the mantle. Preserve the GLB decode transform.
  arch.applyMatrix4(new T.Matrix4().makeScale(1, 1.09, 1).setPosition(-0.35, 0, -0.14));
  arch.updateMatrix();
  attachments(anchors, contact, arch.geometry, arch.matrix, 1);
  root.add(arch);

  // The cobble's local matrix expands the quantized coordinates. Keep it in
  // each instance matrix so the packed integer vertex buffer stays intact.
  const template = stoneModel(source, "Cobble");
  template.updateMatrix();
  const rocks = new T.InstancedMesh(
    template.geometry,
    limestone(rockColor, rockRelief, false),
    stones.length,
  );
  rocks.name = "Tumbled ledges";
  rocks.receiveShadow = rocks.castShadow = true;
  const pose = new T.Object3D();
  const random = sequence(731);
  stones.forEach(([x, z, w, h, d, yaw], i) => {
    pose.position.set(x, sandHeight(x, z) - h * 0.06, z);
    pose.scale.set(w, h, d);
    pose.rotation.set((random() - 0.5) * 0.56, yaw, (random() - 0.5) * 0.34);
    pose.updateMatrix();
    pose.matrix.multiply(template.matrix);
    rocks.setMatrixAt(i, pose.matrix);
    rocks.setColorAt(
      i,
      new T.Color(0.45 + random() * 0.35, 0.56 + random() * 0.27, 0.49 + random() * 0.21),
    );
    attachments(anchors, contact, template.geometry, pose.matrix, 2);
  });
  root.add(rocks);
  return { anchors, stone, contact };
}

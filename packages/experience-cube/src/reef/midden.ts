import * as T from "three";
import { addColonies } from "./colonies";
import { sandHeight, sequence, type Anchor, type ContactField } from "./ground";
import { Surface } from "./mesh";

const { sin, cos, PI } = Math;
const TAU = PI * 2;

// Crushed shell and gravel accumulate beside the shelter and along the
// current's lee. The paths swept by the supporting arms stay relatively bare.
const pockets = [
  [-2.09, 0.98, 0.69],
  [-1.36, 1.46, 0.51],
  [-1.96, -0.86, 0.72],
  [-0.34, 2.15, 0.74],
  [0.86, 2.39, 0.5],
  [1.95, 1.83, 0.81],
  [2.46, 0.37, 0.69],
  [2.94, -0.36, 0.96],
  [3.48, -1.91, 1.56],
  [0.56, -1.87, 1.35],
  [1.94, -1.46, 1.03],
  [-2.66, 2.28, 1.18],
] as const;

/** Flecks of attached grit break up the larger shells and washed cobbles. */
function wornMaterial(stone: T.Texture, shell: boolean) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: shell ? T.DoubleSide : T.FrontSide,
    roughness: shell ? 0.64 : 0.8,
  });
  material.customProgramCacheKey = () => "washed-ashore";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.crustMap = { value: stone };
    shader.uniforms.grit = { value: shell ? 0.82 : 0.88 };
    shader.fragmentShader =
      `uniform sampler2D crustMap;
      uniform float grit;\n` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        vec3 grainPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 grainUV = grainPoint.xz + vec2(.38,.84) * grainPoint.y;
        vec2 crossUV = grainPoint.xy + vec2(.94,-.49) * grainPoint.z;
        vec3 mineral = mix(texture2D(crustMap, grainUV * 1.82).rgb,
          texture2D(crustMap, crossUV * 1.57).rgb, .46);
        float luma = dot(mineral, vec3(.3,.5,.2));
        diffuseColor.rgb *= mix(vec3(1.), .32 + mineral * .57 + 1.48 * luma, grit);
      `,
      );
  };
  return material;
}

function rubble(
  mobile: boolean,
  coarse: boolean,
  material: T.MeshStandardMaterial,
  contact: ContactField,
) {
  const random = sequence(coarse ? 817 : 339);
  const shape = new T.IcosahedronGeometry(1, coarse ? 1 : 0);
  const vertices = shape.getAttribute("position"),
    normals = shape.getAttribute("normal");
  const colors = new Float32Array(vertices.count * 3);
  const p = new T.Vector3();
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i);
    const scar = 0.88 + 0.16 * sin(p.x * 6.1 + p.y * 9.7 - p.z * 14.2);
    normals.setXYZ(i, p.x, p.y, p.z);
    vertices.setXYZ(i, p.x * scar + 0.22 * p.y, p.y * (2 - scar), p.z * scar);
    const shade = (0.85 + 0.25 * p.y) * scar;
    colors.set([shade, shade, shade], 3 * i);
  }
  shape.setAttribute("color", new T.BufferAttribute(colors, 3));
  const perPocket = coarse ? (mobile ? 6 : 9) : mobile ? 30 : 59;
  const mesh = new T.InstancedMesh(shape, material, perPocket * pockets.length);
  mesh.name = coarse ? "Wave-rounded gravel" : "Shell fragments";
  mesh.castShadow = coarse;
  mesh.receiveShadow = true;
  const pose = new T.Object3D(),
    color = new T.Color();
  let i = 0;
  for (const [cx, cz, radius] of pockets) {
    for (let j = 0; j < perPocket; j++) {
      const a = random() * TAU,
        d = radius * random() ** 0.56;
      const x = cx + d * cos(a),
        z = cz + d * sin(a) * 0.69;
      const clear = x > -2.35 && x < 2.32 && z > -1.45 && z < 2.04;
      const r = coarse
        ? (0.033 + random() ** 2 * 0.089) * (clear ? 0.51 : 1)
        : 0.008 + 0.033 * random() ** 2;
      const chip = !coarse && random() > 0.52;
      const h = (chip ? 0.12 : 0.27 + random() * 0.52) * r * (clear ? 0.53 : 1);
      pose.position.set(x, sandHeight(x, z) - h * 0.08, z);
      pose.rotation.set(0.49 * (random() - 0.5), random() * TAU, 0.28 * (random() - 0.5), "YXZ");
      pose.scale.set(r, h, r * (0.36 + random() * 0.55));
      const hue = random();
      color.setHex(
        chip
          ? 0xf4e6ca
          : hue < 0.17
            ? 0x605951
            : hue < 0.37
              ? 0x95816b
              : hue < 0.49
                ? 0x9a7055
                : hue < 0.68
                  ? 0x70736a
                  : 0xcab696,
      );
      color.multiplyScalar(0.64 + random() * 0.69);
      // Cull after sampling to keep every other piece in the same place.
      const edge = x > 1.23 ? 1.88 : x > -0.9 ? 2.02 : 1.39;
      if (Math.abs(x) < 2.34 && z > -1.52 && z < edge) continue;
      contact.deposit(x, z, r * 1.63, chip ? 0.38 : 0.72);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i++, color);
    }
  }
  mesh.count = i;
  return mesh;
}

const pearl = new T.Color(0xf2ddc2),
  rust = new T.Color(0xb56d4c);
const mantle = new T.Color(0x885040),
  dark = new T.Color(0x453c3c);
const musselBlue = new T.Color(0x42535d),
  chalk = new T.Color(0xd5bca0);
const point = new T.Vector3(),
  pigment = new T.Color();

function valve(shape: Surface, pose: T.Matrix4, mussel: boolean, mobile: boolean) {
  const ribs = mussel ? 7 : 13;
  const n = ribs * (mobile ? 2 : 4),
    rows = mobile ? 5 : 8;
  const wear = 0.5 + 0.5 * sin(pose.elements[12] * 17);
  for (let i = 0; i <= rows + 1; i++) {
    const t = Math.min(1, i / rows);
    const lip = i > rows ? -0.034 : 0;
    for (let j = 0; j <= n; j++) {
      const v = j / n,
        u = v * 2 - 1;
      const ridge = 0.5 - 0.5 * cos(v * TAU * ribs);
      if (mussel) {
        // Taper the hinge. Growth lines wrap around an asymmetric dome.
        const arch = sin(PI * (0.04 + 0.93 * t)) ** 0.62;
        const rim = Math.abs(u);
        const growth = cos(28 * t + u * u * 5.7);
        const width = (0.148 + 0.189 * t) * arch;
        const height = arch * (0.236 * (1 - rim ** 2) ** 0.71 + 0.013 * growth);
        point.set(width * u + arch * 0.053, height + lip, t - 0.49 - rim * 0.074 * t);
        pigment.copy(musselBlue).lerp(pearl, 0.08 + wear * 0.17 + 0.14 * growth + rim ** 5 * 0.46);
      } else {
        // A chipped rim cuts across the radial ribs of older valves.
        const a = u * 1.12;
        const chip = 0.195 * wear * Math.max(0, 1 - ((v - 0.18 - 0.53 * wear) * 11) ** 2);
        const length = 0.074 + t * (0.94 - 0.23 * a * a + 0.024 * ridge) - chip * t ** 5;
        const height =
          0.18 * sin(PI * t) * cos(a * 1.3) + 0.037 * ridge * t + 0.059 * sin(a + 0.3) * t + lip;
        point.set(sin(a) * length, height, cos(a) * length - 0.5);
        pigment.copy(rust).lerp(pearl, 0.85 * t ** 2);
      }
      point.applyMatrix4(pose);
      shape.add(point, pigment, 0.81 + 0.13 * cos(t * 26) + 0.19 * ridge);
    }
    if (i > 0) shape.join(n + 1, false);
  }
}

function whelk(shape: Surface, pose: T.Matrix4, mobile: boolean) {
  const n = mobile ? 9 : 13,
    rings = mobile ? 39 : 53;
  // A logarithmic whorl widens into an aperture with a pale turned lip.
  for (let i = 0; i <= rings + 3; i++) {
    const t = Math.min(1, i / rings),
      a = (t - 1) * TAU * 3.25;
    const radius = Math.exp(3.58 * (t - 1));
    const lip = Math.max(0, i - rings);
    const tube =
      0.296 *
      radius *
      (1 + 0.047 * cos(17 * a)) *
      (lip === 1 ? 0.89 : lip === 2 ? 0.75 : lip === 3 ? 0.01 : 1);
    for (let j = 0; j < n; j++) {
      const turn = (j * TAU) / n;
      const r = 0.274 * radius + tube * cos(turn);
      point
        .set(
          r * cos(a),
          0.58 * (1 - radius) - tube * sin(turn),
          r * sin(a) - (lip === 2 ? 0.075 : lip === 3 ? 0.22 : 0),
        )
        .applyMatrix4(pose);
      pigment.copy(chalk).lerp(mantle, 0.44 + 0.3 * sin(turn * 3) + 0.26 * sin(a * 13 + turn));
      if (lip > 0) pigment.copy(lip === 1 ? pearl : lip === 2 ? mantle : dark);
      shape.add(point, pigment, lip === 3 ? 0.12 : 0.86 + 0.16 * cos(a * 17));
    }
    if (i > 0) shape.join(n);
  }
}

/** A discarded crab claw. The broken joint reveals its pale inner wall. */
function claw(shape: Surface, pose: T.Matrix4, mobile: boolean) {
  const sides = mobile ? 8 : 14;
  // X, Z, depth, thickness. Sweep the palm into the fixed finger, then
  // attach the shorter moving finger at a slightly raised hinge.
  const sections = [
    [
      [-0.41, 0.0, 0.013, 0.008],
      [-0.51, 0.0, 0.099, 0.068],
      [-0.5, 0.0, 0.122, 0.09],
      [-0.37, 0.0, 0.2, 0.126],
      [-0.18, 0.009, 0.252, 0.143],
      [-0.035, 0.033, 0.224, 0.123],
      [0.05, 0.09, 0.153, 0.11],
      [0.14, 0.151, 0.079, 0.071],
      [0.31, 0.17, 0.052, 0.047],
      [0.46, 0.139, 0.025, 0.022],
      [0.51, 0.108, 0.007, 0.008],
    ],
    [
      [-0.08, -0.068, 0.077, 0.068],
      [0.018, -0.113, 0.105, 0.091],
      [0.127, -0.153, 0.084, 0.071],
      [0.24, -0.144, 0.061, 0.057],
      [0.393, -0.083, 0.034, 0.033],
      [0.46, -0.029, 0.008, 0.011],
    ],
  ] as const;
  for (const finger of sections) {
    const hinge = finger === sections[1];
    for (const [x, z, d, h] of finger) {
      for (let i = 0; i < sides; i++) {
        const a = (i * TAU) / sides;
        const ridge = 0.5 + 0.5 * sin(9 * a + 23 * x);
        const y = h * sin(a) * (1 + 0.11 * ridge) + (hinge ? 0.048 : 0);
        point.set(x + 0.012 * cos(5 * a), y, z + d * cos(a)).applyMatrix4(pose);
        pigment.copy(rust).lerp(pearl, 0.23 + 0.14 * cos(a) + ridge * 0.13);
        if (x > 0.12) pigment.lerp(dark, T.MathUtils.smoothstep(x, 0.13, 0.37));
        if (x < -0.49) pigment.copy(chalk);
        shape.add(point, pigment, x === -0.41 ? 0.12 : 0.8 + 0.22 * ridge);
      }
      if (x !== finger[0][0]) shape.join(sides);
    }
  }
}

export function createMidden(
  root: T.Group,
  mobile: boolean,
  stone: T.Texture,
  anchors: Anchor[],
  contact: ContactField,
) {
  const rock = wornMaterial(stone, false);
  root.add(rubble(mobile, false, rock, contact), rubble(mobile, true, rock, contact));
  const shells = new Surface();
  const random = sequence(6930);
  // X, Z, span, bearing and shell type. The lightest pieces are tucked under
  // the left curl, with dark broken valves clustered behind the right arms.
  const pieces = [
    [-2.17, 0.92, 0.251, -0.87, "whelk"],
    [-1.93, 1.13, 0.23, 1.1, "fan"],
    [-1.62, 1.36, 0.15, 0.9, "mussel"],
    [-2.05, 1.47, 0.18, 0.52, "mussel"],
    [-1.64, -1.83, 0.23, 0.57, "fan"],
    [-1.72, -1.6, 0.28, 1.82, "mussel"],
    [-1.13, 2.24, 0.137, 1.23, "whelk"],
    [0.28, 2.28, 0.16, 0.48, "mussel"],
    [-1.69, 1.89, 0.23, -0.18, "claw"],
    [0.82, 2.23, 0.23, -0.36, "fan"],
    [1.05, 2.33, 0.255, -0.05, "whelk"],
    [1.91, 1.86, 0.21, 1.75, "mussel"],
    [2.12, 1.55, 0.22, 0.18, "fan"],
    [2.63, 0.84, 0.286, -1.78, "whelk"],
    [2.66, 0.37, 0.24, 3.6, "mussel"],
    [2.39, 0.14, 0.26, 2.35, "mussel"],
    [2.48, -0.41, 0.27, -0.92, "fan"],
    [1.4, -1.93, 0.31, 2.9, "mussel"],
    [1.72, -1.78, 0.29, 2.32, "fan"],
  ] as const;
  const pose = new T.Matrix4();
  for (const [x, z, size, yaw, kind] of pieces) {
    const tilt = kind === "whelk" ? 0.76 + random() * 0.63 : random() > 0.7 ? PI : 0;
    pose.makeRotationFromEuler(
      new T.Euler(
        kind === "whelk" ? 0.79 : 0.39 * (random() - 0.5),
        yaw,
        tilt + random() * 0.28,
        "YXZ",
      ),
    );
    pose.scale(new T.Vector3(size, size, size)).setPosition(x, 0, z);
    const first = shells.count;
    if (kind === "whelk") whelk(shells, pose, mobile);
    else if (kind === "claw") claw(shells, pose, mobile);
    else valve(shells, pose, kind === "mussel", mobile);
    const burial = kind === "whelk" ? 0.33 : kind === "fan" ? 0.15 : 0.095;
    shells.restOn(first, sandHeight(x, z) - size * burial);
  }
  const shellsEnd = shells.count;
  addColonies(shells, mobile, anchors);
  const mesh = new T.Mesh(shells.geometry(), wornMaterial(stone, true));
  const p = mesh.geometry.getAttribute("position");
  for (let i = 0; i < shellsEnd; i += 4) {
    const x = p.getX(i),
      z = p.getZ(i);
    const clearance = Math.max(0, p.getY(i) - sandHeight(x, z));
    if (clearance < 0.16) contact.deposit(x, z, 0.043 + clearance * 0.63, 0.88 - clearance * 5);
  }
  mesh.name = "Shell piles and reef colonies";
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
}

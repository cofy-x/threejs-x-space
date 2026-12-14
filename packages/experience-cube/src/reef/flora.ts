import * as T from "three";
import { patch } from "./colonies";
import { sandHeight, sequence, type Anchor, type ContactField } from "./ground";
import { Surface } from "./mesh";

const { sin, cos, PI } = Math;
const up = new T.Vector3(0, 1, 0);
const bottle = new T.Color(0x295038),
  olive = new T.Color(0x758438);
const straw = new T.Color(0x99933a),
  russet = new T.Color(0x984b29);

function shoots(mobile: boolean, anchors: Anchor[], contact: ContactField) {
  const random = sequence(17127);
  const foliage = new Surface();
  const flex: number[] = [];
  const base = new T.Vector3(),
    center = new T.Vector3(),
    p = new T.Vector3();
  const color = new T.Color(),
    axis = new T.Vector3();
  const orient = new T.Quaternion(),
    tangent = new T.Vector3();
  function blade(length: number, width: number, rows: number, pale: boolean) {
    const az = random() * 2 * PI,
      sweep = 0.28 + random() * 1.44;
    const curl = (random() - 0.5) * 3.5;
    const rich = rows > 6;
    const columns = rich ? 3 : 2;
    const leaf = pale ? straw : random() < 0.86 ? olive : russet;
    color.copy(bottle).lerp(leaf, 0.29 + 0.69 * random());
    center.copy(base);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      // Integrate a curved centerline so that the tip can fold back in the
      // current while preserving the length of each blade.
      const yaw = az + 0.28 * sin(t * 5 + curl);
      const bend = sweep * (0.15 + 0.96 * t) + 0.42 * t * sin(t * 7.1 + az);
      tangent.set(cos(yaw) * sin(bend) - 0.27 * t, cos(bend), sin(yaw) * sin(bend));
      tangent.normalize().applyQuaternion(orient);
      if (i) center.addScaledVector(tangent, length / rows);
      const spread =
        width *
        (0.71 + 0.3 * sin(PI * t)) *
        (1 - 0.73 * T.MathUtils.smoothstep(t, rich ? 0.84 : 0.5, 1));
      for (let j = 0; j < columns; j++) {
        const side = (2 * j) / (columns - 1) - 1;
        const fold = side === 0 ? spread * 0.32 : 0;
        const across = side * spread * cos(curl * t);
        const down = fold + side * spread * sin(curl * t);
        p.set(
          sin(yaw) * across + down * cos(bend) * cos(yaw),
          -down * sin(bend),
          -cos(yaw) * across + down * cos(bend) * sin(yaw),
        );
        p.applyQuaternion(orient).add(center);
        foliage.add(p, color, (0.13 + t * 0.97) * (side === 0 ? 0.66 : 1));
        flex.push(length * t ** 1.6);
      }
      if (i > 0) foliage.join(columns, false);
    }
  }

  // Rooted ribbon beds occupy the gullies behind boulders. Keep both near
  // corners soft and low so even the moving camera can pass above them.
  for (const [x, z, radius, h, count] of [
    [-2.34, 1.56, 0.16, 0.64, 17],
    [-2.35, 2.18, 0.19, 0.79, 18],
    [0.69, 3.16, 0.29, 0.69, 16],
    [1.41, 2.88, 0.28, 0.65, 25],
    [2.68, -0.86, 0.32, 0.67, 18],
    [3.31, 0.89, 0.26, 1.09, 16],
    [3.68, -0.44, 0.31, 1.26, 28],
    [4.42, -0.39, 0.35, 1.63, 31],
    [4.17, -2.73, 0.61, 0.75, 26],
    [5.92, -2.81, 0.93, 1.42, 36],
    [6.14, -1.2, 0.74, 1.63, 32],
    [7.33, -4.61, 0.98, 1.74, 46],
    [3.83, -5.39, 0.88, 1.49, 36],
    [2.46, -2.51, 0.43, 1.17, 24],
    [-1.24, 3.39, 0.17, 0.48, 14],
    [0.34, 3.41, 0.18, 0.47, 13],
  ] as const) {
    const near = x < 3.8;
    orient.identity();
    for (let i = 0; i < count * (mobile ? 0.64 : 1); i++) {
      const a = random() * PI * 2,
        d = radius * random();
      const mx = x + cos(a) * d,
        mz = z + sin(a) * d;
      base.set(mx, sandHeight(mx, mz) - 0.04 - d * 0.09, mz);
      if (near) contact.deposit(mx, mz, 0.126, 0.51);
      blade(
        h * (0.46 + random() * 0.74),
        h * (0.014 + random() * 0.022),
        near ? (mobile ? 7 : 10) : 6,
        random() > 0.59,
      );
    }
  }

  // Fine turf follows nutrient-rich ledges. Variation in orientation and bed
  // density keeps the short filaments from turning into a uniform fur coat.
  for (const { point, normal } of anchors) {
    const { x, y, z } = point;
    const bed = cos(8.34 * x + 3.4 * z) + 0.49 * sin(13.3 * y - 6.75 * z);
    if (bed < -0.14 || normal.y < -0.16 || random() > (mobile ? 0.16 : 0.23)) continue;
    orient.setFromUnitVectors(up, axis.copy(normal).lerp(up, 0.39).normalize());
    const length = (0.067 + random() * 0.112) * (z < -1 ? 1.38 : 1);
    base.copy(point).addScaledVector(normal, -0.012);
    for (let i = 0; i < 4; i++) {
      blade(length * (0.59 + 0.6 * random()), 0.005 + 0.009 * random(), 3, bed > 0.69);
    }
  }

  // Feather algae have an alternating series of tapered lateral leaflets.
  const midrib = new T.Vector3(),
    leafAxis = new T.Vector3();
  for (const [x, y, z, h, n] of [
    [-2.29, 1.74, 0.96, 0.29, 9],
    [-1.72, 1.77, 0.41, 0.36, 7],
    [-2.12, 2.18, 1.14, 0.37, 9],
    [-2.28, 1.24, 1.01, 0.32, 9],
    [-2.16, 0.41, 2.45, 0.28, 12],
    [1.09, 0.27, 2.71, 0.29, 9],
    [3.29, 0.43, 0.6, 0.54, 12],
    [2.85, 0.34, -0.09, 0.45, 9],
    [4.19, 0.78, 0.19, 0.51, 10],
    [0.73, 2.91, -0.96, 0.31, 6],
  ] as const) {
    const seeds = patch(anchors, x, y, z, 0.27).slice(0, mobile ? Math.ceil(n * 0.63) : n);
    for (const site of seeds) {
      const a = random() * PI * 2,
        height = h * (0.42 + random() * 0.74);
      const shade = random() > 0.75 ? russet : random() > 0.41 ? olive : straw;
      const spread = 0.34 + 0.67 * random();
      base.copy(site.point).addScaledVector(site.normal, -0.012);
      orient.setFromUnitVectors(up, axis.copy(site.normal).lerp(up, 0.49).normalize());
      const rows = mobile ? 6 : 9;
      let previous = foliage.count;
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          bend = spread * t ** 1.76;
        midrib.set(cos(a) * bend, t - 0.39 * bend, sin(a) * bend);
        midrib.multiplyScalar(height).applyQuaternion(orient).add(base);
        const twist = a + sin(t * 2.74) * 1.28;
        leafAxis.set(sin(twist), 0, -cos(twist)).applyQuaternion(orient);
        const flexion = t * t * height;
        const row = foliage.count;
        for (const sign of [-1, 1]) {
          p.copy(midrib).addScaledVector(leafAxis, sign * 0.022 * height);
          foliage.add(p, shade, 0.14 + t * 0.57);
          flex.push(flexion);
        }
        if (j > 0) {
          foliage.triangle(previous, row, previous + 1);
          foliage.triangle(previous + 1, row, row + 1);
        }
        previous = row;
        if (j < 2) continue;
        for (const sign of [-1, 1]) {
          const size = height * (0.052 + 0.16 * sin(PI * t)) * (0.74 + random() * 0.41);
          for (let k = 0; k <= 2; k++) {
            const f = k * 0.5;
            const span = k === 1 ? 0.186 : 0.048;
            const lift = f * (0.19 + t * 0.39) + f * f * 0.48;
            for (const edge of [-1, 1]) {
              p.copy(midrib)
                .addScaledVector(leafAxis, sign * f * size)
                .addScaledVector(axis, (lift + edge * span) * size);
              foliage.add(p, shade, 0.29 + 0.35 * t + 0.31 * f);
              flex.push(flexion + f * 0.3 * size);
            }
            if (k) foliage.join(2, false);
          }
        }
      }
    }
  }
  const geometry = foliage.geometry();
  geometry.setAttribute("waterFlex", new T.Float32BufferAttribute(flex, 1));
  return geometry;
}

export function createFlora(
  mobile: boolean,
  anchors: Anchor[],
  contact: ContactField,
  colorMap: T.Texture,
  clock: T.IUniform<number>,
) {
  const geometry = shoots(mobile, anchors, contact);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.75,
  });
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  for (const pass of [material, depth]) {
    pass.customProgramCacheKey = () => "drifting-grass";
    pass.onBeforeCompile = (shader) => {
      shader.uniforms.reefSeconds = clock;
      shader.vertexShader =
        `
        attribute float waterFlex;
        varying vec3 leafPoint;
        uniform float reefSeconds;
      ` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        leafPoint = position;
        float phase = dot(position, vec3(.93,.86,.72)) + reefSeconds * .78;
        float eddy = sin(2.3 * phase + position.y * 4.) * .028;
        transformed.xz += waterFlex * vec2(.117 * sin(phase) + eddy,
          .071 * cos(phase * .83) - eddy);
      `,
        );
      if (pass === material) {
        shader.uniforms.leafMap = { value: colorMap };
        shader.fragmentShader =
          "varying vec3 leafPoint; uniform sampler2D leafMap;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
            #include <color_fragment>
            vec2 q = leafPoint.xy + leafPoint.z * vec2(.72,.48);
            vec3 tintMask = texture2D(leafMap, q * 1.37).rgb;
            diffuseColor.rgb *= .71 + .92 * tintMask;
          `,
          );
      }
    };
  }
  const meadow = new T.Mesh(geometry, material);
  meadow.name = "Ribbon beds, feather algae and turf";
  meadow.receiveShadow = true;
  meadow.castShadow = !mobile;
  meadow.customDepthMaterial = depth;
  return meadow;
}

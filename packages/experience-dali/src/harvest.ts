import * as T from "three";
import { height, random, shore, windGLSL } from "./world.ts";

// The outside of the bend opens onto several small plots at different
// stages of harvest. A single batch carries whole stems, short stubble and
// the untended narrow boundaries between plots.
export function harvest(scene: T.Scene, map: T.Texture) {
  const randomize = random(816);
  const positions: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    index: number[] = [],
    tips: number[] = [];
  for (let row = 0; row < 37; row++) {
    const skew = randomize() * 0.19;
    for (let x = -71 + randomize(); x < 15; x += 0.41 + 0.36 * randomize()) {
      const z = -259.4 + row * 0.87 + 0.12 * Math.sin(x * 0.39) + 0.071 * x + skew + randomize() * 0.15;
      if (
        z < shore(x) + 1.75 ||
        Math.hypot(x - 31, z + 227) < 35.4 ||
        z > -228 ||
        Math.hypot(x + 8, z + 253) < 0.68
      )
        continue;
      const line = x + 0.16 * (z + 240) + 0.3 * Math.sin(z * 0.51);
      const border = Math.min(Math.abs(line + 7), Math.abs(line + 19), Math.abs(line + 36));
      if (border < 0.38 || row === 9) continue;
      const green = border < 1.25 || row === 0 || line < -36;
      const cut = !green && line < -11 && line > -19;
      const h = (cut ? 0.272 : green ? 0.48 : 0.59) * (0.6 + randomize() * 0.72);
      const tint = new T.Color(green ? 0x8c9f51 : cut ? 0xc4ae73 : 0xd9b869).multiplyScalar(
        0.74 + randomize() * 0.39 + 0.1 * Math.sin(0.79 * x + 0.52 * z),
      );
      const a = randomize() * 1.83 - 0.8,
        w = 0.62 + randomize() * 0.23;
      const u = 0.5 * Math.floor(randomize() * 2),
        v = 0.5 * Math.floor(randomize() * 2);
      const first = positions.length / 3;
      for (const dir of [-1, 1]) {
        const px = x + dir * w * Math.cos(a),
          pz = z + dir * w * Math.sin(a);
        const y = height(px, pz) - 0.085;
        for (const fraction of [0, 1]) {
          positions.push(px, y + h * fraction, pz);
          uv.push(u + (dir < 0 ? 0.003 : 0.497), v + 0.003 + fraction * 0.494);
          tips.push(fraction * h);
          const l = fraction === 1 ? 1 : 0.78;
          color.push(tint.r * l, tint.g * l, tint.b * l);
        }
      }
      index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, values, size] of [
    ["position", positions, 3],
    ["uv", uv, 2],
    ["color", color, 3],
    ["tipHeight", tips, 1],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(values, size));
  g.setIndex(index);
  const t = { value: 0 };
  const material = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.29,
    side: T.DoubleSide,
    roughness: 0.92,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.season = t;
    shader.vertexShader =
      windGLSL +
      "attribute float tipHeight; uniform float season;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      float pressure=breeze(position,season);
      transformed.xz+=vec2(.23,.97)*pressure*tipHeight*.39;
    `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <alphatest_fragment>",
        `
        #include <alphatest_fragment>
        // Filtered atlas texels mix stems with transparent black. Allow
        // for the missing coverage so the sunlit tips stay straw coloured.
        diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb * vec3(.95,.99,.78),.54);
      `,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `
        #include <normal_fragment_begin>
        normal=normalize(viewMatrix[1].xyz+.18*normal*faceDirection);
      `,
      )
      .replace(
        "#include <opaque_fragment>",
        `
      outgoingLight+=diffuseColor.rgb*vec3(.22,.164,.085);
      #include <opaque_fragment>
    `,
      );
  };
  const field = new T.Mesh(g, material);
  field.layers.set(1);
  field.receiveShadow = true;
  scene.add(field);
  return (time: number, x: number, z: number) => {
    field.visible = z < -157 && x < 158;
    t.value = time;
  };
}

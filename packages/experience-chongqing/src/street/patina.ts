import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  type MeshStandardMaterial,
} from "three";

// Tiled dirt at four scales. A separate vertically correlated channel
// marks runoff on upright surfaces. The blue channel picks out paint chips.
function weatherMap() {
  const size = 256;
  let seed = 1359;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const data = new Uint8Array(4 * size * size);
  const stains = new Float32Array(size * size);
  for (const scale of [1, 4, 12, 32]) {
    const dim = Math.floor(size / scale);
    const noise = Float32Array.from({ length: dim * dim }, rnd);
    const at = (i: number, j: number) => noise[(j % dim) * dim + (i % dim)] ?? 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = (x * dim) / size,
          b = (y * dim) / size;
        const i = Math.floor(a),
          j = Math.floor(b);
        const u = a - i,
          v = b - j;
        const lo = (1 - u) * at(i, j) + u * at(i + 1, j);
        const hi = (1 - u) * at(i, j + 1) + u * at(i + 1, j + 1);
        const index = y * size + x;
        stains[index] = (stains[index] ?? 0) + ((1 - v) * lo + v * hi) * 0.25;
      }
    }
  }
  for (let x = 0; x < size; x++) {
    let rain = rnd();
    for (let y = 0; y < size; y++) {
      if (rnd() < 0.052) rain = rnd();
      const i = y * size + x;
      data[4 * i] = 255 * (stains[i] ?? 0);
      data[4 * i + 1] = 255 * rain;
      data[4 * i + 2] = 255 * rnd();
      data[4 * i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function weatherPaint(m: MeshStandardMaterial) {
  m.map = weatherMap();
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
        vec3 spot = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec3 direction = abs(normalize(vNormal) * mat3(viewMatrix));
        vec2 surface = direction.y > .63 ? spot.xz : (direction.x > .63 ? spot.zy : spot.xy);
        vec3 wear = texture2D(map, surface * .68).rgb;
        vec3 grit = texture2D(map, surface * 2.1).rgb;
        vec2 inset = min(vMapUv, 1. - vMapUv);
        float rim = 1. - smoothstep(.013, .061, min(inset.x, inset.y));
        float dirt = wear.r * .6 + grit.r * .32 + wear.g * .08;
        float speckle = smoothstep(.61, .72, dirt + .053 * rim);
        float chips = smoothstep(.88, .94, .46 * wear.b + .54 * grit.r + rim * .21);
      `,
      )
      .replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        diffuseColor.rgb *= 1.41 - .93 * dirt - .097 * wear.g - .39 * speckle;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.116, .049, .022), chips * .79);
      `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - .269 + dirt * .411 + speckle * .19, .19, .91);
      `,
      );
  };
}

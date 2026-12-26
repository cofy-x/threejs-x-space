import {
  DoubleSide,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type Texture,
  type Mesh,
} from "three";

export function random(seed: number) {
  return (lo = 0, hi = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return lo + ((hi - lo) * seed) / 4294967296;
  };
}

export function gust(t: number, event: number) {
  // The father's arrival is preceded by a gust and followed by a lull.
  const d = event >= 0 && event <= 22 ? (event - 1.65) / 1.17 : (((t + 2) % 19.7) - 9.85) / 2.22;
  return Math.exp(-d * d) * (event >= 0 && event <= 22 ? 1 : 0.48);
}

export interface Air {
  value: number[];
}

// Shadows and visible surfaces evaluate exactly the same vertex positions.
// Cloth above the lane uses a reduced swing mode. The large sheets have
// zero GPU flex and are integrated as particles in sheets.ts.
const wind = /* glsl */ `
uniform vec2 air;
attribute vec2 flex;
varying vec3 weave;
`;
const displacement = /* glsl */ `
  float k = position.z * 0.48 - position.x * 0.33;
  float phase = air.x * 2.36 - k;
  float eddy = sin(phase + 0.69 * sin(phase * 0.52 + k));
  float breath = 0.26 + 0.74 * air.y;
  #ifdef GARMENT
    float m = flex.x * (0.34 + breath * (0.65 * eddy + 0.52 + 0.29 *
      sin(air.x * 4.7 + position.x * 6.4 + position.y * 3.2)));
    transformed.z += m;
    transformed.y += 0.76 * m * m;
    transformed.x += 0.15 * m * sin(phase * 0.86);
  #else
    float shake = flex.y * sin(air.x * 10.3 + 8.6 * position.x + position.y * 2.54);
    transformed.z += breath * (flex.x * (eddy + 0.76) + shake);
    transformed.y += breath * (shake * 0.69 + flex.x * sin(phase * 1.41) * 0.36);
    transformed.x += breath * (flex.x * sin(phase * 0.81) * 0.57 + shake * 0.45);
  #endif
  weave = vec3(uv, flex.y);
`;

const textile = /* glsl */ `
  vec2 hem = min(weave.xy, 1. - weave.xy);
  float selvedge = min(hem.x, hem.y);
  float thickness = 1.0 - smoothstep(0.008,0.011,selvedge);
  float seam = 1.0 - smoothstep(0.0004,0.0015,abs(selvedge - 0.011));
  vec2 thread = weave.xy * vec2(1100., 1550.);
  vec2 visibility = 1. - smoothstep(vec2(0.1), vec2(0.56), fwidth(thread));
  diffuseColor.rgb *= 1. - 0.091 * thickness - 0.18 * seam +
    0.07 * dot(visibility,sin(thread * 6.2832));
  vec2 fold = weave.xy * vec2(35., 12.);
  diffuseColor.rgb *= 0.978 + 0.022 * sin(fold.x + fold.y + sin(fold.x * 0.49)) * sin(fold.y);

  float down = 1. - weave.y;
  float gathering = abs(fract(weave.x * 3. + .5) - .5);
  float distanceFromPeg = length(vec2(gathering * .31,down));
  float fan = atan(gathering,down*4.+.0001);
  float tucked = (0.5 + 0.5 * sin(22. * fan + 1.8 * sin(fan*4.) + 31. * down));
  diffuseColor.rgb *= 1. - exp(-distanceFromPeg*8.) * (.14 + .39 * tucked*tucked*tucked);
  if (weave.z > 0.5 && weave.z < 1.5) {
    vec2 cell = weave.xy * vec2(9.,13.);
    cell.x += 0.5 * mod(floor(cell.y),2.);
    vec2 petal = fract(cell) - 0.5;
    float a = atan(petal.y,petal.x + 0.000001);
    float r = length(petal);
    float blossom = 1. - smoothstep(0.136,0.171,r + 0.052 * cos(5. * a));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94,0.81,0.61),blossom);
    if (r < 0.058) diffuseColor.rgb = vec3(0.71,0.37,0.12);
  }
  if (weave.z > 1.5) {
    float stripe = abs(hem.y - 0.074);
    diffuseColor.rgb *= 1. - 0.38 * (1. - smoothstep(0.005,0.008,abs(stripe-0.018)));
  }
`;

// directLight already contains the directional shadow lookup. Integrate a
// forward lobe on the reverse face without adding radiance in cast shadows.
const transmission = /* glsl */ `
  #if NUM_DIR_LIGHTS > 0
    float cosine = max(0., -dot(normal,directLight.direction));
    #ifdef GARMENT
      float forward = pow(max(0., -dot(geometryViewDir, directLight.direction)), 6.);
      float thru = (0.42 + 0.24 * forward) * pow(cosine,0.67) * (1. - 0.58 * thickness - 0.32 * seam);
    #else
      float thru = 0.56;
    #endif
    reflectedLight.directDiffuse += thru * cosine * RECIPROCAL_PI *
      directLight.color * diffuseColor.rgb;
  #endif
`;

export function surface(air: Air, kind: "cotton" | "leaf" | "bark", map: Texture | null = null) {
  const cloth = kind === "cotton";
  const options = {
    map,
    side: DoubleSide,
    alphaTest: kind === "leaf" ? 0.42 : 0,
  };
  const material = new MeshStandardMaterial({
    ...options,
    vertexColors: true,
    roughness: cloth ? 0.93 : 0.81,
    bumpMap: kind === "leaf" ? null : map,
    bumpScale: cloth ? 0.0025 : 0.015,
  });
  const depth = new MeshDepthMaterial({ ...options, depthPacking: RGBADepthPacking });
  for (const mat of [depth, material]) {
    mat.customProgramCacheKey = () => "lane-wind-" + kind;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.air = air;
      shader.vertexShader =
        (cloth ? "#define GARMENT\n" : "") +
        wind +
        shader.vertexShader
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + displacement)
          // Bias towards the sun on the side facing away from the viewer.
          .replace(
            "#include <shadowmap_vertex>",
            `
          #ifdef DOUBLE_SIDED
            vec3 savedWindNormal = transformedNormal;
            if (dot(inverseTransformDirection(transformedNormal, viewMatrix),vec3(.112,.36,-1.)) < 0.) {
              transformedNormal = -transformedNormal;
            }
          #endif
          #include <shadowmap_vertex>
          #ifdef DOUBLE_SIDED
            transformedNormal = savedWindNormal;
          #endif
        `,
          );
      if (mat !== material || kind === "bark") return;
      shader.fragmentShader =
        (cloth ? "#define GARMENT\n" : "") +
        "varying vec3 weave;\n" +
        shader.fragmentShader
          .replace("#include <color_fragment>", "#include <color_fragment>\n" + (cloth ? textile : ""))
          .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\n" + transmission);
    };
  }
  material.addEventListener("dispose", () => depth.dispose());
  return {
    material,
    attach(mesh: Mesh) {
      mesh.customDepthMaterial = depth;
      mesh.castShadow = mesh.receiveShadow = true;
    },
  };
}

export type Surface = ReturnType<typeof surface>;

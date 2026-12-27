import * as T from "three";
import { softShadows } from "./shadows";

// Work on a periodic patch in the mean refracted ray's frame. The same field
// modulates direct illumination, suspended matter and in-scattering.
export const sunDirection = new T.Vector3(0.7, 1, -0.24).normalize();
const wavePeriod = 4.3;
export const lightCoordinates = /* glsl */ `
  uniform sampler2D causticMap;
  uniform vec3 sunDirection;
  vec2 waveUV(vec3 p) {
    return (p.xz - p.y * (sunDirection.xz / sunDirection.y)) / ${wavePeriod};
  }
`;

export function createCaustics(mobile: boolean, hdr: boolean) {
  const size = mobile ? 256 : 512;
  const segments = mobile ? 108 : 184;
  const field = new T.WebGLRenderTarget(size, size, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
  });
  const time = { value: 0 };
  const uniforms = {
    causticMap: { value: field.texture },
    sunDirection: { value: sunDirection },
  };
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new T.PlaneGeometry(1.45, 1.45, segments, segments);
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, clockSeconds: time, area: { value: size * size } },
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
      uniform float clockSeconds;
      uniform vec3 sunDirection;
      varying vec2 origin;
      vec2 ripple(vec2 k, float amplitude, float phase) {
        // Integer wave vectors join on opposite edges. Short ripples
        // travel more slowly than the underlying long swell.
        float theta = 6.2831853 * dot(k, position.xy) + phase
          + clockSeconds * sqrt(length(k)) * 0.285;
        return k * inversesqrt(dot(k,k)) * amplitude * sin(theta);
      }
      void main() {
        origin = position.xy;
        vec2 tilt =
          ripple(vec2( 1., 1.), .0096, 0.18) +
          ripple(vec2( 2.,-1.), .0073, 1.56) +
          ripple(vec2(-1., 3.), .0065, 1.78) +
          ripple(vec2( 3., 1.), .0054, 3.27) +
          ripple(vec2( 4.,-3.), .0041, 4.79) +
          ripple(vec2(-2.,-4.), .0036, 0.38) +
          ripple(vec2( 5., 2.), .0032, 3.93) +
          ripple(vec2( 1., 6.), .0021, 2.42) +
          ripple(vec2(-4., 5.), .0023, 3.16) +
          ripple(vec2( 6.,-2.), .0017, 5.89) +
          ripple(vec2( 2.,-8.), .0013, 1.04) +
          ripple(vec2( 8., 5.), .0008, 2.91) +
          ripple(vec2(-5.,-9.), .00065, 3.14);
        vec3 normalAtSurface = normalize(vec3(-tilt.x, 1.3, -tilt.y));
        const float ior = 1.333;
        vec2 fromSky = -sunDirection.xz * ior;
        vec3 incident = vec3(fromSky.x, -sqrt(1. - dot(fromSky, fromSky)), fromSky.y);
        vec3 underwater = refract(incident, normalAtSurface, 1. / ior);
        vec2 displacement = (underwater.xz / -underwater.y + sunDirection.xz / sunDirection.y) * (68. / ${wavePeriod});
        gl_Position = vec4(2. * (origin + displacement), 0., 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float area;
      varying vec2 origin;
      void main() {
        // Inverse Jacobian measures flux density. Where ray bundles cross,
        // additive rasterization sums both sides of the fold.
        vec2 dx = dFdx(origin);
        vec2 dy = dFdy(origin);
        float flux = abs(dx.x * dy.y - dx.y * dy.x) * area;
        gl_FragColor = vec4(vec3(min(flux, 10.) * 0.13), 1.);
      }
    `,
  });
  const ocean = new T.Mesh(geometry, material);
  ocean.frustumCulled = false;
  let lastTime = -Infinity;
  function render(renderer: T.WebGLRenderer, seconds: number) {
    if (seconds === lastTime) return;
    lastTime = time.value = seconds;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(field);
    renderer.render(ocean, camera);
    renderer.setRenderTarget(previous);
  }
  return {
    uniforms,
    render,
    mobile,
    dispose() {
      geometry.dispose();
      field.dispose();
      material.dispose();
    },
  };
}

export type Caustics = ReturnType<typeof createCaustics>;

const lightChunk = T.ShaderChunk.lights_fragment_begin
  .replace("getShadow( directionalShadowMap", "waterShadow( directionalShadowMap")
  .replace(
    "getDirectionalLightInfo( directionalLight, directLight );",
    /* glsl */ `
    getDirectionalLightInfo( directionalLight, directLight );
    vec3 reefPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
    // Focus the ripples on the sand. The bundles spread out with height,
    // leaving one broad moving key light over the eyes and the turning layer.
    float spread = smoothstep(.035, .42, reefPoint.y);
    float bundle = textureLod(causticMap, waveUV(reefPoint), 2.35 + spread).r / .13;
    float focus = clamp(.09 + .27 * bundle, .15, 1.34);
    float softKey = clamp(.73 + .27 * bundle, .74, 1.43);
    directLight.color *= mix(focus, softKey, spread);
  `,
  );

// Chain existing hooks so skin, label wear and geological materials retain
// their own microstructure. The standard BRDF and shadow test follow the flux.
export function lightSurfaces(root: T.Object3D, waves: Caustics) {
  const seen = new Set<T.Material>();
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const materials: T.Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      if (!(material instanceof T.MeshStandardMaterial) || seen.has(material)) continue;
      seen.add(material);
      const prior = material.onBeforeCompile;
      const key = material.customProgramCacheKey();
      const taps = waves.mobile ? 8 : 16;
      material.customProgramCacheKey = () => key + "-refracted-" + taps;
      material.onBeforeCompile = (shader, renderer) => {
        prior.call(material, shader, renderer);
        Object.assign(shader.uniforms, waves.uniforms);
        shader.defines = { ...shader.defines, SHADOW_TAPS: taps };
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\n" + lightCoordinates)
          .replace(
            "#include <shadowmap_pars_fragment>",
            "#include <shadowmap_pars_fragment>\n" + softShadows,
          )
          .replace("#include <lights_fragment_begin>", lightChunk);
      };
      material.needsUpdate = true;
    }
  });
}

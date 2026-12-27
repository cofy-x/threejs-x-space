import * as T from "three";
import { cloudGLSL, cloudUniforms } from "./landscape.ts";
import { height, sun } from "./world.ts";
import type { Solid } from "./motion.ts";

// Terrain-following half-metre probes. A short shadow ray and an open-sky
// test seed the transport with independent direct and diffuse contributions.
function transport(solids: Solid[]) {
  const w = 48,
    h = 16,
    d = 480,
    count = w * h * d;
  const idx = (i: number, j: number, k: number) => i + w * (j + h * k);
  const floor = new Float32Array(w * d);
  const walls = new Uint8Array(w * d);
  const mask = new Uint8Array(count);
  for (let k = 0; k < d; k++)
    for (let i = 0; i < w; i++) floor[i + k * w] = height(i * 0.5 - 12, 10 - k * 0.5);
  for (const b of solids) {
    const reach = Math.hypot(b.w, b.d) + 0.25;
    const cx = 24 + b.x * 2,
      cz = 20 - b.z * 2;
    if (reach < 1 || cx > 60 || cz > 480) continue;
    for (let k = Math.max(0, Math.floor(cz - 2 * reach)); k < Math.min(d, cz + 2 * reach); k++)
      for (let i = Math.max(0, Math.floor(cx - 2 * reach)); i < Math.min(w, cx + 2 * reach); i++) {
        const x = (i - cx) * 0.5,
          z = (cz - k) * 0.5;
        if (Math.abs(x * b.c - z * b.s) < b.w + 0.22 && Math.abs(x * b.s + z * b.c) < b.d + 0.22)
          walls[i + k * w] = 8;
      }
  }
  const emitted = new Float32Array(count),
    aperture = new Float32Array(count);
  for (let k = 0; k < d; k++)
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) mask[idx(i, j, k)] = j === 0 ? 1 : j <= (walls[i + k * w] ?? 0) ? 2 : 0;
    }
  for (let k = 0; k < d; k++)
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++) {
        const u = idx(i, j, k);
        let open = 0;
        const ground = floor[i + w * k] ?? 0;
        for (let ray = 0; ray < 6; ray++) {
          const dx = ray === 5 ? -0.62 : ray === 0 ? 0.9 : ray === 1 ? -0.9 : 0;
          const dz = ray === 5 ? 0.955 : ray === 2 ? 0.9 : ray === 3 ? -0.9 : 0;
          let sky = true;
          for (let n = 1; n < 10 - j; n++) {
            const x = Math.round(i + n * dx),
              z = Math.round(k + n * dz);
            if (x < 0 || x >= w || z < 0 || z >= d) break;
            if (j + n <= (walls[x + w * z] ?? 0) + 2 * ((floor[x + w * z] ?? 0) - ground)) {
              sky = false;
              break;
            }
          }
          if (sky && ray === 5) emitted[u] = 1;
          else if (sky) open += 0.2;
        }
        aperture[u] = open;
      }
  // Sweep three pairs of opposing directions. Only a solid boundary can
  // re-emit energy. The second sweep propagates reflected sunlight into shade.
  let input = emitted,
    output = new Float32Array(count);
  const voxels = new Uint8Array(count * 4);
  function sweep(index: number, step: number, n: number, bounce: number) {
    let light = 0;
    for (let j = 0; j < n; j++, index += step) {
      if (mask[index]) {
        output[index] = (output[index] ?? 0) + light;
        light = (input[index] ?? 0) * (bounce === 0 ? 0.24 : 0.16) * (mask[index] === 1 ? 0.36 : 0.69);
      } else {
        const v = index * 4;
        voxels[v] = (voxels[v] ?? 0) + light * 255;
        light *= 0.89;
      }
    }
  }
  for (let b = 0; b < 2; b++) {
    output.fill(0);
    for (let k = 0; k < d; k++) {
      for (let j = 0; j < h; j++) {
        sweep(idx(0, j, k), 1, w, b);
        sweep(idx(w - 1, j, k), -1, w, b);
      }
      for (let i = 0; i < w; i++) sweep(idx(i, 0, k), w, h, b);
    }
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++) {
        sweep(idx(i, j, 0), w * h, d, b);
        sweep(idx(i, j, d - 1), -w * h, d, b);
      }
    [input, output] = [output, input];
  }
  for (let i = 0; i < count; i++) voxels[4 * i + 1] = (aperture[i] ?? 0) * 255;
  const texture = new T.Data3DTexture(voxels, w, h, d);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function environment() {
  const pixels = new Uint16Array(256 * 128 * 4);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 256; i++) {
      const a = (i / 256 - 0.5) * 2 * Math.PI,
        b = (j / 128 - 0.5) * Math.PI;
      const dir = new T.Vector3(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
      const horizon = Math.exp(-4 * Math.abs(dir.y));
      const light = 48 * Math.pow(Math.max(0, dir.dot(sun)), 450);
      const sky = new T.Color(dir.y > 0 ? 0x80b7ed : 0x938469).lerp(new T.Color(0xe5efff), 0.65 * horizon);
      sky.toArray().forEach((c, k) => (pixels[4 * (i + j * 256) + k] = T.DataUtils.toHalfFloat(c + light)));
      pixels[4 * (i + j * 256) + 3] = T.DataUtils.toHalfFloat(1);
    }
  const texture = new T.DataTexture(pixels, 256, 128, T.RGBAFormat, T.HalfFloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// Alpha-tested foliage has a high overdraw cost. Bilinear PCF retains
// sub-texel transitions without the 16 comparisons used on plaster and roads.
const leafShadows = /* glsl */ `
  #include <shadowmap_pars_fragment>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  float coverShadow(sampler2D tex, vec2 size, float intensity, float bias, float radius, vec4 projected){
    vec3 p=projected.xyz/projected.w;
    if(any(lessThan(p,vec3(0.))) || any(greaterThan(p,vec3(1.)))) return 1.;
    vec2 texel = 1./size;
    vec2 phase = fract(p.xy*size-.5);
    vec2 uv = p.xy-phase*texel;
    float z=p.z+bias;
    float lit=mix(
      mix(texture2DCompare(tex,uv,z),texture2DCompare(tex,uv+vec2(texel.x,0.),z),phase.x),
      mix(texture2DCompare(tex,uv+vec2(0.,texel.y),z),texture2DCompare(tex,uv+texel,z),phase.x),
      phase.y);
    return mix(1.,lit,intensity);
  }
  #define getShadow coverShadow
  #endif
`;

export function daylight(scene: T.Scene, solids: Solid[], mobile: boolean) {
  const star = new T.DirectionalLight(0xffefd4, 5.55);
  star.castShadow = true;
  star.shadow.camera.layers.enable(1);
  const span = mobile ? 25 : 32;
  const size = mobile ? 1024 : 2048;
  star.shadow.mapSize.set(size, size);
  Object.assign(star.shadow.camera, {
    left: -span / 2,
    right: span / 2,
    bottom: -span / 2,
    top: span / 2,
    near: 0.5,
    far: 77,
  });
  star.shadow.camera.updateProjectionMatrix();
  star.shadow.normalBias = 0.019;
  star.shadow.bias = -0.00013;
  star.shadow.radius = 1.25;
  scene.add(star, star.target);
  const sky = environment();
  scene.environment = sky;
  scene.environmentIntensity = 0.68;
  const probe = transport(solids);
  const clock = { value: 0 };
  const seen = new Set<T.Material>();
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    for (const mat of [object.material].flat()) {
      if (!(mat instanceof T.MeshStandardMaterial) || seen.has(mat)) continue;
      seen.add(mat);
      const prior = mat.onBeforeCompile.bind(mat);
      const key = mat.customProgramCacheKey();
      // Broad lobes on plaster, soil and vegetation do not resolve the
      // sun disk. Convolve the two hemispheres and the first-order solar
      // term directly, avoiding two cube-UV lookups on every leaf fragment.
      const matte = mat.metalness < 0.02 && mat.roughness >= 0.68 && !mat.roughnessMap;
      const leaves = object instanceof T.InstancedMesh && mat.alphaTest > 0;
      mat.customProgramCacheKey = () => key + (leaves ? "-dali-leaves" : matte ? "-dali-matte" : "-dali");
      mat.onBeforeCompile = (shader, r) => {
        prior(shader, r);
        if (leaves)
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <shadowmap_pars_fragment>",
            leafShadows,
          );
        if (matte) {
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <lights_fragment_maps>", "")
            .replace(
              "#include <lights_fragment_end>",
              /* glsl */ `
              vec3 worldN = inverseTransformDirection(normal,viewMatrix);
              float beamCos = max(0.,dot(worldN,normalize(vec3(-.41,.66,-.63))));
              vec3 ambient = mix(vec3(.212,.187,.148),vec3(.244,.414,.628),
                                 .5 + .5 * worldN.y) + .103 * beamCos;
              ambient += vec3(.074,.071,.066)*(1.-worldN.y*worldN.y);
              reflectedLight.indirectDiffuse = ambient * material.diffuseColor;
              float rim = 1. - saturate(dot(normal, geometryViewDir));
              reflectedLight.indirectSpecular = ambient * (.018 + .031 * rim * rim);
            `,
            );
        }
        Object.assign(shader.uniforms, cloudUniforms(scene), {
          valleyTime: clock,
          valleyProbe: { value: probe },
        });
        shader.fragmentShader =
          `uniform highp sampler3D valleyProbe;
        uniform float valleyTime;
        ${cloudGLSL}
        ` +
          shader.fragmentShader
            .replace(
              "#include <opaque_fragment>",
              `
          if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight=diffuseColor.rgb*.38;
          #include <opaque_fragment>
        `,
            )
            .replace(
              "#include <aomap_fragment>",
              /* glsl */ `
          #include <aomap_fragment>
          vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec3 outN=inverseTransformDirection(normal,viewMatrix);
          float direct=sunlight(here,valleyTime);
          reflectedLight.directDiffuse*=direct;
          reflectedLight.directSpecular*=direct;
          vec3 v=here+outN*.41;
          float inLane=(1.-smoothstep(9.,12.,abs(v.x)))*smoothstep(-230.,-219.,v.z);
          float grade=11.56+1.44*smoothstep(-146.,-18.,v.z)-10.65*smoothstep(161.,250.,-v.z);
          vec2 bounce=vec2(0.);
          if(inLane>0.) bounce=textureLod(valleyProbe,vec3((v.x+12.25)/24.,(v.y-grade+.25)/8.,(10.25-v.z)/240.),0.).rg*inLane;
          float access=mix(1.,.36+.64*bounce.y,inLane);
          float high=outN.y*.5+.5;
          vec3 bed=mix(vec3(.104,.13,.045),vec3(.184,.141,.102),inLane);
          bed=mix(bed,vec3(.045,.154,.17),1.-smoothstep(.12,.7,here.y));
          vec3 fill=mix(bed,vec3(.14,.227,.35),high)*(.53+.47*access);
          fill+=bounce.x*vec3(1.,.87,.71)*(.17+.83*direct);
          reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*(access*.46)+fill*material.diffuseColor;
          reflectedLight.indirectSpecular*=access;
        `,
            );
      };
    }
  });
  return {
    update(x: number, y: number, z: number, t: number) {
      clock.value = t;
      const snap = span / size;
      star.target.position.set(Math.round(x / snap) * snap, y, Math.round(z / snap) * snap);
      star.position.copy(star.target.position).addScaledVector(sun, 38);
    },
    dispose() {
      probe.dispose();
      sky.dispose();
      star.shadow.dispose();
    },
  };
}

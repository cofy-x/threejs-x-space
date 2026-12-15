import {
  Color,
  DataTexture,
  DoubleSide,
  FloatType,
  FrontSide,
  MathUtils,
  MeshPhysicalMaterial,
  RGBAFormat,
  Vector3,
} from "three";
import recipes from "../assets/finishes.json";
import type { Finish } from "../state/director";
import type { Machine } from "../state/sequence";
import type { SurfaceMaps } from "./assets";
import { rigidVertex } from "./rigid-batch";

type Recipe = (number | string)[];
const respray: Partial<Record<Finish, [Recipe, Recipe]>> = {
  "Obsidian black": [
    ["#171b21", 0.74, 0.158, 1],
    ["#36393f", 0.79, 0.268, 0.81],
  ],
  "Brushed titanium": [
    ["#929ba2", 0.94, 0.315, 0.06],
    ["#57616b", 0.92, 0.36, 0.045],
  ],
  "Pearl ceramic": [
    ["#eee9de", 0.18, 0.228, 0.91],
    ["#b5bfc7", 0.26, 0.32, 0.5],
  ],
};

const varying = /* glsl */ `
  varying vec3 vStamp;
  varying vec3 vPoint;
`;

const inputs = /* glsl */ `
  uniform sampler2D uPalette;
  uniform sampler2D uMill;
  uniform sampler2D uDamage;
  uniform highp sampler3D uBounce;
  uniform vec3 uIgnition;
  uniform float uWear;
  uniform float uBrushed;
  uniform float uViolet;
  uniform float uWet;

  // Six adjacent slabs of trilinear samples, in the local axes of the bay.
  // The half texel border prevents a direction from bleeding into its neighbour.
  vec3 probeIrradiance(vec3 p, vec3 n) {
    mat2 inverseBay = mat2(.942755, .333487, -.333487, .942755);
    p.xz = inverseBay * p.xz;
    n.xz = inverseBay * n.xz;
    vec3 uv = clamp((p + vec3(14., -.074, 21.)) / vec3(28., 10.926, 42.), 0., 1.);
    uv = (uv * vec3(12., 6., 14.) + .5) / vec3(78., 7., 15.);
    vec3 shift = .5 * step(.0, -n) + vec3(.0, 1., 2.) / 6.;
    return texture(uBounce, uv + vec3(shift.x,0.,0.)).rgb * n.x*n.x
         + texture(uBounce, uv + vec3(shift.y,0.,0.)).rgb * n.y*n.y
         + texture(uBounce, uv + vec3(shift.z,0.,0.)).rgb * n.z*n.z;
  }
`;

// The Blender exporter splits vertices at every stock change, bevel and UV cut.
// Slot 0..23 is common. 24..28 are paint, secondary, accent, lamp and iris.
const surface = /* glsl */ `
  int id = int(vStamp.x + .5);
  vec4 pigment = texelFetch(uPalette, ivec2(id, 0), 0);
  vec4 response = texelFetch(uPalette, ivec2(id, 1), 0);
  vec3 damage = texture2D(uDamage, vUv * .87).rgb;
  vec3 mill = texture2D(uMill, vUv * 3.125).rgb * 2. - 1.;
  vec3 nWorld = inverseTransformDirection(normal, viewMatrix);
  vec3 V = normalize(vViewPosition);
  float grazing = 1. - saturate(abs(dot(normal, V)));
  float cavity = clamp(vStamp.z, .12, 1.);
  float grind = smoothstep(.12, .57, damage.r);
  float moisture = smoothstep(.63, .94, damage.b) * uWet;
  float grit = damage.g - .5;
  bool coating = id >= 24 && id <= 26;
  bool tyre = id == 7 || id == 8;
  bool optical = id == 18 || id == 19 || id == 20;
  float opticalPower = id == 28 ? uIgnition.y : id == 21 ? uIgnition.z : uIgnition.x;
  float abrasion = .0;
  float brush = .0;
  float relief = .0;
  float coat = response.z;
  vec3 tint = pigment.rgb;
  metalnessFactor = response.x;
  roughnessFactor = response.y;
  if (pigment.a > .0) {
    float power = opticalPower;
    if (id == 21 || id == 23) power *= .71;
    totalEmissiveRadiance = tint * pigment.a * power;
    tint *= mix(.025, .72, power);
  } else if (!optical) {
    float side = vStamp.y;
    float dirt = uWear * smoothstep(.08,.45,grit + .1 * (1.-cavity));
    abrasion = clamp(grind * (.36 + uWear) + side * smoothstep(-.01,.39,grit) * (.22 + uWear), .0, 1.);
    roughnessFactor += grit * (.127 + .26 * uWear) + (damage.b - .5) * .119 + grind * .17;
    relief = .16 + .12 * uWear;
    if (coating) {
      float patina = min(1., abrasion * .86 + dirt * .53);
      tint = mix(tint, vec3(.186, .172, .151), patina);
      tint += uViolet * vec3(.031,.003,.056) * pow(grazing, 2.);
      coat *= 1. - patina;
      metalnessFactor = mix(metalnessFactor, .89, abrasion);
      roughnessFactor += patina * .116;
      brush = uBrushed * .64;
      relief *= .23 + uBrushed;
    } else if (id == 6) {
      // Bias-cut 2x2 twill. Fade the analytic strands at their Nyquist limit.
      vec2 weave = mat2(.707, -.707, .707, .707) * vUv * 386.;
      float lod = 1. - smoothstep(.18, .86, length(fwidth(weave)));
      float crossOver = step(2., mod(floor(weave.x) - floor(weave.y), 4.));
      float strand = mix(weave.x, weave.y, crossOver);
      float ridge = sin(fract(strand) * PI);
      tint *= 1. + lod * (.85*ridge - .77 + .42*crossOver);
      mill.xy += (vec2(1. - crossOver, crossOver) - .5) * (.5 - ridge) * lod;
      roughnessFactor += lod * (.51-ridge) * .21;
      relief *= .88;
      brush = .22;
    } else if (tyre) {
      float clay = smoothstep(.12, .46, grit + .088 * (1.-cavity));
      tint = mix(tint, vec3(.097,.068,.044), min(.77, uWear * clay));
      tint *= .88 + .45 * grit;
      relief *= 2.6;
    } else {
      brush = id <= 2 ? .52 : (id == 3 ? .23 : .12);
      float oxide = smoothstep(.22, .39, grit + .12 * (1.-cavity)) * uWear;
      if (id == 4) relief *= 2.4;
      tint = mix(tint, vec3(.164,.057,.019), oxide * .8);
      tint *= 1. + .222 * abrasion - .31 * dirt;
      metalnessFactor *= 1. - .53 * oxide;
      roughnessFactor += .194 * oxide;
    }
    roughnessFactor -= moisture * .118;
    // Oil in the recesses of the actuators stays specular under oblique light.
    float grease = (1.-cavity) * smoothstep(.34,.71,damage.b);
    tint *= 1. - grease * .27;
    coat = max(coat, .26 * moisture + .31 * grease);
    #ifdef USE_ANISOTROPY
      normal = normalize(normal + tbn[0] * mill.x * relief + tbn[1] * mill.y * relief);
    #else
      // For small, moving projections use one broader GGX lobe for paint
      // and lacquer. Retain the real lights, probes, patina and roughness.
      roughnessFactor *= 1. - coat * .25;
    #endif
  } else {
    roughnessFactor += .03 * grit + .06 * grind;
    diffuseColor.a = min(.97, (id == 19 ? .129 : .51) + .51 * pow(grazing, 2.));
  }
  diffuseColor.rgb = tint;
  roughnessFactor = clamp(roughnessFactor, .084, .94);
`;

export function createMetal(maps: SurfaceMaps) {
  const data = new Float32Array(32 * 2 * 4);
  const palette = new DataTexture(data, 32, 2, RGBAFormat, FloatType);
  const uniforms = {
    uPalette: { value: palette },
    uMill: { value: maps.milling },
    uDamage: { value: maps.stock },
    uBounce: { value: maps.probe },
    uWear: { value: 0 },
    uBrushed: { value: 0 },
    uViolet: { value: 0 },
    uWet: { value: 1 },
    uIgnition: { value: new Vector3(1, 0, 1) },
  };
  function material(glass: boolean, moving = false) {
    const m = new MeshPhysicalMaterial({
      clearcoat: moving ? 0 : 1,
      clearcoatRoughness: 0.113,
      anisotropy: moving ? 0 : 1,
      transparent: glass,
      depthWrite: !glass,
      side: glass ? DoubleSide : FrontSide,
    });
    if (moving) m.defines.USE_UV = "";
    m.name = glass ? "Lens" : moving ? "Moving alloys" : "Alloys";
    m.forceSinglePass = true;
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      rigidVertex(shader);
      shader.vertexShader =
        varying +
        "attribute vec4 _surface;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          /* glsl */ `
          #include <project_vertex>
          vStamp = vec3(_surface.x, _surface.yz / 255.);
          vPoint = (vec4(-mvPosition.xyz, 0.) * viewMatrix).xyz;
          vPoint = cameraPosition - vPoint;
        `,
        );
      shader.fragmentShader =
        varying +
        inputs +
        shader.fragmentShader
          .replace("#include <normal_fragment_maps>", surface)
          .replace(
            "#include <lights_physical_fragment>",
            /* glsl */ `
          #include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
          material.clearcoat = coat;
          material.clearcoatRoughness = clamp(.068 + roughnessFactor * .24 + grit * .062 + geometryRoughness, .06, .91);
          // A tiny UV island (e.g. a stroke on an etched plate) can
          // collapse after quantization. Keep an orthonormal tangent frame
          // for GGX even when one or both UV derivatives vanish.
          vec3 axis = tbn[0] - normal * dot(tbn[0],normal);
          if (dot(axis,axis)<1e-6) axis = cross(normal,
            abs(normal.y)<.95 ? vec3(0.,1.,0.) : vec3(1.,0.,0.));
          material.anisotropyT = normalize(axis);
          material.anisotropyB = cross(normal, material.anisotropyT);
          material.anisotropy = brush;
          material.alphaT = mix(pow2(material.roughness), 1., brush * brush);
          #endif
        `,
          )
          .replace(
            "#include <lights_fragment_end>",
            /* glsl */ `
          irradiance += probeIrradiance(vPoint, nWorld) * 1.14;
          #include <lights_fragment_end>
        `,
          )
          .replace(
            "#include <opaque_fragment>",
            /* glsl */ `
          outgoingLight *= mix(.092, 1., cavity*cavity) * mix(.54,1.,smoothstep(.0,.19,vPoint.y));
          #include <opaque_fragment>
        `,
          );
    };
    return m;
  }
  const solid = material(false);
  const moving = material(false, true);
  const glass = material(true);
  let key = "";
  return {
    solid,
    glass,
    moving,
    update(machine: Machine, t: number, finish: Finish, wet: boolean) {
      const on = machine === "onyx" ? 0.493 : machine === "seraph" ? 0.746 : 0.9;
      const iris = MathUtils.smoothstep(t, on, on + (machine === "vortex" ? 0.027 : 0.065));
      const lamps = 0.47 + 0.53 * MathUtils.smoothstep(t, 0, 0.057);
      // Onyx retracts the white running lamp as the optical cells take over.
      const running = machine === "onyx" ? 1 - 0.955 * MathUtils.smoothstep(t, 0.344, 0.543) : 1;
      uniforms.uIgnition.value.set(lamps, iris, lamps * running);
      uniforms.uWet.value = wet ? 1 : 0.03;
      if (key !== machine + finish) {
        key = machine + finish;
        uniforms.uBrushed.value = Number(finish === "Brushed titanium");
        uniforms.uWear.value =
          finish === "Industrial weathering"
            ? 1.21
            : machine === "titan" && finish === "Original finish"
              ? 0.94
              : 0.148;
        uniforms.uViolet.value = Number(machine === "onyx" && finish === "Original finish");
        const paint = respray[finish];
        const swatches = { ...recipes.all, ...recipes[machine] };
        const colors: Recipe[] = Object.values(swatches);
        if (paint) [colors[24], colors[25]] = paint;
        colors.forEach(([hex, metalness, roughness, coat, watts], i) => {
          new Color(String(hex)).toArray(data, i * 4);
          data[i * 4 + 3] = Number(watts ?? 0);
          data.set([Number(metalness), Number(roughness), Number(coat), 0], (i + 32) * 4);
        });
        palette.needsUpdate = true;
      }
      return uniforms.uIgnition.value;
    },
    dispose() {
      solid.dispose();
      moving.dispose();
      glass.dispose();
      palette.dispose();
    },
  };
}

export type Metal = ReturnType<typeof createMetal>;

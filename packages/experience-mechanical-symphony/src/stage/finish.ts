import * as T from "three";
import type { Finish, Quality, Workshop } from "../contract";

type Spec = T.MeshPhysicalMaterialParameters;
type Plate = "cast" | "ground" | "walnut";
interface Recipe {
  spec: Spec;
  plate: Plate;
  scale: number;
  relief: number;
  variation: number;
  pattern: number;
}

// Strengths are separate for perturbing the reflection and modulating its width.
// The metal colors are tinted reflectances (sRGB), decoded by Three at construction.
function surface(
  color: string, metalness: number, roughness: number,
  relief: number, variation: number, scale: number, plate: Plate, spec: Spec = {}, pattern = 0,
): Recipe {
  return { spec: { color, metalness, roughness, ...spec }, plate, scale, relief, variation, pattern };
}
const lacquer = { clearcoat: .8, clearcoatRoughness: .16 };
const windowGlass = { transparent: true, depthWrite: false, ior: 1.51, opacity: .13, specularIntensity: .72 };
const recipes: Record<Finish, Recipe> = {
  aluminium: surface("#c4c6c6", .87, .33, .07, .34, 1.45, "ground", { anisotropy: .32 }),
  titanium: surface("#929aa4", .89, .31, .067, .35, 1.28, "ground", { anisotropy: .4 }),
  steel: surface("#a3a9b2", .94, .235, .048, .27, 1.8, "ground", { anisotropy: .22 }),
  polished: surface("#d4d8de", .98, .116, .014, .12, 1.5, "ground"),
  iron: surface("#44494c", .67, .565, .29, .44, 1.1, "cast"),
  blued: surface("#1e487e", .93, .18, .023, .17, 1.36, "ground"),
  oxide: surface("#846453", .81, .42, .128, .55, 1.16, "cast", {
    iridescence: .18, iridescenceIOR: 1.43, iridescenceThicknessRange: [180, 370],
  }),
  brass: surface("#d69b54", .9, .26, .058, .3, 1.12, "ground"),
  bronze: surface("#ac7146", .88, .318, .064, .32, 1.6, "ground"),
  rose: surface("#edb395", .95, .172, .019, .11, 1.9, "ground"),
  gold: surface("#f5c576", .96, .19, .036, .22, 1.8, "ground"),
  enamel: surface("#0a2442", .26, .215, .016, .14, 1, "cast", { ...lacquer, clearcoat: 1, clearcoatRoughness: .095 }),
  ceramic: surface("#ebe2cc", .04, .26, .055, .22, 1.4, "cast", lacquer),
  carbon: surface("#26292e", .51, .34, .045, .21, 1, "ground", lacquer, 4),
  rubber: surface("#242326", .025, .71, .16, .45, 1.65, "cast"),
  walnut: surface("#633724", .02, .42, .103, .37, .39, "walnut", { clearcoat: .26, clearcoatRoughness: .28 }, 5),
  glass: surface("#abcdde", 0, .099, 0, 0, 1, "ground", windowGlass),
  sapphire: surface("#8ebcd8", .035, .07, 0, 0, 1, "ground", { ...windowGlass, ior: 1.76, opacity: .075 }),
  ruby: surface("#cb0036", .24, .12, 0, 0, 1, "ground", {
    ...lacquer, ior: 1.77, transparent: true, opacity: .84, emissive: "#360011",
  }),
  leather: surface("#38241e", .015, .65, .25, .47, .75, "cast", {
    sheen: .26, sheenRoughness: .7, sheenColor: "#875e41",
  }, 6),
  silk: surface("#ecd3a2", .11, .34, .047, .23, 1.9, "ground", {
    sheen: .77, sheenColor: "#ffe6ca", sheenRoughness: .31, anisotropy: .68,
  }, 7),
  paint: surface("#5a1420", .47, .255, .038, .18, 1.7, "cast", lacquer),
  concrete: surface("#656362", .025, .705, .23, .55, .37, "cast", {}, 6),
  feather: surface("#06736b", .81, .235, .077, .29, 1.9, "ground", {
    ...lacquer, iridescence: .72, iridescenceIOR: 1.52, iridescenceThicknessRange: [165, 440], anisotropy: .52,
  }, 8),
  pearl: surface("#c5bba6", .82, .36, .064, .33, 2.16, "ground", {}, 1),
  geneva: surface("#c2c3bf", .88, .31, .029, .26, 2.24, "ground", {}, 2),
  sunburst: surface("#183560", .71, .25, .037, .25, 1.5, "ground", lacquer, 3),
};

export async function loadPlates(signal: AbortSignal) {
  const loader = new T.TextureLoader();
  const jobs = (["cast", "ground", "walnut"] as const).map(async (key) => {
    const url = new URL(`../assets/finish/${key}.webp`, import.meta.url);
    const texture = await loader.loadAsync(url.href);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    texture.name = key;
    if (signal.aborted) texture.dispose();
    return [key, texture] as const;
  });
  return Object.fromEntries(await Promise.all(jobs)) as Record<Plate, T.Texture>;
}

const vertex = /* glsl */`
  mat3 basis = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    basis = basis * mat3(instanceMatrix);
  #endif
  // Object space keeps the brushing attached to moving solids. Restore uniform
  // texel density when the model uses scaled, shared primitives.
  opusPosition = position * vec3(length(basis[0]), length(basis[1]), length(basis[2]));
  opusAxis = normal;
`;
const varyings = "varying vec3 opusPosition; varying vec3 opusAxis;\n";
const finish = /* glsl */`
  vec3 weights = abs(opusAxis);
  vec2 coord = weights.z >= max(weights.x, weights.y) ? opusPosition.xy :
               weights.y >= weights.x ? opusPosition.xz : opusPosition.zy;
  vec2 plateUV = coord * opusMetal.x;
  float pattern = opusMetal.w;
  float contrast = .32;
  float period = max(length(fwidth(coord)), .00001);
  float machining = 0.;
  float turn = 0.;
  if (pattern == 1.) {
    // Overlapping arcs cut with a small circular abrasive pad.
    vec2 cell = coord * 11.;
    cell.x += floor(cell.y) * .5;
    vec2 q = fract(cell) - .5;
    if(length(q + vec2(.5, .87)) < .63) q += vec2(.5, .87);
    float a = atan(q.y, q.x);
    machining = (cos(a*2. + length(q))*.48 + cos(135.*length(q))*.07)
                * (1.-smoothstep(.009, .065, period));
    plateUV = vec2(a*.43, length(q)*.15);
  } else if (pattern == 2.) {
    float stripe = fract((coord.x + .36*coord.y) * 6.4);
    turn = .046 * (stripe - .38) * (1.-smoothstep(.018, .16, period));
    machining = (cos(6.283185*stripe)*.42 + .48 - stripe) * (1.-smoothstep(.018, .16, period));
    plateUV = vec2(coord.y, stripe * .47);
  } else if (pattern == 3.) {
    float a = atan(coord.y, coord.x);
    plateUV = vec2(length(coord)*.61, a*1.27324);
    machining = cos(2.*a + .3)*.45;
  } else if (pattern == 4. || pattern == 7.) {
    vec2 cells = coord * (pattern == 4. ? 83. : 208.);
    vec2 weave = sin(3.14159265*cells);
    float lift = sign(weave.x * weave.y);
    float strand = lift > 0. ? abs(weave.x) : abs(weave.y);
    float fade = 1.-smoothstep(.16, .92, length(fwidth(cells)));
    machining = (.52 * lift + strand - .6)*fade;
    diffuseColor.rgb *= 1.+machining*(pattern == 4. ? .4 : .15);
  } else if (pattern == 5.) {
    contrast = 2.55;
    plateUV += .021*sin(plateUV.yx*8.2 + plateUV*.5);
  } else if (pattern == 6.) {
    contrast = 1.4;
  } else if (pattern == 8.) {
    float fresnel = pow(1.-abs(dot(normal, normalize(vViewPosition))), 2.);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.brg * vec3(.52, .35, 1.38), fresnel*.78);
  }
  float fine = texture2D(opusPlate, plateUV).g - .5;
  float wear = texture2D(opusPlate, plateUV*.174 + .39).r - .5;
  float tooth = fine + wear * .26;
  float relief = (tooth + .37*machining) * opusMetal.y;
  vec2 slope = vec2(dFdx(relief), dFdy(relief));
  vec3 sx = normalize(dFdx(-vViewPosition) + vec3(1.e-9));
  vec3 sy = normalize(dFdy(-vViewPosition) + vec3(1.e-9));
  vec3 brush = cross(sy,normal)*slope.x + cross(normal,sx)*slope.y;
  normal = normalize(normal - brush - turn*sx);
  #ifdef USE_ANISOTROPY
    // Turned or instanced parts may lack UVs. Keep a complete basis even at
    // poles and collapsed UV seams, where an empty bitangent would poison IBL.
    vec3 grainAxis = tbn[0] - normal*dot(tbn[0], normal);
    if (!(dot(grainAxis,grainAxis) > 1.e-7)) {
      grainAxis = cross(normal, abs(normal.y)<.96 ? vec3(0,1,0) : vec3(1,0,0));
    }
    grainAxis = normalize(grainAxis);
    tbn = mat3(grainAxis, cross(normal,grainAxis), normal);
  #endif
  roughnessFactor = clamp(roughnessFactor + opusMetal.z*(tooth+.23*machining),.055,1.);
  diffuseColor.rgb *= max(.15, 1. + contrast*tooth + .14*machining);
`;

// Punctual sources on a narrow GGX lobe can concentrate thousands of
// radiance units into a fraction of a pixel. Approximate the finite strip
// width before generating the mip chain used by bokeh and lens diffusion.
// The shoulder starts above 14, has unit slope there and preserves hue.
export const glintFilter = /* glsl */`
  outgoingLight = max(outgoingLight, vec3(0.));
  float peak = max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
  if (peak > 14.) outgoingLight *= (28. - 196./peak)/peak;
`;

// A subclass preserves the finish across material clones used by moving mechanisms.
class FinishMaterial extends T.MeshPhysicalMaterial {
  plate?: T.Texture;
  params = new T.Vector4();

  override copy(source: this) {
    super.copy(source);
    this.plate = source.plate;
    this.params.copy(source.params);
    return this;
  }

  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.opusPlate = { value: this.plate };
    shader.uniforms.opusMetal = { value: this.params };
    shader.vertexShader = varyings + shader.vertexShader.replace("#include <begin_vertex>", vertex + "\n#include <begin_vertex>");
    shader.fragmentShader = varyings + "uniform sampler2D opusPlate; uniform vec4 opusMetal;\n"
      + shader.fragmentShader
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + finish)
        .replace("#include <opaque_fragment>",glintFilter+"\n#include <opaque_fragment>");
  }
}

export function makePalette(plates: Record<Plate, T.Texture>, quality: Quality) {
  const palette = new Map<string, T.MeshPhysicalMaterial>();
  const material: Workshop["material"] = (name, overrides) => {
    const key = name + JSON.stringify(overrides, (_key, v: unknown) => v instanceof T.Texture ? v.uuid : v);
    const existing = palette.get(key);
    if (existing) return existing;
    const { spec, relief, variation, pattern, scale, plate } = recipes[name];
    const settings = { ...spec, ...overrides };
    if (quality === "performance" && !overrides?.anisotropy) settings.anisotropy = 0;
    let mat: T.MeshPhysicalMaterial;
    if (!relief) {
      mat = new T.MeshPhysicalMaterial(settings);
    } else {
      const surface = new FinishMaterial(settings);
      surface.plate = plates[plate];
      surface.params.set(scale, relief, variation, pattern);
      mat = surface;
    }
    mat.name = overrides?.name ?? name;
    palette.set(key, mat);
    return mat;
  };
  return { material, dispose: () => { for (const mat of palette.values()) mat.dispose(); } };
}

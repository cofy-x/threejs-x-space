import {
  Data3DTexture,
  ImageLoader,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RGBAFormat,
  TextureLoader,
  Vector4,
} from "three";
import type { World } from "../world";
import type { Mirror } from "./mirror";

const probesUrl = new URL("../assets/irradiance.webp", import.meta.url).href;
const groundUrl = new URL("../assets/ground.webp", import.meta.url).href;
const sliceWidth = 56 * 3;
const sliceHeight = 32 * 2;
const tiles = 16;
export type Lighting = Awaited<ReturnType<typeof loadLighting>>;

/** Unpack the six cosine lobes into a single hardware-filtered 3D texture.
 * Each 168 × 64 slice holds +XYZ along its first row and -XYZ on its second. */
export async function loadLighting() {
  const [image, ground] = await Promise.all([
    new ImageLoader().loadAsync(probesUrl),
    new TextureLoader().loadAsync(groundUrl),
  ]);
  ground.flipY = false;
  ground.anisotropy = 4;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to read the light probes.");
  if (image.width !== sliceWidth * tiles || image.height !== sliceHeight * tiles) {
    throw new Error("The light probe atlas has the wrong size.");
  }
  canvas.width = image.width;
  canvas.height = image.height;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, image.width, image.height).data;
  const voxels = new Uint8Array(data.length);
  const stride = sliceWidth * 4;
  for (let z = 0; z < tiles * tiles; z++) {
    for (let y = 0; y < sliceHeight; y++) {
      const start = ((Math.floor(z / tiles) * sliceHeight + y) * tiles + (z % tiles)) * stride;
      voxels.set(data.subarray(start, start + stride), (z * sliceHeight + y) * stride);
    }
  }
  const volume = new Data3DTexture(voxels, sliceWidth, sliceHeight, tiles * tiles);
  volume.format = RGBAFormat;
  volume.minFilter = volume.magFilter = LinearFilter;
  volume.needsUpdate = true;
  return {
    volume,
    ground,
    dispose() {
      volume.dispose();
      ground.dispose();
    },
  };
}

export const atmosphere = /* glsl */ `
  vec3 haze(vec3 color, vec3 offset) {
    float dist = length(offset);
    float forward = max(0., -offset.z / max(dist,.01));
    vec3 air = vec3(.108,.124,.204) + vec3(.142,.044,.018)*pow(forward,6.);
    float path = max(0., dist-.9);
    float trans = exp(-path*(.0045+.00010*path));
    return color*trans + air*(1.-trans);
  }
`;

export const probes = /* glsl */ `
  uniform highp sampler3D radiance;
  uniform sampler2D ground;
  vec3 incident(vec3 p, vec3 n) {
    float slope = max(0.,p.z*.22-.25);
    vec3 probe = (p-vec3(-8.8,slope-.68,-9.))/vec3(.32,.35,.25);
    vec3 uv = (clamp(probe,vec3(0.),vec3(55.,31.,255.))+.5) / vec3(168.,64.,256.);
    vec3 row = .5*step(vec3(0.00001),-n);
    vec3 x = texture(radiance,uv+vec3(0.,row.x,0.)).rgb;
    vec3 y = texture(radiance,uv+vec3(1./3.,row.y,0.)).rgb;
    vec3 z = texture(radiance,uv+vec3(2./3.,row.z,0.)).rgb;
    vec3 w = n*n;
    return 2.*(x*x*w.x + y*y*w.y + z*z*w.z);
  }

  // The separate surface grid has its first row at z = -9.
  vec3 groundLight(vec3 p, vec3 n, vec3 coarse) {
    vec2 uv = (p.xz+vec2(8.,9.))/vec2(16.,64.);
    vec2 edge = min(uv,1.-uv)*vec2(16.,64.);
    float weight = smoothstep(0.,.5,min(edge.x,edge.y))*smoothstep(.66,.995,n.y);
    vec3 c = texture2D(ground,uv).rgb;
    return mix(coarse,2.*c*c,weight);
  }
`;

const highlights = /* glsl */ `
  uniform vec4 bulbs[BULB_COUNT];
  vec3 glints(vec3 p, vec3 eye, vec3 n, float r, vec3 f0) {
    vec3 sum = vec3(0.);
    float nv = max(.035, dot(n,eye));
    float a = max(.044, r*r);
    float a2 = a*a;
    for (int i=0; i<BULB_COUNT; i++) {
      vec3 l = bulbs[i].xyz-p;
      float d2 = dot(l,l);
      float nl = dot(n,l);
      if (d2 > 55. || nl <= 0.) continue;
      l *= inversesqrt(max(.0001,d2));
      nl = dot(n,l);
      vec3 h = normalize(eye+l);
      float nh = max(0.,dot(n,h));
      float den = nh*nh*(a2-1.)+1.;
      float D = a2/(3.14159*den*den);
      float V = .5 / max(.001, mix(2.*nl*nv, nl+nv, a));
      vec3 F = mix(f0, vec3(1.), pow(1.-clamp(dot(eye,h),0.,1.),5.));
      float fade = 1. - d2/55.;
      float spot = .45+.55*max(0.,l.y);
      sum += F * (nl*V*D*fade*fade*bulbs[i].w*spot/(d2+.32));
    }
    return vec3(1.,.52,.21)*sum;
  }
`;

const ripples = /* glsl */ `
  varying float across;
  uniform mat4 reflectedView;
  uniform sampler2D reflection;
  uniform float seconds;
  uniform float mirrorHeight;
  vec2 rings(vec2 p) {
    vec2 cell = floor(p);
    vec3 seed = fract(cell.xyx*vec3(.733,.847,.953));
    seed += dot(seed,seed.yzx+33.33);
    vec3 rnd = fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 delta = fract(p) - .29 - .42*rnd.xy;
    float t = mod(.72*seconds+rnd.z*4.,4.);
    float r = length(delta);
    float phase = r-t*.59;
    float envelope = smoothstep(-.097,0.,phase)*(1.-smoothstep(0.,.03,phase));
    return delta/max(r,.01) * sin(phase*204.) * envelope * max(0.,1.-2.6*t);
  }
`;

// Retain the standard material maps and the animation hooks of the local
// meshes. Replace direct + environment terms with the traced diffuse field,
// analytical emitters and a filtered, camera-relative reflection.
export function lightMaterials(world: World, lighting: Lighting, mirror: Mirror) {
  const bulbs = world.lights.filter((l) => l.direction).map((l) => new Vector4(...l.position, l.intensity));
  const materials = new Set<MeshStandardMaterial>();
  world.scene.traverse((object) => {
    if (object instanceof Mesh && object.material instanceof MeshStandardMaterial) materials.add(object.material);
  });
  for (const m of materials) {
    const floor = m.name === "slate";
    const original = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-traced";
    m.onBeforeCompile = (shader, renderer) => {
      original.call(m, shader, renderer);
      if (floor) {
        Object.assign(shader.uniforms, mirror.uniforms);
        shader.vertexShader =
          "attribute float gutter; varying float across;\n" +
          shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nacross = gutter;");
      }
      shader.uniforms.radiance = { value: lighting.volume };
      shader.uniforms.ground = { value: lighting.ground };
      shader.uniforms.bulbs = { value: bulbs };
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `
          #include <common>
          #define BULB_COUNT ${bulbs.length}
          ${probes}
          ${atmosphere}
          ${highlights}
          ${floor ? ripples : ""}
        `,
        )
        .replace(
          "#include <lights_fragment_begin>",
          `
          vec3 offset = -vViewPosition * mat3(viewMatrix);
          vec3 p = cameraPosition + offset;
          vec3 eye = -normalize(offset);
          vec3 n = normal * mat3(viewMatrix);
          if (any(isnan(n))||any(isinf(n))) n = nonPerturbedNormal * mat3(viewMatrix);
          vec3 diffuseGI = incident(p+n*.155,n);
          float rough = material.roughness;
          vec3 environment = diffuseGI;
          ${
            floor
              ? `
            diffuseGI = groundLight(p,n,diffuseGI);
            // Follow the tread and riser with a single downhill wave phase.
            if (abs(across) < .18) {
              float s = p.z + p.y;
              float u = across + .023*sin(s*9.) + .009*sin(s*27.);
              float stream = 1.-smoothstep(.022,.095,abs(u));
              float crest = sin(s*49. + seconds*8. + 16.*u);
              float skew = sin(s*21. + seconds*4. - 118.*u);
              rough = mix(rough,.119 + .023*skew,stream);
              n = normalize(n + stream*vec3(.023*skew,0.,.037*crest));
            }
            float wet = (1.-smoothstep(.08,.62,rough))*smoothstep(.65,.96,n.y);
            float pool = 1.-smoothstep(.08,.26,rough);
            n = normalize(n + vec3(rings(p.xz*.95)*pool*.034,0.).xzy);
            vec4 projected=reflectedView*vec4(p,1.);
            vec2 uv=.5+.5*projected.xy/max(projected.w,.001);
            uv += vec2(n.x,n.z)*vec2(.115,.24);
            float blur=log2(1.05+rough*rough*mirrorHeight*.124);
            vec3 reflected=textureLod(reflection,clamp(uv,vec2(.003),vec2(.997)),blur).rgb;
            environment=mix(diffuseGI,reflected*1.61,wet);
            diffuseGI *= 1.-.17*pool;
          `
              : ""
          }
          diffuseGI += vec3(.009,.015,.031);
          float nv = clamp(dot(n,eye),0.,1.);
          vec3 fresnel = mix(material.specularColor,vec3(1.-rough*.85),pow(1.-nv,4.6));
          reflectedLight.indirectDiffuse = diffuseGI * material.diffuseColor;
          reflectedLight.indirectSpecular = environment * fresnel * (1.-.64*rough);
          if (rough < .62) {
            reflectedLight.directSpecular=glints(p,eye,n,rough,material.specularColor)*
              (1.-smoothstep(.42,.62,rough));
          }
        `,
        )
        .replace("#include <lights_fragment_maps>", "")
        .replace("#include <lights_fragment_end>", "")
        .replace(
          "#include <opaque_fragment>",
          `
          outgoingLight = haze(outgoingLight, offset);
          #include <opaque_fragment>
        `,
        );
    };
  }
}

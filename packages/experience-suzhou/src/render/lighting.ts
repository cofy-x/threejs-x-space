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
const sliceWidth = 100 * 3;
const sliceHeight = 24 * 2;
const tiles = 16;
export type Lighting = Awaited<ReturnType<typeof loadLighting>>;

/** Each 300 × 48 atlas slice has +XYZ above -XYZ. Repack the two signs
 * side by side so no axis of the filtered 3D texture exceeds 256. */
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
      for (let axis = 0; axis < 3; axis++) {
        const source = start + axis * 400;
        const row = z * 72 + axis * 24 + (y % 24);
        voxels.set(data.subarray(source, source + 400), row * 800 + Math.floor(y / 24) * 400);
      }
    }
  }
  const volume = new Data3DTexture(voxels, 200, 72, tiles * tiles);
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
  uniform float mistTime;
  vec3 haze(vec3 color, vec3 offset) {
    float dist = length(offset);
    vec3 p = cameraPosition + offset;
    float low = 1.-smoothstep(0.,5.,max(0.,p.y));
    float bank = sin(p.z*.22 + mistTime*.13 + sin(p.x*.91));
    float d = max(0., dist-1.6)*(.019+.0028*low+.0023*bank);
    vec3 air = mix(vec3(.64,.729,.76),vec3(.79,.87,.91),smoothstep(14.,59.,dist));
    return mix(color,air,1.-exp(-d*d-.021*d));
  }
`;

export const probes = /* glsl */ `
  uniform highp sampler3D radiance;
  uniform sampler2D ground;
  vec3 incident(vec3 p, vec3 n) {
    vec3 probe = (p-vec3(-13.,.085,-51.2))/vec3(.45,.43,.4);
    vec3 uv = (clamp(probe,vec3(0.),vec3(99.,23.,255.))+.5) / vec3(200.,72.,256.);
    vec3 side = .5*step(vec3(0.00001),-n);
    vec3 x = texture(radiance,uv+vec3(side.x,0.,0.)).rgb;
    vec3 y = texture(radiance,uv+vec3(side.y,1./3.,0.)).rgb;
    vec3 z = texture(radiance,uv+vec3(side.z,2./3.,0.)).rgb;
    vec3 w = n*n;
    vec3 margin = min(probe,vec3(99.,23.,255.)-probe);
    float weight = smoothstep(-.35,1.5,min(margin.x, min(margin.z,23.-probe.y)));
    return mix(vec3(.44,.49,.51)*(.76+.62*n.y),2.*(x*x*w.x + y*y*w.y + z*z*w.z),weight);
  }

  // The separate surface grid has its first row at z = -42.
  vec3 groundLight(vec3 p, vec3 n, vec3 coarse) {
    vec2 uv = (p.xz+vec2(14.,42.))/vec2(48.,2048./24.);
    vec2 edge = min(uv,1.-uv)*vec2(48.,2048./24.);
    float weight = (1.-smoothstep(.021,.055,abs(p.y-1.)))*smoothstep(0.,.5,min(edge.x,edge.y))*smoothstep(.66,.995,n.y);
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

  uniform mat4 reflectedView;
  uniform sampler2D reflection;

  uniform float mirrorHeight;
  vec2 rings(vec2 p) {
    vec2 cell = floor(p);
    vec3 seed = fract(cell.xyx*vec3(.733,.847,.953));
    seed += dot(seed,seed.yzx+33.33);
    vec3 rnd = fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 delta = fract(p) - .29 - .42*rnd.xy;
    float t = mod(.91*mistTime+rnd.z*4.,4.);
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
  const bulbs = world.lights
    .filter((l) => l.intensity > 1)
    .slice(0, 12)
    .map((l) => new Vector4(...l.position, l.intensity));
  if (!bulbs.length) bulbs.push(new Vector4());
  const materials = new Set<MeshStandardMaterial>();
  world.scene.traverse((object) => {
    if (object instanceof Mesh) {
      for (const material of [object.material].flat()) {
        if (material instanceof MeshStandardMaterial) materials.add(material);
      }
    }
  });
  for (const m of materials) {
    const floor = m.name === "slate";
    const original = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-traced";
    m.onBeforeCompile = (shader, renderer) => {
      original.call(m, shader, renderer);
      if (floor) Object.assign(shader.uniforms, mirror.uniforms);
      shader.uniforms.mistTime = mirror.uniforms.seconds;
      shader.vertexShader =
        "uniform float mistTime;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
          #include <project_vertex>
          vec3 submerged = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz + cameraPosition;
          float depth = clamp(-submerged.y,0.,.5);
          if(depth>0.) {
            submerged.y += .29*depth;
            submerged.xz += depth*.042*sin(35.*submerged.zx + mistTime*3.);
            gl_Position = projectionMatrix*viewMatrix*vec4(submerged,1.);
          }
        `,
        );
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
            float alleyDry = smoothstep(11.5,13.,p.x)*smoothstep(.28,.94,min(abs(p.z-32.),abs(p.z-29.)));
            rough = min(.9,rough+.23*alleyDry);
            float gutter = (1.-smoothstep(.0,.033,abs(p.z-31.43)))*smoothstep(16.,18.,p.x);
            n.z += gutter*.046*sin(52.*p.x+mistTime*5.);
            float wet = (1.-smoothstep(.08,.62,rough))*smoothstep(.65,.96,n.y);
            float pool = 1.-smoothstep(.08,.26,rough);
            n = normalize(n + vec3(rings(p.xz*.95)*pool*.034,0.).xzy);
            vec4 projected=reflectedView*vec4(p,1.);
            vec2 uv=projected.xy/max(projected.w,.001);
            uv += vec2(n.x,n.z)*vec2(.115,.24);
            float blur=log2(1.05+rough*rough*mirrorHeight*.124);
            vec3 reflected=textureLod(reflection,clamp(uv,vec2(.003),vec2(.997)),blur).rgb;
            environment=mix(diffuseGI,reflected*1.24,wet);
            diffuseGI *= 1.-.17*pool;
          `
              : ""
          }
          diffuseGI += vec3(.012,.016,.019);
          float shade = smoothstep(-.85,.6,n.y);
          environment *= mix(.42,1.02,shade);
          float under = (1.-smoothstep(1.1,1.7,abs(p.z)))*(1.-smoothstep(3.,4.35,abs(p.x)))*(1.-smoothstep(3.1,3.8,p.y));
          diffuseGI += under*vec3(.023,.041,.033)*(.8+.2*sin(p.x*8.+sin(p.z*6.+mistTime)+mistTime));
          ${
            ["stucco", "cement", "brick", "stone", "ashlar"].includes(m.name)
              ? `
            vec2 coord = vec2(abs(n.x)>.68?p.z:p.x,p.y);
            float dampPatch = texture2D(map,coord*.097+.24).r;
            float stain = texture2D(map,coord*vec2(.67,.056)).r;
            float growth = 1.-smoothstep(.04,.81,p.y-${m.name === "stucco" || m.name === "brick" ? "1." : "0."}+.59*(stain-.43)+.73*(dampPatch-.38));
            material.diffuseColor *= mix(vec3(1.),vec3(.21,.32,.125),growth*.91);
            float veil = smoothstep(.46,.78,stain)*smoothstep(.27,.64,dampPatch);
            material.diffuseColor *= 1.-.17*veil;
            float runnel = sin(coord.x*211.+sin(coord.y*14.+mistTime)*.5);
            rough *= 1.-.22*veil*smoothstep(.91,1.,runnel);
          `
              : ""
          }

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
        .replace("#include <fog_fragment>", "")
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

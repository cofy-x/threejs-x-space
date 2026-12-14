import {
  Data3DTexture,
  ImageLoader,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RGBAFormat,
  TextureLoader,
  Vector4,
  type Texture,
} from "three";
import type { World } from "../world";
import { localReflections, stations } from "./reflections";

const probesUrl = new URL("../assets/irradiance.webp", import.meta.url).href;
const groundUrl = new URL("../assets/ground.webp", import.meta.url).href;
const sliceWidth = 56 * 3;
const sliceHeight = 40 * 2;
const tiles = 16;
export type Lighting = Awaited<ReturnType<typeof loadLighting>>;

/** Unpack the six cosine lobes into a single hardware-filtered 3D texture.
 * Each 168 × 80 slice holds +XYZ along its first row and -XYZ on its second. */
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
    // Invert the nonuniform lattice in scripts/irradiance.cpp.
    vec3 origin = vec3(-5.375,.08,-35.);
    vec3 core = clamp(p,origin,vec3(6.375,9.83,13.));
    vec3 probe = (core-origin)*4.+vec3(4.,0.,36.)+(p-core)*vec3(.4,0.,.8);
    vec3 uv = (clamp(probe,vec3(0.),vec3(55.,39.,255.))+.5) / vec3(168.,80.,256.);
    vec3 row = .5*step(vec3(0.00001),-n);
    vec3 x = texture(radiance,uv+vec3(0.,row.x,0.)).rgb;
    vec3 y = texture(radiance,uv+vec3(1./3.,row.y,0.)).rgb;
    vec3 z = texture(radiance,uv+vec3(2./3.,row.z,0.)).rgb;
    vec3 w = n*n;
    return 2.*(x*x*w.x + y*y*w.y + z*z*w.z);
  }

  // The separate surface grid has its first row at z = -45.
  vec3 groundLight(vec3 p, vec3 n, vec3 coarse) {
    vec2 uv = (p.xz+vec2(3.5,45.))/vec2(8.,64.);
    vec2 edge = min(uv,1.-uv)*vec2(8.,64.);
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
      float spot = bulbs[i].y < 1. ? pow(max(0.,-l.z),22.) : 1.;
      sum += F * (nl*V*D*fade*fade*bulbs[i].w*spot/(d2+.32));
    }
    return vec3(1.,.52,.21)*sum;
  }
`;

/** Keep Three's atlas, normal, roughness and emissive paths. Supply the PBR
 * diffuse term from the local bake and evaluate glossy lobes for the moving eye. */
export function lightMaterials(world: World, lighting: Lighting, panoramas?: Texture) {
  const bulbs = world.lights
    .filter((l) => l.direction)
    .map((l) => new Vector4(l.position.x, l.position.y, l.position.z, l.intensity));
  const materials = new Set<MeshStandardMaterial>();
  world.scene.traverse((object) => {
    if (object instanceof Mesh && object.material instanceof MeshStandardMaterial) {
      materials.add(object.material);
    }
  });
  for (const material of materials) {
    const glossy = panoramas && material.roughness <= 0.54;
    material.customProgramCacheKey = () => (glossy ? "gloss" : "matte");
    material.onBeforeCompile = (shader) => {
      if (glossy) {
        shader.uniforms.panoramas = { value: panoramas };
        shader.uniforms.stations = { value: stations };
      }
      shader.uniforms.radiance = { value: lighting.volume };
      shader.uniforms.ground = { value: lighting.ground };
      shader.uniforms.bulbs = { value: bulbs };
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `
          #include <common>
          #define BULB_COUNT ${bulbs.length}
          ${probes}
          ${atmosphere}
          ${highlights}
          ${glossy ? localReflections : ""}
        `
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `
          #include <normal_fragment_maps>
          #ifdef USE_BUMPMAP
            // At a grazing angle a subpixel face can have a singular screen
            // derivative. Its geometric normal is still valid.
            if (any(isnan(normal)) || any(isinf(normal))) normal = nonPerturbedNormal;
          #endif
        `
        )
        .replace(
          "#include <lights_fragment_begin>",
          /* glsl */ `
          vec3 offset = -vViewPosition * mat3(viewMatrix);
          vec3 p = cameraPosition + offset;
          vec3 eye = -normalize(offset);
          vec3 n = normal * mat3(viewMatrix);
          vec3 q = p + n*.14;
          vec3 diffuseGI = incident(q,n);
          if (abs(p.y) < .009 && n.y > .66) diffuseGI = groundLight(p,n,diffuseGI);
          diffuseGI += vec3(.009,.013,.026);
          float nv = clamp(dot(n,eye), 0., 1.);
          vec3 fresnel = mix(material.specularColor, vec3(1.-material.roughness*.85), pow(1.-nv,5.));
          vec3 r = reflect(-eye,n);
          // A broad, rough lobe approaches the local diffuse response. The
          // tighter lobes use the higher-resolution street panoramas.
          vec3 environment = diffuseGI;
          ${
            glossy
              ? `
            vec3 reflectedStreet = streetReflection(p,r,material.roughness);
            environment = mix(reflectedStreet,environment,smoothstep(.27,.64,material.roughness));
          `
              : ""
          }
          reflectedLight.indirectDiffuse = diffuseGI * material.diffuseColor;
          reflectedLight.indirectSpecular = environment * fresnel * (1.-.64*material.roughness);
          if (material.roughness < .61) {
            reflectedLight.directSpecular = glints(p,eye,n,material.roughness,material.specularColor)
              * (1.-smoothstep(.44,.61,material.roughness));
          }
        `
        )
        .replace("#include <lights_fragment_maps>", "")
        .replace("#include <lights_fragment_end>", "")
        .replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          outgoingLight = haze(outgoingLight, offset);
          #include <opaque_fragment>
        `
        );
    };
  }
}

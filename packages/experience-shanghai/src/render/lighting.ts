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

export const probes = /* glsl */ `
  uniform highp sampler3D radiance;
  uniform sampler2D ground;
  vec3 incident(vec3 p, vec3 n) {
    vec3 probe = (p-vec3(-13.,.06,-100.))/vec3(.27,.44,.43);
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

`;

import { shadowSampling } from "./sun";
import { pools, pavingShader } from "../ground";

export function lightMaterials(world: World, lighting: Lighting, mirror: Mirror, touch: boolean) {
  const materials = new Set<MeshStandardMaterial>();
  world.scene.traverse((object) => {
    if (object instanceof Mesh) {
      for (const material of [object.material].flat()) {
        if (material instanceof MeshStandardMaterial) materials.add(material);
      }
    }
  });
  for (const m of materials) {
    const floor = m.name === "paving";
    const original = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + (floor ? "-paving" : "-ambient-cube");
    m.onBeforeCompile = (shader, renderer) => {
      original.call(m, shader, renderer);
      shader.uniforms.radiance = { value: lighting.volume };
      shader.uniforms.ground = { value: lighting.ground };
      if (floor)
        Object.assign(shader.uniforms, mirror.uniforms, {
          pools: { value: pools.map((p) => new Vector4(...p)) },
          laneTime: mirror.uniforms.seconds,
        });
      if (!touch)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <shadowmap_pars_fragment>",
          shadowSampling,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <normal_pars_fragment>",
          `#include <normal_pars_fragment>
          ${probes}
          ${floor ? pavingShader : ""}
        `,
        )
        .replace(
          "#include <lights_fragment_begin>",
          `
          vec3 laneOffset=(vec4(-vViewPosition,0.) * viewMatrix).xyz;
          vec3 lanePoint=cameraPosition+laneOffset;
          vec3 laneNormal=inverseTransformDirection(normal,viewMatrix);
          vec3 laneEye=normalize(-laneOffset);
          vec3 laneGI=incident(lanePoint+laneNormal*.17,laneNormal);
          ${
            floor
              ? `
            vec3 waterSpec=concrete(lanePoint,laneNormal,laneEye,material.diffuseColor,material.roughness);
            normal=normalize(mix(normal,mat3(viewMatrix)*vec3(0.,1.,0.),1.-smoothstep(.1,.63,material.roughness)));
            laneGI=texture2D(ground,(lanePoint.xz+vec2(12.,100.))/vec2(24.,110.)).rgb;
            laneGI*=2.*laneGI;
          `
              : ""
          }
          #include <lights_fragment_begin>
        `,
        )
        .replace(
          "#include <lights_fragment_end>",
          `
          #include <lights_fragment_end>
          vec3 scattered=laneGI*vec3(1.,.975,.93)+vec3(.023,.022,.023);
          // Low-frequency fill from the two sunlit panels, absent from the bake.
          vec3 toCotton = vec3(clamp(lanePoint.x,-2.4,.7),1.45,-54.)-lanePoint;
          float cd2=dot(toCotton,toCotton);
          float bounce=max(0.,dot(laneNormal,toCotton))*smoothstep(.18,.82,cd2)/(1.+cd2*1.9);
          scattered+=vec3(.37,.28,.19)*bounce*(1.-smoothstep(2.,12.,cd2));
          reflectedLight.indirectDiffuse += material.diffuseColor*scattered;
          float laneR=material.roughness;
          vec3 laneF=mix(material.specularColor,vec3(1.-laneR*.91),pow(1.-clamp(dot(laneNormal,laneEye),0.,1.),5.));
          vec3 env=scattered;
          if(laneR<.57){
            vec3 d=reflect(-laneEye,laneNormal);
            env=mix(scattered,incident(lanePoint+laneNormal*.17,d),.86);
            env+=smoothstep(.11,.35,d.y)*vec3(.26,.44,.72)*smoothstep(1.,3.,lanePoint.y);
          }
          reflectedLight.indirectSpecular += env*laneF*(1.-.68*laneR);
          ${floor ? "reflectedLight.indirectSpecular += waterSpec;" : ""}
        `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          float laneFog=max(0.,length(laneOffset)-1.5);
          float laneSun=pow(max(0.,dot(-laneEye,normalize(vec3(.112,.36,-1.)))),14.);
          vec3 air=mix(vec3(.47,.581,.69), vec3(.83,.672,.467),laneSun);
          outgoingLight=mix(outgoingLight,air,1.-exp(-laneFog*(.0022+.0019*laneSun+.000184*laneFog)));
          #include <opaque_fragment>
        `,
        );
    };
  }
}

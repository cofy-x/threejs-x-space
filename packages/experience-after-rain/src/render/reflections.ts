import { DataArrayTexture, ImageLoader, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector3 } from "three";
import { lane } from "../world";

const glossUrl = new URL("../assets/gloss.webp", import.meta.url).href;

export const stations = Array.from({ length: 10 }, (_, i) => {
  const z = -36 + i * 6;
  return new Vector3(lane(z), 2.3, z);
});

export async function loadReflections() {
  const image = await new ImageLoader().loadAsync(glossUrl);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to read the street reflections.");
  canvas.width = image.width;
  canvas.height = image.height;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, image.width, image.height).data;
  const maps = new DataArrayTexture(
    new Uint8Array(data.buffer),
    image.width,
    image.height / stations.length,
    stations.length
  );
  maps.wrapS = RepeatWrapping;
  maps.generateMipmaps = true;
  maps.minFilter = LinearMipmapLinearFilter;
  maps.magFilter = LinearFilter;
  maps.needsUpdate = true;
  return maps;
}

// Approximate parallax inside the building line before blending adjacent
// captures. The wall correction fades out for rays going over the roofs.
export const localReflections = /* glsl */ `
  uniform highp sampler2DArray panoramas;
  uniform vec3 stations[10];

  vec3 sampleStation(int k, vec3 p, vec3 dir, float level) {
    vec3 origin = p-stations[k];
    float wall = (sign(dir.x)*4.2-origin.x)/(abs(dir.x)<.0001 ? .0001 : dir.x);
    float ground = dir.y<0. ? -p.y/dir.y : 100.;
    float ray = clamp(min(wall,ground),1.,14.);
    vec3 corrected = normalize(origin+dir*ray);
    vec3 r = normalize(mix(corrected,dir,smoothstep(5.,8.,p.y+dir.y*ray)));
    vec2 st = vec2(.5+atan(r.x,-r.z)*.159154943, .5+asin(clamp(r.y,-1.,1.))*.318309886);
    vec3 c = textureLod(panoramas,vec3(st,float(k)),level).rgb;
    return c*c/max(vec3(.055),1.-c*c);
  }

  vec3 streetReflection(vec3 p,vec3 dir,float roughness) {
    float k = clamp((p.z+36.)/6.,0.,8.999);
    float level = log2(1.+roughness*roughness*39.);
    vec3 a = sampleStation(int(k),p,dir,level);
    vec3 b = sampleStation(int(k)+1,p,dir,level);
    return mix(a,b,smoothstep(.12,.88,fract(k)));
  }
`;

import * as T from "three";
import { scatter } from "./scatter";
import { level, type Source } from "./layout";
import type { Walker } from "./walk";

interface Bulb {
  pos: T.Vector3;
  tint: T.Color;
  power: number;
  d: number;
}
// Skip the microfacet evaluation when the light is outside its radius,
// behind the surface or outside a headlight cone.
const direct = T.ShaderChunk.lights_fragment_begin.replaceAll(
  "RE_Direct(",
  "if (directLight.visible && dot(geometryNormal,directLight.direction)>0.) RE_Direct(",
);
// The street's point lights use inverse square attenuation. For the common
// single-layer materials accumulate irradiance once, with a GGX lobe and
// Schlick masking. Keep the physical shader for wet clear coats and glass.
const localLight = /* glsl */ `
  vec3 geometryPosition = -vViewPosition;
  vec3 geometryNormal = normal;
  vec3 geometryViewDir = normalize(vViewPosition);
  vec3 geometryClearcoatNormal = vec3(0.);
  vec3 incident = directionalLights[0].color * max(0.,dot(normal,directionalLights[0].direction));
  vec3 specularFlux = vec3(0.);
  float alpha = max(.04, material.roughness*material.roughness);
  float aa = alpha*alpha;
  float nv = abs(dot(normal,geometryViewDir));
  float mask = .25 / max(.025,nv+(1.-nv)*alpha*.5);
  vec3 fresnel = mix(material.specularColor,vec3(.65),pow(1.-min(1.,nv),5.));
  for (int j=0; j<NUM_POINT_LIGHTS; j++){
    vec3 delta = pointLights[j].position - geometryPosition;
    float d2 = dot(delta,delta);
    float r = pointLights[j].distance;
    float nl = dot(normal,delta);
    if(d2<r*r && nl>0.){
      vec3 dir=delta*inversesqrt(max(.0001,d2));
      float incidence = saturate(dot(normal,dir));
      float fade = 1.-pow2(d2/(r*r));
      vec3 energy = pointLights[j].color*(fade*fade/max(d2,.024));
      incident += energy*incidence;
      vec3 halfRay=normalize(dir+geometryViewDir);
      float distribution=1.+(aa-1.)*pow2(saturate(dot(normal,halfRay)));
      specularFlux += energy * (aa*incidence/(pow2(distribution)*(incidence+.5*alpha)));
    }
  }
  reflectedLight.directDiffuse = incident * RECIPROCAL_PI * material.diffuseColor;
  reflectedLight.directSpecular = specularFlux * (RECIPROCAL_PI*mask) * fresnel;
  for(int j=0; j<NUM_SPOT_LIGHTS; j++) {
    IncidentLight beam;
    getSpotLightInfo(spotLights[j],geometryPosition,beam);
    if(beam.visible && dot(normal,beam.direction)>0.)
      RE_Direct(beam,geometryPosition,normal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  vec3 irradiance=getHemisphereLightIrradiance(hemisphereLights[0],normal);
  vec3 iblIrradiance=vec3(0.);
  vec3 radiance=vec3(0.);
  vec3 clearcoatRadiance=vec3(0.);
`;

const nx = 40,
  ny = 17,
  nz = 236;
const index = (x: number, h: number, s: number) => 4 * (x + nx * (h + ny * s));
export const sampleGI = /* glsl */ `
uniform highp sampler3D lightGrid;
vec3 irradianceAt(vec3 p) {
  float floorY=.065*max(p.z,-350.);
  vec3 cell=vec3(p.x+20.,p.y-floorY,(-p.z+36.)*.5);
  return texture(lightGrid,(cell+.5)/vec3(40.,17.,236.)).rgb*(1.-smoothstep(12.,22.,cell.y));
}
`;

// A low-resolution radiosity volume follows the slope. Nodes on plaster,
// wet pavement and overhangs receive direct irradiance first. Two sweeps
// diffuse their reflected radiance back into the adjacent air cells.
function bake(sources: Bulb[]) {
  const data = new Float32Array(nx * ny * nz * 4);
  for (const { pos, tint, power } of sources) {
    const x0 = pos.x + 20,
      y0 = pos.y - level(-pos.z),
      s0 = (36 - pos.z) / 2;
    for (let s = Math.max(0, Math.floor(s0 - 8)); s <= Math.min(nz - 1, s0 + 8); s++)
      for (let h = Math.max(0, Math.floor(y0 - 12)); h <= Math.min(ny - 1, y0 + 12); h++)
        for (let x = Math.max(0, Math.floor(x0 - 14)); x <= Math.min(nx - 1, x0 + 14); x++) {
          const d2 = (x - x0) ** 2 + (h - y0) ** 2 + 4 * (s - s0) ** 2;
          const d = index(x, h, s);
          const block = x < 12 && x0 > 13 && s > 15 && s < 50 ? 0.18 : 1;
          const energy = (power * block * Math.max(0, 1 - d2 / 260) ** 2) / (d2 + 3.8);
          data[d] = (data[d] ?? 0) + tint.r * energy;
          data[d + 1] = (data[d + 1] ?? 0) + tint.g * energy;
          data[d + 2] = (data[d + 2] ?? 0) + tint.b * energy;
        }
  }
  const face = nx * ny * 4;
  let incoming = data.slice();
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(data.length);
    for (let s = 1; s < nz - 1; s++)
      for (let h = 0; h < ny - 1; h++)
        for (let x = 1; x < nx - 1; x++) {
          const reflectance = h === 0 ? 0.19 : Math.abs(x - 20) >= 6 ? 0.45 : 0.06;
          const i = index(x, h, s);
          for (let c = i; c < i + 3; c++) {
            const k = ((incoming[c] ?? 0) * reflectance) / 6;
            for (const j of [c - 4, c + 4, c + 4 * nx, h > 0 ? c - 4 * nx : c, c - face, c + face])
              next[j] = (next[j] ?? 0) + k;
          }
        }
    for (let i = 0; i < data.length; i++) data[i] = (data[i] ?? 0) + (next[i] ?? 0) * 1.75;
    incoming = next;
  }
  const packed = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) packed[i] = T.DataUtils.toHalfFloat(data[i] ?? 0);
  const volume = new T.Data3DTexture(packed, nx, ny, nz);
  volume.type = T.HalfFloatType;
  volume.minFilter = volume.magFilter = T.LinearFilter;
  volume.needsUpdate = true;
  return volume;
}

export function lighting(scene: T.Scene) {
  const sources: Bulb[] = [];
  const source: Source = (x, y, z, color, power) =>
    sources.push({ pos: new T.Vector3(x, y, z), tint: new T.Color(color), power, d: 0 });
  const lights = Array.from({ length: 5 }, () => new T.PointLight(0xffcc96, 1, 16, 2));
  const head = new T.SpotLight(0xffe2ae, 155, 26, 0.56, 0.63, 1.75);
  const tail = new T.PointLight(0xff210e, 5, 5);
  const moon = new T.DirectionalLight(0x88a2d3, 0.3);
  moon.position.set(5, 20, -7);
  scene.add(new T.HemisphereLight(0x819bbc, 0x263742, 0.38), moon, ...lights, head, head.target, tail);
  const grid = { value: null as T.Data3DTexture | null };
  const beams = () => scene.children.filter((item): item is T.SpotLight => item instanceof T.SpotLight);
  let haze: ReturnType<typeof scatter>;
  function prepare() {
    haze = scatter(scene, sources, beams());
    grid.value = bake(sources);
    const all = new Set<T.MeshStandardMaterial>();
    scene.traverse((mesh) => {
      if (mesh instanceof T.Mesh)
        for (const m of [mesh.material].flat()) if (m instanceof T.MeshStandardMaterial) all.add(m);
    });
    for (const mat of all) {
      const old = mat.onBeforeCompile,
        key = mat.customProgramCacheKey();
      mat.customProgramCacheKey = () => key + "-night";
      mat.onBeforeCompile = (shader, renderer) => {
        old.call(mat, shader, renderer);
        shader.uniforms.lightGrid = grid;
        // Bound reflected highlights before a non-finite pixel can enter
        // the mirror mip chain or bloom filters.
        shader.fragmentShader =
          sampleGI +
          shader.fragmentShader
            .replace(
              "#include <lights_fragment_begin>",
              mat instanceof T.MeshPhysicalMaterial ? direct : localLight,
            )
            .replace(
              "#include <opaque_fragment>",
              `
          outgoingLight=any(isnan(outgoingLight)) ? vec3(.014,.025,.031) : clamp(outgoingLight,0.,128.);
          #include <opaque_fragment>
        `,
            )
            .replace(
              "#include <lights_fragment_end>",
              `
          #include <lights_fragment_end>
          vec3 hkOffset=(vec4(-vViewPosition,0.)*viewMatrix).xyz;
          vec3 hkPoint=cameraPosition+hkOffset;
          vec3 hkNorm=inverseTransformDirection(normal,viewMatrix);
          vec3 hkBounce=irradianceAt(hkPoint+hkNorm*.64);
          // Prefer the saturated light reflected from painted signs over
          // the neutral component already supplied by the sky and shops.
          float hkNeutral=min(hkBounce.r,min(hkBounce.g,hkBounce.b));
          reflectedLight.indirectDiffuse += material.diffuseColor*(.045*hkBounce-.024*hkNeutral);
          if(material.roughness<.62){
            vec3 hkRay=reflect(normalize(hkOffset),hkNorm);
            float hkEdge=clamp(1.-abs(dot(normalize(hkOffset),hkNorm)),0.,1.);
            vec3 hkF=mix(material.specularColor,vec3(.48),pow(hkEdge,4.));
            vec3 hkRefl=irradianceAt(hkPoint+hkRay*4.)+.55*irradianceAt(hkPoint+hkRay*7.);
            reflectedLight.indirectSpecular += hkRefl*hkF*.085*(1.-material.roughness);
          }
        `,
            );
      };
    }
  }
  function follow(w: Walker, eye: T.Vector3) {
    for (const lamp of sources) lamp.d = lamp.pos.distanceToSquared(eye) / Math.sqrt(lamp.power + 1);
    sources.sort((a, b) => a.d - b.d);
    const cutoff = sources[lights.length]?.d ?? 110;
    lights.forEach((l, i) => {
      const lamp = sources[i];
      if (!lamp) return;
      l.position.copy(lamp.pos);
      l.color.copy(lamp.tint);
      l.intensity = lamp.power * 0.26 * Math.min(1, 3 * (1 - lamp.d / cutoff));
    });
    const fwd = Math.cos(w.cabYaw),
      left = Math.sin(w.cabYaw),
      h = level(w.cabS);
    head.position.set(w.cabX - left * 2.38, h + 0.68, -w.cabS - fwd * 2.38);
    head.target.position.set(w.cabX - left * 12, h - 0.48 + 12 * w.cabPitch, -w.cabS - fwd * 12);
    tail.position.set(w.cabX + left * 2.6, h + 0.65, -w.cabS + fwd * 2.6);
    head.intensity = w.approach >= 0 ? 146 : 0;
    tail.intensity = w.approach < 0 ? 0 : w.brake ? 7 : 1.8;
    haze(w, eye);
  }
  return { grid, source, prepare, follow, dispose: () => grid.value?.dispose() };
}

import * as T from "three";
import surfaceUrl from "../assets/surfaces.webp?url";
import reliefUrl from "../assets/relief.webp?url";
import type { Materials, Surface } from "./types";

export const materialUrls = [surfaceUrl, reliefUrl];

// The index is also the tile in the two atlases. Leather uses the fine
// woven relief with a stronger base tint. Glass and water reflect the sky.
const surfaces: Record<Surface, [string, number, number, number]> = {
  brass: ["#e3ac57", 0.82, 0.36, 0],
  copper: ["#50a49b", 0.58, 0.55, 1],
  iron: ["#39505a", 0.66, 0.48, 2],
  stone: ["#dbb993", 0.01, 0.62, 3],
  slate: ["#879294", 0.03, 0.53, 4],
  plaster: ["#ffe5ba", 0, 0.81, 5],
  tile: ["#c85531", 0.06, 0.64, 6],
  wood: ["#995736", 0, 0.59, 7],
  bark: ["#664732", 0, 0.79, 8],
  grass: ["#91a351", 0, 0.78, 9],
  rock: ["#787178", 0.015, 0.79, 10],
  leaf: ["#72984c", 0, 0.62, 11],
  fabric: ["#ffe2b0", 0, 0.8, 12],
  rope: ["#b98953", 0, 0.81, 13],
  paper: ["#fff3cf", 0, 0.77, 14],
  paint: ["#d64123", 0.22, 0.36, 15],
  leather: ["#874326", 0, 0.53, 12],
  glass: ["#afd6d6", 0.27, 0.12, -1],
  water: ["#639f9f", 0.33, 0.09, -1],
};

function crop(source: T.Texture, index: number, anisotropy: number, relief: boolean) {
  const image = source.image as HTMLImageElement;
  const tile = document.createElement("canvas");
  const size = image.width / 4;
  tile.width = tile.height = size;
  const ctx = tile.getContext("2d");
  if (!ctx || !size) throw new Error("Could not unpack the surface atlas.");
  ctx.drawImage(image, (index % 4) * size, Math.floor(index / 4) * size, size, size, 0, 0, size, size);
  const texture = new T.CanvasTexture(tile);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = anisotropy;
  texture.colorSpace = relief ? T.NoColorSpace : T.SRGBColorSpace;
  texture.userData.packedRelief = relief;
  return texture;
}

export function createMaterials(atlas: T.Texture, relief: T.Texture, anisotropy = 4): Materials {
  // Separate small repeatable textures allow ordinary UVs, hardware
  // anisotropy and a full mip chain without seams from adjacent swatches.
  const tiles = new Map<number, [T.Texture, T.Texture]>();
  const library = new Map<string, T.MeshStandardMaterial>();
  return {
    get(kind, tint) {
      const [color, metalness, roughness, index] = surfaces[kind];
      const key = kind + (tint ?? "");
      const cached = library.get(key);
      if (cached) return cached;
      const m = new T.MeshStandardMaterial({ color: tint ?? color, metalness, roughness });
      m.name = key;
      m.userData.surface = kind;
      if (index !== -1) {
        let maps = tiles.get(index);
        if (!maps) {
          maps = [crop(atlas, index, anisotropy, false), crop(relief, index, anisotropy, true)];
          tiles.set(index, maps);
        }
        [m.map, m.normalMap] = maps;
        m.normalScale.setScalar(0.82);
      }
      if (kind === "glass") {
        m.transparent = true;
        m.opacity = 0.35;
        m.depthWrite = false;
        m.envMapIntensity = 1.45;
      }
      library.set(key, m);
      return m;
    },
    glow(color, intensity) {
      return new T.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: intensity, roughness: 0.38,
      });
    },
  };
}

export function illuminate(
  root: T.Object3D, time: T.IUniform<number>, dusk: T.IUniform<number>,
  bounce: T.Data3DTexture, access: T.Data3DTexture,
) {
  const prepared = new Set<T.Material>();
  function apply(m: T.Material) {
    if (prepared.has(m) || !(m instanceof T.MeshStandardMaterial)) return;
    prepared.add(m);
    const packed = Boolean(m.normalMap?.userData.packedRelief);
    const foliage = m.userData.surface === "leaf" || m.userData.surface === "grass";
    const key = m.customProgramCacheKey();
    const compile = m.onBeforeCompile;
    m.customProgramCacheKey = () => key + (packed ? "/atlas" : "") + (foliage ? "/leaves" : "") + "/weather";
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.postTime = time;
      shader.uniforms.postDusk = dusk;
      shader.uniforms.postBounce = {value: bounce};
      shader.uniforms.postAccess = {value: access};
      shader.vertexShader = "varying vec3 vPostWorld;\n" + shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vPostWorld = cameraPosition + (mvPosition.xyz * mat3(viewMatrix));`,
      );
      if (packed) {
        shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
          vec3 details = texture2D(normalMap, vNormalMapUv).rgb;
          float roughnessFactor = clamp(mix(roughness, details.b, .78), .055, 1.);
        `).replace("#include <normal_fragment_maps>", `
          vec2 slope = (details.rg * 2. - 1.) * normalScale;
          normal = normalize(tbn * vec3(slope, sqrt(max(.001, 1. - dot(slope,slope)))));
        `);
      }
      shader.fragmentShader = `
        varying vec3 vPostWorld;
        uniform float postTime;
        uniform float postDusk;
        uniform highp sampler3D postBounce;
        uniform highp sampler3D postAccess;
      ` + shader.fragmentShader.replace("#include <aomap_fragment>", `
        #include <aomap_fragment>
        // Sample just outside the surface. The sky visibility, near-field
        // occlusion, diffuse return and lamp transfer all share this volume.
        vec3 worldNormal = normal * mat3(viewMatrix);
        vec3 probeAt = (vPostWorld.xzy + worldNormal.xzy*.21 + vec3(6.,14.,3.)) / vec3(32.,20.,16.);
        if (all(greaterThan(probeAt,vec3(0.))) && all(lessThan(probeAt,vec3(1.)))) {
          vec3 access = texture(postAccess,probeAt).rgb;
          vec3 lightReturn = texture(postBounce,probeAt).rgb;
          lightReturn *= lightReturn * (1. / 1.5);
          float visible = mix(.46,1.,access.r) * mix(.61,1.,access.g);
          reflectedLight.indirectDiffuse *= visible;
          reflectedLight.indirectSpecular *= sqrt(visible);
          float night = smoothstep(.62, 1., postDusk);
          vec3 reflectedSun = lightReturn * mix(vec3(1.07),vec3(.11,.185,.369),night);
          reflectedSun *= 1. - .33*worldNormal.y;
          float lamps = access.b * access.b / .56 * (.17 + 1.26 * smoothstep(.22,.79,postDusk));
          reflectedLight.indirectDiffuse += material.diffuseColor *
            (reflectedSun + vec3(1., .418, .091) * lamps);
        }
        // Long broken shadows from the same eastbound cloud deck.
        vec2 wind = vPostWorld.xz + vPostWorld.y * vec2(1.43,-.37) - postTime * vec2(.28, .07);
        float shade = smoothstep(.35, 1.8, sin(wind.x * .58 + wind.y * .19)
          + sin(wind.y * .78 + sin(wind.x * .41)) * .69 + cos(dot(wind, vec2(.96, .72))) * .33);
        float light = 1. - shade * .32 * (1. - postDusk);
        reflectedLight.directDiffuse *= light;
        reflectedLight.directSpecular *= light;
        ${foliage ? `
        vec3 sunView = mat3(viewMatrix) * normalize(vec3(1., .59, -.3));
        float back = max(0., -dot(normal, sunView));
        float scatter = pow(max(dot(sunView, -normalize(vViewPosition)), 0.), 3.);
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.65,1.21,.41)
          * (.09 + back * (.33 + scatter * .8)) * light * (1. - .9*postDusk);
        ` : ""}
      `);
    };
  }
  root.traverse((node) => {
    if (node instanceof T.Mesh) {
      if (Array.isArray(node.material)) node.material.forEach(apply);
      else apply(node.material as T.Material);
    }
  });
}

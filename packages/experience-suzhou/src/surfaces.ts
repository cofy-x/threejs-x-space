import * as T from "three";

export async function loadSurfaces() {
  const loader = new T.TextureLoader();
  async function layer(name: string, size: number, strength: number) {
    const [map, relief] = (await Promise.all(
      [name, name + "-detail"].map((file) =>
        loader.loadAsync(new URL(`./assets/${file}.webp`, import.meta.url).href),
      ),
    )) as [T.Texture, T.Texture];
    for (const t of [map, relief]) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
    }
    map.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshStandardMaterial({
      map,
      normalMap: relief,
      normalScale: new T.Vector2(strength, strength),
      roughnessMap: relief,
      metalness: name === "iron" ? 0.55 : 0.02,
    });
    m.name = name;
    m.customProgramCacheKey = () => name;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.metres = { value: size };
      shader.vertexShader =
        "uniform float metres;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        vec4 wp = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vec3 axis = abs(normalize(transformedNormal * mat3(viewMatrix)));
        vec2 st = axis.y > .68 ? vec2(wp.x,-wp.z) : vec2(axis.x > .68 ? wp.z : wp.x, wp.y);
        vMapUv = vNormalMapUv = vRoughnessMapUv = st / metres;
        #include <project_vertex>
      `,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
        vec2 tilt = (texture2D(normalMap,vNormalMapUv).rb * 2. - 1.) * normalScale;
        normal = normalize(tbn * vec3(tilt,1.));
      `,
      );
    };
    return m;
  }
  const [slate, ashlar, brick, stucco, iron, cement, wood, tile, bark, stone] = await Promise.all([
    layer("slate", 3.7, 0.62),
    layer("ashlar", 4.65, 1.24),
    layer("brick", 2.65, 1.05),
    layer("stucco", 3.83, 0.54),
    layer("iron", 0.91, 0.71),
    layer("cement", 3.65, 0.73),
    layer("wood", 1.75, 0.57),
    layer("tile", 1.4, 0.43),
    layer("bark", 1.9, 1.05),
    layer("stone", 2.85, 0.84),
  ]);
  const darkWood = tinted(wood);
  darkWood.vertexColors = false;
  darkWood.color.set(0xb9b2a8);
  return { slate, ashlar, brick, stucco, iron, cement, wood, darkWood, tile, bark, stone };
}
export type Surfaces = Awaited<ReturnType<typeof loadSurfaces>>;

export function tinted(source: T.MeshStandardMaterial) {
  const m = source.clone();
  m.onBeforeCompile = source.onBeforeCompile;
  m.customProgramCacheKey = source.customProgramCacheKey;
  m.vertexColors = true;
  return m;
}

import * as T from "three";
import type { Finish, Workshop } from "../../contract";
import { opticalFinish } from "../tourbillon/optical";
import finishes from "./finishes.json";
import layout from "./layout.json";

type FinishName = keyof typeof finishes;

// At a glancing angle a longer wavelength drops out of the reflected band.
// The plated vanes also have anisotropic GGX and a broad thin-film response.
const quill = /* glsl */`
  float facing = saturate(dot(normal, normalize(vViewPosition)));
  float tilt = smoothstep(.12,.94,1.0-facing);
  vec3 washed = vec3(.5*diffuseColor.b,.4*diffuseColor.r,1.07*diffuseColor.g+.24*diffuseColor.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, washed, .64*tilt);
  float rib = texture2D(roughnessMap,vRoughnessMapUv).b;
  diffuseColor.rgb *= (.28 + 1.34*rib);
`;

const metal = /* glsl */`
  #ifdef USE_COLOR_ALPHA
    roughnessFactor = clamp(roughnessFactor + .5*vColor.a - .5,.082,.45);
    diffuseColor.a = 1.;
  #endif
`;

function coat(material: T.MeshPhysicalMaterial, name: FinishName) {
  const spec = finishes[name];
  const map = "map" in spec ? spec.map : "";
  const code = name === "Metalwork" ? metal : map === "quill" ? quill :
    map === "wood" ? "diffuseColor.rgb *= .08 + 1.71 * texture2D(bumpMap,vBumpMapUv).b;" :
    map === "petal" ? "diffuseColor.rgb *= .29 + 1.32 * texture2D(bumpMap,vBumpMapUv).b;" : "";
  if (name === "Crystal" || name === "Corundum") {
    opticalFinish(material, name);
  } else if (code) {
    const shared = material.onBeforeCompile.bind(material);
    material.onBeforeCompile = (shader, renderer) => {
      shared(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_physical_fragment>", code + "\n#include <lights_physical_fragment>",
      );
    };
    material.customProgramCacheKey = () => "life-" + (map || "metal");
  } else return material;
  // An inspection highlight clones the same finish and retains its optics.
  const clone = material.clone.bind(material);
  material.clone = () => coat(clone(), name);
  return material;
}

export async function finishesFor(workshop: Workshop, model: T.Group) {
  const loader = new T.TextureLoader();
  const maps = new Map<string, T.Texture>();
  const jobs = await Promise.allSettled(["barbs", "quill", "petal", "satin", "wood"].map(async name => {
    const url = new URL(`../../assets/hummingbird/${name}.webp`, import.meta.url);
    const map = await loader.loadAsync(url.href);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.flipY = false;
    map.repeat.setScalar(20);
    map.offset.setScalar(-10);
    map.anisotropy = 4;
    maps.set(name, map);
  }));
  const failure = jobs.find(job => job.status === "rejected");
  if (failure) {
    for (const map of maps.values()) map.dispose();
    throw failure.reason;
  }

  const result = new Map<FinishName, T.MeshPhysicalMaterial>();
  const raw = new Set<T.Material>();
  model.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    raw.add(node.material);
    const name = node.material.name as FinishName;
    const spec = finishes[name];
    if (!spec) throw new Error(`Missing OPUS VI finish ${name}`);
    const window = name === "Crystal";
    const ruby = name === "Corundum";
    let mat = result.get(name);
    if (!mat) {
      mat = workshop.material(spec.base as Finish, {
        name, color: spec.color, metalness: spec.metalness, roughness: spec.roughness,
        clearcoat: "clearcoat" in spec ? spec.clearcoat : 0,
        clearcoatRoughness: spec.base === "walnut" ? .264 : .12,
        vertexColors: !!node.geometry.getAttribute("color"),
        ...(spec.base === "feather" ? {
          iridescence: .49, iridescenceIOR: 1.46, iridescenceThicknessRange: [235, 355],
        } : {}),
        ...(window ? { opacity: .03, depthWrite: false, specularIntensity: .78 } : {}),
        ...(ruby ? { opacity: .946, depthWrite: true } : {}),
        ...(name === "Amber" ? { transparent: false, depthWrite: true, emissive: "#612100" } : {}),
      });
      if ("map" in spec) {
        const plate = maps.get(spec.map);
        if (plate) {
          mat.roughnessMap = plate;
          if (spec.map === "quill") {
            mat.normalMap = maps.get("barbs") ?? null;
            // The exported UVs invert V. Tangents are reconstructed in Three.
            mat.normalScale.set(.638, -.638);
          } else {
            mat.bumpMap = plate;
            mat.bumpScale = spec.height;
          }
        }
      }
      result.set(name, coat(mat, name));
    }
    if (window) node.userData.noPick = true;
    const cutoff = workshop.quality === "high" ? 2100 : 6500;
    if (node.geometry.index.count < cutoff || name === "Ivory" || ruby) {
      node.userData.noShadow = true;
      node.receiveShadow = !ruby;
    }
    node.material = mat;
  });
  for (const item of raw) item.dispose();

  const inlays = [
    [finishes.Wine.color, finishes.Scarlet.color, finishes.Corundum.color],
    ["#d09850", "#f7e0ad", "#fc8738"],
    ["#4f2068", "#d65393", "#ff3660"],
  ] as const;
  let previous = -1;
  return (option: number) => {
    if (previous === option) return;
    const [inner, outer, jewel] = inlays[option] ?? inlays[0];
    result.get("Wine")?.color.set(inner);
    result.get("Scarlet")?.color.set(outer);
    result.get("Amber")?.color.set(option === 0 ? finishes.Amber.color : jewel);
    previous = option;
  };
}

/** Four tight pools of shade with a broad penumbra beneath the resonator. */
export function footing(cabinet: T.Object3D, reflection: boolean) {
  const group = new T.Group();
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      varying vec2 floorPoint;
      void main() {
        floorPoint = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 floorPoint;
      void main() {
        vec2 p = abs(floorPoint);
        vec2 g = max(vec2(0.),p - vec2(1.61,.684));
        vec2 foot = p-vec2(1.867,.848);
        float broad = exp(-dot(g,g)*2.57);
        float contact = exp(-dot(foot,foot)*24.);
        vec2 d = floorPoint/vec2(4.31,3.35);
        float edge = exp(-1.81 * dot(d,d));
        float shade = clamp(.76*broad+.28*contact,0.,.98);
        vec3 sheen = vec3(.004,.021,.026)*(1.27-.031*floorPoint.x);
        gl_FragColor = vec4(sheen*(1.-shade), .85*edge);
      }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(16,13), material);
  plane.rotation.x = -Math.PI/2;
  plane.position.y = layout.cabinet.bottom - .0001;
  plane.renderOrder = -3;
  group.add(plane);

  if (!reflection) return group;
  // Only the plinth is close enough to reflect in the smoked glass. Reflect
  // its actual bevels and fluted feet without rendering a second camera.
  const image = new T.Group();
  image.scale.y = -1;
  image.position.y = 2 * layout.cabinet.bottom;
  cabinet.traverse(node => {
    if (!(node instanceof T.Mesh) || !node.geometry.getAttribute("color")) return;
    const reflectionMaterial = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true,
      uniforms: {
        base: { value: node.material.color },
        floorLevel: { value: layout.cabinet.bottom },
      },
      vertexShader: /* glsl */`
        uniform vec3 base;
        uniform float floorLevel;
        varying vec3 tint;
        varying float height;
        varying vec3 n;
        void main() {
          tint = base * color.rgb;
          n = normal;
          height = max(0.,position.y-floorLevel);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: /* glsl */`
        varying vec3 tint;
        varying vec3 n;
        varying float height;
        void main() {
          float strip = .49+.83*smoothstep(.08,.85,abs(dot(normalize(n),normalize(vec3(.27,.46,1.)))));
          float fade = .112*exp(-9.71 * height);
          gl_FragColor = vec4(tint*strip*vec3(.73,.82,.92),fade);
        }`,
    });
    const layer = new T.Mesh(node.geometry, reflectionMaterial);
    layer.renderOrder = -2;
    image.add(layer);
  });
  group.add(image);
  return group;
}

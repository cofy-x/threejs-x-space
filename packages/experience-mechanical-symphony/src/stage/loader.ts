import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import type { Build, Piece, Quality, Study } from "../contract";
import { studios } from "../catalog";
import { reflections } from "./reflections";
import { makePalette, type loadPlates } from "./finish";

type Plates = Awaited<ReturnType<typeof loadPlates>>;

function release(...roots: T.Object3D[]) {
  const owned = new Set<{ dispose(): void }>();
  for (const root of roots) root.traverse((node) => {
    if (node instanceof T.Light || node instanceof T.InstancedMesh) owned.add(node);
    if (!(node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points || node instanceof T.Sprite)) return;
    owned.add(node.geometry);
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      owned.add(mat);
      for (const value of Object.values(mat)) {
        if (value instanceof T.Texture && !("plate" in mat && mat.plate === value)) owned.add(value);
      }
    }
  });
  for (const item of owned) item.dispose();
}

const backdrop = /* glsl */`
  varying vec2 v;
  uniform vec3 hi;
  uniform vec3 lo;
  void main(){
    vec2 d = (v-vec2(.46,.65))*vec2(1.25,1.);
    gl_FragColor = vec4(mix(lo,hi,exp(-dot(d,d)*5.4)*(.25+.85*v.y)),1.);
  }
`;

function scenery() {
  const material = new T.ShaderMaterial({
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy, .999999, 1.); }",
    fragmentShader: backdrop,
    uniforms: { hi: { value: new T.Color() }, lo: { value: new T.Color() } },
    depthTest: false, depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.renderOrder = -10000;
  plane.frustumCulled = false;
  return plane;
}

// A failed import may refer to an older build whose hashed chunk is gone.
// Remounting the canvas alone cannot replace that page's import table.
export class ChapterImportError extends Error {}

export interface LoadOptions {
  initial?: Readonly<Record<string, number>>;
  /** Compressed transfers shared only for the duration of one concert. */
  files?: Map<string,ArrayBuffer>;
}

export async function loadStudy(
  gl: T.WebGLRenderer, piece: Piece, quality: Quality, plates: Plates, signal: AbortSignal, options: LoadOptions,
) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const palette = makePalette(plates, quality);
  const roots: T.Group[] = [];
  const hdrUrl = new URL(`../assets/hdr/${piece}.hdr`, import.meta.url).href;
  const getModule = async () => {
    const { build } = await import(`../pieces/${piece}/index.ts`).catch((cause: unknown) => {
      throw new ChapterImportError(`Unable to import ${piece}`, { cause });
    }) as { build: Build };
    signal.throwIfAborted();
    return build({
      quality,
      initial: options.initial,
      material: palette.material,
      load: async (url) => {
        let bytes = options.files?.get(url);
        if (!bytes) {
          const response = await fetch(url, { signal });
          if (!response.ok) throw new Error(`Unable to load ${piece} (${response.status})`);
          bytes = await response.arrayBuffer();
          signal.throwIfAborted();
        }
        const file = await loader.parseAsync(bytes, "");
        if (!signal.aborted) options.files?.set(url,bytes);
        roots.push(file.scene);
        if (signal.aborted) release(file.scene);
        signal.throwIfAborted();
        return file.scene;
      },
    });
  };
  const results = await Promise.allSettled([getModule(), new RGBELoader().loadAsync(hdrUrl)]);
  const [moduleResult, hdrResult] = results;
  if (signal.aborted || moduleResult.status === "rejected" || hdrResult.status === "rejected") {
    if (moduleResult.status === "fulfilled") {
      moduleResult.value.dispose?.();
      release(moduleResult.value.model, moduleResult.value.set);
    }
    if (hdrResult.status === "fulfilled") hdrResult.value.dispose();
    release(...roots);
    palette.dispose();
    signal.throwIfAborted();
    throw moduleResult.status === "rejected" ? moduleResult.reason : new Error("Light stage unavailable");
  }

  const scene = new T.Scene();
  const setup = studios[piece];
  const study: Study = moduleResult.value;
  const { model, set } = study;
  const env = reflections(gl,hdrResult.value);
  hdrResult.value.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = setup.environment;
  const key = new T.DirectionalLight(setup.keyColor, setup.direct);
  const rim = new T.DirectionalLight(setup.rimColor, setup.direct * .68);
  const sky = scenery();
  const card = new T.Group();
  key.position.set(...setup.key);
  rim.position.set(...setup.rim);
  card.add(key, rim);
  key.castShadow = quality !== "performance";
  key.shadow.mapSize.setScalar(quality === "high" ? 2048 : 1024);
  key.shadow.bias = -.00026;
  key.shadow.normalBias = piece === "tourbillon" ? .003 : .009;
  const span = piece === "tourbillon" ? 2.85 : 4;
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .12, far: 15 });
  key.shadow.camera.updateProjectionMatrix();
  model.traverse(node => {
    if (!(node instanceof T.Mesh) || node.userData.noShadow || node.material.transparent) return;
    node.castShadow = true;
    node.receiveShadow = true;
  });
  scene.add(sky, card, model, set);

  function light(yaw: number, preset: number, isolated: boolean) {
    const colors = preset === 1 ? ["#5f646b", "#0f1115"] : preset === 2 ? ["#a37850", "#170d08"] : setup.background;
    const uniforms = sky.material.uniforms;
    uniforms.hi?.value.set(colors[0]);
    uniforms.lo?.value.set(colors[1]);
    set.visible = !isolated && preset === 0;
    key.color.set(preset === 2 ? "#ffdaa7" : preset === 1 ? "#f1f6ff" : setup.keyColor);
    scene.environmentRotation.y = setup.angle + yaw + (preset === 1 ? .68 : preset === 2 ? -.83 : 0);
    card.rotation.y = yaw;
  }
  light(0, 0, false);
  return {
    piece, scene, study, setup, light, key,
    dispose() {
      study.dispose?.();
      release(scene, ...roots);
      env.dispose();
      palette.dispose();
      scene.clear();
    },
  };
}

export type Exhibit = Awaited<ReturnType<typeof loadStudy>>;

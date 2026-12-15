import * as T from "three";
import type { Frame, Piece, Quality, Shot } from "../contract";
import { cameraRig, opening } from "./camera";
import type { Composition } from "./composition";
import { loadPlates } from "./finish";
import { inspection } from "./inspection";
import { loadStudy, type Exhibit, type LoadOptions } from "./loader";
import { type Dissolve, optics } from "./optics";
import { rehearsal } from "./preload";

export interface View {
  lens: number;
  focus: number;
  iris: number;
  ev: number;
  auto: boolean;
  yaw: number;
  background: number;
  offset: number;
  angle: number;
  isolate: boolean;
}

export function defaultView(): View {
  return { lens: 0, focus: 0, iris: -1, ev: 0, auto: true, yaw: 0, background: 0, offset: 0, angle: 0, isolate: false };
}

export interface Setup {
  exhibit: Exhibit;
  inspect: ReturnType<typeof inspection>;
  warm?: ReturnType<typeof rehearsal>;
  dissolve?: Dissolve;
}
export interface Take {
  frame: Frame;
  view: View;
  width: number;
  height: number;
  dt: number;
  immediate?: boolean;
  still?: boolean;
  override?: Shot | ((shot: Shot) => Shot);
  lightSweep?: number;
  composition?: Composition;
  economy?: boolean;
  outputAspect?: number;
}

export function projection(gl: T.WebGLRenderer, quality: Quality) {
  const camera = new T.PerspectiveCamera(30, 1, .01, 100);
  const ray = new T.Raycaster();
  const rig = cameraRig(camera);
  const lens = optics(gl, quality);
  // The beauty pass is linear even when the final canvas is sRGB. Compile
  // the same programs the first exposure will use, including during a cut.
  const proof = new T.WebGLRenderTarget(32,18, {
    type: lens.hdr ? T.HalfFloatType : T.UnsignedByteType, stencilBuffer:true,
  });
  const lifetime = new AbortController();
  const plates = loadPlates(lifetime.signal);
  const pending = new Map<Piece, { job: Promise<Setup>; abort: AbortController }>();
  const ready = new Map<Piece, Setup>();
  let current: Setup | undefined;
  let frame: Frame | undefined;
  let lastLight = -Infinity;
  let lastShadow = -Infinity;
  const metrics = { calls: 0, triangles: 0, textures: 0, geometries: 0, programs: 0, width: 0, height: 0, hdr: lens.hdr };
  gl.toneMapping = T.AgXToneMapping;
  gl.toneMappingExposure = 1;
  gl.localClippingEnabled = true;
  gl.shadowMap.enabled = quality !== "performance";
  gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.shadowMap.autoUpdate = false;
  gl.info.autoReset = false;

  function onProof<T>(draw: () => T) {
    const target = gl.getRenderTarget();
    gl.setRenderTarget(proof);
    try { return draw(); }
    finally { gl.setRenderTarget(target); }
  }

  async function build(piece: Piece, signal: AbortSignal, options: LoadOptions) {
    const exhibit = await loadStudy(gl, piece, quality, await plates, signal, options);
    try {
      const { model, set } = exhibit.study;
      model.updateMatrixWorld(true);
      set.updateMatrixWorld(true);
      if (gl.extensions.has("KHR_parallel_shader_compile")) {
        await onProof(()=>gl.compileAsync(exhibit.scene,camera));
      } else onProof(()=>gl.compile(exhibit.scene,camera));
      signal.throwIfAborted();
      const item: Setup = { exhibit, inspect: inspection(exhibit.study) };
      if (current && options.files) item.warm = rehearsal(gl,exhibit);
      ready.set(piece, item);
      return item;
    } catch (error) {
      exhibit.dispose();
      throw error;
    }
  }

  function warm(piece: Piece) {
    const upcoming = ready.get(piece);
    if (!upcoming?.warm || upcoming===current) return false;
    const size = current?.exhibit.key.shadow.mapSize.x ?? 1024;
    if (!onProof(()=>upcoming.warm?.(size))) upcoming.warm = undefined;
    return true;
  }

  function prepare(piece: Piece, options: LoadOptions = {}) {
    const saved = ready.get(piece);
    if (saved) return Promise.resolve(saved);
    const running = pending.get(piece);
    if (running) return running.job;
    const abort = new AbortController();
    const job = build(piece, abort.signal, options).finally(() => {
      if (pending.get(piece)?.abort === abort) pending.delete(piece);
    });
    pending.set(piece, { job, abort });
    return job;
  }

  function retain(...pieces: Piece[]) {
    for (const [key, value] of pending) {
      if (pieces.includes(key)) continue;
      value.abort.abort();
      pending.delete(key);
    }
    for (const [key, item] of ready) {
      if (pieces.includes(key)) continue;
      if (item === current) current = undefined;
      item.dissolve?.dispose();
      item.inspect.dispose();
      item.exhibit.dispose();
      ready.delete(key);
    }
  }

  function select(piece: Piece) {
    const item = ready.get(piece);
    if (!item || lifetime.signal.aborted) return;
    if (current !== item) {
      current = item;
      item.warm = undefined;
      rig.reset(true);
      lens.reset();
      lastShadow = -Infinity;
    }
    return current.exhibit.study;
  }

  function draw({ frame: next, view, width, height, dt, immediate, still, override, composition, outputAspect, economy = false, lightSweep = 0 }: Take) {
    if (!current) return;
    const { inspect, exhibit } = current;
    const { scene, setup, light, study, piece } = exhibit;
    const { model, parts, shots } = study;
    const { mode, selected, shot, cover, intro, effects, time, reduced } = next;
    if (immediate) lens.reset();
    frame = next;
    frame.isolated = view.isolate && !!selected;
    inspect.restore();
    study.update(frame);
    const part = parts.find(p => p.id === selected);
    const isolated = view.isolate && !!part;
    const specific = (mode === "follow" || mode === "macro" || isolated) && part;
    const path = intro < 1 && !reduced && study.opening.length > 1;
    const preset = shots[shot] ?? shots.hero;
    const resolution = quality === "high" && !economy ? 2048 : economy ? 768 : 1024;
    const { shadow } = exhibit.key;
    if (gl.shadowMap.enabled && shadow.mapSize.x !== resolution) {
      shadow.mapSize.setScalar(resolution);
      shadow.map?.dispose();
      shadow.map = null;
      lastShadow = -Infinity;
    }
    model.updateMatrixWorld(true);
    inspect.prepare(frame,view.offset,view.angle,isolated);
    const format = outputAspect || width/height;
    const source = typeof override === "function" ? override(preset) :
      override ?? (isolated && part ? inspect.portrait(part,format) : path ? opening(study.opening, intro, format<.88)
      : specific ? specific.shot : preset);
    const wide = shot === "hero" || shot === "section" || shot === "explode";
    const fit = isolated ? 0 : path ? .4 : wide && !specific ? (piece === "tourbillon" ? .77 : 1.11) : .76;
    const shift = cover && width > height && piece !== "turbofan" ? .37 : 0;
    const tracking = !!override || path || (!!specific && !!specific.tracking);
    const optical = rig.frame(source,width,height,dt,!!immediate || reduced,tracking,view.lens,view.focus,view.iris,fit,shift,format);
    if (composition) {
      const projection = camera.projectionMatrix.elements;
      projection[0] *= composition.scale;
      projection[5] *= composition.scale;
      projection[8] -= composition.x;
      projection[9] -= composition.y;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    light(view.yaw + (reduced ? 0 : lightSweep), view.background, isolated);
    study.beforeRender?.(camera);
    const azimuth = view.yaw + (reduced ? 0 : lightSweep);
    const reveal = path && study.reveal?.weight ? study.reveal : undefined;
    const refresh = !!reveal || immediate || still || mode !== "run" || lastShadow < 0 || Math.abs(azimuth-lastLight)>.011 ||
      Math.abs(time-lastShadow) > (quality === "high" && !economy ? 0 : 1/30);
    if (refresh) {
      gl.shadowMap.needsUpdate = true;
      lastShadow = time;
      lastLight = azimuth;
    }
    gl.info.reset();
    lens.begin(width,height,economy);
    gl.render(scene,camera);
    if (study.reveal && path && !current.dissolve) {
      // Prime the material and blend programs on the first opening frame.
      // A cut in the concert and a still visit never pay for this pass.
      current.dissolve = lens.dissolve(proof);
      if (!reveal) {
        study.reveal.uncover();
        onProof(()=>gl.render(scene,camera));
        study.update(frame);
      }
    }
    if (reveal && current.dissolve) {
      current.dissolve.expose(reveal.weight, () => {
        reveal.uncover();
        gl.shadowMap.needsUpdate = true;
        gl.render(scene,camera);
      });
      lastShadow = -Infinity;
    } else current.dissolve?.release();
    if (mode === "section") inspect.seal(gl,scene,camera);
    lens.develop(camera, {
      ...optical, seconds: time, delta: dt, effects, auto: view.auto, ev: view.ev, grade: setup.exposure,
      still: !!still || reduced || !!immediate,
    });
    Object.assign(metrics, {
      width, height, calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      textures: gl.info.memory.textures, geometries: gl.info.memory.geometries, programs: gl.info.programs?.length ?? 0,
    });
    return optical;
  }

  function pick(x: number, y: number) {
    if (!current) return;
    const { inspect, exhibit } = current;
    ray.setFromCamera(new T.Vector2(x,y),camera);
    const candidates: T.Object3D[] = [];
    exhibit.study.model.traverseVisible(node => {
      if (node instanceof T.Mesh && node.layers.test(camera.layers) && !node.userData.noPick && (!node.material.transparent || node.material.opacity > .25)) {
        candidates.push(node);
      }
    });
    const hit = ray.intersectObjects(candidates,false).find(item =>
      frame?.mode !== "section" || inspect.cut.distanceToPoint(item.point) >= -.00001);
    if (!hit) return;
    return { part: inspect.identify(hit.object), distance: -hit.point.applyMatrix4(camera.matrixWorldInverse).z };
  }

  return {
    prepare, warm, select, retain, draw, pick, rig, camera, metrics, settle: lens.settle,
    preparing(piece: Piece) { return pending.has(piece); },
    get active() { return current?.exhibit; },
    get loaded() { return Array.from(ready.keys()); },
    dispose() {
      lifetime.abort();
      retain();
      proof.dispose();
      lens.dispose();
      void plates.then(resources => {
        for (const texture of Object.values(resources)) texture.dispose();
      }, () => undefined);
    },
  };
}

export type Projection = ReturnType<typeof projection>;

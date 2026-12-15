import {
  NoToneMapping,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import type { Director, Settings } from "../state/director";
import { HangarSound } from "../sound";
import { loadBay, loadRig, release, type Bay } from "./assets";
import { cameraRig } from "./camera";
import { prepareMaterials } from "./compile";
import { condensation } from "./condensation";
import { Events } from "./events";
import { wetDeck } from "./floor";
import { hangar } from "./hangar";
import { machineDraws, type Draws } from "./machine";
import { createMetal } from "./metal";
import { exportPhoto } from "./photo";
import { pipeline } from "./pipeline";
import { Budget, previewChanges, sameImage } from "./quality";
import { reelQueue } from "./reel";
import type { Rig } from "./rig";

function buildSet(gl: WebGLRenderer, scene: Scene, bay: Bay, hdr: boolean) {
  const hall = hangar(gl, scene, bay);
  const metal = createMetal(bay);
  const deck = wetDeck(scene, bay, hdr);
  const film = pipeline(gl, bay.weather, hdr);
  const vapour = condensation(bay.weather);
  scene.add(vapour.mist);
  return {
    hall,
    metal,
    deck,
    film,
    vapour,
    dispose() {
      vapour.dispose();
      film.dispose();
      deck.dispose();
      metal.dispose();
      hall.dispose();
    },
  };
}

interface Cast {
  draw: Draws;
  events: Events;
}

export function stage(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, director: Director) {
  const hdr =
    gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float");
  const budget = new Budget(gl, hdr);
  const lens = cameraRig(camera, gl.domElement, director);
  camera.near = 0.034;
  camera.far = 318;
  gl.info.autoReset = false;
  gl.toneMapping = NoToneMapping;
  gl.setClearColor(0, 0);
  // A draw or shader compilation can fail before webglcontextlost is delivered.
  function fail(error: unknown) {
    if (gl.getContext().isContextLost()) director.contextLost();
    else director.fail(error);
  }
  const oldError = gl.debug.onShaderError;
  gl.debug.onShaderError = (context, program, vertex, fragment) => {
    console.error(
      "Hangar shader",
      context.getProgramInfoLog(program),
      context.getShaderInfoLog(vertex),
      context.getShaderInfoLog(fragment),
    );
    fail(new Error("Your graphics driver could not prepare the hangar materials."));
  };
  director.audio = new HangarSound();
  director.audio.setVolume(director.current.volume);
  const lifetime = new AbortController();
  const queue = reelQueue(loadRig, (rig) => release(rig.root));
  const bayLoading = loadBay(lifetime.signal, hdr).then((bay) => {
    if (lifetime.signal.aborted) {
      bay.dispose();
      return;
    }
    return (set = buildSet(gl, scene, bay, hdr));
  });
  let set: ReturnType<typeof buildSet> | undefined;
  let cast: Cast | undefined;
  let pending: AbortController | null = null;
  let last: Settings | undefined;
  let lastWidth = 0,
    lastHeight = 0;
  let frameCount = 0,
    playTime = 0,
    measuredFps = 0;
  let initial = true;
  let dead = false;
  let active = false;
  let lastMovement = 0;

  function swap(model: Rig) {
    if (!set) return;
    cast?.draw.dispose();
    const events = new Events(model, director.current.sequence.machine);
    const draw = machineDraws(model, set.metal, gl.extensions.has("WEBGL_multi_draw"));
    set.vapour.configure(events);
    const { t, explode, selection } = director.current.sequence;
    draw.update(t, explode, selection, "near");
    scene.add(draw.group);
    cast = { draw, events };
    lens.setRig(model);
    lens.update(Math.max(1, gl.domElement.clientWidth), Math.max(1, gl.domElement.clientHeight), events);
    set.hall.configure(events.id, director.current.quality, director.current.light);
    set.metal.update(events.id, t, director.current.finish, true);
    gl.shadowMap.needsUpdate = true;
    initial = true;
    frameCount = playTime = measuredFps = 0;
  }

  async function load() {
    pending?.abort();
    const controller = (pending = new AbortController());
    const { machine } = director.current.sequence;
    try {
      const [model, bay] = await Promise.all([queue.take(machine, controller.signal), bayLoading]);
      if (!bay || dead || controller.signal.aborted || machine !== director.current.sequence.machine) {
        release(model.root);
        return;
      }
      swap(model);
      const preview = budget.software || director.current.quality === "Performance";
      await prepareMaterials(
        gl,
        scene,
        camera,
        bay.film.frame,
        controller.signal,
        preview ? cast?.draw : undefined,
      );
      if (dead || controller.signal.aborted || machine !== director.current.sequence.machine) return;
      director.set({ parts: model.parts, loading: false });
    } catch (error) {
      if (!controller.signal.aborted && !dead) fail(error);
    } finally {
      if (pending === controller) pending = null;
    }
  }

  let requested = director.current.sequence.machine;
  const unsubscribe = director.subscribe(() => {
    const { sequence, loading } = director.current;
    const id = sequence.machine;
    if (id !== requested) {
      requested = id;
      void load();
    } else if (!loading) queue.cue(sequence);
  });
  void load();

  function draw(
    width: number,
    height: number,
    dt: number,
    advancing: boolean,
    dynamic: boolean,
    output?: WebGLRenderTarget,
  ) {
    if (!set || !cast) return;
    const state = director.current;
    const { sequence, light, finish, mode, effects, reduced } = state;
    const { machine, t, selection, explode } = sequence;
    const { events, draw: body } = cast;
    const { hall, deck, metal, film, vapour } = set;
    const { w, h, samples, tier } = output
      ? { w: width, h: height, samples: 0, tier: "High" as const }
      : budget.resolution(width, height, state.quality, dynamic);
    if (!output && (gl.domElement.width !== w || gl.domElement.height !== h)) gl.setSize(w, h, false);
    gl.info.reset();
    hall.configure(machine, tier, light);
    const close = tier !== "Performance" || mode === "Macro" || !!selection;
    const changed = body.update(t, explode, selection, close ? "near" : dynamic ? "moving" : "far");
    const animate = effects && !reduced && mode !== "Engineering" && !explode && state.drawer !== "Photo";
    events.update(sequence, animate);
    lens.update(width, height, events);
    director.distance = lens.focus;
    director.focal = lens.focal;
    const ignition = metal.update(machine, t, finish, light === "Rainy hangar");
    hall.lamps(machine, body.rig, ignition, events.seconds, events.swing);
    deck.update(events, light);
    deck.size(w, h, tier);
    film.size(w, h, samples);
    const preview = dynamic && !close;
    if (preview) body.previewReflections(machine);
    if (changed || initial || last?.quality !== state.quality) {
      hall.group.visible = false;
      vapour.mist.visible = false;
      deck.imprint(gl);
      hall.group.visible = true;
      gl.shadowMap.needsUpdate = true;
    }
    vapour.update(events, animate, light === "Rainy hangar");
    deck.reflect(gl, camera);
    if (preview) body.previewReflections(null);
    film.expose(
      camera,
      scene,
      body,
      lens.focus,
      dt,
      events,
      tier === state.quality ? state : { ...state, quality: tier },
      advancing,
      output,
      output ? () => deck.size(1, 1, "Performance") : undefined,
    );
    // Read back only the finished 4K image. Full-size HDR attachments
    // needn't remain allocated during the asynchronous read and PNG encode.
    if (output) film.size(1, 1, 0);
    if (!output) {
      director.telemetry = {
        width: w,
        height: h,
        fps: measuredFps,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        textures: gl.info.memory.textures,
        geometries: gl.info.memory.geometries,
      };
    }
  }

  director.savePhoto = async () => {
    if (dead || !set || !cast || director.current.saving) return;
    director.send({ type: "pause" });
    director.set({ saving: true, notice: "" });
    const { machine, t } = director.current.sequence;
    try {
      await exportPhoto(
        gl,
        (target) => draw(target.width, target.height, 0, false, false, target),
        `aster-${machine}-${Math.round(t * 1000)}`,
      );
      if (!dead) director.set({ notice: "4K PNG saved" });
    } catch (error) {
      if (!dead) director.set({ notice: error instanceof Error ? error.message : "Export failed." });
    } finally {
      if (!dead) {
        director.set({ saving: false });
        last = undefined;
      }
    }
  };

  return {
    draw,
    frame(delta: number, width: number, height: number) {
      const state = director.current;
      if (
        dead ||
        pending ||
        state.loading ||
        state.error ||
        !cast ||
        !set ||
        !width ||
        !height ||
        state.saving ||
        document.hidden
      )
        return;
      const playing = state.sequence.playing;
      const now = performance.now();
      if (!initial && (lens.dirty || (last && previewChanges(last, state)))) lastMovement = now;
      const dynamic = !initial && (playing || now - lastMovement < 186);
      if (
        !playing &&
        !lens.dirty &&
        lastWidth === width &&
        lastHeight === height &&
        active === dynamic &&
        sameImage(last, state)
      ) {
        last = state;
        return;
      }
      try {
        const dt = Math.min(budget.software ? 0.5 : 0.33, Math.max(0, delta));
        const advancing = playing && !initial;
        if (advancing) {
          director.send({ type: "tick", dt });
          if (director.current.loading) return;
          budget.observe(delta);
          frameCount++;
          playTime += delta;
          if (playTime > 0.81) {
            measuredFps = frameCount / playTime;
            playTime = frameCount = 0;
          }
        }
        draw(width, height, dt, advancing, dynamic);
        last = director.current;
        lastWidth = width;
        lastHeight = height;
        active = dynamic;
        initial = false;
        return cast.draw.rig;
      } catch (error) {
        fail(error);
      }
    },
    dispose() {
      dead = true;
      unsubscribe();
      lifetime.abort();
      pending?.abort();
      queue.clear();
      director.audio?.dispose();
      director.audio = undefined;
      director.savePhoto = undefined;
      lens.dispose();
      cast?.draw.dispose();
      set?.dispose();
      gl.debug.onShaderError = oldError;
      gl.info.autoReset = true;
    },
  };
}

export type Stage = ReturnType<typeof stage>;

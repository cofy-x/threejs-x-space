import * as T from "three";
import { createCameraPipeline } from "@threejs-x-space/three-utils";
import { connect, type Controls } from "./input";
import { RenderBudget, viewport } from "./budget";
import { streetVisibility } from "./visibility";
import { lightingRig, bulb } from "./light";
import { windows } from "./glass";
import { createWorld } from "./world";
import { street } from "./street";
import { life } from "./life";
import { home } from "./home";
import { weather } from "./weather";
import { ground, shelterMap } from "./snow";
import { elevation, type Place, type Walker } from "./walk";
import { soundscape } from "./audio";

function disposeScene(scene: T.Scene) {
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  scene.traverse((m) => {
    if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
    if (m instanceof T.InstancedMesh) m.dispose();
    if (m instanceof T.Mesh || m instanceof T.Sprite || m instanceof T.Points || m instanceof T.Line) {
      m.geometry.dispose();
      for (const material of [m.material].flat()) materials.add(material);
    }
  });
  materials.forEach((m) => {
    for (const item of Object.values(m)) if (item instanceof T.Texture) textures.add(item);
    if (m instanceof T.ShaderMaterial)
      for (const u of Object.values(m.uniforms)) if (u.value instanceof T.Texture) textures.add(u.value);
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
}

export interface Review {
  advance: (dt: number, setup?: Partial<Walker>, draw?: boolean) => void;
  window: ReturnType<typeof windows>;
  canvas: HTMLCanvasElement;
  walker: () => Walker;
}
export function start(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  controls: Controls,
  review?: (hooks: Review) => void,
) {
  const w = createWorld(),
    eye = new T.PerspectiveCamera(64, 1, 0.037, 96);
  let glass: ReturnType<typeof windows> | undefined;
  const input = connect(
    canvas,
    stick,
    controls,
    w,
    (x, y, apply) => glass?.touch(x, y, apply) ?? false,
    () => glass?.end(),
  );
  const audio = soundscape();
  const options = {
    volume: 0.65,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    paused: false,
  };
  const release = [input.dispose, audio.dispose];
  let frame = 0,
    closed = false;
  function shutdown() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    for (const dispose of release.reverse()) dispose();
  }
  function fail(e: unknown) {
    if (closed) return;
    shutdown();
    console.error(e);
    controls.error(
      e instanceof Error && e.message.startsWith("This walk")
        ? e.message
        : "The walk could not start. Reload or try another graphics device.",
    );
  }
  function create() {
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: !!review,
    });
    if (!context || !context.getExtension("EXT_color_buffer_float"))
      throw Error("This walk needs WebGL 2 with floating-point color buffers.");
    const gl = context;
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false });
    renderer.debug.onShaderError = (ctx, pr, vs, fs) => {
      console.error(ctx.getProgramInfoLog(pr), ctx.getShaderInfoLog(vs), ctx.getShaderInfoLog(fs));
      throw Error("Shader compilation failed");
    };
    const lost = (e: Event) => {
      e.preventDefault();
      fail(Error("Graphics context lost"));
    };
    canvas.addEventListener("webglcontextlost", lost);
    renderer.info.autoReset = false;
    release.push(
      () => renderer.dispose(),
      () => canvas.removeEventListener("webglcontextlost", lost),
      () => disposeScene(w.scene),
    );
    const mobile = matchMedia("(pointer: coarse)").matches;
    const budget = new RenderBudget();
    const film = createCameraPipeline(renderer, 0, {
      uniforms: {},
      fastBloom: true,
      grade: `
     vec3 gradeFilm(vec3 c,float r){
       return (c-.39)*1.045+.39;
     }
   `,
    });
    const panes = (glass = windows(renderer, eye));
    release.push(film.dispose, panes.dispose);
    const exterior = street(w);
    const house = home(w);
    const people = life(w);
    const gate = bulb(w, [24, 1.67, -83.62], 0xffaa57, 3.5);
    const door = bulb(w, [20, 1.025, -97.14], 0xffae61, 4.8);
    const tube = bulb(w, [20.15, 1.25, -102.79], 0xa0caff, 2.7);
    const mist = w.smoke([20, 0.86, -97.54], "door", 2.15);
    const breath = w.smoke([0, 1.5, 0], "breath", 0.52);
    let breathCycle = -1;
    let openedAt = -10;
    let lastOpening = 0;
    const shelter = shelterMap(w);
    const field = ground(w, shelter);
    w.finish();
    const rig = lightingRig(w);
    const storm = weather(w, shelter, rig.lamps, mobile);
    const visible = streetVisibility(w.scene);
    release.push(field.dispose, rig.dispose, () => shelter.dispose());
    let last = 0,
      prior = 0,
      ready = false,
      dirty = true,
      scale = 1,
      fullPixels = 1,
      action = "";
    const observer = new ResizeObserver(() => {
      dirty = true;
    });
    observer.observe(canvas);
    release.push(() => observer.disconnect());
    function resize() {
      const size = viewport(
        Math.max(1, canvas.clientWidth),
        Math.max(1, canvas.clientHeight),
        review ? 1 : devicePixelRatio,
        mobile,
      );
      fullPixels = size.width * size.height;
      const width = Math.max(1, Math.round(size.width * scale)),
        height = Math.max(1, Math.round(size.height * scale));
      eye.fov = size.fov;
      eye.aspect = size.aspect;
      eye.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      film.resize(width, height);
      dirty = false;
    }
    let state = input.current,
      steps = 0,
      pet = 0,
      caption = false;
    function simulate(dt: number) {
      if (state !== input.current) {
        state = input.current;
        steps = pet = 0;
        people.reset();
        lastOpening = 0;
        breathCycle = -1;
        openedAt = -10;
        field.seed();
        panes.reset();
      }
      const a = input.tick(dt, options.reduced);
      const openness = a.door * a.curtain;
      if (openness > 0.04 && lastOpening <= 0.04) openedAt = a.time;
      lastOpening = openness;
      if (steps !== a.steps) {
        a.packed = field.packed(a.stepX, a.stepZ);
        if (elevation(a.stepX, a.stepZ) < 0.05)
          field.stamp("boot", a.stepX, a.stepZ, a.stepYaw, a.steps % 2 ? 1 : -1);
        steps = a.steps;
      }
      if (pet !== a.pet) {
        people.pet();
        pet = a.pet;
      }
      people.update(a.time, dt, a.x, a.z, a.greeting, field.stamp, a.direction && a.distance < 0.1);
      a.catX = people.cat.position.x;
      a.catZ = people.cat.position.z;
      house.update(dt, a.gate, a.door, a.curtain, a.time);
    }
    function advance(dt: number, setup?: Partial<Walker>, draw = true) {
      if (setup) Object.assign(input.current, setup);
      const n = Math.max(1, Math.ceil(dt * 50 - 1e-7));
      for (let j = 0; j < n; j++) simulate(dt / n);
      if (!draw) return;
      const a = input.current;
      const { x, z, time, height, pitch, yaw, roll } = a;
      const speaking = a.greeting >= 1.59 && a.greeting < 4.95;
      if (caption !== speaking) {
        caption = speaking;
        controls.greeting?.(caption);
      }
      if (action !== a.prompt) {
        controls.prompt(a.prompt);
        action = a.prompt;
      }
      if (dirty) resize();
      eye.position.set(x + roll * 3.25 * Math.cos(yaw), height, z + roll * 3.25 * Math.sin(yaw));
      eye.rotation.set(pitch, -yaw, roll, "YXZ");
      if (a.seated) eye.position.set(21.6, height, -101.5);
      exterior(time + 5.55);
      field.update(x, z, time);
      gate.intensity = 1.77 * a.gate;
      door.intensity = 2.16 * a.door * a.curtain;
      tube.intensity = 0.29 + 0.095 * Math.sin(time * 8.4);
      mist.strength = Math.min(1, a.door * a.curtain * 2) * Math.exp(-Math.max(0, time - openedAt - 0.82));
      // Release a brief plume in world space. The walker can look away from it.
      const age = (time + 1.41) % 4.33;
      if (breathCycle !== Math.floor((time + 1.41) / 4.33)) {
        breathCycle = Math.floor((time + 1.41) / 4.33);
        breath.at[0] = x + 0.54 * Math.sin(yaw);
        breath.at[1] = height - 0.24;
        breath.at[2] = z - 0.54 * Math.cos(yaw);
      }
      breath.strength =
        !a.inside && !options.reduced && age < 1.1 ? 0.14 * Math.sin((Math.PI * age) / 1.1) : 0;
      rig.update(eye.position, time, a.door * a.curtain);
      storm(time, canvas, budget.compact, a.gate);
      panes.update(time);
      visible(eye, review ? 0.00075 : budget.compact ? 0.0025 : mobile ? 0.00155 : 0.00095);
      audio.update(a, people.cyclist.position, options.volume);
      renderer.info.reset();
      const start = performance.now();
      film.capture(w.scene, eye, z < -73 ? panes.composite : undefined);
      film.present(eye, review && setup ? 15 : Math.min(0.45, dt), options.reduced ? 0 : time);
      if (review) {
        const result = new Uint8Array(4);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, result);
        canvas.dataset.stats = JSON.stringify({
          ...renderer.info.render,
          x,
          z,
          yaw,
          pitch,
          height,
          time,
          steps,
          gate: a.gate,
          door: a.door,
          curtain: a.curtain,
          greeting: a.greeting,
          cat: people.cat.position,
          action,
          ms: performance.now() - start,
          textures: renderer.info.memory.textures,
          version: gl.getParameter(
            gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
          ),
        });
      }
      if (!ready) {
        ready = true;
        controls.ready();
      }
    }
    if (review) {
      review({ advance, window: panes, canvas, walker: () => input.current });
      return;
    }
    let pending: WebGLSync | null = null;
    function animate(now: number) {
      if (closed) return;
      frame = requestAnimationFrame(animate);
      if (document.hidden || (options.paused && !dirty)) {
        last = prior = 0;
        return;
      }
      if (pending) {
        if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(pending);
        pending = null;
      }
      if (prior && now - prior < 1500) budget.measure(now - prior, fullPixels, scale);
      if (scale !== budget.scale) {
        scale = budget.scale;
        dirty = true;
      }
      prior = now;
      try {
        advance(last ? Math.min(0.16, (now - last) * 0.001) : 0);
        last = now;
        pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      } catch (e) {
        fail(e);
      }
    }
    const visibility = () => {
      audio.visible(!document.hidden && !options.paused);
      if (document.hidden) input.release();
      last = prior = 0;
    };
    document.addEventListener("visibilitychange", visibility);
    release.push(() => document.removeEventListener("visibilitychange", visibility));
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(() => {
    try {
      create();
    } catch (e) {
      fail(e);
    }
  });
  return {
    dispose: shutdown,
    options,
    toggle: input.toggle,
    reset: input.reset,
    toggleSound: audio.toggle,
    pause(value: boolean) {
      options.paused = value;
      input.pause(value);
      audio.visible(!value && !document.hidden);
    },
    interact() {
      if (!options.paused) input.current.interact();
    },
    crouch() {
      input.current.crouch = !input.current.crouch;
    },
    place(where: Place) {
      input.reset();
      input.current.place(where);
      controls.active(true);
    },
  };
}

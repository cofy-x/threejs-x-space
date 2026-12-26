import * as T from "three";
import { createCameraPipeline } from "@threejs-x-space/three-utils";
import { connect, type Controls } from "./input";
import { RenderBudget, viewport } from "./budget";
import { streetVisibility } from "./visibility";
import { createMirror } from "./mirror";
import { lighting } from "./lighting";
import { createCity } from "./city";
import { createCab } from "./cab";
import { createHarbour } from "./harbour";
import { streets } from "./ground";
import { level } from "./layout";
import { mix, type Walker } from "./walk";
import { soundscape } from "./audio";
import { nightFilm } from "./film";
import { storm } from "./storm";

function disposeScene(scene: T.Scene) {
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  scene.traverse((m) => {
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

type Review = (step: (dt: number, setup?: Partial<Walker>, simulate?: boolean) => void) => void;

export function start(canvas: HTMLCanvasElement, stick: HTMLElement, controls: Controls, review?: Review) {
  const input = connect(canvas, stick, controls);
  const audio = soundscape();
  const options = {
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    volume: 0.65,
    radio: true,
    umbrella: true,
    paused: false,
  };
  let closed = false,
    frame = 0;
  const release = [input.dispose, audio.dispose];
  function shutdown() {
    closed = true;
    cancelAnimationFrame(frame);
    for (const dispose of release.reverse()) dispose();
    release.length = 0;
  }
  function fail(error: unknown) {
    if (closed) return;
    shutdown();
    console.error(error);
    controls.error(
      error instanceof Error && error.message.startsWith("This walk")
        ? error.message
        : "The street could not be drawn. Reload the walk or try another graphics device.",
    );
  }
  function create() {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl || !gl.getExtension("EXT_color_buffer_float"))
      throw new Error("This walk needs WebGL 2 and floating-point rendering.");
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false });
    renderer.debug.onShaderError = (ctx, program, vs, fs) => {
      console.error(ctx.getProgramInfoLog(program), ctx.getShaderInfoLog(vs), ctx.getShaderInfoLog(fs));
      throw Error("Shader compilation failed.");
    };
    renderer.info.autoReset = false;
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0x1e3446, 0.009);
    renderer.setClearColor(0x172839);
    const lost = (e: Event) => {
      e.preventDefault();
      fail(new Error("Graphics context lost."));
    };
    canvas.addEventListener("webglcontextlost", lost);
    release.push(
      () => renderer.dispose(),
      () => canvas.removeEventListener("webglcontextlost", lost),
      () => disposeScene(scene),
    );
    const eye = new T.PerspectiveCamera(66, 1, 0.035, 2900);
    eye.layers.enable(2);
    const touch = matchMedia("(pointer: coarse)").matches;
    const budget = new RenderBudget();
    const film = createCameraPipeline(renderer, 0, {
      uniforms: {},
      grade: nightFilm,
      scatter: "rainGlow",
      fastBloom: true,
    });
    const mirror = createMirror(scene);
    const hdr = new T.FramebufferTexture(1, 1);
    hdr.type = T.HalfFloatType;
    hdr.minFilter = hdr.magFilter = T.LinearFilter;
    const lights = lighting(scene);
    release.push(lights.dispose, film.dispose, mirror.dispose, () => hdr.dispose());
    const city = createCity(scene, lights.source);
    const harbour = createHarbour(scene, lights.source);
    const cab = createCab(scene, hdr);
    release.push(cab.dispose);
    cab.glass.forEach((mesh) => mesh.layers.set(1));
    release.push(streets(scene, mirror, lights.source));
    const rain = storm(scene, lights.grid, touch);
    lights.prepare();
    mirror.collect();
    const visible = streetVisibility(scene);
    // Fill the depth buffer with the roof, seats and dashboard before shading
    // the street behind them. Preserve the normal order of transparent passes.
    cab.root.traverse((object) => {
      if (object instanceof T.Mesh && !object.material.transparent) object.renderOrder = -2;
    });
    let dirty = true,
      scale = 1,
      fullPixels = 0;
    let prompt = "",
      riding = false,
      ready = false;
    let last = 0,
      submitted = 0,
      captures = 0;
    let pending: WebGLSync | null = null;
    const observer = new ResizeObserver(() => {
      dirty = true;
      budget.reset();
    });
    observer.observe(canvas);
    const visibility = () => {
      last = submitted = 0;
      audio.visible(!document.hidden && !options.paused);
      if (document.hidden) input.release();
      else dirty = true;
    };
    document.addEventListener("visibilitychange", visibility);
    release.push(
      () => observer.disconnect(),
      () => gl.deleteSync(pending),
      () => document.removeEventListener("visibilitychange", visibility),
    );
    function resize() {
      const screen = viewport(
        Math.max(1, canvas.clientWidth),
        Math.max(1, canvas.clientHeight),
        devicePixelRatio,
        touch,
      );
      fullPixels = screen.width * screen.height;
      const w = Math.round(screen.width * scale),
        h = Math.round(screen.height * scale);
      renderer.setSize(w, h, false);
      eye.aspect = screen.aspect;
      film.resize(w, h);
      if (hdr.image.width !== w || hdr.image.height !== h) {
        hdr.dispose();
        hdr.image.width = w;
        hdr.image.height = h;
        hdr.needsUpdate = true;
      }
      mirror.resize(w, h, touch ? 0.33 : 0.41);
      dirty = false;
    }
    function windows() {
      renderer.copyFramebufferToTexture(hdr);
      eye.layers.set(1);
      renderer.autoClear = false;
      renderer.render(scene, eye);
      renderer.autoClear = true;
      eye.layers.set(0);
      eye.layers.enable(2);
    }
    function render(now: number, advance?: number, setup?: Partial<Walker>, simulate = false) {
      if (!gl) return;
      const dt = advance ?? (last && !options.paused ? Math.min(0.32, (now - last) / 1000) : 0);
      last = now;
      if (options.paused && !dirty) return;
      const w = input.current;
      if (setup) Object.assign(w, setup);
      const steps = Math.max(1, Math.ceil(dt / 0.025));
      for (let i = 0; i < steps; i++) input.tick(dt / steps, options.reduced);
      if (simulate) {
        harbour({ time: w.time, s: w.s, x: w.x, cabS: w.cabS, cabX: w.cabX, signal: w.signal });
        return;
      }
      if (w.prompt !== prompt) {
        prompt = w.prompt;
        controls.prompt(prompt);
      }
      const seated = w.mode !== "walk" && w.mode !== "quay";
      if (seated !== riding) {
        riding = seated;
        controls.riding(seated);
      }
      if (pending) {
        if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(pending);
        pending = null;
        if (submitted && captures > 2 && !dirty)
          budget.measure(performance.now() - submitted, fullPixels, scale);
      }
      const next = budget.scale;
      if (scale !== next) {
        scale = next;
        dirty = true;
      }
      if (dirty) resize();
      const { x, s, y, yaw, pitch, roll, time, cabX, cabS, signal } = w;
      eye.fov = mix(eye.aspect < 1 ? 85 : 64, eye.aspect < 1 ? 74 : 54, w.seat);
      eye.updateProjectionMatrix();
      eye.position.set(x + 0.04 * w.seat, y - 0.051 * w.seat, -s - 0.165 * w.seat);
      eye.rotation.set(pitch, yaw, roll, "YXZ");
      submitted = performance.now();
      renderer.info.reset();
      city(time, s);
      const car = harbour({ time, s, x, cabS, cabX, signal });
      cab.root.visible = w.approach >= 0 && cabX < 75 && Math.abs(s - cabS) < 98;
      cab.root.position.set(cabX, level(cabS), -cabS);
      cab.root.rotation.set(w.cabPitch, w.cabYaw, -0.019 * w.steer, "YXZ");
      cab.update({ ...w, distance: w.travel, inside: w.inside });
      lights.follow(w, eye.position);
      rain(w, options.umbrella, canvas.width, canvas.height);
      audio.update(w, options, car);
      mirror.uniforms.seconds.value = time;
      if (w.inside && (review || captures % 4 === 0)) cab.reflect(renderer, scene, visible);
      if (review || captures % (budget.compact ? 3 : 2) === 0 || (w.seat > 0 && !budget.compact))
        mirror.reflect(renderer, eye, visible);
      visible(eye, budget.compact ? 0.0019 : touch ? 0.0011 : 0.00069);
      film.capture(scene, eye, cab.root.visible ? windows : undefined);
      film.present(eye, review ? dt || 15 : Math.min(0.32, dt), options.reduced ? 0 : time);
      captures++;
      if (!review) pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!ready) {
        ready = true;
        controls.ready();
      }
      if (review) {
        gl.finish();
        canvas.dataset.stats = JSON.stringify({
          ...renderer.info.render,
          ...renderer.info.memory,
          x,
          y,
          s,
          yaw,
          pitch,
          time,
          cabS,
          cabX,
          signal,
          car,
          speed: w.speed,
          distance: w.distance,
          inside: w.inside,
          covered: w.covered,
          approach: w.approach,
          elapsed: w.elapsed,
          mode: w.mode,
          door: w.door,
          phase: w.phase,
          action: w.prompt,
          ms: performance.now() - submitted,
        });
      }
    }
    if (review) {
      review((dt, setup, simulate) => render(performance.now(), dt, setup, simulate));
      return;
    }
    function animate(now: number) {
      if (closed) return;
      try {
        render(now);
        frame = requestAnimationFrame(animate);
      } catch (error) {
        fail(error);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(() => {
    try {
      create();
    } catch (error) {
      fail(error);
    }
  });
  function pause(value: boolean) {
    options.paused = value;
    input.pause(value);
    audio.visible(!document.hidden && !value);
  }
  return {
    options,
    pause,
    dispose: shutdown,
    ride: input.ride,
    reset: input.reset,
    toggle: input.toggle,
    toggleSound: audio.toggle,
    interact: () => {
      if (!options.paused) input.current.interact();
    },
  };
}

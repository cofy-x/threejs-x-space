import { drizzle, lensDrops } from "./rain";
import {
  Box3,
  Mesh,
  Points,
  Line,
  Sprite,
  InstancedMesh,
  PerspectiveCamera,
  Texture,
  WebGLRenderer,
  type Material,
} from "three";
import { connect, type Controls } from "./input";
import { RenderBudget, viewport } from "./render/budget";
import { createCameraPipeline } from "@threejs-x-space/three-utils";
import { lightMaterials, loadLighting } from "./render/lighting";
import { buildWater } from "./water";
import { buildBoat } from "./boat";
import type { Walker } from "./walk";
import { createMirror } from "./render/mirror";
import { buildWorld } from "./scene";
import { soundscape } from "./audio";

type Street = Awaited<ReturnType<typeof buildWorld>>;

function sampleCount(gl: WebGL2RenderingContext) {
  const counts = (format: number): Int32Array =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? new Int32Array();
  const color = counts(gl.RGBA16F);
  const depth = counts(gl.DEPTH_COMPONENT24);
  return [4, 2].find((n) => color.includes(n) && depth.includes(n)) ?? 0;
}

function disposeStreet(world: Street) {
  const materials = new Set<Material>();
  const maps = new Set<Texture>();
  world.scene.traverse((mesh) => {
    if (!(mesh instanceof Mesh || mesh instanceof Sprite || mesh instanceof Points || mesh instanceof Line))
      return;
    if (mesh instanceof InstancedMesh) mesh.dispose();
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((m) => materials.add(m));
    else materials.add(mesh.material);
  });
  materials.forEach((material) => {
    for (const value of Object.values(material)) if (value instanceof Texture) maps.add(value);
    material.dispose();
  });

  for (const texture of maps) texture.dispose();
}

type Review = (step: (dt: number, setup?: Partial<Walker>, simulate?: boolean) => void) => void;

export function start(canvas: HTMLCanvasElement, stick: HTMLElement, controls: Controls, review?: Review) {
  const audio = soundscape();
  const toggleSound = () => audio.toggle();
  const options = {
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    umbrella: false,
    drops: false,
    volume: 0.65,
    paused: false,
  };
  let closed = false;
  let frameId = 0;
  const release: (() => void)[] = [];
  function shutdown() {
    closed = true;
    audio?.dispose();
    cancelAnimationFrame(frameId);
    for (const dispose of release.reverse()) dispose();
    release.length = 0;
  }
  function failure(message: string) {
    if (closed) return;
    shutdown();
    controls.error(message);
  }
  function contextLost(event: Event) {
    event.preventDefault();
    failure("The graphics connection was lost. Reload the walk to reconnect.");
  }

  const obstacles: Street["obstacles"] = [];
  const input = connect(canvas, stick, controls, obstacles);
  release.push(input.dispose);
  async function create() {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) {
      failure("This walk needs a browser with WebGL 2 and floating-point rendering.");
      return;
    }
    const renderer = new WebGLRenderer({ canvas, context: gl, alpha: false });
    renderer.debug.onShaderError = (ctx, program, vs, fs) => {
      console.error(ctx.getProgramInfoLog(program), ctx.getShaderInfoLog(vs), ctx.getShaderInfoLog(fs));
      throw new Error("The graphics driver could not compile the street shaders.");
    };
    release.push(() => renderer.dispose());
    canvas.addEventListener("webglcontextlost", contextLost);
    release.push(() => canvas.removeEventListener("webglcontextlost", contextLost));

    const [world, radiance] = await Promise.all([buildWorld(), loadLighting()]);
    if (closed) {
      disposeStreet(world);
      radiance.dispose();
      return;
    }
    release.push(
      () => disposeStreet(world),
      () => radiance.dispose(),
    );
    const eye = new PerspectiveCamera(67, 1, 0.048, 147);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    obstacles.push(...world.obstacles);
    input.reset();
    const mirror = createMirror(world.scene);
    const channel = createMirror(world.scene, true);
    const rain = drizzle(renderer, world, touch);
    release.push(rain.dispose);
    const boat = buildBoat(world.scene);
    const water = buildWater(
      world.scene,
      channel.uniforms.reflection.value,
      channel.uniforms.reflectedView.value,
    );
    lightMaterials(world, radiance, mirror);
    mirror.collect();
    channel.collect();
    const lens = lensDrops();
    const film = createCameraPipeline(renderer, touch || review ? 0 : sampleCount(gl), lens);
    release.push(mirror.dispose, channel.dispose, film.dispose);
    const batches = world.scene.children.flatMap((mesh) => {
      if (!(mesh instanceof Mesh) || !mesh.frustumCulled || mesh.userData.noReflection) return [];
      const bounds = new Box3().setFromObject(mesh);
      return [{ mesh, bounds }];
    });
    renderer.info.autoReset = false;

    let dirty = true;
    let scale = 1;
    const budget = new RenderBudget();
    let fullPixels = 0;
    let pending: WebGLSync | null = null;
    let submitted = 0;
    let ready = false;
    let captures = 0;
    let activeUntil = 0;
    let distance = 0;
    let reflectedYaw = 0,
      reflectedPitch = 0;
    let lastTime = 0,
      lastFrame = 0;

    function resize() {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      const screen = viewport(w, h, window.devicePixelRatio, touch);
      fullPixels = screen.width * screen.height;
      const width = Math.max(1, Math.round(screen.width * scale));
      const height = Math.max(1, Math.round(screen.height * scale));
      eye.aspect = screen.aspect;
      eye.fov = screen.fov;
      eye.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      film.resize(width, height, scale === 1);
      mirror.resize(width, height, touch ? 0.36 : 0.48);
      channel.resize(width, height, touch ? 0.5 : 0.69);
      dirty = false;
    }
    const observer = new ResizeObserver(() => {
      dirty = true;
      budget.reset();
    });
    observer.observe(canvas);
    release.push(
      () => observer.disconnect(),
      () => gl.deleteSync(pending),
    );

    function render(now: number, advance?: number, setup?: Partial<Walker>, simulate?: boolean) {
      if (!gl) return;
      const dt = advance ?? (lastTime && !options.paused ? Math.min(0.48, (now - lastTime) / 1000) : 0);
      lastTime = now;
      if (options.paused && !dirty) return;
      const steps = Math.max(1, Math.ceil(dt / 0.035));
      const walker = input.tick(dt / steps, options.reduced);
      for (let i = 1; i < steps; i++) input.tick(dt / steps, options.reduced);
      if (setup) Object.assign(walker, setup);
      if (simulate) {
        water(walker.time, boat(walker.time, walker.boatZ, walker.speed));
        return;
      }
      const state = boat(walker.time, walker.boatZ, walker.speed);
      audio.update(walker, state, options);
      if (pending) {
        if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(pending);
        pending = null;
        if (submitted && captures >= 2 && !dirty)
          budget.measure(performance.now() - submitted, fullPixels, scale);
      }
      const { yaw, pitch, roll, time, x, z, boatZ } = walker;
      // Keep resolution steady through a footfall and with camera sway disabled.
      const turn = Math.abs(yaw - eye.rotation.y) + Math.abs(pitch - eye.rotation.x);
      if (captures && (turn > 0.002 || Math.abs(walker.distance - distance) > 0.001)) {
        activeUntil = now + 420;
      }
      distance = walker.distance;
      const nextScale = now < activeUntil ? budget.scale : Math.max(0.8, budget.scale);
      if (scale !== nextScale) {
        scale = nextScale;
        dirty = true;
      }
      const changed = Math.abs(yaw - reflectedYaw) + Math.abs(pitch - reflectedPitch) > 0.08;
      const refresh = dirty || !!review || changed || captures % 2 === 0;
      if (dirty) resize();
      eye.position.set(
        x + walker.sway * 0.016 * Math.cos(yaw),
        walker.height,
        z - walker.sway * 0.016 * Math.sin(yaw),
      );
      eye.rotation.set(pitch, yaw, roll, "YXZ");
      submitted = performance.now();
      renderer.info.reset();
      const alley = x > 15 && z > 30.85;
      for (const { mesh, bounds } of batches) {
        mesh.visible = alley
          ? bounds.max.z > 21 && bounds.min.z < 42 && bounds.max.x > 7
          : bounds.max.z > z - 54 && bounds.min.z < z + 54;
      }

      world.animate(time);
      rain.update(time, eye, options.umbrella);
      water(time, state);
      mirror.uniforms.seconds.value = time;
      if (refresh) {
        // From the crown, only the canal is visible beyond the parapet.
        if (Math.abs(x) > 1.68 || Math.abs(Math.sin(yaw)) > 0.61 || pitch < -0.72)
          mirror.reflect(renderer, eye);
        reflectedYaw = yaw;
        reflectedPitch = pitch;
      }
      if (!alley && (refresh || scale > 0.76 || Math.abs(boatZ - z) < 25)) channel.reflect(renderer, eye);
      lens.uniforms.dropletTime.value = options.drops ? (options.reduced ? 2.32 : time) : -1;
      film.capture(world.scene, eye);
      film.present(
        eye,
        review ? dt || 15 : Math.min(0.48, (now - lastFrame) * 0.001),
        options.reduced ? 0 : time,
      );
      captures++;
      if (!review) pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      lastFrame = now;
      if (!ready) {
        ready = true;
        controls.ready();
      }
      if (review) {
        gl.finish();
        canvas.dataset.stats = JSON.stringify({
          ...renderer.info.render,
          x,
          z,
          yaw,
          pitch,
          time,
          boatZ,
          height: walker.height,
          ms: performance.now() - submitted,
          obstacles,
          blade: state.blade,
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
        frameId = requestAnimationFrame(animate);
      } catch (error) {
        console.error(error);
        failure("The browser could not draw the street. Reload the walk or try a different graphics device.");
      }
    }
    function visibility() {
      lastTime = submitted = 0;
      audio.visible(!document.hidden && !options.paused);
      if (document.hidden) input.release();
      else dirty = true;
    }
    document.addEventListener("visibilitychange", visibility);
    release.push(() => document.removeEventListener("visibilitychange", visibility));
    frameId = requestAnimationFrame(animate);
  }
  frameId = requestAnimationFrame(() => {
    void create().catch((error) => {
      if (closed) return;
      console.error(error);
      failure("The street could not be loaded. Check the connection and try again.");
    });
  });
  function pause(paused: boolean) {
    options.paused = paused;
    audio.visible(!document.hidden && !paused);
  }
  return { toggleSound, pause, options, dispose: shutdown, toggle: input.toggle, reset: input.reset };
}

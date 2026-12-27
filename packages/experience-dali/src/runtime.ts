import { harvest } from "./harvest.ts";
import { wildlife } from "./wildlife.ts";
import * as T from "three";
import { createCameraPipeline } from "@threejs-x-space/three-utils";
import { garden } from "./flora.ts";
import { ground } from "./ground.ts";
import { daylight } from "./light.ts";
import { landscape } from "./landscape.ts";
import { village } from "./village.ts";
import { footing, wind } from "./world.ts";
import { Bike } from "./bike.ts";
import { soundscape } from "./audio.ts";
import { RenderBudget, viewport } from "./budget.ts";
import { Collisions, Trip, type Place } from "./motion.ts";
import { connect, type Controls } from "./input.ts";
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
  trip: Trip;
  bike: Bike;
  camera: T.PerspectiveCamera;
  map: Collisions;
  advance(dt: number, draw?: boolean, settle?: boolean): void;
}
export function start(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  controls: Controls,
  review?: (review: Review) => void,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.06, 49000);
  camera.layers.enable(1);
  const audio = soundscape();
  const options = {
    paused: false,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    volume: 0.65,
  };
  const release = [audio.dispose, () => disposeScene(scene)];
  let frame = 0,
    closed = false;
  let input: ReturnType<typeof connect> | undefined, trip: Trip | undefined;
  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    for (const off of release.reverse()) off();
  }
  function fail(e: unknown) {
    if (closed) return;
    console.error(e);
    dispose();
    controls.error(
      e instanceof Error && e.message.startsWith("This ride")
        ? e.message
        : "Could not load the landscape. Reload to try again.",
    );
  }
  async function create() {
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: !!review,
      powerPreference: "high-performance",
    });
    if (!context || !context.getExtension("EXT_color_buffer_float"))
      throw Error("This ride requires WebGL 2 with floating-point color buffers.");
    const gl = context;
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false });
    renderer.info.autoReset = false;
    renderer.debug.onShaderError = (ctx, program, v, f) => {
      console.error(ctx.getProgramInfoLog(program), ctx.getShaderInfoLog(v), ctx.getShaderInfoLog(f));
      throw Error("Shader compilation failed");
    };
    function lost(e: Event) {
      e.preventDefault();
      fail(Error("This ride lost its graphics context. Please reload."));
    }
    canvas.addEventListener("webglcontextlost", lost);
    release.unshift(() => renderer.dispose());
    release.push(() => canvas.removeEventListener("webglcontextlost", lost));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene.fog = new T.FogExp2(new T.Color().setRGB(0.57, 0.78, 0.93), 0.00095);
    const mobile = matchMedia("(pointer: coarse)").matches;
    const budget = new RenderBudget();
    const msaa =
      !mobile &&
      !/SwiftShader|llvmpipe/.test(
        gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      )
        ? 2
        : 0;
    const film = createCameraPipeline(renderer, msaa, {
      fastBloom: true,
      uniforms: {},
      scatter: "lensBloom",
      grade: `vec3 lensBloom(vec3 fine,vec3 broad,float z){
        if(any(isnan(broad))||any(isinf(broad)))broad=vec3(0.);
        if(any(isnan(fine))||any(isinf(fine)))fine=vec3(0.);
        return (.032*fine+broad)*.41;
      }
      vec3 gradeFilm(vec3 c,float r){
        float l=dot(c,vec3(.23,.69,.08));
        float foliage=smoothstep(.015,.18,c.g-c.b);
        c=mix(c,vec3(l),.038+.085*foliage);
        c=(c-.42)*1.067+.428;
        c+=vec3(-.004,.003,.012)*(1.-smoothstep(.03,.58,l));
        return c;}`,
    });
    release.push(film.dispose);
    const land = await landscape(scene, renderer, camera, mobile);
    if (closed) {
      land.dispose();
      return;
    }
    release.push(land.dispose);
    const map = new Collisions();
    const tiles = ground(scene, map);
    const plants = garden(scene, map);
    const field = harvest(scene, plants.grainMap);
    release.push(plants.dispose);
    const homes = village(scene, map.add, plants.tree);
    // Small shelterbelts behind the harvested plot by the final bend.
    // Add these last so the seeded yard and shore retain their placement.
    for (const [x, z, h] of [
      [-64, -229, 7],
      [-61, -234, 8],
      [-59, -228, 5],
      [-51, -231, 9],
      [-48, -228, 5],
      [-38, -235, 6],
      [-33, -238, 4],
      [-27, -230, 8],
    ] as const)
      plants.tree(x, z, h);
    plants.finish();
    release.push(homes.dispose);
    const wild = wildlife(scene);
    const bike = new Bike(scene);
    const light = daylight(scene, map.solids, mobile);
    release.push(light.dispose);
    // Warm up the shoreline materials, reflections and refraction in linear HDR before
    // the ride. No presentation or exposure history from this camera.
    camera.position.set(1, 5, -223);
    camera.rotation.x = -0.14;
    camera.aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    film.resize(128, 72, false);
    tiles(1, -223);
    field(0, 1, -223);
    plants.update(0, camera.position, false);
    homes.update(0, 0, camera);
    light.update(1, 5, -223, 0);
    land.update(0);
    film.capture(scene, camera, land.composite);
    renderer.setRenderTarget(null);

    const a = (trip = new Trip(bike, map));
    const control = (input = connect(canvas, stick, a, bike, controls));
    release.push(control.dispose);
    let dirty = true,
      ready = false,
      last = 0,
      scale = 1,
      pixels = 1,
      rest = 0,
      previous = "",
      lastFov = 0;
    const resize = new ResizeObserver(() => {
      dirty = true;
    });
    resize.observe(canvas);
    release.push(() => resize.disconnect());
    const visibility = () => {
      audio.visible(!document.hidden && !options.paused);
      last = 0;
      control.release();
    };
    document.addEventListener("visibilitychange", visibility);
    release.push(() => document.removeEventListener("visibilitychange", visibility));
    function advance(dt: number, draw = true, settle = false) {
      const clock = performance.now();
      rest += dt;
      while (rest > 0.0099999) {
        control.step(0.01);
        rest -= 0.01;
      }
      const { x, y, z, pitch, yaw, roll } = a.camera(options.reduced);
      camera.position.set(x, y, z);
      camera.rotation.set(pitch, -yaw, roll, "YXZ");
      camera.updateMatrixWorld();
      bike.root.visible = Math.hypot(a.bx - x, a.bz - z) < 47;
      bike.pose(
        a.bx,
        footing(a.bx, a.bz),
        a.bz,
        a.bearing,
        a.grade,
        a.mount,
        wind(a.bx, y, a.bz, a.time),
        a.time,
      );
      if (!draw) return;
      if (dirty) {
        const size = viewport(
          Math.max(canvas.clientWidth, 1),
          Math.max(canvas.clientHeight, 1),
          review ? 1 : devicePixelRatio,
          mobile,
        );
        pixels = size.width * size.height;
        const w = Math.round(size.width * scale),
          h = Math.round(size.height * scale);
        camera.aspect = size.aspect;
        lastFov = size.fov;
        renderer.setSize(w, h, false);
        film.resize(w, h, scale > 0.8);
        dirty = false;
      }
      camera.fov = lastFov + (Math.min(94, 79 + Math.max(0, 1.35 - camera.aspect) * 16) - lastFov) * a.mount;
      camera.updateProjectionMatrix();
      const status = [a.auto, a.riding, a.prompt].join();
      if (status !== previous) {
        previous = status;
        controls.status(a.auto, a.riding, a.prompt);
      }
      renderer.info.reset();
      tiles(x, z);
      field(a.time, x, z);
      wild(a.time, camera);
      homes.update(a.time, Math.min(0.2, dt), camera);
      plants.update(a.time, camera.position, budget.compact);
      light.update(x, y, z, a.time);
      land.update(a.time);
      audio.update(camera, bike, a.speed, a.wind, options.volume, a.time);
      film.capture(scene, camera, land.composite);
      film.present(camera, settle ? 20 : Math.min(dt, 0.45), options.reduced ? 0 : a.time);
      if (review) {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        canvas.dataset.stats = JSON.stringify({
          ...renderer.info.render,
          ...renderer.info.memory,
          ms: performance.now() - clock,
          time: a.time,
          x,
          y,
          z,
          pitch,
          yaw,
          u: a.u,
          auto: a.auto,
          speed: a.speed,
          pedal: bike.pedalling,
          brake: bike.brake,
          mount: a.mount,
          seat: a.sit,
          wind: a.wind,
          device: gl.getParameter(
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
      review({ trip: a, bike, advance, map, camera });
      return;
    }
    let fence: WebGLSync | null = null;
    release.push(() => {
      if (fence) gl.deleteSync(fence);
    });
    function animate(now: number) {
      if (closed) return;
      frame = requestAnimationFrame(animate);
      if (document.hidden || (options.paused && !dirty)) {
        last = 0;
        return;
      }
      if (fence) {
        if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(fence);
        fence = null;
      }
      if (last && now - last < 3000) budget.measure(now - last, pixels, scale);
      if (scale !== budget.scale) {
        scale = budget.scale;
        dirty = true;
      }
      try {
        advance(last && !options.paused ? Math.min(0.2, (now - last) / 1000) : 0);
        last = now;
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      } catch (e) {
        fail(e);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(() => void create().catch(fail));
  return {
    options,
    dispose,
    toggleSound: audio.toggle,
    place(place: Place) {
      input?.release();
      input?.active(place !== "court");
      trip?.place(place);
    },
    interact() {
      input?.interact();
    },
    press(code: string) {
      input?.press(code);
    },
    bell() {
      input?.bell();
    },
    toggle() {
      input?.release();
      input?.active();
      trip?.toggle();
    },
    pause(value: boolean) {
      options.paused = value;
      input?.pause(value);
      audio.visible(!value && !document.hidden);
    },
  };
}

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
import { createRiver } from "./river";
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
    if (!(mesh instanceof Mesh || mesh instanceof Sprite || mesh instanceof Points || mesh instanceof Line)) return;
    if (mesh instanceof InstancedMesh) mesh.dispose();
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((m) => materials.add(m));
    else materials.add(mesh.material);
  });
  materials.forEach((material) => {
    for (const value of Object.values(material)) if (value instanceof Texture) maps.add(value);
    material.dispose();
  });
  const clouds = world.sky.material.uniforms.clouds?.value;
  if (clouds) maps.add(clouds);

  for (const texture of maps) texture.dispose();
}

export function start(canvas: HTMLCanvasElement, stick: HTMLElement, controls: Controls) {
  let audio: ReturnType<typeof soundscape> | undefined;
  async function toggleSound() {
    audio ??= soundscape();
    try {
      return await audio.toggle();
    } catch (error) {
      audio.dispose();
      audio = undefined;
      throw error;
    }
  }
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

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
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
    const eye = new PerspectiveCamera(67, 1, 0.068, 22000);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    obstacles.push(...world.obstacles);
    input.reset();
    const mirror = createMirror(world.scene);
    lightMaterials(world, radiance, mirror);
    // At this distance the next return occludes the lane. Cull batches of
    // fittings and foliage hidden behind the next pair of apartment blocks.
    const streets = world.scene.children.flatMap((mesh) => {
      if (!(mesh instanceof Mesh) || !mesh.frustumCulled) return [];
      const bounds = new Box3().setFromObject(mesh);
      if (bounds.max.z - bounds.min.z > 22) return [];
      return [{ mesh, from: bounds.min.z - 19, to: bounds.max.z + 19 }];
    });
    const river = createRiver(world.scene, touch);
    const riverGroup = world.scene.getObjectByName("River");
    const film = createCameraPipeline(renderer, touch ? 0 : sampleCount(gl));
    release.push(mirror.dispose, film.dispose);

    let dirty = true;
    let scale = 1;
    const budget = new RenderBudget();
    let fullPixels = 0;
    let pending: WebGLSync | null = null;
    let submitted = 0;
    let ready = false;
    let captures = 0;
    let reflectedYaw = 0,
      reflectedPitch = 0;
    let lastTime = 0,
      lastMove = 0,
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
      mirror.resize(width, height);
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

    // Keep input and simulation running even if the GPU is behind. One
    // outstanding frame is enough, especially on software WebGL devices.
    function render(now: number) {
      if (!gl) return;
      const dt = lastTime ? Math.min(0.48, (now - lastTime) / 1000) : 0;
      lastTime = now;
      const steps = Math.max(1, Math.ceil(dt / 0.04));
      const walker = input.tick(dt / steps, motion.matches);
      for (let i = 1; i < steps; i++) input.tick(dt / steps, motion.matches);
      audio?.update(walker);
      if (pending) {
        if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(pending);
        pending = null;
        if (submitted && captures >= 2 && !dirty) budget.measure(performance.now() - submitted, fullPixels, scale);
      }
      const yaw = walker.yaw;
      const pitch = walker.pitch + walker.roll * 0.37;
      const x = walker.x + walker.sway * 0.019 * Math.cos(yaw);
      const z = walker.z - walker.sway * 0.019 * Math.sin(yaw);
      const moved =
        Math.abs(eye.position.x - x) +
          Math.abs(eye.position.z - z) +
          Math.abs(eye.position.y - walker.height) +
          Math.abs(eye.rotation.x - pitch) +
          Math.abs(eye.rotation.y - yaw) >
        0.00015;
      if (moved) lastMove = now;
      const still = now - lastMove;
      const nextScale = still > 420 ? 1 : budget.scale;
      if (scale !== nextScale) {
        scale = nextScale;
        dirty = true;
      }
      const capture = moved || dirty || (!motion.matches && now - lastFrame > (budget.scale === 1 ? 48 : 155));
      if (!capture && (still > 3400 || now - lastFrame < 70)) return;
      // A reused projection still follows the world points of the treads.
      // Refresh on a fast turn to keep the mirror frustum covering the view.
      const refreshMirror =
        dirty ||
        (moved &&
          (scale > 0.76 ||
            captures % 2 === 0 ||
            Math.abs(reflectedYaw - yaw) + Math.abs(reflectedPitch - pitch) > 0.095));
      if (dirty) resize();
      eye.position.set(x, walker.height, z);
      eye.rotation.set(pitch, yaw, walker.roll, "YXZ");
      const time = motion.matches ? 0 : now * 0.001;
      submitted = capture ? performance.now() : 0;
      if (capture) {
        for (const { mesh, from, to } of streets) mesh.visible = z >= from && z <= to;
        world.animate(time);
        river(time, eye);
        // Prime city buffers and the static HDR river reflection on the first
        // frame, when both are still occluded by the upper buildings.
        if (captures === 0 && riverGroup) riverGroup.visible = true;
        mirror.uniforms.seconds.value = time;
        if (refreshMirror) {
          mirror.reflect(renderer, eye);
          reflectedPitch = pitch;
          reflectedYaw = yaw;
        }
        film.capture(world.scene, eye);
        captures++;
      }
      film.present(eye, Math.min(0.48, (now - lastFrame) * 0.001), time);
      pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      lastFrame = now;
      if (!ready) {
        ready = true;
        controls.ready();
      }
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
      audio?.visible(!document.hidden);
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
  return { toggleSound, dispose: shutdown, toggle: input.toggle, reset: input.reset };
}

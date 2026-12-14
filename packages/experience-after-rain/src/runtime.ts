import { Mesh, PerspectiveCamera, Texture, WebGLRenderer, type Material } from "three";
import { connect, type Controls } from "./input";
import { RenderBudget, viewport } from "./render/budget";
import { createCameraPipeline } from "./render/camera";
import { lightMaterials, loadLighting } from "./render/lighting";
import { loadReflections } from "./render/reflections";
import { createRoad } from "./render/road";
import { buildWorld } from "./scene";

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
    if (!(mesh instanceof Mesh)) return;
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((m) => materials.add(m));
    else materials.add(mesh.material);
  });
  materials.forEach((material) => {
    for (const value of Object.values(material)) if (value instanceof Texture) maps.add(value);
    material.dispose();
  });
  maps.add(world.sky.material.uniforms.clouds?.value);
  for (const group of Object.values(world.surfaces)) {
    for (const value of Object.values(group)) if (value instanceof Texture) maps.add(value);
  }
  for (const texture of maps) texture.dispose();
}

export function start(canvas: HTMLCanvasElement, stick: HTMLElement, controls: Controls) {
  let closed = false;
  let frameId = 0;
  const release: (() => void)[] = [];
  function shutdown() {
    closed = true;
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
  const input = connect(canvas, stick, controls);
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
    renderer.debug.onShaderError = () => {
      throw new Error("The graphics driver could not compile the street shaders.");
    };
    release.push(() => renderer.dispose());
    canvas.addEventListener("webglcontextlost", contextLost);
    release.push(() => canvas.removeEventListener("webglcontextlost", contextLost));

    const [world, radiance, reflections] = await Promise.all([buildWorld(), loadLighting(), loadReflections()]);
    if (closed) {
      disposeStreet(world);
      radiance.dispose();
      reflections.dispose();
      return;
    }
    release.push(
      () => disposeStreet(world),
      () => radiance.dispose(),
      () => reflections.dispose()
    );
    const eye = new PerspectiveCamera(70, 1, 0.045, 145);
    lightMaterials(world, radiance, reflections);
    const road = createRoad(world, world.road, radiance);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const film = createCameraPipeline(renderer, sampleCount(gl));
    release.push(road.dispose, film.dispose);

    let dirty = true;
    let scale = 1;
    const budget = new RenderBudget();
    let fullPixels = 0;
    let pending: WebGLSync | null = null;
    let submitted = 0;
    let ready = false;
    let captures = 0;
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
      road.resize(width, height);
      dirty = false;
    }
    const observer = new ResizeObserver(() => {
      dirty = true;
      budget.reset();
    });
    observer.observe(canvas);
    release.push(
      () => observer.disconnect(),
      () => gl.deleteSync(pending)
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
      const capture = moved || dirty || (!motion.matches && budget.scale === 1 && now - lastFrame > 78);
      if (!capture && (still > 3400 || now - lastFrame < 70)) return;
      const refreshMirror = dirty || moved;
      if (dirty) resize();
      eye.position.set(x, walker.height, z);
      eye.rotation.set(pitch, yaw, walker.roll, "YXZ");
      const time = motion.matches ? 0 : now * 0.001;
      submitted = capture ? performance.now() : 0;
      if (capture) {
        if (refreshMirror) road.reflect(renderer, eye);
        road.update(time);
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
  return { dispose: shutdown, toggle: input.toggle, reset: input.reset };
}

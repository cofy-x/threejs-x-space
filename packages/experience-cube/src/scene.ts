import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createDirector, type View } from "./camera";
import { createCharacter } from "./character";
import type { Playback } from "./playback";
import { createCaustics, lightSurfaces } from "./optics/caustics";
import { createLight } from "./optics/light";
import { createParticles } from "./optics/particles";
import { createPost } from "./optics/post";
import { createFootprint } from "./optics/shadows";
import { createPuzzle } from "./puzzle";
import { createReef } from "./reef";
import { createTentacles } from "./tentacles";
import { createPose } from "./timeline";
import { CAPTURE_EDGE, captureSize, createRenderScale } from "./viewport";

const OCTO_URL = new URL("./assets/octo.glb", import.meta.url).href;

export interface SceneControls {
  capture: () => Promise<Blob>;
  setView: (view: View) => void;
  orbit: (horizontal: number, vertical: number, scale?: number) => void;
}

interface SceneEvents {
  ready: (controls: SceneControls) => void;
  progress: () => void;
  free: () => void;
  failure: (message: string) => void;
}

function disposeSource(group: T.Group) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    for (const value of Object.values(material))
      if (value instanceof T.Texture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) {
    texture.dispose();
    if (typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap)
      texture.image.close();
  }
}

function imageBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
      "image/png",
    );
  });
}

/** One WebGL lifetime per route visit, including cancellation during async loading. */
export function mountScene(canvas: HTMLCanvasElement, player: Playback, events: SceneEvents) {
  const cleanup: (() => void)[] = [];
  type StopReason = "failure" | "unmount";
  let stopped: StopReason | undefined;
  let frame = 0;
  let last = 0;

  function dispose(reason: StopReason) {
    if (stopped) return;
    stopped = reason;
    cancelAnimationFrame(frame);
    while (cleanup.length) cleanup.pop()?.();
  }
  function fail(error: unknown) {
    if (stopped) return;
    dispose("failure");
    player.pause();
    console.error("Could not render Octo's Cube.", error);
    events.failure(
      error instanceof Error && error.message.includes("WebGL")
        ? "WebGL 2 could not render the reef. Check hardware acceleration and try again."
        : "The reef could not be loaded. Check your connection and try again.",
    );
  }

  async function start() {
    const mobile = matchMedia("(pointer: coarse)").matches || canvas.clientWidth < 720;
    const camera = new T.PerspectiveCamera(30, 1, 0.055, 80);
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!context) throw new Error("WebGL 2 is unavailable");
    const renderer = new T.WebGLRenderer({ canvas, context, alpha: false });
    cleanup.push(() => {
      renderer.dispose();
      // Retry creates a fresh canvas. A development effect restart can
      // reuse a connected, healthy one, so leave its context intact.
      if ((stopped === "failure" || !canvas.isConnected) && !context.isContextLost())
        renderer.forceContextLoss();
    });
    // Three logs link failures and continues drawing. Surface them after the
    // pass so the player never reports a partially drawn scene as ready.
    let shaderError: Error | undefined;
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      const log = [
        gl.getProgramInfoLog(program),
        gl.getShaderInfoLog(vertex),
        gl.getShaderInfoLog(fragment),
      ];
      shaderError ??= new Error(["WebGL shader failed", ...log].filter(Boolean).join("\n"));
    };
    const lost = (event: Event) => {
      event.preventDefault();
      fail(new Error("WebGL context was lost"));
    };
    canvas.addEventListener("webglcontextlost", lost);
    cleanup.push(() => canvas.removeEventListener("webglcontextlost", lost));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    const hdr = renderer.extensions.has("EXT_color_buffer_float");
    const scene = new T.Scene();
    const waves = createCaustics(mobile, hdr);
    cleanup.push(waves.dispose);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [source, reef] = await Promise.all([
      loader.loadAsync(OCTO_URL).then(({ scene }) => {
        if (stopped) disposeSource(scene);
        else cleanup.push(() => disposeSource(scene));
        return scene;
      }),
      createReef(mobile).then((result) => {
        if (stopped) result.dispose();
        else cleanup.push(result.dispose);
        return result;
      }),
    ]);
    if (stopped) return;
    scene.add(reef.root);
    const light = createLight(renderer, scene, waves, mobile, hdr);
    cleanup.push(light.dispose);
    const post = createPost(renderer, camera, light.sun, waves, mobile, hdr);
    cleanup.push(post.dispose);
    const character = createCharacter(source);
    cleanup.push(character.dispose);
    const arms = createTentacles(character.armMaterial, mobile);
    cleanup.push(arms.dispose);
    const puzzle = createPuzzle(arms.pads);
    cleanup.push(puzzle.dispose);
    const particles = createParticles(waves, mobile);
    cleanup.push(particles.dispose);
    scene.add(character.root, arms.root, puzzle.root);
    const footprint = createFootprint(reef.root, arms.root, mobile, puzzle.root.position);
    cleanup.push(footprint.dispose);
    lightSurfaces(scene, waves);
    const director = createDirector(
      camera,
      canvas,
      reef.root.userData.cameraObstacles ?? [],
      events.free,
    );
    cleanup.push(director.dispose);
    const sample = createPose();
    let sequence = player.moves;
    puzzle.setSequence(sequence.scramble, sequence.solution);

    let width = 0,
      height = 0;
    let currentScale = 0;
    let resizePending = false;
    const renderScale = createRenderScale(mobile);
    // Moving a window between displays can change DPR without a CSS resize.
    const preferredScale = (dt = 0) =>
      renderScale(width, height, devicePixelRatio, player.moving, dt);
    const lastPosition = new T.Vector3();
    const lastRotation = new T.Quaternion();
    let renderedTime = -1;
    let renderedLight = -1;
    let renderedFov = 0;
    let lastProgress = 0;

    function setBuffer(w: number, h: number) {
      renderer.setSize(w, h, false);
      post.resize(w, h);
      renderedTime = -1;
    }
    function resize() {
      resizePending = false;
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      const resized = w !== width || h !== height;
      if (resized) {
        width = w;
        height = h;
        director.resize(width, height);
      }
      currentScale = preferredScale();
      const nextWidth = Math.max(1, Math.round(width * currentScale));
      const nextHeight = Math.max(1, Math.round(height * currentScale));
      if (resized || canvas.width !== nextWidth || canvas.height !== nextHeight)
        setBuffer(nextWidth, nextHeight);
    }
    resize();
    // ResizeObserver runs after animation callbacks. Resizing the WebGL
    // buffer there clears the just-drawn frame before the browser paints it.
    // Keep the old image until we can resize and redraw in the same frame.
    const observer = new ResizeObserver(() => {
      resizePending = true;
    });
    observer.observe(canvas);
    cleanup.push(() => observer.disconnect());

    // A download can arrive between an input event and the next animation
    // frame. Sample the same state for both paths without advancing on export.
    let pose = sample(sequence.solution, player.time, player.ambient);
    let lens = director.update(pose, 0, player.reduced);

    function syncPose(dt: number) {
      if (sequence !== player.moves) {
        sequence = player.moves;
        puzzle.setSequence(sequence.scramble, sequence.solution);
        renderedTime = -1;
      }
      pose = sample(sequence.solution, player.time, player.ambient);
      lens = director.update(pose, dt, player.reduced);
    }

    function draw(dt: number) {
      puzzle.update(pose);
      arms.update(pose);
      character.update(pose);
      reef.update(pose.ambient);
      footprint.update(renderer);
      post.render(scene, lens, pose.ambient, dt);
      particles.render(renderer, camera, post.depth, lens.distance, pose);
      if (shaderError) throw shaderError;
    }

    function capture() {
      const gl = renderer.getContext();
      if (
        gl.isContextLost() ||
        renderer.capabilities.maxTextureSize < CAPTURE_EDGE ||
        gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) < CAPTURE_EDGE
      )
        throw new Error("4K exceeds the available drawing buffer");
      // Full screen and orientation changes can precede ResizeObserver.
      resize();
      syncPose(0);
      const w = canvas.width,
        h = canvas.height;
      try {
        setBuffer(...captureSize(width, height));
        if (gl.drawingBufferWidth !== canvas.width || gl.drawingBufferHeight !== canvas.height)
          throw new Error("The browser reduced the 4K drawing buffer");
        draw(0);
        if (gl.isContextLost()) throw new Error("WebGL context was lost during capture");
        return imageBlob(canvas);
      } finally {
        setBuffer(w, h);
        if (!gl.isContextLost()) draw(0);
        last = 0;
      }
    }

    let painted = false;
    function animate(now: number) {
      if (stopped) return;
      frame = requestAnimationFrame(animate);
      if (document.hidden) {
        last = 0;
        return;
      }
      try {
        const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
        last = now;
        if (resizePending || currentScale !== preferredScale(dt)) resize();
        const advancing = player.playing;
        player.advance(dt);
        syncPose(dt);

        // Paused and reduced-motion frames can sleep while HTML stays active.
        if (
          player.time !== renderedTime ||
          pose.ambient !== renderedLight ||
          camera.position.distanceToSquared(lastPosition) > 1e-11 ||
          Math.abs(camera.fov - renderedFov) > 1e-4 ||
          1 - Math.abs(camera.quaternion.dot(lastRotation)) > 1e-12
        ) {
          draw(dt);
          renderedTime = player.time;
          renderedLight = pose.ambient;
          renderedFov = camera.fov;
          lastPosition.copy(camera.position);
          lastRotation.copy(camera.quaternion);
        }
        if (!painted) {
          painted = true;
          // Start the controls' idle timer only once the first frame has
          // reached the compositor, including on slow shader compilations.
          requestAnimationFrame(() => {
            if (!stopped)
              events.ready({ capture, setView: director.setView, orbit: director.orbit });
          });
        }
        if (advancing && (!player.playing || now - lastProgress >= 80)) {
          events.progress();
          lastProgress = now;
        }
      } catch (error) {
        fail(error);
      }
    }
    frame = requestAnimationFrame(animate);
  }

  frame = requestAnimationFrame(() => {
    void start().catch(fail);
  });
  return () => dispose("unmount");
}

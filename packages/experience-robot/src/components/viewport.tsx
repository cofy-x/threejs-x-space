import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, memo, useCallback, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { PerspectiveCamera } from "three";
import { stage, type Stage } from "../render/stage";
import type { Director } from "../state/director";
import { travelLayer } from "./travel";

interface Props {
  director: Director;
}

// The canvas only receives a finished, opaque frame. All depth and MSAA
// belong to offscreen targets. Preserve an idle first frame across WebKit
// composites without continuously redrawing the scene.
const options = {
  antialias: false,
  alpha: false,
  depth: false,
  stencil: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
} as const;
const unavailable = "WebGL 2 could not start. Check hardware acceleration or try another browser.";

class GraphicsBoundary extends Component<Props & { children: ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.director.fail(new Error(unavailable));
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function BayScene({ director, travel }: Props & { travel: ReturnType<typeof travelLayer> }) {
  const { camera, gl, scene } = useThree();
  const ref = useRef<Stage | null>(null);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const lost = (event: Event) => {
      event.preventDefault();
      director.contextLost();
    };
    const visibility = () => {
      if (document.hidden) director.send({ type: "pause" });
    };
    const runtime = (ref.current = stage(gl, scene, camera, director));
    gl.domElement.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      gl.domElement.removeEventListener("webglcontextlost", lost);
      runtime.dispose();
      ref.current = null;
    };
  }, [director, camera, gl, scene]);
  useFrame(({ size }, delta) => {
    const rig = ref.current?.frame(delta, size.width, size.height);
    if (rig) travel.draw(rig, director.current, camera, size.width, size.height);
  }, 1);
  return null;
}

// Keep the R3F root independent of timecode and control updates.
export const Viewport = memo(function Viewport({ director }: Props) {
  const travel = useMemo(travelLayer, []);
  // Canvas configures the renderer asynchronously after its first measurement.
  // Check the actual canvas first, while errors can still reach our boundary.
  // Three.js reuses the same context and creation attributes.
  const prepare = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      try {
        if (canvas.getContext("webgl2", options)) return;
      } catch {
        // A blocked graphics context can throw instead of returning null.
      }
      director.fail(new Error(unavailable));
    },
    [director],
  );
  return (
    <GraphicsBoundary director={director}>
      <Canvas
        ref={prepare}
        dpr={1}
        flat
        shadows="percentage"
        gl={options}
        camera={{ fov: 33, near: 0.034, far: 318, position: [4, 2, 5] }}
        fallback={<p role="alert">Hangar 04 requires WebGL 2.</p>}
      >
        <BayScene director={director} travel={travel} />
      </Canvas>
      {travel.element}
    </GraphicsBoundary>
  );
});

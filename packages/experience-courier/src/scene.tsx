import { memo, useLayoutEffect, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import type { Journey } from "./journey";
import { pixelRatio } from "./render/quality";
import type { View } from "./render/camera";
import { createWorld, disposeSet, loadSet } from "./world";

export interface SceneProps {
  journey: Journey;
  view: View;
  guide: RefObject<HTMLButtonElement | null>;
  onReady: () => void;
  onFail: (message: string) => void;
  onProgress: (amount: number) => void;
  leavePhoto: () => void;
}
function World({ journey, view, guide, onReady, onFail, onProgress, leavePhoto }: SceneProps) {
  const { camera, gl, scene, setDpr } = useThree();
  const world = useRef<ReturnType<typeof createWorld> | null>(null);
  const shown = useRef(false);
  useLayoutEffect(() => {
    if (!(camera instanceof T.PerspectiveCamera)) return;
    let stopped = false;
    const failed = () => {
      if (!stopped) onFail("A parcel went missing in the clouds. Try loading the scenery again.");
    };
    const lost = (event: Event) => {
      event.preventDefault();
      onFail("The graphics connection was interrupted. Reload the islands to reconnect.");
    };
    gl.domElement.addEventListener("webglcontextlost",lost);
    const id = requestAnimationFrame(() => {
      void loadSet((n) => { if (!stopped) onProgress(n); }).then((assets) => {
        if (stopped) { disposeSet(assets); return; }
        try {
          world.current = createWorld({ journey, view, camera, gl, scene, guide: () => guide.current, leavePhoto },assets);
        } catch (cause) {
          disposeSet(assets);
          console.warn("Could not assemble the postal route.", cause);
          failed();
        }
      }, failed);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(id);
      gl.domElement.removeEventListener("webglcontextlost",lost);
      world.current?.dispose();
      world.current = null;
      shown.current = false;
    };
  }, [journey,view,guide,camera,gl,scene,onFail,onProgress,leavePhoto]);
  useFrame(({ size, viewport }, raw) => {
    const set = world.current;
    if (!set) return;
    const dpr = pixelRatio(size.width, size.height, window.devicePixelRatio || 1, set.level);
    if (Math.abs(viewport.dpr - dpr) > .035) setDpr(dpr);
    try {
      set.draw(shown.current ? raw : .001);
    } catch (error) {
      console.warn("Could not draw the islands.", error);
      onFail("The islands could not be drawn on this device. Try reloading the scene.");
      return;
    }
    if (!shown.current) {
      shown.current = true;
      onReady();
    }
  }, 1);
  return null;
}

// Keep React task and clock updates from reconfiguring the adaptive pixel
// ratio. Resetting the drawing buffer between two frames flashes clear sky.
export const CourierScene = memo(function CourierScene(props: SceneProps) {
  return (
    <Canvas
      camera={{ position: [-8,5,10], near: .08, far: 240, fov: 42 }}
      shadows="soft"
      dpr={[1,1.5]}
      gl={{ alpha: false, antialias: false, powerPreference: "high-performance" }}
      fallback={<div role="alert">Clockwork Courier needs a browser with WebGL 2.</div>}
    >
      <World {...props} />
    </Canvas>
  );
});

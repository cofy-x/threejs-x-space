import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Player } from "../player";
import { present } from "./presenter";

function canRender() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch { return false; }
}

function Renderer({ player, retry }: { player: Player; retry: () => void }) {
  const gl = useThree(s => s.gl);
  const ref = useRef<ReturnType<typeof present> | undefined>(undefined);
  const quality = player.quality;
  useEffect(() => {
    const screen = present(gl,player);
    ref.current = screen;
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      player.fail("Graphics interrupted. Waiting for the display to recover.");
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", retry);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", retry);
      ref.current = undefined;
      screen.dispose();
    };
  },[gl,player,quality,retry]);
  useFrame(({ size },dt) => { ref.current?.frame(size.width,size.height,dt); },1);
  return null;
}

const gl = { antialias: false, stencil: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" as const };

export function Stage({ player, retry }: { player: Player; retry: () => void }) {
  const [supported] = useState(canRender);
  useEffect(() => {
    if (!supported) player.fail("WebGL 2 is unavailable. Enable graphics acceleration or use a WebGL 2 browser.", "reload");
  },[player,supported]);
  if (!supported) return null;
  return (
    <Canvas className="opus-stage" dpr={1} gl={gl} aria-label={`Interactive three-dimensional study of ${player.entry.object}`}>
      <Renderer player={player} retry={retry} />
    </Canvas>
  );
}

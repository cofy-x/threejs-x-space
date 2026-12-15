import type { PerspectiveCamera, Scene, WebGLRenderer, WebGLRenderTarget } from "three";
import type { Draws } from "./machine";

// Three's compileAsync keeps polling material properties after disposal.
// Wait on the live programs instead, including the moving finish, and
// stop before touching the context again if this load was superseded.
export async function prepareMaterials(
  gl: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  frame: WebGLRenderTarget,
  signal: AbortSignal,
  preview?: Pick<Draws, "previewMaterials">,
) {
  // Program keys depend on the destination colour space. Both the scene
  // and the mirror render in linear light. Only the final pass uses sRGB.
  const target = gl.getRenderTarget();
  gl.setRenderTarget(frame);
  try {
    if (preview) {
      preview.previewMaterials(true);
      try {
        gl.compile(scene, camera);
      } finally {
        preview.previewMaterials(false);
      }
    }
    gl.compile(scene, camera);
  } finally {
    gl.setRenderTarget(target);
  }

  const gpu = gl.getContext();
  const parallel = gpu.getExtension("KHR_parallel_shader_compile");
  if (!parallel) return;
  while (!signal.aborted) {
    if (gpu.isContextLost()) throw new Error("Graphics context lost while preparing the materials.");
    const waiting = gl.info.programs?.some(
      ({ program }) => program && !gpu.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
    );
    if (!waiting) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

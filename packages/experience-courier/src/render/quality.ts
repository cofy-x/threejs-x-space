import type { WebGLRenderer } from "three";

// Keep the area limit effective on a large external monitor as well as on a
// high-DPI phone. Text and controls stay at the browser's native resolution.
export function pixelRatio(width: number, height: number, device: number, quality: number) {
  const budget = 920_000 + quality * 2_200_000;
  return Math.min(device, 1.32 + .68 * quality, Math.sqrt(budget / Math.max(1, width * height)));
}

// A browser may support renderable floating point color but only offer
// multisampling on other formats. Query each attachment once at startup.
export function sampleCount(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  function supported(format: number): Int32Array {
    return gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? new Int32Array();
  }
  const color = supported(gl.RGBA16F);
  const depth = supported(gl.DEPTH_COMPONENT24);
  for (const count of [4, 2]) if (color.includes(count) && depth.includes(count)) return count;
  return 0;
}

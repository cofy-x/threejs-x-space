import { WebGLRenderTarget, type WebGLRenderer } from "three";

export async function exportPhoto(
  gl: WebGLRenderer,
  compose: (target: WebGLRenderTarget) => void,
  name: string,
) {
  const w = 3840,
    h = 2160;
  if (gl.capabilities.maxTextureSize < w) throw new Error("This device cannot make a 4K render target.");
  const target = new WebGLRenderTarget(w, h, { depthBuffer: false });
  const pixels = new Uint8Array(w * h * 4);
  try {
    compose(target);
    await gl.readRenderTargetPixelsAsync(target, 0, 0, w, h, pixels);
  } finally {
    gl.setRenderTarget(null);
    target.dispose();
  }
  if (gl.getContext().isContextLost()) throw new Error("Graphics memory unavailable.");
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("PNG encoding unavailable.");
  // WebGL rows start at the bottom. Flip in place to avoid a second
  // 31.6 MiB array while the canvas backing store is also resident.
  const stride = w * 4;
  const row = new Uint8Array(stride);
  for (let y = 0; y < h / 2; y++) {
    const top = y * stride;
    const bottom = (h - 1 - y) * stride;
    row.set(pixels.subarray(top, top + stride));
    pixels.copyWithin(top, bottom, bottom + stride);
    pixels.set(row, bottom);
  }
  const image = new ImageData(new Uint8ClampedArray(pixels.buffer), w, h);
  ctx.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("4K image could not be encoded.");
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = name + ".png";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
}

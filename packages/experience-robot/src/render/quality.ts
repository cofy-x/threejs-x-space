import type { WebGLRenderer } from "three";
import type { Quality, Settings } from "../state/director";

const budgets = {
  High: { pixels: 3_300_000, ratio: 1.64, min: 0.64, samples: 4 },
  Balanced: { pixels: 1_715_000, ratio: 1.38, min: 0.55, samples: 2 },
  Performance: { pixels: 912_000, ratio: 1, min: 0.5, samples: 0 },
};

export function softwareDevice(gl: WebGLRenderer) {
  const gpu = gl.getContext();
  const ext = gpu.getExtension("WEBGL_debug_renderer_info");
  const name: string = ext ? gpu.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
  return /swiftshader|llvmpipe|software rasterizer|lavapipe/i.test(name);
}

// A 2x request on a device offering only 4x silently consumes four samples.
// Both attachments must resolve at the same supported count.
function supportedSamples(gl: WebGLRenderer, hdr: boolean) {
  const gpu = gl.getContext();
  if (!("getInternalformatParameter" in gpu)) return [];
  const counts = (format: number) => {
    const list: Int32Array | null = gpu.getInternalformatParameter(gpu.RENDERBUFFER, format, gpu.SAMPLES);
    return Array.from(list ?? []);
  };
  const depth = counts(gpu.DEPTH_COMPONENT24);
  return counts(hdr ? gpu.RGBA16F : gpu.RGBA8).filter((n) => n > 1 && depth.includes(n));
}

export function previewChanges(last: Settings, state: Settings) {
  return (
    last.sequence.t !== state.sequence.t ||
    last.sequence.explode !== state.sequence.explode ||
    (last.drawer === "Photo" &&
      state.drawer === "Photo" &&
      (last.exposure !== state.exposure ||
        last.focal !== state.focal ||
        last.focus !== state.focus ||
        last.aperture !== state.aperture))
  );
}

// Sound and status changes do not invalidate an otherwise idle frame.
export function sameImage(last: Settings | undefined, state: Settings) {
  if (!last) return false;
  if (last === state) return true;
  for (const key of Object.keys(state) as (keyof Settings)[]) {
    if (key !== "sound" && key !== "volume" && key !== "notice" && last[key] !== state[key]) return false;
  }
  return true;
}

export class Budget {
  readonly software: boolean;
  private readonly samples: number[];
  private factor = 1;
  private frames = 0;
  private seconds = 0;
  constructor(gl: WebGLRenderer, hdr: boolean) {
    this.software = softwareDevice(gl);
    this.samples = supportedSamples(gl, hdr);
  }
  observe(delta: number) {
    if (!(delta > 0) || delta > 1 || this.software) return;
    this.seconds += Math.min(delta, 0.25);
    this.frames++;
    if (this.seconds >= 1.21 && this.frames >= 9) {
      const fps = this.frames / this.seconds;
      if (fps < 34) this.factor = Math.max(0.5, this.factor - 0.132);
      if (fps > 55) this.factor = Math.min(1, this.factor + 0.066);
      this.seconds = this.frames = 0;
    }
  }
  resolution(width: number, height: number, quality: Quality, active: boolean) {
    const budget = budgets[quality];
    const travelling = this.software && active;
    const pixels = travelling
      ? quality === "High"
        ? 525000
        : quality === "Balanced"
          ? 329000
          : 176000
      : budget.pixels;
    // At 4K the pixel budget is already below devicePixelRatio. Apply the
    // adaptive reduction to that capped size so a slow frame still helps.
    let ratio = Math.min(window.devicePixelRatio || 1, budget.ratio, Math.sqrt(pixels / (width * height)));
    let tier = quality;
    let limit = budget.samples;
    if (travelling) {
      limit = 0;
      tier = "Performance";
    } else if (active) {
      ratio *= Math.max(budget.min, this.factor);
      if (this.factor < 0.94) limit = 0;
      if (this.factor < 0.8) tier = quality === "High" ? "Balanced" : "Performance";
    }
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    // Spend the same attachment budget on a smaller, stationary phone image.
    if (!active && quality === "Balanced" && w * h * 2 <= budget.pixels) limit = 4;
    const samples = Math.max(0, ...this.samples.filter((n) => n <= limit));
    return { w, h, samples, tier };
  }
}

import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { Quality } from "../contract";
import { doubleExposure } from "./dissolve";
import * as lens from "./lens";

export interface Dissolve {
  expose(weight: number, interior: () => void): void;
  release(): void;
  dispose(): void;
}

interface Exposure {
  focus: number;
  aperture: number;
  ev: number;
  auto: boolean;
  effects: boolean;
  still: boolean;
  grade: number;
  seconds: number;
  delta: number;
}

function samples(gl: T.WebGLRenderer, hdr: boolean, quality: Quality) {
  const ctx = gl.getContext() as WebGL2RenderingContext;
  const available = (format: number): Int32Array =>
    ctx.getInternalformatParameter(ctx.RENDERBUFFER, format, ctx.SAMPLES) ?? new Int32Array();
  const color = available(hdr ? ctx.RGBA16F : ctx.SRGB8_ALPHA8);
  const depth = available(ctx.DEPTH24_STENCIL8);
  if (quality === "performance") return 0;
  return Math.max(0, ...color.filter(n => depth.includes(n) && n <= 4));
}

export function optics(renderer: T.WebGLRenderer, quality: Quality) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const small = () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const depth = new T.DepthTexture(1, 1, T.UnsignedInt248Type, undefined, undefined, undefined,
    T.NearestFilter, T.NearestFilter, undefined, T.DepthStencilFormat);
  const multi = samples(renderer, hdr, quality);
  const plate = new T.WebGLRenderTarget(1, 1, {
    type, samples: multi, depthTexture: depth, stencilBuffer: true,
    generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  });
  const soft = small();
  if (!hdr) {
    // Encode only the 8-bit image storage. WebGL decodes samples back to
    // linear light for lens passes, preserving shadow detail in dark sets.
    plate.texture.colorSpace = soft.texture.colorSpace = T.SRGBColorSpace;
  }
  let current = small(), next = small();
  const quad = new FullScreenQuad();
  const uniforms = {
    plate: { value: plate.texture }, depth: { value: depth },
    pixel: { value: new T.Vector2() }, clip: { value: new T.Vector2() }, gate: { value: new T.Vector2() },
    principal: { value: new T.Vector2() },
    focus: { value: 1 }, iris: { value: 0 }, grade: { value: 1 },
    history: { value: current.texture }, reading: { value: next.texture }, adapt: { value: 1 },
    soft: { value: soft.texture }, seconds: { value: 0 }, ev: { value: 0 }, fx: { value: 1 },
    edgeFilter: { value: 0 }, exposureAuto: { value: 1 }, previous: { value: new T.Matrix4() }, motion: { value: 0 },
  };
  const high = quality === "high";
  const fast = quality === "performance";
  const pass = (source: string, final = false) => new T.ShaderMaterial({
    vertexShader: lens.vertex, fragmentShader: source,
    uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: final,
    defines: {
      DISK: high ? 32 : 17, SAMPLES: high ? 16 : fast ? 5 : 10,
      ...(fast ? { ECONOMY: 1 } : {}),
    },
  });
  const meter = pass(lens.meter), gather = pass(lens.gather), finish = pass(lens.finish, true);
  const previous = new T.Matrix4();
  let initialized = false, remaining = 0;
  function draw(material: T.ShaderMaterial, output: T.WebGLRenderTarget | null) {
    quad.material = material;
    renderer.setRenderTarget(output);
    quad.render(renderer);
  }
  function read(weight: number) {
    uniforms.adapt.value = weight;
    uniforms.history.value = current.texture;
    uniforms.reading.value = next.texture;
    draw(meter, next);
    [current, next] = [next, current];
  }
  return {
    hdr,
    begin(width: number, height: number, economy: boolean) {
      uniforms.plate.value = plate.texture;
      uniforms.depth.value = depth;
      const desired = economy ? 0 : multi;
      if (plate.samples !== desired) {
        if (plate.width===width && plate.height===height) plate.dispose();
        plate.samples=desired;
      }
      uniforms.edgeFilter.value = desired===0 ? 1 : 0;
      plate.setSize(width, height);
      uniforms.pixel.value.set(1 / width, 1 / height);
      renderer.setRenderTarget(plate);
    },
    dissolve(proof: T.WebGLRenderTarget): Dissolve {
      const pair = doubleExposure(plate, draw);
      pair.warm(proof);
      return {
        release: pair.release,
        dispose: pair.dispose,
        expose(weight: number, interior: () => void) {
          pair.hold();
          renderer.setRenderTarget(plate);
          interior();
          const merged = pair.combine(weight);
          uniforms.plate.value = merged.texture;
          uniforms.depth.value = merged.depthTexture ?? depth;
        },
      };
    },
    reset() { initialized = false; remaining = 0; },
    // A stop can restore full resolution in one frame. Give the meter time
    // to leave the previous shot, reusing the last HDR and defocus buffers.
    // Fade the old reading to zero before the renderer goes fully idle.
    settle(delta: number) {
      if (!remaining || delta <= 0) return;
      const step = Math.min(.12, delta, remaining);
      read(1 - (1 - step / remaining) ** 2);
      remaining -= step;
      draw(finish, null);
    },
    develop(camera: T.PerspectiveCamera, exposure: Exposure) {
      const { focus, aperture, seconds, effects, still, delta, auto, grade, ev } = exposure;
      const matrix = camera.projectionMatrix.elements;
      uniforms.principal.value.set(matrix[8],matrix[9]);
      const slope = 1 / matrix[5];
      uniforms.gate.value.set(slope * camera.aspect, slope);
      uniforms.clip.value.set(camera.near, camera.far);
      uniforms.focus.value = focus;
      uniforms.seconds.value = seconds;
      uniforms.grade.value = grade;
      uniforms.ev.value = ev;
      uniforms.fx.value = effects ? 1 : 0;
      uniforms.iris.value = effects && !fast ? aperture * .021 / Math.max(.16, slope * 2.7) : 0;
      uniforms.exposureAuto.value = auto ? 1 : 0;
      remaining = initialized && still && auto ? .42 : 0;
      read(initialized ? 1 - Math.exp(-Math.min(.1, delta) * 1.9) : 1);
      if (uniforms.iris.value > .00001) {
        soft.setSize(Math.ceil(plate.width / 2), Math.ceil(plate.height / 2));
        draw(gather, soft);
      }
      uniforms.previous.value.copy(previous).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      uniforms.motion.value = initialized && effects && !still && !fast && delta > 0 && delta < .1
        ? Math.min(.42, .009 / delta) : 0;
      previous.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      initialized = true;
      draw(finish, null);
    },
    dispose() {
      quad.dispose();
      for (const item of [plate, soft, current, next, meter, gather, finish]) item.dispose();
    },
  };
}

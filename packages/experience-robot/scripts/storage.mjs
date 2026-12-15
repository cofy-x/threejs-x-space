// A separate, untimed survey. Reading WebGL bindings during a timed run
// would introduce synchronization stalls. Only wrap the survey's context.
export function storageSurvey(gpu) {
  const live = new Map();
  let total = 0;
  let peak = 0;
  let failure;

  function observe(method, callback) {
    const original = gpu[method].bind(gpu);
    gpu[method] = (...args) => {
      const result = original(...args);
      // The renderer may catch an upload exception internally. Propagate
      // survey errors at readout instead of returning a partial byte count.
      if (!failure && !gpu.isContextLost()) {
        try {
          callback(...args);
        } catch (error) {
          failure = error;
        }
      }
      return result;
    };
  }

  function record(object, type, size) {
    if (!object) return;
    total += size - (live.get(object)?.size ?? 0);
    peak = Math.max(peak, total);
    if (size) live.set(object, { type, size });
    else live.delete(object);
  }

  for (const name of ["Buffer", "Texture", "Renderbuffer"]) {
    observe("delete" + name, (object) => record(object, name, 0));
  }

  observe("bufferData", (target) => {
    const binding = {
      [gpu.ARRAY_BUFFER]: gpu.ARRAY_BUFFER_BINDING,
      [gpu.ELEMENT_ARRAY_BUFFER]: gpu.ELEMENT_ARRAY_BUFFER_BINDING,
      [gpu.PIXEL_PACK_BUFFER]: gpu.PIXEL_PACK_BUFFER_BINDING,
      [gpu.PIXEL_UNPACK_BUFFER]: gpu.PIXEL_UNPACK_BUFFER_BINDING,
      [gpu.UNIFORM_BUFFER]: gpu.UNIFORM_BUFFER_BINDING,
    }[target];
    if (!binding) throw new Error("Unknown buffer target.");
    record(gpu.getParameter(binding), "buffers", gpu.getBufferParameter(target, gpu.BUFFER_SIZE));
  });

  // Logical payload of formats used by the hangar. Budget four bytes for
  // a 24-bit depth attachment. Fail visibly if a new layout needs auditing.
  function bytes(format) {
    switch (format) {
      case gpu.RGBA32F:
        return 16;
      case gpu.RGBA16F:
        return 8;
      case gpu.RGBA:
      case gpu.RGBA8:
      case gpu.SRGB8_ALPHA8:
      case gpu.DEPTH_COMPONENT24:
      case gpu.DEPTH_COMPONENT32F:
      case gpu.R32UI:
        return 4;
      case gpu.DEPTH_COMPONENT16:
        return 2;
      default:
        throw new Error(`Unsupported WebGL format 0x${format.toString(16)}.`);
    }
  }

  function renderbuffer(target, format, width, height) {
    const samples = gpu.getRenderbufferParameter(target, gpu.RENDERBUFFER_SAMPLES);
    const size = width * height * Math.max(1, samples) * bytes(format);
    record(gpu.getParameter(gpu.RENDERBUFFER_BINDING), "renderbuffers", size);
  }
  observe("renderbufferStorage", renderbuffer);
  observe("renderbufferStorageMultisample", (target, _, ...args) => renderbuffer(target, ...args));

  function texture(target, levels, format, w, h, d = 1) {
    const cube = target === gpu.TEXTURE_CUBE_MAP;
    const binding = {
      [gpu.TEXTURE_CUBE_MAP]: gpu.TEXTURE_BINDING_CUBE_MAP,
      [gpu.TEXTURE_2D]: gpu.TEXTURE_BINDING_2D,
      [gpu.TEXTURE_3D]: gpu.TEXTURE_BINDING_3D,
      [gpu.TEXTURE_2D_ARRAY]: gpu.TEXTURE_BINDING_2D_ARRAY,
    }[target];
    if (!binding) throw new Error("Unknown texture target.");
    let texels = 0;
    for (let level = 0; level < levels; level++) {
      texels += w * h * d;
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      if (target === gpu.TEXTURE_3D) d = Math.max(1, d >> 1);
    }
    record(gpu.getParameter(binding), "textures", texels * bytes(format) * (cube ? 6 : 1));
  }
  observe("texStorage2D", texture);
  observe("texStorage3D", texture);
  // Three uses texImage for the initial one-texel placeholders.
  observe("texImage2D", (target, level, format, ...args) => {
    if (level) return;
    if (target >= gpu.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gpu.TEXTURE_CUBE_MAP_NEGATIVE_Z) {
      target = gpu.TEXTURE_CUBE_MAP;
    }
    const size = args.length === 3 ? [args[2].width, args[2].height] : args;
    texture(target, 1, format, size[0], size[1]);
  });
  observe("texImage3D", (target, level, format, w, h, d) => {
    if (!level) texture(target, 1, format, w, h, d);
  });

  return {
    resetPeak() {
      peak = total;
    },
    read() {
      if (failure) throw failure;
      const allocated = { buffers: 0, textures: 0, renderbuffers: 0 };
      for (const { type, size } of live.values()) allocated[type] += size;
      return { ...allocated, total, peak };
    },
  };
}

export async function inspectStorage(survey, gl, runtime, director, width, height, check) {
  const gpu = gl.getContext();
  const samples = [];
  survey.resetPeak();
  for (const [name, t, playing, adaptive] of [
    ["still", 0.5, false, false],
    ["full", 0.55, true, false],
    ["moving", 0.6, true, true],
    ["rest", 1, false, false],
  ]) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    check();
    director.set({ sequence: { ...director.current.sequence, t, playing } });
    runtime.draw(width, height, playing ? 1 / 30 : 0, playing, adaptive);
    gpu.readPixels(0, 0, 1, 1, gpu.RGBA, gpu.UNSIGNED_BYTE, new Uint8Array(4));
    check();
    if (gpu.getError() !== gpu.NO_ERROR) throw new Error("WebGL reported a storage error.");
    const { calls, triangles, textures, geometries, width: w, height: h } = director.telemetry;
    samples.push({
      name,
      t,
      calls,
      triangles,
      textures,
      geometries,
      width: w,
      height: h,
      bytes: survey.read(),
    });
  }
  return samples;
}

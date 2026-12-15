import * as T from "three";

export function reflections(gl: T.WebGLRenderer, panorama: T.DataTexture) {
  if (!gl.extensions.has("EXT_color_buffer_float") && !gl.extensions.has("EXT_color_buffer_half_float")) {
    const texture = filterPanorama(panorama);
    return { texture, dispose: () => texture.dispose() };
  }
  const generator = new T.PMREMGenerator(gl);
  try {
    return generator.fromEquirectangular(panorama);
  } finally {
    generator.dispose();
  }
}

// WebGL 2 can sample RGBA16F on devices which cannot attach it to a framebuffer.
// Supply a small CPU-filtered CubeUV map there, retaining the actual light stage.
// The atlas uses Three.js's six face directions, a one-texel gutter, and a final
// strip of 16 px faces for rough metals. No additional source image is needed.
export function filterPanorama(source: T.DataTexture) {
  const { width, height, data } = source.image;
  const linear = Float32Array.from(data as Uint16Array, T.DataUtils.fromHalfFloat);
  const faceSize = 128;
  const stride = 3 * faceSize;
  const atlas = new Uint16Array(stride * 4 * faceSize * 4);
  const normal = new T.Vector3(), tangent = new T.Vector3(), bitangent = new T.Vector3();
  const direction = new T.Vector3();
  const alpha = T.DataUtils.toHalfFloat(1);

  function faceNormal(face: number, u: number, v: number) {
    switch (face) {
      case 0: return normal.set(1, v, u);
      case 1: return normal.set(-u, 1, -v);
      case 2: return normal.set(-u, v, 1);
      case 3: return normal.set(-1, v, -u);
      case 4: return normal.set(-u, -1, v);
      default: return normal.set(u, v, -1);
    }
  }

  // Stratify a Gaussian in angle, rotating successive samples by the golden angle.
  const spread = [0, 1/64, 1/32, 1/16, .125, .215, .35, .446, .526, .582];
  spread.forEach((sigma,level) => {
    const size = Math.max(16,faceSize >> level);
    const count = level===0 ? 1 : level<3 ? 12 : level<5 ? 36 : 96;
    const kernel = Array.from({ length:count },(_,i)=>{
      const r = Math.min(Math.PI/2,sigma*Math.sqrt(-2*Math.log(1-(i+.5)/count)));
      const a = i*Math.PI*(3-Math.sqrt(5));
      return new T.Vector3(Math.sin(r)*Math.cos(a), Math.sin(r)*Math.sin(a), Math.cos(r));
    });
    for (let f=0; f<6; f++) {
      const x = (f%3)*size + Math.max(0,level-3)*48;
      const y = 4*(faceSize-size) + (f>2 ? size : 0);
      for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
        faceNormal(f,(2*i+1-size)/(size-2),(2*j+1-size)/(size-2)).normalize();
        tangent.set(-normal.z,0,normal.x).normalize();
        bitangent.crossVectors(normal,tangent);
        let r=0, g=0, b=0;
        for (const k of kernel) {
          direction.copy(normal).multiplyScalar(k.z).addScaledVector(tangent,k.x).addScaledVector(bitangent,k.y);
          // RGBELoader keeps the north pole in the first row of its typed array.
          const row = Math.floor(height*Math.acos(T.MathUtils.clamp(direction.y,-1,1))/Math.PI);
          const col = Math.floor(width*(.5+Math.atan2(direction.z,direction.x)/(2*Math.PI)));
          const p = 4*(Math.min(row,height-1)*width + col%width);
          r+=linear[p] ?? 0; g+=linear[p+1] ?? 0; b+=linear[p+2] ?? 0;
        }
        const q = 4*((y+j)*stride+x+i);
        atlas[q] = T.DataUtils.toHalfFloat(r/count);
        atlas[q+1] = T.DataUtils.toHalfFloat(g/count);
        atlas[q+2] = T.DataUtils.toHalfFloat(b/count);
        atlas[q+3] = alpha;
      }
    }
  });
  const result = new T.DataTexture(atlas,stride,4*faceSize,T.RGBAFormat,T.HalfFloatType);
  result.mapping = T.CubeUVReflectionMapping;
  result.colorSpace = T.LinearSRGBColorSpace;
  result.minFilter = result.magFilter = T.LinearFilter;
  result.needsUpdate = true;
  return result;
}

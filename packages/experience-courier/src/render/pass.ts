import * as T from "three";

// A single triangle avoids a shared diagonal and covers the whole target.
export function screen(geometry: T.BufferGeometry, fragmentShader: string, uniforms: Record<string, T.IUniform>) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 texel;
      void main() {
        texel = position.xy * .5 + .5;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export function triangle() {
  return new T.BufferGeometry().setAttribute(
    "position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
}

export function buffer(hdr: boolean) {
  return new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: false,
  });
}

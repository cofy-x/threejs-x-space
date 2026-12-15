import {
  DataTexture,
  FloatType,
  Matrix4,
  RGBAFormat,
  ShaderMaterial,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";

const vertexShader = /* glsl */ `
  #include <common>
  #include <batching_pars_vertex>
  #include <skinning_pars_vertex>
  uniform sampler2D uBefore;
  uniform mat4 uPreviousCamera;
  varying vec4 vBefore;
  varying vec4 vNow;
  void main() {
    #ifdef USE_SKINNING
      float id = skinIndex.x;
      mat4 current = getBoneMatrix(id);
    #else
      float id = getIndirectIndex(gl_DrawID);
      mat4 current = getBatchingMatrix(id);
    #endif
    int i = int(id);
    mat4 previous = mat4(texelFetch(uBefore,ivec2(0,i),0),
                         texelFetch(uBefore,ivec2(1,i),0),
                         texelFetch(uBefore,ivec2(2,i),0),
                         texelFetch(uBefore,ivec2(3,i),0));
    vBefore = uPreviousCamera * previous * vec4(position,1.);
    vNow = projectionMatrix * modelViewMatrix * current * vec4(position,1.);
    gl_Position = vNow;
  }
`;

// The render target only covers the moving shell. A is zero in the
// background, where the compositor reconstructs camera velocity from depth.
const fragmentShader = /* glsl */ `
  varying vec4 vBefore;
  varying vec4 vNow;
  void main() {
    vec2 velocity = vNow.xy / vNow.w - vBefore.xy / max(.001,vBefore.w);
    gl_FragColor = vec4(.5 + 4.5 * velocity, 0., 1.);
  }
`;

export function motionBuffer(matrices: readonly Matrix4[]) {
  const target = new WebGLRenderTarget();
  const data = new Float32Array(matrices.length * 16);
  const before = new DataTexture(data, 4, matrices.length, RGBAFormat, FloatType);
  const prior = new Matrix4();
  const shader = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uBefore: { value: before }, uPreviousCamera: { value: prior } },
  });
  let valid = false;
  return {
    prior,
    target,
    sample(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, moving: boolean) {
      // Layer 1 contains only the opaque batch, with the same stable ids.
      const active = moving && valid;
      if (active) {
        const saved = camera.layers.mask;
        camera.layers.set(1);
        scene.overrideMaterial = shader;
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        scene.overrideMaterial = null;
        camera.layers.mask = saved;
      }
      return active;
    },
    remember(camera: PerspectiveCamera) {
      valid = true;
      for (let i = 0; i < matrices.length; i++) {
        matrices[i]?.toArray(data, i * 16);
      }
      before.needsUpdate = true;
      prior.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    },
    dispose() {
      shader.dispose();
      target.dispose();
      before.dispose();
    },
  };
}
export type Motion = ReturnType<typeof motionBuffer>;

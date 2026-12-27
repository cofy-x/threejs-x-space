import * as T from "three";

// The main HDR pass is complete (including the optional MSAA resolve).
// Copy the lit colour and eye distance together, so the lake can reject
// refracted samples that land on a foreground railing or boat.
export function refraction(mobile: boolean) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  const pass = new T.Scene();
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const inputs = {
    colour: { value: null as T.Texture | null },
    depthMap: { value: null as T.Texture | null },
    planes: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    uniforms: inputs,
    vertexShader: /* glsl */ `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 st;
      uniform sampler2D colour;
      uniform sampler2D depthMap;
      uniform vec2 planes;
      void main(){
        float z = texture2D(depthMap,st).r;
        float eyeDepth = min(250.,planes.x/max(.000001,planes.y-z));
        gl_FragColor = vec4(texture2D(colour,st).rgb,eyeDepth);
      }
    `,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  pass.add(quad);
  const uniforms = {
    bed: { value: target.texture },
    screenSize: { value: new T.Vector2() },
  };
  return {
    uniforms,
    composite(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, waterScene: T.Scene, extent: number) {
      const frame = renderer.getRenderTarget();
      if (!frame?.depthTexture) return;
      const scale = Math.min(0.72, (mobile ? 580 : 1024) / Math.max(frame.width, frame.height));
      target.setSize(Math.ceil(frame.width * scale), Math.ceil(frame.height * scale));
      target.scissorTest = true;
      target.scissor.set(0, 0, target.width, Math.ceil(target.height * extent));
      uniforms.screenSize.value.set(frame.width, frame.height);
      inputs.colour.value = frame.texture;
      inputs.depthMap.value = frame.depthTexture;
      const ratio = camera.far / (camera.far - camera.near);
      inputs.planes.value.set(camera.near * ratio, ratio);
      const clear = renderer.autoClear;
      try {
        renderer.autoClear = false;
        renderer.setRenderTarget(target);
        renderer.render(pass, ortho);
        renderer.setRenderTarget(frame);
        renderer.render(waterScene, camera);
      } finally {
        renderer.autoClear = clear;
        renderer.setRenderTarget(frame);
      }
    },
    dispose() {
      material.dispose();
      quad.geometry.dispose();
      target.dispose();
    },
  };
}

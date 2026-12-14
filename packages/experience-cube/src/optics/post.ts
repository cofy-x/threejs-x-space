import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { Caustics } from "./caustics";
import { bokeh, finish, meter } from "./lens";
import { underwater, volume } from "./volume";

export interface Focus {
  distance: number;
  aperture: number;
  band: number;
}

// MAX_SAMPLES can describe an RGBA8 buffer even when the HDR target
// cannot be multisampled. Both attachments must support the same count.
export function sceneSamples(gl: WebGLRenderingContext | WebGL2RenderingContext, hdr: boolean) {
  if (!("getInternalformatParameter" in gl)) return 0;
  const supported = (format: number): Int32Array =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? new Int32Array();
  const depth = supported(gl.DEPTH_COMPONENT24);
  const color = supported(hdr ? gl.RGBA16F : gl.RGBA8);
  return Math.max(0, ...color.filter((n) => n <= 4 && depth.includes(n)));
}

function pass(fragmentShader: string, uniforms: Record<string, T.IUniform>, mobile: boolean) {
  return new T.ShaderMaterial({
    vertexShader: `varying vec2 st;
    void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader,
    uniforms,
    defines: {
      RAY_STEPS: mobile ? 10 : 18,
      CONTACT_STEPS: mobile ? 7 : 14,
      DISK_STEPS: mobile ? 10 : 20,
    },
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
  });
}

export function createPost(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
  waves: Caustics,
  mobile: boolean,
  hdr: boolean,
) {
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const target = () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const plate = new T.WebGLRenderTarget(1, 1, {
    type,
    samples: mobile ? 0 : sceneSamples(renderer.getContext(), hdr),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const transport = target();
  const image = target();
  image.texture.generateMipmaps = true;
  image.texture.minFilter = T.LinearMipmapLinearFilter;
  const soft = target();
  let previous = target();
  let next = target();
  const quad = new FullScreenQuad();
  const texel = new T.Vector2(1, 1);
  const tanHalfFov = new T.Vector2();
  const common = {
    depths: { value: plate.depthTexture },
    plate: { value: plate.texture },
    texel: { value: texel },
    clipPlanes: { value: new T.Vector2(camera.near, camera.far) },
    cameraWorld: { value: camera.matrixWorld },
    tanHalfFov: { value: tanHalfFov },
  };
  const sunDepth = { value: null as T.Texture | null };
  const focalDistance = { value: 5 };
  const aperture = { value: 1 };
  const sharpBand = { value: 0 };
  const radius = { value: 1 };
  const adaptation = { value: 1 };
  const history = { value: previous.texture };
  const exposure = { value: next.texture };
  const seconds = { value: 0 };
  const scattering = pass(
    volume,
    {
      ...common,
      ...waves.uniforms,
      sunDepth,
      lightProjection: { value: sun.shadow.matrix },
    },
    mobile,
  );
  const compose = pass(
    underwater,
    {
      ...common,
      focalDistance,
      aperture,
      sharpBand,
      transport: { value: transport.texture },
    },
    mobile,
  );
  const samples = { image: { value: image.texture }, texel: common.texel, radius };
  const focus = pass(bokeh, samples, mobile);
  const adapt = pass(meter, { ...samples, adaptation, previous: history }, mobile);
  const output = pass(
    finish,
    { ...samples, seconds, exposure, soft: { value: soft.texture } },
    mobile,
  );
  let metered = false;

  function draw(material: T.ShaderMaterial, target: T.WebGLRenderTarget | null) {
    quad.material = material;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  }

  function resize(width: number, height: number) {
    const halfW = Math.max(1, Math.ceil(width / 2));
    const halfH = Math.max(1, Math.ceil(height / 2));
    plate.setSize(width, height);
    image.setSize(width, height);
    transport.setSize(halfW, halfH);
    soft.setSize(halfW, halfH);
    texel.set(1 / width, 1 / height);
    radius.value = Math.max(5, Math.min(width, height) * 0.016);
  }
  function render(scene: T.Scene, lens: Focus, elapsed: number, dt: number) {
    waves.render(renderer, elapsed);
    renderer.setRenderTarget(plate);
    renderer.render(scene, camera);
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    tanHalfFov.set(slope * camera.aspect, slope);
    sunDepth.value = sun.shadow.map?.texture ?? null;
    focalDistance.value = lens.distance;
    aperture.value = lens.aperture;
    sharpBand.value = lens.band;
    seconds.value = elapsed;
    draw(scattering, transport);
    draw(compose, image);
    draw(focus, soft);
    adaptation.value = metered ? 1 - Math.exp(-dt * 1.65) : 1;
    history.value = previous.texture;
    draw(adapt, next);
    exposure.value = next.texture;
    [previous, next] = [next, previous];
    metered = true;
    draw(output, null);
  }

  return {
    render,
    resize,
    depth: plate.depthTexture,
    dispose() {
      quad.dispose();
      for (const item of [
        plate,
        transport,
        image,
        soft,
        previous,
        next,
        scattering,
        compose,
        focus,
        adapt,
        output,
      ])
        item.dispose();
    },
  };
}

import * as T from "three";
import { createClouds } from "./clouds";
import { sampleCount } from "./quality";
import { createLight } from "./lighting";
import { buffer, screen, triangle } from "./pass";
import mist from "./mist.glsl?raw";
import bounce from "./bounce.glsl?raw";
import print from "./print.glsl?raw";

const blur = `
  varying vec2 texel;
  uniform sampler2D source;
  uniform vec2 offset;
  uniform float threshold;
  vec3 tap(float x, float y) {
    vec3 sampleColor = texture2D(source, texel + vec2(x,y) * offset).rgb;
    float peak = max(max(sampleColor.r, sampleColor.g), sampleColor.b);
    return min(sampleColor,vec3(13.)) * smoothstep(threshold - .32, threshold + .84, peak);
  }
  void main() {
    vec3 sum = tap(-1.,-1.) + tap(1.,-1.) + tap(-1.,1.) + tap(1.,1.);
    sum += tap(0.,0.) * 4.;
    sum += (tap(1.,0.) + tap(-1.,0.) + tap(0.,1.) + tap(0.,-1.)) * 2.;
    gl_FragColor = vec4(sum * .0625,1.);
  }
`;

// Reconstruct both inscattering and transmittance before upsampling.
// The low-resolution light field can be integrated with fairly few steps.
const diffuse = `
  varying vec2 texel;
  uniform sampler2D mist;
  void main() {
    vec2 d = 1.18 / vec2(textureSize(mist,0));
    vec4 sum = vec4(0.);
    for (int x=-1; x<=1; x++) for (int y=-1; y<=1; y++) {
      float w = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
      sum += texture2D(mist,texel+d*vec2(x,y))*w;
    }
    gl_FragColor = sum * .0625;
  }
`;

const exposure = `
  uniform sampler2D source;
  uniform sampler2D previous;
  uniform float blend;
  uniform float dusk;
  void main() {
    float average = 0.;
    for(int y = 0; y < 6; y++) for(int x = 0; x < 6; x++){
      vec2 p = (vec2(x,y) + .5) / 6.;
      float luminance = dot(texture2D(source, p).rgb, vec3(.2126,.7152,.0722));
      average += log(clamp(luminance,.034,1.8));
    }
    float key = exp(average / 36.);
    float target = clamp(.92 * pow(.295 / key, .23),.76,1.19) - dusk * .072;
    float last = texture2D(previous, vec2(.5)).r;
    gl_FragColor = vec4(mix(last, target * .5, blend),0.,0.,1.);
  }
`;

export interface Photograph {
  focus: number;
  aperture: number;
  quality: number;
  time: number;
  dt: number;
  dusk: number;
  moving: boolean;
}

export function createFilm(gl: T.WebGLRenderer, scene: T.Scene, weather: T.Texture, detail: T.Texture) {
  const hdr = gl.extensions.has("EXT_color_buffer_float");
  const maxSamples = hdr ? sampleCount(gl) : 0;
  const resolveEdges = { value: false };
  const geometry = triangle();
  const originalMapping = gl.toneMapping;
  const originalExposure = gl.toneMappingExposure;
  const lighting = createLight(gl, scene, hdr);
  const sky = createClouds(geometry, hdr, weather, detail);
  scene.background = sky.texture;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = .91;
  const negative = buffer(hdr);
  negative.depthBuffer = true;
  negative.depthTexture = new T.DepthTexture(1, 1);
  const indirect = buffer(hdr), vapor = buffer(hdr), haze = buffer(hdr);
  const pyramid = [buffer(hdr), buffer(hdr), buffer(hdr), buffer(hdr)] as const;
  let a = buffer(hdr), b = buffer(hdr);
  const lit = { value: negative.texture }, depth = { value: negative.depthTexture };
  const pixel = new T.Vector2(), spacing = new T.Vector2(), inverseFocal = new T.Vector2();
  const planes = new T.Vector2(), size = new T.Vector2(), offset = new T.Vector2();
  const lensShift = new T.Vector2();
  const quality = { value: 1 }, focus = { value: 10 }, aperture = { value: 0 };
  const clock = { value: 0 }, dusk = { value: 0 }, reach = { value: .64 };
  const ambient = screen(geometry, bounce, {
    lit, depth, planes: { value: planes }, inverseFocal: { value: inverseFocal }, lensShift: { value: lensShift }, quality, reach,
  });
  const { sun } = lighting;
  const rays = new T.Matrix4(), sunDirection = new T.Vector3();
  const occluders: T.IUniform<T.Texture | null> = {value: null};
  const atmosphere = screen(geometry, mist, {
    depth, quality, clock, dusk, occluders, rayMatrix: {value: rays}, erosion: {value: sky.erosion},
    toSun: {value: sun.shadow.matrix}, sunColor: {value: sun.color}, towardsSun: {value: sunDirection},
  });
  const soften = screen(geometry, diffuse, { mist: {value: vapor.texture} });
  const source = { value: negative.texture }, threshold = { value: 1.2 };
  const downsample = screen(geometry, blur, { source, threshold, offset: { value: offset } });
  const blend = { value: 1 };
  const previous = { value: a.texture }, meter = { value: b.texture };
  const measure = screen(geometry, exposure, { source: lit, previous, blend, dusk });
  const develop = screen(geometry, print, {
    lit, depth, quality, focus, aperture, clock, dusk, meter, resolveEdges, planes: { value: planes },
    pixel: { value: pixel }, spacing: { value: spacing }, indirect: { value: indirect.texture },
    halo: { value: pyramid[1].texture }, glow: { value: pyramid[2].texture },
    wash: { value: pyramid[3].texture }, clouds: { value: sky.texture }, haze: { value: haze.texture },
  });
  develop.material.toneMapped = true;
  let initial = true;
  return {
    render(camera: T.PerspectiveCamera, frame: Photograph) {
      camera.updateMatrixWorld();
      quality.value = frame.quality;
      clock.value = frame.time;
      focus.value = frame.focus;
      dusk.value = frame.dusk;
      reach.value = Math.min(1.06, .48 + frame.focus * .016);
      gl.getDrawingBufferSize(size);
      const { x: w, y: h } = size;
      aperture.value = frame.aperture * Math.max(.8, h / 920);
      pixel.set(1 / w, 1 / h);
      planes.set(camera.near, 1 - camera.near / camera.far);
      const focal = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
      inverseFocal.set(focal * camera.aspect, focal);
      lensShift.fromArray(camera.projectionMatrix.elements, 8);

      sky.render(gl, camera, frame.time, frame.dusk, w, h, frame.quality);
      lighting.update(frame.time, frame.dusk, frame.quality, frame.focus, frame.moving);
      const samples = frame.quality >= .45 ? maxSamples : 0;
      resolveEdges.value = samples === 0;
      if (negative.samples !== samples) {
        negative.dispose();
        negative.samples = samples;
      }
      negative.setSize(w, h);
      gl.setRenderTarget(negative);
      gl.render(scene, camera);

      const ratio = .33 + .25 * frame.quality;
      indirect.setSize(Math.ceil(w * ratio), Math.ceil(h * ratio));
      spacing.set(1 / indirect.width, 1 / indirect.height);
      gl.setRenderTarget(indirect);
      gl.render(ambient, camera);

      if (frame.quality > .2) {
        const scale = .156 + frame.quality * .135;
        haze.setSize(Math.ceil(w * scale), Math.ceil(h * scale));
        vapor.setSize(haze.width,haze.height);
        occluders.value = sun.shadow.map?.texture ?? null;
        rays.copy(camera.matrixWorld).setPosition(0, 0, 0).multiply(camera.projectionMatrixInverse);
        sunDirection.subVectors(sun.position, sun.target.position).normalize();
        gl.setRenderTarget(vapor);
        gl.render(atmosphere,camera);
        gl.setRenderTarget(haze);
        gl.render(soften,camera);
      }

      // Keep exposure history on the GPU. No CPU readback stalls the frame.
      previous.value = a.texture;
      meter.value = b.texture;
      blend.value = initial ? 1 : 1 - Math.exp(-frame.dt * 1.46);
      initial = false;
      gl.setRenderTarget(b);
      gl.render(measure, camera);
      [a, b] = [b, a];

      let last = negative;
      for (const [i, level] of pyramid.entries()) {
        const scale = 1 / ((frame.quality < .25 ? 4 : 2) * 2 ** i);
        level.setSize(Math.ceil(w * scale), Math.ceil(h * scale));
        offset.set(1 / last.width, 1 / last.height).multiplyScalar(i ? 1.59 : 1.);
        threshold.value = i ? -1 : hdr ? 1.05 : .83;
        source.value = last.texture;
        gl.setRenderTarget(level);
        gl.render(downsample, camera);
        last = level;
      }
      gl.setRenderTarget(null);
      gl.render(develop, camera);
    },
    dispose() {
      gl.toneMapping = originalMapping;
      gl.toneMappingExposure = originalExposure;
      scene.background = null;
      lighting.dispose();
      sky.dispose();
      for (const pass of [develop, downsample, measure, ambient, atmosphere, soften]) pass.material.dispose();
      for (const target of [a, b, negative, indirect, vapor, haze, ...pyramid]) target.dispose();
      geometry.dispose();
    },
  };
}

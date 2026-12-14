import * as T from "three";
import weather from "../assets/weather.webp?url";
import wisps from "../assets/wisps.png?url";
import sky from "./sky.glsl?raw";
import { buffer, screen } from "./pass";
import { volume } from "./volume";
import { mountainPass } from "./ridges";

export const cloudUrls = [weather, wisps];

export function createClouds(geometry: T.BufferGeometry, hdr: boolean, atlas: T.Texture, wisps: T.Texture) {
  const march = buffer(hdr), target = buffer(hdr);
  const step = new T.Vector2();
  // A small tent reconstruction in linear radiance resolves the ray
  // stratification before the sky is enlarged to canvas resolution.
  const resolve = screen(geometry, `
    varying vec2 texel;
    uniform sampler2D light;
    uniform vec2 stepUV;
    void main() {
      vec3 sum = texture2D(light,texel).rgb * 4.;
      sum += texture2D(light,texel + stepUV).rgb;
      sum += texture2D(light,texel - stepUV).rgb;
      sum += texture2D(light,texel + vec2(stepUV.x,-stepUV.y)).rgb;
      sum += texture2D(light,texel - vec2(stepUV.x,-stepUV.y)).rgb;
      gl_FragColor = vec4(sum * .125,1.);
    }`, {light: { value: march.texture }, stepUV: { value: step }});
  const field = volume(atlas, "cloud");
  const erosion = volume(wisps, "detail");
  const peaks = mountainPass(hdr, erosion);
  const matrix = new T.Matrix4();
  const eye = new T.Vector3();
  const clock = { value: 0 };
  const dusk = { value: 0 };
  const quality = { value: 1 };
  const pass = screen(geometry, sky, {
    field: { value: field }, erosion: { value: erosion }, clock, dusk, quality,
    mountain: {value: peaks.texture},
    rayMatrix: { value: matrix }, eye: { value: eye },
  });
  const previous = new T.Matrix4();
  return {
    texture: target.texture,
    erosion,
    render(gl: T.WebGLRenderer, camera: T.PerspectiveCamera, t: number, evening: number,
           width: number, height: number, level: number) {
      const scale = Math.min(.62 + .13 * level, (620 + 630 * level) / Math.max(width, height));
      const w = Math.round(width * scale), h = Math.round(height * scale);
      matrix.copy(camera.matrixWorld).setPosition(0, 0, 0).multiply(camera.projectionMatrixInverse);
      if (w === target.width && h === target.height && eye.equals(camera.position)
        && level === quality.value && previous.equals(matrix) && Math.abs(clock.value - t) < .079 && dusk.value === evening) return;
      if (w !== target.width || h !== target.height || !previous.equals(matrix) || !eye.equals(camera.position))
        peaks.render(gl,camera,w,h);
      previous.copy(matrix);
      eye.copy(camera.position);
      clock.value = t;
      dusk.value = evening;
      quality.value = level;
      target.setSize(w, h);
      march.setSize(w, h);
      gl.setRenderTarget(march);
      gl.render(pass, camera);
      step.set(1 / w, 1 / h).multiplyScalar(.89 - .29 * level);
      gl.setRenderTarget(target);
      gl.render(resolve, camera);
    },
    dispose() {
      field.dispose();
      erosion.dispose();
      peaks.dispose();
      pass.material.dispose();
      resolve.material.dispose();
      march.dispose();
      target.dispose();
    },
  };
}

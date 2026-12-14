import * as T from "three";
import { buildWorld } from "../src/scene";
import { lane } from "../src/world";
import { loadLighting, lightMaterials } from "../src/render/lighting";

const [world, volume] = await Promise.all([buildWorld(), loadLighting()]);
lightMaterials(world, volume);

const renderer = new T.WebGLRenderer();
const cube = new T.WebGLCubeRenderTarget(192, { type: T.HalfFloatType });
const probe = new T.CubeCamera(0.05, 110, cube);
const panorama = new T.WebGLRenderTarget(512, 256);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const scene = new T.Scene();
const project = new T.ShaderMaterial({
  uniforms: { source: { value: cube.texture } },
  vertexShader: "void main() { gl_Position = vec4(position.xy,0.,1.); }",
  fragmentShader: `
    uniform samplerCube source;
    void main() {
      vec2 a = (gl_FragCoord.xy / vec2(512.,256.) - .5)*vec2(6.283185,3.141593);
      vec3 d = vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y));
      vec3 light = textureCube(source,d).rgb;
      gl_FragColor = vec4(sqrt(light/(1.+light)),1.);
    }
  `,
});
scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), project));
const canvas = document.createElement("canvas");
canvas.width = panorama.width;
canvas.height = panorama.height * 10;
const ctx = canvas.getContext("2d");
const pixels = new Uint8Array(512 * 256 * 4);
const row = new ImageData(new Uint8ClampedArray(pixels.buffer), 512, 256);
for (let k = 0; k < 10; k++) {
  const z = -36 + 6 * k;
  probe.position.set(lane(z), 2.3, z);
  probe.update(renderer, world.scene);
  renderer.setRenderTarget(panorama);
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(panorama, 0, 0, 512, 256, pixels);
  ctx.putImageData(row, 0, k * 256);
}
const link = document.createElement("a");
const button = document.querySelector("button");
canvas.toBlob(
  (blob) => {
    link.href = URL.createObjectURL(blob);
    link.download = "gloss.webp";
    button.disabled = false;
    button.onclick = () => link.click();
  },
  "image/webp",
  0.92
);
renderer.dispose();

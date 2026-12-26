import * as T from "three";

import { buildWorld } from "../src/scene";
import { skyShader } from "../src/render/sky";

// Render the same linear sky used by both the viewer and the road mirror.
function skySamples(sky) {
  const renderer = new T.WebGLRenderer();
  const target = new T.WebGLRenderTarget(128, 48, { type: T.FloatType });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const material = new T.ShaderMaterial({
    uniforms: sky.material.uniforms,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader:
      skyShader +
      `
      void main() {
        vec2 a = (gl_FragCoord.xy / vec2(128.,48.) - vec2(.5,0.)) * vec2(6.283185,1.570796);
        vec3 d = vec3(sin(a.x)*cos(a.y), sin(a.y), -cos(a.x)*cos(a.y));
        gl_FragColor = vec4(skyLight(d), 1.);
      }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  const samples = new Float32Array(128 * 48 * 4);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, 128, 48, samples);
  renderer.dispose();
  return samples;
}

// Per-face mean reflectance is sufficient for the indirect paths. Ignore
// sub-centimetre decals and thin leaf cards for the shadow test.
const means = new Map();
function baseColor(m) {
  if (means.has(m)) return means.get(m);
  const c = m.color.clone();
  if (m.map?.image && !m.map.isDataTexture && m.alphaTest === 0) {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(m.map.image, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    c.multiply(new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace));
  }
  means.set(m, c);
  return c;
}

function triangles(mesh, matrix, base) {
  const {
    index,
    attributes: { position: pos, color },
  } = mesh.geometry;
  const length = index ? index.count : pos.count;
  const data = new Float32Array(length * 4);

  const p = new T.Vector3();
  const tint = new T.Color();
  const sample = new T.Color();
  let end = 0;
  for (let i = 0; i < length; i += 3) {
    if (mesh.material.alphaTest > 0 && ((i / 6) | 0) % 7) continue;
    tint.setScalar(0);
    for (let j = i; j < i + 3; j++) {
      const v = index ? index.getX(j) : j;
      p.fromBufferAttribute(pos, v).applyMatrix4(matrix).toArray(data, end);
      end += 3;
      if (color) tint.add(sample.fromBufferAttribute(color, v));
    }
    if (color) tint.multiplyScalar(1 / 3).multiply(base);
    else tint.copy(base);
    tint.toArray(data, end);
    end += 3;
  }
  return data.subarray(0, end);
}

const { scene, lights, sky } = await buildWorld();
scene.updateMatrixWorld(true);
const header = [lights.length];
for (const l of lights) {
  header.push(...l.position, ...new T.Color(l.color), l.intensity, l.radius, ...(l.direction || [0, 0, 0]));
}
const binary = [new Float32Array(header), skySamples(sky)];
scene.traverse((m) => {
  if (!m.isMesh || !m.material.isMeshStandardMaterial || m.material.transparent) return;
  const base = baseColor(m.material);
  if (!m.isInstancedMesh) binary.push(triangles(m, m.matrixWorld, base));
  else {
    const matrix = new T.Matrix4(),
      color = new T.Color();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix);
      color.copy(base);
      if (m.instanceColor) {
        m.getColorAt(i, color);
        color.multiply(base);
      }
      binary.push(triangles(m, matrix.premultiply(m.matrixWorld), color));
    }
  }
});
// Low-albedo return from the depth of the canal.
binary.push(
  new Float32Array([
    -30, 0, -90, 30, 0, -90, -30, 0, 90, 0.06, 0.095, 0.08, 30, 0, 90, 30, 0, -90, -30, 0, 90, 0.06, 0.095,
    0.08,
  ]),
);
const link = document.createElement("a");
link.href = URL.createObjectURL(new Blob(binary, { type: "application/octet-stream" }));
link.download = "street.bin";
const button = document.querySelector("button");
button.disabled = false;
button.onclick = () => link.click();

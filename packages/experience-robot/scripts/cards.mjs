// Local Vite authoring page. Share the production lighting and finishes,
// then isolate the silhouette in an orthographic frame with an alpha channel.
import {
  Box3,
  HalfFloatType,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { rack } from "../src/state/sequence.ts";
import { loadBay, loadRig, reflectionRange } from "../src/render/assets.ts";
import { hangar } from "../src/render/hangar.ts";
import { machineDraws } from "../src/render/machine.ts";
import { createMetal } from "../src/render/metal.ts";

const gl = new WebGLRenderer({ alpha: true, premultipliedAlpha: false });
gl.setClearColor(0, 0);
const signal = new AbortController().signal;
const bay = await loadBay(signal);
const scene = new Scene();
const hall = hangar(gl, scene, bay);
// Store Three's full roughness pyramid in a single sRGB image. The runtime
// restores its linear range after the GPU decodes the texture.
const { width, height } = scene.environment.image;
const atlas = new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ map: scene.environment }));
atlas.material.color.setScalar(1 / reflectionRange);
gl.setSize(width, height, false);
gl.render(atlas, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
const file = gl.domElement.toDataURL("image/webp", 0.98);
if (!file.startsWith("data:image/webp")) throw new Error("This browser cannot export WebP.");
document.getElementById("reflections").href = file;
atlas.geometry.dispose();
atlas.material.dispose();

const metal = createMetal(bay);
for (const child of hall.group.children) {
  if (child instanceof Mesh || child === bay.hall) child.visible = false;
}

const camera = new OrthographicCamera(-2, 2, 1, -1, 0.05, 80);
const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
const matte = new ShaderMaterial({
  uniforms: { image: { value: target.texture } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D image;
    void main() {
      vec4 pixel = texture2D(image, vUv);
      vec3 c = pixel.rgb * .97;
      c = clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
      gl_FragColor = vec4(pow(c,vec3(1./2.2)),pixel.a);
    }
  `,
});
const quad = new Mesh(new PlaneGeometry(2, 2), matte);
quad.frustumCulled = false;
const output = new Scene();
output.add(quad);
const card = document.createElement("canvas");
const downsample = card.getContext("2d");

function frame(rig, direction, aspect) {
  const bounds = new Box3().setFromObject(rig.root, true);
  const center = bounds.getCenter(new Vector3());
  camera.position.copy(center).addScaledVector(direction.normalize(), 18);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const point = new Vector3();
  const matrix = new Matrix4();
  bounds.makeEmpty();
  for (const mesh of rig.meshes) {
    matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    const p = mesh.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      bounds.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(matrix));
    }
  }
  const size = bounds.getSize(new Vector3());
  bounds.getCenter(center);
  const half = Math.max(size.x / aspect, size.y) * 0.536;
  camera.left = center.x - half * aspect;
  camera.right = center.x + half * aspect;
  camera.top = center.y + half;
  camera.bottom = center.y - half;
  camera.updateProjectionMatrix();
}

for (const id of rack) {
  const rig = await loadRig(id, signal);
  const body = machineDraws(rig, metal);
  scene.add(body.group);
  hall.configure(id, "High", "Rainy hangar");
  for (const t of [0, 1]) {
    const [width, height] = t ? [276, 314] : [344, 150];
    body.update(t, 0, null, "near");
    hall.lamps(id, rig, metal.update(id, t, "Original finish", true), t * rig.duration);
    const angle = t ? new Vector3(id === "onyx" ? 0.912 : 0.433, 0.04, 1) : new Vector3(1, 0.075, 0.122);
    frame(rig, angle, width / height);
    target.setSize(width * 3, height * 3);
    gl.setSize(width * 3, height * 3, false);
    gl.shadowMap.needsUpdate = true;
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(output, camera);
    card.width = width;
    card.height = height;
    downsample.imageSmoothingQuality = "high";
    downsample.drawImage(gl.domElement, 0, 0, width, height);
    const link = document.createElement("a");
    link.href = card.toDataURL("image/webp", 0.91);
    link.download = id + (t ? "" : "-side") + ".webp";
    const thumbnail = document.createElement("img");
    thumbnail.src = link.href;
    thumbnail.alt = "";
    link.append(thumbnail, link.download);
    document.querySelector("main").append(link);
  }
  body.dispose();
}
hall.dispose();
metal.dispose();
quad.geometry.dispose();
matte.dispose();
target.dispose();
gl.dispose();

import * as T from "three";
import { lightCoordinates, sunDirection, type Caustics } from "./caustics";

// An infinitely distant water ceiling. Its bright Snell window is mainly
// visible in the eyes, bevels and upward-facing folds of skin.
function ceiling(waves: Caustics) {
  const material = new T.ShaderMaterial({
    uniforms: waves.uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 ray;
      void main(){
        ray = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      ${lightCoordinates}
      varying vec3 ray;
      void main(){
        vec3 v = normalize(ray);
        vec2 st = v.xz / max(.075,v.y);
        float sky = smoothstep(.055,.8,v.y);
        float swell = textureLod(causticMap, st * .65, 3.).r;
        float glint = textureLod(causticMap, st * 1.1, 1.).r;
        vec3 color = mix(vec3(.005, .12, .21), vec3(.018,.62,.74), sky);
        color += vec3(.42,.63,.72) * smoothstep(.59,.75,v.y+swell*.33) * (.65 + 2.7*glint);
        float sun = max(0.,dot(v, sunDirection));
        color += vec3(1.,.98,.88) * (pow(sun,90.) * 4. + pow(sun,1300.) * 22.);
        color += vec3(.68,.97,1.) * (.08 + sky) * smoothstep(.05,.48,glint);
        float sunward = smoothstep(.36,.76,sun) * smoothstep(.045,.245,v.y);
        color += vec3(.36,.6,.47) * sunward * (.38 + 2.6*glint);
        gl_FragColor = vec4(color,1.);
      }
    `,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 16), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 100;
  return mesh;
}

export function createLight(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  waves: Caustics,
  mobile: boolean,
  hdr: boolean,
) {
  const sky = ceiling(waves);
  const sun = new T.DirectionalLight("#ffdfb0", 4.45);
  sun.position.copy(sunDirection).multiplyScalar(14);
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { near: 3, far: 25, top: 4, bottom: -4, left: -4, right: 4 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.008;
  sun.shadow.bias = -0.00015;
  sun.castShadow = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const fill = new T.HemisphereLight("#c1ecf4", "#ffc287", 1.53);
  // The brightest patch of exposed sand is in front of the cube. A local
  // fill gives the labels and lower arm a gradient the fixed probe misses.
  const bounce = new T.PointLight("#ffe1b5", 7.2, 5.75);
  bounce.position.set(2.32, 1.55, 3.5);
  scene.add(sky, sun, sun.target, fill, bounce);
  let probe: T.WebGLRenderTarget | undefined;

  // Capture the illuminated, empty den before adding the moving animal.
  // Its real rocks, shell beds and sand return light into shadow via the
  // diffuse and rough specular levels of a linear half-float radiance probe.
  if (hdr) {
    waves.render(renderer, 0);
    const filter = new T.PMREMGenerator(renderer);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    try {
      probe = filter.fromScene(scene, 0.012, 0.05, 70, {
        position: new T.Vector3(0.13, 0.89, 0.72),
        size: mobile ? 64 : 128,
      });
      scene.environment = probe.texture;
      scene.environmentIntensity = 0.52;
      fill.intensity = 0.67;
    } finally {
      filter.dispose();
      renderer.shadowMap.autoUpdate = true;
    }
  }
  return {
    sun,
    dispose() {
      scene.environment = null;
      probe?.dispose();
      sun.shadow.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
    },
  };
}

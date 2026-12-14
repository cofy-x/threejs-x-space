import * as T from "three";
import { lightCoordinates, type Caustics } from "./caustics";
import type { Pose } from "../timeline";

export function createParticles(waves: Caustics, mobile: boolean) {
  let seed = 2721;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const drift = mobile ? 1900 : 4600;
  const count = drift + 105;
  const points = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (i < drift) {
      points.set([(random() - 0.5) * 14, random() * 6, random() * 15 - 8], i * 3);
      sizes[i] = 0.12 + 0.88 * random() ** 3;
    } else {
      points.set([(random() - 0.5) * 1.75, random() * 0.025, random() * 1.3 - 0.64], i * 3);
      sizes[i] = -random();
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(points, 3));
  geometry.setAttribute("size", new T.BufferAttribute(sizes, 1));
  const uniforms = {
    ...waves.uniforms,
    seconds: { value: 0 },
    screenHeight: { value: 900 },
    phase: { value: 0 },
    occluders: { value: null as T.Texture | null },
    invSize: { value: new T.Vector2() },
    focalPlane: { value: 5 },
    torque: { value: 0 },
    cube: { value: new T.Vector3() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `
      ${lightCoordinates}
      uniform float seconds, screenHeight, phase, torque, focalPlane;
      uniform vec3 cube;
      attribute float size;
      varying vec4 tint;
      void main(){
        vec3 p = position;
        float s = abs(size);
        float density;
        if(size > 0.){
          p += vec3(.17*sin(p.y*1.4 + seconds*.25), .12*cos(seconds*.3 + p.x), .08*sin(seconds*.49 + p.z));
          vec3 offset = p - cube;
          p += exp(-2.5*dot(offset,offset)) * vec3(-offset.y,offset.x,.21) * torque * .46;
          float sun = textureLod(causticMap, waveUV(p), 2.).r;
          density = (.05 + .85*smoothstep(.073,.4,sun)) * (.52+.48*s);
          tint.rgb = vec3(.86,1.,1.);
        }else{
          float t = clamp((phase - .34 - .14*s)*2.,0.,1.);
          float wake = sin(t*3.14159) * s;
          p.xz += vec2(.34,1.37) + vec2(.16,.12)*wake;
          p.y += wake * (.19+.17*cos(position.x*9.));
          density = .65*wake;
          tint.rgb = vec3(1.,.78,.5);
        }
        vec4 eye = modelViewMatrix * vec4(p,1.);
        float d = max(0.05,-eye.z);
        tint.a = (density + .11*(1.-smoothstep(.4,1.9,d))) * smoothstep(.18,.65,d) * (1.-smoothstep(6.,13.,d));
        float radius = screenHeight * (.0046 + .015*s) / d;
        float blur = abs(d-focalPlane)/d * .003 * screenHeight;
        tint.a *= .34 + .66*radius / (radius+blur);
        gl_PointSize = clamp(radius + blur, 1.25, screenHeight*.02);
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D occluders;
      uniform vec2 invSize;
      varying vec4 tint;
      void main(){
        if(gl_FragCoord.z > texture2D(occluders,gl_FragCoord.xy*invSize).x) discard;
        vec2 uv = gl_PointCoord - .5;
        gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(0.,.245,dot(uv,uv))));
      }
    `,
  });
  const root = new T.Points(geometry, material);
  root.frustumCulled = false;
  return {
    render(
      renderer: T.WebGLRenderer,
      camera: T.Camera,
      depth: T.DepthTexture | null,
      distance: number,
      pose: Pose,
    ) {
      const { width, height } = renderer.domElement;
      uniforms.occluders.value = depth;
      uniforms.invSize.value.set(1 / width, 1 / height);
      uniforms.focalPlane.value = distance;
      uniforms.seconds.value = pose.ambient;
      uniforms.screenHeight.value = height;
      uniforms.cube.value.copy(pose.cubePosition);
      uniforms.phase.value = pose.fraction;
      uniforms.torque.value = Math.sin(pose.turn * Math.PI) * (pose.move?.turns ?? 0);
      // Transparent flecks have their own depth of field. Blurring them at the
      // depth of the reef behind them would erase those crossing open water.
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      try {
        renderer.render(root, camera);
      } finally {
        renderer.autoClear = autoClear;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

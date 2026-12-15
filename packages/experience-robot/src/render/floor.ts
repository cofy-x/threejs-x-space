import {
  DoubleSide,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from "three";
import type { Bay } from "./assets";
import type { Lighting, Quality } from "../state/director";
import type { Events } from "./events";
import { rigidVertex } from "./rigid-batch";

const vertexShader = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec3 vPoint;
  varying vec4 vReflection;
  uniform mat4 uMirrorCamera;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position,1.);
    vec3 transformedNormal = normalMatrix * normal;
    #include <shadowmap_vertex>
    vPoint = worldPosition.xyz;
    vReflection = uMirrorCamera * worldPosition;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  varying vec3 vPoint;
  varying vec4 vReflection;
  uniform sampler2D uMirror;
  uniform sampler2D uContact;
  uniform sampler2D uGrain;
  uniform sampler2D uApron;
  uniform float uWash;
  uniform vec3 uJets[2];
  uniform float uTime;
  uniform float uHeight;
  uniform float uWet;
  uniform float uDay;
  uniform vec4 uRipples[4];

  vec2 impact(vec2 xy, vec4 event) {
    vec2 delta = xy-event.xy;
    float d = length(delta);
    float travel = d - (.91+.33*event.w)*event.z;
    float strength = (1.-smoothstep(.016,.46,abs(travel))) * event.w * exp(-event.z * 2.17);
    return delta / max(.032,d) * cos(58.*travel) * strength;
  }
  float contact(vec2 p) {
    if (any(greaterThan(abs(p),vec2(6.5)))) return 1.;
    vec2 uv = p/13. + .5;
    float near = textureLod(uContact,uv,1.6).r;
    float mid = textureLod(uContact,uv,3.4).r;
    float far = textureLod(uContact,uv,5.).r;
    return clamp(1.-.51*near*near-.47*mid-.18*far, .048, 1.);
  }

  void main() {
    vec2 xz = vPoint.xz;
    vec2 bay = mat2(.942755,.333487,-.333487,.942755)*xz;
    // Long lenses can look in from beyond a sectioned wall. Keep concrete
    // beneath the near field, with a hard return at the harbour threshold.
    if (bay.y < -24. && dot(xz,cameraPosition.xz) < .0) discard;
    vec3 eye = normalize(cameraPosition - vPoint);
    vec3 fine = texture2D(uGrain, xz*.353).rgb;
    vec3 delta = texture2D(uApron, xz*.05+.5).rgb;
    vec2 grid = abs(fract(bay/5.4)-.5)*5.4;
    float joint = 1.-smoothstep(.002,.013,min(grid.x,grid.y));
    float level = delta.r + .139*(fine.b-.5) - .08*joint;
    float pool = (1.-smoothstep(.409,.474,level)) * uWet;
    float damp = (1.-smoothstep(.41,.74,level)) * uWet;
    float oil = smoothstep(.664,.94,delta.b);
    vec2 slope = (fine.rg-.5)*mix(.53,.13,damp)*(1.-.87*pool);
    vec2 pulse = vec2(0.);
    for (int i=0; i<4; ++i) {
      if (uRipples[i].w>.0) pulse += impact(xz,uRipples[i]);
    }
    if (uWash>.0) {
      vec2 q = xz-uJets[xz.x > .0 ? 0 : 1].xz;
      float d = length(q);
      pulse += q * (sin(d*31.-uTime*47.+delta.g*5.) + .48*cos(d*13.-uTime*14.))
        * uWash * (1.-smoothstep(.28,3.1,d)) * .39;
    }
    slope += pulse * (.17 * damp + .036) * uWet;
    vec3 n = normalize(vec3(slope.x,1.,slope.y));
    float fresnel = pow(1.-clamp(dot(eye,n),.0,1.),4.);
    float sharp = clamp(.17+pool*.74+damp*.16+.18*oil+(.54-fine.b)*.36,.03,.99);
    float blur = max(.065,log2(uHeight/182.) + (1.-sharp)*4.27-1.91);
    vec2 uv = vReflection.xy / vReflection.w * .5 + .5;
    vec2 warp = vec2(dot(slope,vec2(eye.z,-eye.x)),dot(slope,eye.xz));
    uv += warp * vec2(.168,.522) * (1.-eye.y*.55);
    // A water film stretches light along the viewing axis. Sample both
    // sides of the projected footprint, with more spread at low angles.
    uv = clamp(uv,vec2(.005),vec2(.995));
    vec2 tap = vec2(.29,.33+.49*(1.-eye.y)) * exp2(blur) / vec2(textureSize(uMirror,0));
    vec3 reflected = textureLod(uMirror,uv,blur).rgb * .44;
    reflected += .28 * (textureLod(uMirror,uv+tap,blur).rgb + textureLod(uMirror,uv-tap,blur).rgb);
    float occlusion = contact(xz);
    float shadow = getShadowMask();
    float radius = length(xz);
    float beam = exp(-radius*radius*.015);
    vec3 sky = vec3(.64,.772,.951);
    vec3 field = sky * (.59+beam*.41) * (.61+.39*shadow) * (1.+uDay*.84);
    float aggregate = (.14+fine.b*fine.b*2.9)*(.23+delta.g*1.55);
    vec3 color = vec3(.068,.074,.079) * field * aggregate * (.89-.31*damp-.34*pool);
    color *= (1.-.39*joint) * (1.-.37*oil);
    // Milk of the cement and the water film have different grazing reflectance.
    float gloss = (.039+.37*fresnel) + (.05+.26*fresnel)*damp + (.127+.25*fresnel)*pool;
    color = mix(color,reflected,clamp(gloss,.0,.89));
    color *= mix(occlusion,1.,.23*pool);
    vec3 viewPos = (viewMatrix*vec4(vPoint,1.)).xyz;
    vec3 viewN = mat3(viewMatrix)*n;
    #if NUM_POINT_LIGHTS > 0
      for (int i=0; i<NUM_POINT_LIGHTS; ++i) {
        vec3 l = pointLights[i].position - viewPos;
        float distance2 = dot(l,l);
        float across = max(.0,dot(viewN,normalize(l)));
        float glint = max(.0,dot(viewN,normalize(normalize(l)-normalize(viewPos))));
        float hot = pow(glint,38.) + pow(glint,219.)*4.;
        color += pointLights[i].color / (.063+distance2) * (.072*across + .27*hot) *
          (1.-smoothstep(.87,4.,distance2)) * occlusion;
      }
    #endif
    color = mix(color,vec3(.015,.022,.038), smoothstep(7.,38.,radius)*.54);
    gl_FragColor = vec4(color,1.);
  }
`;

export function wetDeck(scene: Scene, bay: Bay, halfFloat: boolean) {
  const options = { generateMipmaps: true, minFilter: LinearMipmapLinearFilter };
  const mirror = new WebGLRenderTarget(1, 1, {
    ...options,
    ...(halfFloat ? { type: HalfFloatType } : {}),
  });
  const contact = new WebGLRenderTarget(512, 512, options);
  const ground = new OrthographicCamera(-6.5, 6.5, 6.5, -6.5, 0.017, 1.29);
  ground.position.set(0, -0.023, 0);
  ground.up.set(0, 0, 1);
  ground.lookAt(0, 1, 0);
  const occlusion = new MeshDepthMaterial({ side: DoubleSide });
  occlusion.onBeforeCompile = rigidVertex;
  const view = new PerspectiveCamera();
  const direction = new Vector3();
  const projection = new Matrix4();
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.lights),
    uMirror: { value: mirror.texture },
    uMirrorCamera: { value: projection },
    uContact: { value: contact.texture },
    uGrain: { value: bay.concrete },
    uApron: { value: bay.apron },
    uHeight: { value: 1 },
    uRipples: { value: Array.from({ length: 4 }, () => new Vector4()) },
    uJets: { value: [new Vector3(), new Vector3()] },
    uTime: { value: 0 },
    uWash: { value: 0 },
    uWet: { value: 1 },
    uDay: { value: 0 },
  };
  const floor = new Mesh(
    new PlaneGeometry(192, 192),
    new ShaderMaterial({
      lights: true,
      uniforms,
      vertexShader,
      fragmentShader,
    }),
  );
  floor.rotation.order = "YXZ";
  floor.rotation.set(-Math.PI / 2, 0.34, 0);
  floor.position.y = -0.002;
  floor.receiveShadow = true;
  scene.add(floor);
  return {
    update(events: Events, light: Lighting) {
      uniforms.uTime.value = events.seconds;
      uniforms.uRipples.value = events.rings;
      uniforms.uWash.value = events.wash;
      uniforms.uJets.value = events.jets;
      uniforms.uWet.value = light === "Rainy hangar" ? 1 : light === "Daylight inspection" ? 0.39 : 0.062;
      uniforms.uDay.value = Number(light === "Daylight inspection");
    },
    size(w: number, h: number, quality: Quality) {
      const ratio = quality === "High" ? 0.744 : quality === "Balanced" ? 0.49 : 0.32;
      mirror.setSize(Math.ceil(w * ratio), Math.ceil(h * ratio));
      uniforms.uHeight.value = mirror.height;
    },
    imprint(gl: WebGLRenderer) {
      floor.visible = false;
      const dirty = gl.shadowMap.needsUpdate;
      gl.shadowMap.needsUpdate = false;
      scene.overrideMaterial = occlusion;
      gl.setRenderTarget(contact);
      gl.render(scene, ground);
      scene.overrideMaterial = null;
      gl.shadowMap.needsUpdate = dirty;
      floor.visible = true;
    },
    reflect(gl: WebGLRenderer, camera: PerspectiveCamera) {
      view.position.copy(camera.position);
      view.position.y *= -1;
      camera.getWorldDirection(direction);
      direction.y *= -1;
      view.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      view.up.y *= -1;
      view.lookAt(direction.add(view.position));
      view.projectionMatrix.copy(camera.projectionMatrix);
      const matrix = view.projectionMatrix.elements;
      matrix[0] *= 0.88;
      matrix[5] *= 0.88;
      matrix[8] *= -1;
      view.updateMatrixWorld();
      projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
      floor.visible = false;
      gl.setRenderTarget(mirror);
      gl.render(scene, view);
      floor.visible = true;
    },
    dispose() {
      floor.removeFromParent();
      floor.material.dispose();
      floor.geometry.dispose();
      mirror.dispose();
      contact.dispose();
      occlusion.dispose();
    },
  };
}

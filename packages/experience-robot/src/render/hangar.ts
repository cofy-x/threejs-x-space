import {
  BackSide,
  Color,
  CubeUVReflectionMapping,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PMREMGenerator,
  PointLight,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import type { Lighting, Quality } from "../state/director";
import type { Machine } from "../state/sequence";
import { reflectionRange, type Bay } from "./assets";
import type { Rig } from "./rig";

const bayAngle = 0.34;
const chips: Record<Machine, number> = {
  vortex: 0xff5812,
  titan: 0xffab38,
  seraph: 0x6bdaff,
  onyx: 0xa365ff,
};

const hallVertex = /* glsl */ `
  varying vec3 vFlux;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec4 vStock;
  uniform float uSway;
  void main() {
    vec3 base = position;
    vStock = vec4(base,color.a);
    // Swing the four falls as a single pendulum around the drum axle.
    // The sheave block moves as one piece and the wire stays anchored.
    if (color.a < .17 && position.y < 10.56) {
      vec2 pivot = color.a < .06 ? vec2(-5.96,10.56) : vec2(4.833,10.56);
      float swing = uSway * (color.a < .06 ? 1. : -.81);
      vec2 rel = position.xy - pivot;
      float weight = 1.-smoothstep(9.4,10.56,base.y);
      vec2 arc = mat2(cos(swing), sin(swing), -sin(swing), cos(swing)) * rel;
      base.xy += (arc-rel)*weight;
    }
    vec4 world = modelMatrix * vec4(base,1.);
    vPoint = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vec3 c = color.rgb * color.rgb;
    vFlux = c / max(1.-c, vec3(.005));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const hallFragment = /* glsl */ `
  varying vec3 vFlux;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec4 vStock;
  uniform float uDay;
  uniform float uStudio;
  uniform float uTime;
  uniform sampler2D uWeather;

  void main() {
    vec3 origin = vec3(0.,3.,0.);
    vec3 eye = cameraPosition - origin;
    // From an external inspection camera, section the near wall or roof.
    if (dot(vPoint-origin,normalize(eye)) > 8.) discard;
    vec3 delta = cameraPosition - vPoint;
    float dist = length(delta);
    float shore = smoothstep(35.,62.,length(vPoint.xz));
    float textureWear = texture2D(uWeather,vec2(vPoint.x+vPoint.z,vPoint.y)*vec2(.048,.009)).g;
    float edge = pow(1.-abs(dot(normalize(vNormal),delta/dist)),4.);
    float watts = max(max(vFlux.r,vFlux.g),vFlux.b);
    float direct = smoothstep(.48,1.67,watts);
    vec3 radiance = vFlux * mix(.086+uDay*.57, .29, direct);
    radiance *= mix(.67+textureWear*.53, 1., direct);
    radiance += edge*vec3(.002,.004,.007) * (1.-shore);
    if(vStock.a > .4 && vStock.a < .9 && direct < .85) {
      // Rain and paint share a single weather map in the local sheet
      // coordinates. Thin vertical streaks build up below the window rail.
      vec2 wall = vStock.xy;
      float runoff = texture2D(uWeather, wall*vec2(.22,.018)).b;
      float bleed = smoothstep(.55,.79,runoff) * (.38+.62*smoothstep(.65,9.9,wall.y));
      float rust = smoothstep(.59,.83,textureWear+.061*runoff);
      radiance *= vec3(1.-.21*bleed,1.-.34*bleed,1.-.43*bleed);
      if (vStock.a < .61) {
        float fleck = texture2D(uWeather,wall*.441).r;
        float lift = smoothstep(.68,.752,.67*fleck+.37*runoff+.132*rust);
        radiance *= mix(vec3(.86,.92,1.),vec3(.269,.24,.19),lift)*(.86+.135*fleck);
      } else {
        radiance += vec3(.013,.005,.001)*rust;
      }
    }
    // The tide mesh sits below the sill. Project the warm quay lights
    // across the moving surface before integrating the harbour haze.
    if (vStock.a > .21 && vStock.a < .31 && vNormal.y > .999) {
      mat2 bay = mat2(.942755,.333487,-.333487,.942755);
      vec2 q = bay * vPoint.xz;
      vec2 view = bay * delta.xz;
      float swell = textureLod(uWeather,q*vec2(.038,.148)+uTime*vec2(.011,-.023),1.5).r;
      float ripple = textureLod(uWeather,q*vec2(.074,.326)+uTime*vec2(-.019,.048),2.).b;
      float wave = swell+ripple-1.;
      float x = q.x-(q.y+59.66)*view.x/max(.01,view.y)+wave*1.32;
      float lamp = abs(mod(x+25.,8.4)-4.2);
      float path = (1.-smoothstep(.052,.541,lamp))*smoothstep(.06,.367,wave);
      radiance += vec3(.015,.032,.054)*(.75+wave)*(1.+7.*uDay);
      radiance += vec3(.358,.143,.039)*path;
    }
    float air = 1.-exp(-max(0.,dist-6.)*(.009+shore*.004));
    vec3 haze = mix(vec3(.012,.024,.037),vec3(.033,.068,.11),shore);
    haze *= 1. + 9.*uDay;
    radiance = mix(radiance, haze, air*(1.-.22*direct));
    radiance *= mix(vec3(1.),vec3(.45,.41,.37),uStudio);
    gl_FragColor = vec4(radiance,1.);
  }
`;

const skyFragment = /* glsl */ `
  varying vec3 vRay;
  uniform sampler2D uWeather;
  uniform float uDay;
  uniform float uTime;

  void main() {
    vec3 d = normalize(vRay);
    vec2 uv = .026 * d.xz / max(.044,d.y+.055);
    vec3 texture1 = texture2D(uWeather,uv*4.+uTime*.00023).rgb;
    float front = texture2D(uWeather,uv*12.8-uTime*.00019).r;
    float clouds = smoothstep(.246,.799,dot(texture1,vec3(.75,.22,.11))+.27*front-.166);
    float rim = exp(-4.*max(.0,d.y));
    vec3 color = mix(vec3(.013,.039,.062),vec3(.132,.244,.366),rim);
    color *= .29 + .71 * (1.-clouds);
    color += vec3(.018,.037,.046) * exp(-12.*abs(d.y));
    gl_FragColor = vec4(color*(1.+7.75*uDay),1.);
  }
`;

export function hangar(gl: WebGLRenderer, scene: Scene, bay: Bay) {
  // PMREM needs float color attachments even if the final target is 8-bit.
  let environment: WebGLRenderTarget | undefined;
  if (bay.reflections.mapping !== CubeUVReflectionMapping) {
    const pmrem = new PMREMGenerator(gl);
    try {
      environment = pmrem.fromEquirectangular(bay.reflections);
    } finally {
      pmrem.dispose();
      bay.reflections.dispose();
    }
  }
  scene.environment = environment?.texture ?? bay.reflections;
  const intensity = environment ? 1 : reflectionRange;
  scene.environmentRotation.y = bayAngle;
  const rigging = new Group();
  scene.add(rigging);
  const uniforms = {
    uDay: { value: 0 },
    uStudio: { value: 0 },
    uTime: { value: 0 },
    uSway: { value: 0 },
    uWeather: { value: bay.weather },
  };
  const cladding = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    vertexColors: true,
    vertexShader: hallVertex,
    fragmentShader: hallFragment,
  });
  bay.hall.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.material.dispose();
    node.material = cladding;
  });
  bay.hall.rotation.y = bayAngle;
  const sky = new Mesh(
    new SphereGeometry(152, 32, 16),
    new ShaderMaterial({
      uniforms,
      side: BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vRay = position - cameraPosition;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
      fragmentShader: skyFragment,
    }),
  );
  sky.renderOrder = 9;
  rigging.add(bay.hall, sky);

  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  const key = new DirectionalLight();
  key.castShadow = true;
  key.shadow.normalBias = 0.009;
  key.shadow.bias = -0.00019;
  key.shadow.radius = 1.1;
  key.shadow.camera.near = 0.8;
  key.shadow.camera.far = 42;
  const rim = new DirectionalLight();
  const bounce = new HemisphereLight(0xc3dbff, 0xa69c91);
  const left = new PointLight(0xffffff, 0, 1.9);
  const right = new PointLight(0xffffff, 0, 1.9);
  const eye = new PointLight(0xffffff, 0, 0.72);
  rigging.add(key, key.target, rim, bounce, left, right, eye);
  let lastPreset = "";
  const aim = new Vector3();
  const warm = new Color();
  function configure(id: Machine, quality: Quality, light: Lighting) {
    const preset = id + quality + light;
    if (lastPreset === preset) return;
    lastPreset = preset;
    const studio = light === "Automotive studio";
    const day = light === "Daylight inspection";
    const big = id === "titan" || id === "seraph";
    const radius = big ? 7.95 : id === "vortex" ? 4.86 : 3.3;
    const size = quality === "High" ? 2048 : quality === "Balanced" ? 1024 : 512;
    if (key.shadow.mapSize.width !== size) {
      key.shadow.map?.dispose();
      key.shadow.map = null;
      key.shadow.mapSize.setScalar(size);
    }
    key.target.position.set(0, big ? 3.41 : id === "vortex" ? 1.96 : 0.83, 0);
    key.position.set(studio ? -7 : 5.96, 11.58, day ? -3 : 6.92);
    Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius });
    key.shadow.camera.updateProjectionMatrix();
    gl.shadowMap.needsUpdate = true;
    key.color.set(day ? 0xfff4e7 : studio ? 0xffe6cf : 0xe0edff);
    key.intensity = day ? 3.05 : studio ? 2.02 : 0.92;
    rim.position.set(studio ? 7.12 : -5.24, 5.5, -7.98);
    rim.color.set(day ? 0xb3ccff : studio ? 0xffdbb0 : 0x85c5ff);
    rim.intensity = day ? 1.19 : studio ? 2.33 : 2.68;
    bounce.intensity = day ? 0.94 : studio ? 0.28 : 0.11;
    scene.environmentIntensity = intensity * (day ? 0.97 : studio ? 1.16 : 0.59);
    scene.environmentRotation.y = studio ? -0.72 : day ? 1.1 : 0.185;
    uniforms.uDay.value = Number(day);
    uniforms.uStudio.value = Number(studio);
    warm.set(chips[id]);
    left.color.copy(warm);
    right.color.copy(warm);
    eye.color.set(id === "onyx" ? 0xddd1ff : chips[id]);
  }

  return {
    group: rigging,
    configure,
    lamps(id: Machine, rig: Rig, ignition: Vector3, time: number, swing = 0) {
      uniforms.uSway.value = swing;
      uniforms.uTime.value = time;
      const x = id === "titan" ? 0.394 : id === "seraph" ? 0.28 : 0;
      for (const s of [1, -1]) {
        const lamp = s === 1 ? left : right;
        const side = s === 1 ? "l" : "r";
        const socket =
          id === "vortex"
            ? "lamp_" + side
            : id === "onyx"
              ? "day_lamp"
              : id === "titan"
                ? s === 1
                  ? "left_bumper"
                  : "right_bumper"
                : "bow_" + side;
        if (id === "titan") aim.set(x * s, 0.51, 0.47);
        else if (id === "seraph") aim.set(x * s, 0, 0.33);
        else if (id === "onyx") aim.set(s * 0.154, -0.012, 0.078);
        else aim.set(0, 0.054, 0.362);
        lamp.position.copy(aim.applyMatrix4(rig.node(socket).matrixWorld));
        lamp.intensity = ignition.z * (id === "titan" ? 0.67 : id === "vortex" ? 0.238 : 0.092);
      }
      const reach = id === "titan" ? 0.62 : id === "onyx" ? 0.279 : 0.39;
      eye.position.set(0, 0.047, reach).applyMatrix4(rig.node("head").matrixWorld);
      eye.intensity = ignition.y * (id === "titan" ? 0.31 : 0.113);
    },
    dispose() {
      scene.environment = null;
      environment?.dispose();
      rigging.removeFromParent();
      key.shadow.dispose();
      sky.material.dispose();
      sky.geometry.dispose();
      bay.dispose();
    },
  };
}

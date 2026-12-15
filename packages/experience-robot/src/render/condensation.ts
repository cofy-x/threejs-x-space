import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, type Texture } from "three";
import type { Events } from "./events";

// Each droplet is a function of absolute sequence time. Reversing or seeking
// never queues a second burst. The origin stays in world space after contact.
const vertexShader = /* glsl */ `
  uniform float uSeconds;
  uniform float uWash;
  uniform float uRain;
  uniform vec3 uJets[2];
  attribute vec4 start;
  attribute vec2 source;
  attribute vec4 seed;
  varying vec2 vDisc;
  varying vec4 vCloud;
  varying float vWater;

  void main() {
    int kind = int(source.x);
    float power = source.y;
    float age = uSeconds-start.w;
    vec3 p = start.xyz;
    float theta = 6.283185 * seed.x;
    vec2 dir = vec2(cos(theta),sin(theta));
    float alpha = .0;
    vec2 size = vec2(.0);
    float turn = .0;
    float mist = .0;
    if (kind == 0) {
      // A short ballistic arc. The tread or sole has a finite contact patch.
      float velocity = (.49+1.69*seed.y)*(.43+.66*power);
      if (age > .0 && age < .57) {
        p.xz += dir*(power*(.17+.24*seed.z) +
          (.6+power*3.47)*(.44+seed.w*.71)*(.86-.86*exp(-age*1.38)));
        p.y += age*(velocity-4.905*age);
        size = (.004+seed.z*.017)*vec2(1.,1.+abs(velocity-9.81*age)*.86);
        turn = -1.36*dir.x*sign(velocity-9.81*age);
        alpha = uRain*smoothstep(.0,.048,p.y)*(.39+.52*seed.w);
      }
    } else if (kind == 1) {
      // Expansion starts at the valve and drifts away from the bulkhead.
      float life = age/(.47+seed.w*.49);
      if (life > .0 && life < 1.) {
        float spread = 1.-exp(-4.17*age);
        float side = sign(start.x);
        p.xz += (.13+spread)*vec2(side*(.27+.59*seed.z),seed.y-.37)*power;
        p.y += age*(.26+.49*seed.y)+spread*(seed.w-.4)*.31;
        size = vec2(.8,1.)*(.084+power*spread*(.32+.78*seed.z));
        turn = theta+age*side;
        alpha = .139*power*smoothstep(.0,.102,life)*(1.-smoothstep(.15,1.,life));
        mist = 1.;
      }
    } else if (kind == 2 || kind == 3) {
      float cycle = fract(uSeconds*(.57+.64*seed.z)+seed.w);
      vec3 jet = uJets[start.x > .0 ? 0 : 1];
      p.xz = jet.xz+dir*(.58+cycle*(2.32+seed.y*1.35));
      p.y = .057 + cycle*(.12+seed.z*.53);
      float flow = uWash * smoothstep(.0,.24,cycle)*(1.-smoothstep(.41,1.,cycle));
      if (kind == 2) {
        // Cool vapour rolls out from under the fans, close to the floor.
        size = vec2(1.64,.512)*(.49+seed.z*.58+cycle);
        alpha = .089*flow*uRain;
        turn = dir.x*.16;
        mist = 1.;
      } else {
        size = vec2(.023,.008)*(.37+.88*seed.y);
        alpha = .59*flow;
        turn = dir.y*.64;
      }
    } else {
      // Sparse drips from the edges of the inspection platforms.
      float fall = mod(uSeconds + seed.z*6.25,6.25);
      p.y = 8.18-4.905*fall*fall;
      p.x += fall*.115;
      size = vec2(.007,.014+.081*fall);
      alpha = .52*uRain*smoothstep(.0,.11,p.y);
    }
    vDisc = position.xy*2.;
    vCloud = vec4(seed.xy,alpha,mist);
    vWater = seed.w;
    if (alpha < .001) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    vec4 view = viewMatrix*vec4(p,1.);
    float c = cos(turn), s = sin(turn);
    view.xy += mat2(c,s,-s,c)*(position.xy*size);
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uWeather;
  uniform float uSeconds;
  varying vec2 vDisc;
  varying vec4 vCloud;
  varying float vWater;

  void main() {
    float r = dot(vDisc,vDisc);
    if (r >= 1.) discard;
    vec3 rgb = mix(vec3(.14,.25,.39),vec3(1.36,1.56,1.92),vWater);
    float a = vCloud.z * (1.-smoothstep(.12,1.,r));
    if (vCloud.w > .5) {
      vec2 uv = vDisc*.127+vCloud.xy;
      float f = texture2D(uWeather,uv+vec2(.0,.047*uSeconds)).r;
      f += .35*texture2D(uWeather,uv*2.54-.093*uSeconds).g;
      rgb = vec3(.36,.493,.657);
      a *= smoothstep(.331,1.064,f)*(1.-r);
    }
    gl_FragColor = vec4(rgb,a);
  }
`;

function launches(events: Events) {
  const corners: number[] = [];
  const indices: number[] = [];
  const launch: number[] = [];
  const source: number[] = [];
  const seed: number[] = [];
  let value = 431;
  const next = () => (value = (value * 16807) % 2147483647) / 2147483647;
  function emit(x: number, y: number, z: number, at: number, kind: number, power: number, count: number) {
    for (let i = 0; i < count; ++i) {
      // Four vertices per particle avoid hundreds of tiny instances on
      // software rasterizers. All corners share one deterministic launch.
      const v = corners.length / 3;
      corners.push(-0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0);
      indices.push(v, v + 2, v + 1, v + 2, v + 3, v + 1);
      const when = at + next() * (kind === 0 ? 0.06 : 0.189);
      const a = next(),
        b = next(),
        c = next(),
        d = next();
      for (let corner = 0; corner < 4; corner++) {
        launch.push(x, y, z, when);
        source.push(kind, power);
        seed.push(a, b, c, d);
      }
    }
  }

  for (const { type, centre, power, at } of events.sources) {
    const spray = type === "spray";
    emit(centre.x, centre.y, centre.z, at, spray ? 0 : 1, power, spray ? 79 + power * 108 : 19);
  }
  for (const s of [1, -1]) {
    if (events.id === "seraph") {
      emit(s, 0, 0, 0, 2, 1, 74);
      emit(s, 0, 0, 0, 3, 1, 262);
    }
    for (let i = 0; i < 22; ++i) emit(s * (4.3 + next() * 8), 8, -16 + next() * 17, 0, 4, 1, 1);
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  geometry.setAttribute("start", new Float32BufferAttribute(launch, 4));
  geometry.setAttribute("source", new Float32BufferAttribute(source, 2));
  geometry.setAttribute("seed", new Float32BufferAttribute(seed, 4));
  return geometry;
}

// Keep the shader for the life of the bay. Only the launch positions,
// timing and jet anchors change when a different machine rolls in.
export function condensation(weather: Texture) {
  const uniforms = {
    uWeather: { value: weather },
    uSeconds: { value: 0 },
    uWash: { value: 0 },
    uJets: { value: [] as Events["jets"] },
    uRain: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthWrite: false,
    transparent: true,
  });
  const mist = new Mesh(new BufferGeometry(), material);
  mist.frustumCulled = false;
  mist.renderOrder = 1;
  return {
    mist,
    configure(events: Events) {
      mist.geometry.dispose();
      mist.geometry = launches(events);
      uniforms.uJets.value = events.jets;
    },
    update(events: Events, enabled: boolean, raining: boolean) {
      uniforms.uSeconds.value = events.seconds;
      uniforms.uWash.value = events.wash;
      uniforms.uRain.value = raining ? 1 : 0;
      mist.visible = enabled;
    },
    dispose() {
      mist.removeFromParent();
      material.dispose();
      mist.geometry.dispose();
    },
  };
}

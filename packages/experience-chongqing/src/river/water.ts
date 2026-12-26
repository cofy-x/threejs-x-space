import {
  Color,
  Group,
  HalfFloatType,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from "three";
import { reflectionLayer, Structure, waterLevel, type Clock, type RGB } from "./geometry";

const vertex = /* glsl */ `
  varying vec3 world;
  void main() {
    world = (modelMatrix*vec4(position,1.)).xyz;
    gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;

const fragment = /* glsl */ `
  varying vec3 world;
  uniform mat4 mirror;
  uniform sampler2D reflection;
  uniform float time;
  uniform vec4 ships[4];
  uniform vec2 headings[4];

  float rand(vec2 p) {
    vec3 v = fract(vec3(p.xyx) * vec3(.1031,.11369,.13787));
    v += dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float wave(vec2 p) {
    vec2 f = fract(p);
    f = f*f*(3.-2.*f);
    vec2 g = floor(p);
    return mix(mix(rand(g),rand(g+vec2(1,0)),f.x),
               mix(rand(g+vec2(0,1)),rand(g+1.),f.x),f.y)-.5;
  }

  vec3 reflected(vec2 uv, vec3 sky) {
    vec4 light = texture2D(reflection,uv);
    float valid = smoothstep(0.,.06,min(uv.x,1.-uv.x))*smoothstep(.0,.04,min(uv.y,1.-uv.y));
    return mix(sky,light.rgb+(1.-min(1.,light.a))*sky,valid);
  }

  void main() {
    vec3 eye = normalize(cameraPosition-world);
    vec2 p = world.xz;
    float t = time;
    vec2 current = p + vec2(-.89,.073)*t;
    float swell = wave(current*vec2(.067,.129));
    float chop = wave(current*vec2(.238,.62)+vec2(.64,.27)*t+swell*.87);
    float gust = wave(current*vec2(.018,.025));
    float ripple = wave(current*vec2(.88,1.8)+.33*chop+vec2(.14,.11)*t);
    float rough = .223+.221*gust;
    float wake = 0.;
    vec3 streak = vec3(0.);
    for(int i=0;i<4;i++){
      vec4 boat = ships[i];
      vec2 q = p-boat.xy;
      vec2 heading = headings[i];
      float trail = -dot(q,heading)+boat.z*.18;
      float axis = abs(dot(q,vec2(heading.y,-heading.x))) - max(0.,trail)*.205;
      float foam = exp(-abs(axis+chop)*.51)+.41*exp(-abs(axis+3.)*.34);
      float crest = .7+.3*cos(1.72*axis+swell*2.);
      wake += (foam*crest+.48*exp(-abs(q.y)*.147))*smoothstep(0.,7.,trail)*exp(-max(0.,trail)/71.);
      float x = (p.x-cameraPosition.x)*(boat.y-cameraPosition.z)/(p.y-cameraPosition.z)+cameraPosition.x-boat.x;
      float hull = abs(x+3.*ripple);
      float width = abs(heading.x-heading.y*boat.x/boat.y)*boat.z+6.;
      float shaft = exp(-abs(q.y)*.027)*smoothstep(-2.,3.,q.y);
      vec3 glow = abs(boat.w)>3. ? vec3(1.9,.821,.214) : vec3(1.,.275,.082);
      streak += glow * shaft * (1.-smoothstep(.44,.61,hull/width))*
        pow(max(.0,.44+chop+ripple),3.)*(.48+.52*sin(x*.97));
    }

    float slope = (.43*swell+.72*chop+ripple) * (rough+wake*.18);
    vec4 projected = mirror*vec4(world,1.);
    vec2 uv = .5+.5*projected.xy/projected.w;
    vec2 offset = vec2(.004*(swell+ripple)+.003*chop, .34*slope);
    float glow = smoothstep(.9,1.,dot(normalize(eye.xz),vec2(.41,.912)));
    vec3 sunset = mix(vec3(.211,.248,.58),vec3(1.3,.48,.31),glow);
    vec3 sky = mix(sunset,vec3(.102,.162,.332),smoothstep(.18,.57,eye.y+slope*.27));
    vec3 light = reflected(uv+offset,sky)*.62;
    light += reflected(uv+offset*.51,sky)*.22;
    light += reflected(uv+offset*1.39,sky)*.16;
    float fresnel = .085+.66*pow(max(.01,1.-eye.y),3.);
    vec3 silt = vec3(.051,.039,.038) + vec3(.022,.033,.071)*(.8+gust);
    // Integrate the subpixel lamps across the quay and the bridge. For
    // each perturbed azimuth solve its intersection with both lamp runs.
    float dx = (p.x-cameraPosition.x)/(cameraPosition.z-p.y);
    float ray = dx+.012*(swell+ripple+chop);
    float x = cameraPosition.x+ray*(cameraPosition.z+947.);
    float lamp = (x+3200.)/29.;
    float source = rand(vec2(floor(lamp+.5),1.));
    float flash = pow(max(.01,.43+.54*chop+.78*ripple),3.);
    float band = exp(-abs(fract(lamp+.5)-.5)*10.);
    float falloff = smoothstep(225.,835.,-p.y);
    vec3 tint = mix(vec3(1.,.34,.081),vec3(.36,.59,1.),step(.81,source));
    streak += tint * (2.+10.*source*source) * band*flash*falloff;
    float station = (146.-cameraPosition.x-ray*(313.+cameraPosition.z))/max(.1,.58+ray*.8146);
    if(station>-210. && station<800.) {
      float distanceToDeck = 313.+station*.8146;
      float shine = exp(-abs(p.y+distanceToDeck*.695)/66.);
      float lampBand = .52+.48*cos((station+268.)*.2253);
      streak += vec3(1.,.32,.084) * shine*lampBand*flash*3.5;
    }
    vec3 color = mix(silt,light,fresnel);
    color += light*light*.17+streak+wake*vec3(.18,.166,.14);
    color *= (.91+.21*swell+.26*chop);
    gl_FragColor = vec4(color,1.);
  }
`;

function vessel(length: number, tourist: boolean) {
  const s = new Structure();
  const hull: RGB = [0.047, 0.043, 0.062];
  const paint: RGB = [0.36, 0.334, 0.329];
  const warm: RGB = [3.38, 1.423, 0.406];
  const half = length * 0.5;
  const p = (x: number, y: number, z = 0) => new Vector3(x, y, z);
  s.bar(p(-half, 0.81), p(half - 7, 0.81), 10, hull, 3.8, 11.5, 4.8);
  s.bar(p(half - 7, 0.81), p(half, 2.5), 11.5, hull, 4.8, 1, 2);
  s.bar(p(-half, 2.42), p(half - 5, 3.36), 10.6, paint, 0.75);
  if (tourist) {
    for (let level = 0; level < 3; level++) {
      const h = 4.65 + level * 3;
      const a = -half + 3 + level * 3,
        b = half - 8 - level * 5;
      s.bar(p(a, h), p(b, h), 9.1, hull, 2.9);
      s.bar(p(a - 2, h + 1.5), p(b + 2, h + 1.5), 10.78, paint, 0.54);
      for (const dir of [-1, 1]) {
        const z = dir * 5.44;
        s.bar(p(a - 2, h + 1.57, z), p(b + 2, h + 1.57, z), 0.4, level === 2 ? [1, 0.84, 0.62] : warm);
        for (let x = a; x < b - 2; x += 2.6) {
          s.bar(p(x, h, dir * 4.6), p(x + 1.78, h, dir * 4.6), 0.16, warm, 1.45);
        }
      }
    }
  } else {
    s.bar(p(-half + 12, 3.6), p(half - 10, 4.07), 8.8, [0.14, 0.064, 0.053], 2.5);
    s.bar(p(-half + 2, 6), p(-half + 12, 6), 8.6, paint, 6);
    s.bar(p(-half + 3, 7), p(-half + 11, 7), 8.92, warm, 1.2);
  }
  if (tourist) {
    s.bar(p(-13, 12.2), p(7, 12.2), 7.5, paint, 1.85);
    s.bar(p(-9, 13.65), p(3, 13.65), 5.4, hull, 1.1);
    s.bar(p(-10, 14.3), p(4, 14.3), 6.3, paint, 0.38);
    for (const side of [-1, 1]) {
      s.bar(p(-8, 13.56, 2.77 * side), p(3, 13.56, 2.77 * side), 0.31, [0.965, 1.02, 1.41], 0.53);
      s.bar(p(-half + 1, 4, side * 5), p(half - 6, 4, side * 5), 0.23, [0.81, 0.71, 1.17]);
    }
  } else {
    for (let i = -half + 15; i < half - 12; i += 7.7) {
      s.bar(p(i, 5.2), p(i + 7.4, 5.2), 7.6, i > 0 ? [0.048, 0.07, 0.107] : [0.139, 0.077, 0.065], 1.91);
    }
    s.bar(p(-half + 1, 9), p(-half + 13, 9), 9, hull, 0.66);
    s.bar(p(-half + 1, 8.82), p(-half + 13, 8.82), 9.1, [1.22, 0.61, 0.23], 0.21);
  }
  s.bar(p(-half + 11, 8), p(-half + 11, 15), 0.41, paint);
  for (const dir of [-1, 1]) {
    s.bar(p(half - 4, 3.5, dir * 2), p(half - 4, 4.34, dir * 2), 1, dir > 0 ? [5, 0.35, 0.07] : [0.28, 2.36, 0.95]);
  }
  s.bar(p(-half + 11, 15), p(-half + 11, 16), 0.92, [4, 0.26, 0.09]);
  const group = new Group();
  s.add(group);
  return group;
}

export function channel(group: Group, time: Clock, mobile: boolean) {
  const ships = [
    new Vector4(-123, -438, 58, 3.76),
    new Vector4(174, -598, 81, -2.8),
    new Vector4(-451, -725, 74, 4.2),
    new Vector4(-94, -351, 48, -1.6),
  ];
  const fleet = ships.map((ship) => {
    const boat = vessel(ship.z, Math.abs(ship.w) > 3);
    group.add(boat);
    return { ship, boat, heading: new Vector2() };
  });

  const headings = fleet.map((entry) => entry.heading);

  // The terrace is small relative to the channel. Capture the static skyline
  // once with a wide virtual camera below the surface. Reproject it at each
  // water fragment and integrate three perturbed rays over a rough lobe.
  const probe = new PerspectiveCamera(56, 4.32, 2, 8800);
  probe.position.set(0, 2 * waterLevel - 1.62, -5);
  probe.rotation.x = 0.277;
  probe.layers.set(reflectionLayer);
  probe.updateMatrixWorld();
  const mirror = new Matrix4().multiplyMatrices(probe.projectionMatrix, probe.matrixWorldInverse);
  const width = mobile ? 1024 : 2048;
  const target = new WebGLRenderTarget(width, width / 4, { type: HalfFloatType });
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      mirror: { value: mirror },
      reflection: { value: target.texture },
      ships: { value: ships },
      headings: { value: headings },
      time,
    },
  });
  const mesh = new Mesh(new PlaneGeometry(8400, 765), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, waterLevel, -577.5);
  material.addEventListener("dispose", () => target.dispose());
  let ready = false;
  mesh.onBeforeRender = (renderer, scene) => {
    if (ready) return;
    const previous = renderer.getRenderTarget();
    const oldColor = renderer.getClearColor(new Color());
    const alpha = renderer.getClearAlpha();
    const background = scene.background;
    try {
      scene.background = null;
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, probe);
      ready = true;
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setClearColor(oldColor, alpha);
      scene.background = background;
    }
  };
  group.add(mesh);
  // Each ship uses its own closed course. The return lanes clear the pier
  // footings and the turning circles fit just inside the two headlands.
  const lanes = fleet.map(({ ship, boat, heading }) => {
    const radius = ship.z * 0.54;
    const limit = 520 - ship.y * 0.94;
    const straight = limit * 2;
    const leg = straight + Math.PI * radius;
    const origin = ship.x + limit;
    const mid = ship.y - radius;
    return () => {
      const distance = origin + time.value * ship.w;
      const s = distance - 2 * leg * Math.floor(distance / (2 * leg));
      const out = s < leg ? 1 : -1;
      const d = s < leg ? s : s - leg;
      const turn = Math.max(0, d - straight) / radius;
      const dx = Math.cos(turn),
        dz = Math.sin(turn);
      ship.x = out * (Math.min(d, straight) - limit + radius * dz);
      ship.y = mid + out * radius * dx;
      heading.set(dx, -dz).multiplyScalar(out * Math.sign(ship.w));
      boat.rotation.y = Math.atan2(-heading.y, heading.x);
      boat.position.set(ship.x, waterLevel, ship.y);
    };
  });
  return () => {
    for (const advance of lanes) advance();
  };
}

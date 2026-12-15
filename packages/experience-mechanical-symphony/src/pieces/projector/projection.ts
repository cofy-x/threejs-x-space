import * as T from "three";
import type { Frame, Quality } from "../../contract";
import d from "./dimensions.json" with { type: "json" };
import type { exposure, Lens } from "./optics";
import { type Magazine, sampleFrame } from "./print";

const seed = /* glsl */`
  float noiseAt(vec2 p) {
    vec3 k = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    k += dot(k,k.yzx+33.33);
    return fract((k.x+k.y)*k.z);
  }
`;

const projection = /* glsl */`
  varying vec2 imageUV;
  uniform float frame;
  uniform float light;
  uniform float blur;
  uniform float aged;
  ${sampleFrame}
  ${seed}
  vec3 develop(vec2 uv) {
    vec3 ink = sampleFrame(uv,frame);
    if (blur > .00028) {
      // Project the circle of confusion with a deterministic aperture sample.
      vec2 u = vec2(1.,0.);
      mat2 turn = mat2(-.73737,.67549,-.67549,-.73737);
      for(int i=0;i<TAPS;i++) {
        vec2 offset = u*sqrt((float(i)+.5)/float(TAPS));
        ink += sampleFrame(uv+offset*vec2(.5,.888889)*blur,frame);
        u = turn*u;
      }
      ink /= float(TAPS+1);
    }
    return ink;
  }
  void main() {
    float tick = floor(frame);
    vec2 drift = vec2(noiseAt(vec2(342.,tick)),noiseAt(vec2(tick,79.)))-.5;
    vec2 uv = imageUV + drift*aged*vec2(.0021,.0032);
    vec3 ink = develop(uv);
    vec2 dst = imageUV-.5;
    float gate = (1.-smoothstep(.489,.502,max(abs(dst.x),abs(dst.y))));
    float falloff = 1.-.59*dot(dst,dst);
    float stock = noiseAt(floor(uv*vec2(1084.,610.))+tick*5.53)-.5;
    float grain = noiseAt(floor(uv*vec2(683.,384.))+tick*3.94)-.5;
    vec2 marks = vec2(71.,39.)*uv;
    float grit = noiseAt(floor(marks)+tick*.24);
    float spot = (1.-smoothstep(.015,.074,length(fract(marks)-.5)))*step(.9989,grit);
    float x = .27+.005*sin(tick*.42)+.003*drift.x;
    float wear = (1.-smoothstep(.0003,.001,abs(uv.x-x))) * step(.92,noiseAt(vec2(91.,tick)));
    float varnish = noiseAt(floor(imageUV*vec2(1558.,877.)))-.5;
    vec3 density = (ink+.014)*(1.+aged*(.122*stock+.082*grain+.016*drift.y));
    density = density*(1.-aged*.79*spot)+aged*vec3(.14,.097,.054)*wear;
    vec3 projected = density*light*gate*falloff*vec3(2.5,2.17,1.91);
    gl_FragColor = vec4((projected+.0033)*(1.+.046*varnish),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The proxy follows the actual lens and gate. The shader runs only inside
// its silhouette, including when the dolly crosses the window in the beam.
const volumeVertex = /* glsl */`
  varying vec3 world;
  uniform vec2 throwRange;
  uniform vec2 aperture;
  uniform vec2 screen;
  void main() {
    float t = step(0.,position.x);
    world = vec3(mix(throwRange.x,throwRange.y,t),position.yz*mix(aperture,screen,t));
    gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;

const volume = /* glsl */`
  varying vec3 world;
  uniform vec2 throwRange;
  uniform vec2 aperture;
  uniform vec2 screen;
  uniform float frame;
  uniform float light;
  ${sampleFrame}
  ${seed}

  // Clip a world ray against the six moving half-spaces of the shaft.
  void plane(float distance, float tilt, inout vec2 range) {
    if(abs(tilt) < .000001) {
      if(distance < 0.) range = vec2(1.,-1.);
    } else {
      float t = -distance/tilt;
      if(tilt>0.) range.x=max(range.x,t);
      else range.y=min(range.y,t);
    }
  }
  void main() {
    vec3 ray = normalize(world-cameraPosition);
    float lengthX = throwRange.y-throwRange.x;
    vec2 slope = (screen-aperture)/lengthX;
    vec3 eye = cameraPosition-vec3(throwRange.x,0.,0.);
    vec2 a = aperture+slope*eye.x;
    vec2 b = slope*ray.x;
    vec2 range = vec2(0.,120.);
    plane(eye.x,ray.x,range);
    plane(lengthX-eye.x,-ray.x,range);
    plane(a.x-eye.y,b.x-ray.y,range);
    plane(a.x+eye.y,b.x+ray.y,range);
    plane(a.y-eye.z,b.y-ray.z,range);
    plane(a.y+eye.z,b.y+ray.z,range);
    if(range.y<=range.x) discard;
    float delta = (range.y-range.x)/float(STEPS);
    float offset = .37+.26*noiseAt(gl_FragCoord.xy);
    vec3 column = vec3(0.);
    for(int i=0;i<STEPS;i++) {
      vec3 p = eye + ray * (range.x+delta*(float(i)+offset));
      vec2 r = p.yz/(aperture+slope*p.x);
      float q = max(abs(r.x),abs(r.y));
      float edge = 1.-smoothstep(.44,1.,q);
      float softness = mix(.43,1.,exp(-1.2*dot(r,r)));
      vec3 printLight = sampleFrame(r.yx*.5+.5,frame);
      vec3 tint = vec3(.82,.495,.226)+.82*printLight;
      float spread = 1.19/(.48+p.x*.77+p.x*p.x*.031);
      column += tint*edge*spread*softness;
    }
    float axis = abs(ray.x);
    float inside = 1.-smoothstep(.2,1.,length(eye.yz/max(a,vec2(.005))));
    float forward = mix(1.,.032,smoothstep(.68,.997,ray.x));
    forward *= 1.-.967*inside*smoothstep(.25,2.7,eye.x);
    vec3 radiance = column*delta*forward*(.96+.47*axis*axis);
    gl_FragColor = vec4(radiance*light*.574,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const flecks = /* glsl */`
  uniform vec2 throwRange;
  uniform vec2 aperture;
  uniform vec2 screen;
  uniform float drift;
  uniform float light;
  varying float depth;
  void main() {
    float k = position.x;
    float t = drift*(.14+.51*k);
    vec2 jitter = .13*vec2(sin(2.8*t+position.z*146.),cos(3.6*t+position.y*71.));
    vec2 signedUV = position.yz+jitter;
    vec2 crossSection = mix(aperture,screen,k);
    vec3 p = vec3(mix(throwRange.x,throwRange.y,k),signedUV*crossSection);
    vec4 v = viewMatrix*vec4(p,1.);
    gl_Position = projectionMatrix*v;
    float radial = max(abs(signedUV.y),abs(signedUV.x));
    float sparkle = .38+.62*pow(sin(3.5*t+61.*k)*.5+.5,4.);
    float foreshortening = 1.-smoothstep(.65,.978,normalize(p-cameraPosition).x);
    depth = (1.-smoothstep(.58,1.,radial))*sparkle*light*smoothstep(.97,3.6,-v.z)*foreshortening;
    gl_PointSize = clamp((8.+11.*k)*projectionMatrix[1][1]/max(.05,-v.z)*.54,.71,2.4);
  }
`;

function particles(count: number) {
  const geometry = new T.BufferGeometry();
  const coords = new Float32Array(count*3);
  let s = 782951;
  function random() {
    s = (Math.imul(s,1664525)+1013904223) >>> 0;
    return s/4294967296;
  }
  for (let i=0; i<count; i++) {
    coords[3*i] = random()**1.34;
    coords[3*i+1] = random()*2-1;
    coords[3*i+2] = random()*2-1;
  }
  geometry.setAttribute("position",new T.BufferAttribute(coords,3));
  return geometry;
}

export function throwLight(set: T.Group, source: Magazine, quality: Quality) {
  const mm = d.scale;
  const high = quality === "high", low = quality === "performance";
  const uniforms = {
    printAtlas: source.texture, frame: source.index,
    light: { value: 0 }, blur: { value: 0 }, aged: { value: 0 },
    drift: { value: 0 }, aperture: { value: new T.Vector2() }, screen: { value: new T.Vector2() },
    throwRange: { value: new T.Vector2() },
  };
  const screen = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms, defines: { TAPS: high ? 24 : low ? 7 : 13 },
    vertexShader: /* glsl */`
      varying vec2 imageUV;
      void main() {
        imageUV=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: projection,
  }));
  screen.name = "Projected frame";
  screen.position.x = (d.screen-1)*mm;
  screen.rotation.y = -Math.PI/2;
  const auditorium = new T.Mesh(new T.PlaneGeometry(48,40),new T.MeshBasicMaterial({color:0x060404}));
  auditorium.name = "Back of house";
  auditorium.position.x = screen.position.x+1.01;
  auditorium.rotation.y = -Math.PI/2;
  set.getObjectByName("Auditorium")?.add(auditorium);
  const additive = {
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms,
  };
  const beam = new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    ...additive, side: T.BackSide, defines: { STEPS: high ? 13 : low ? 4 : 8 },
    vertexShader: volumeVertex, fragmentShader: volume,
  }));
  beam.name = "Suspended haze";
  beam.frustumCulled = false;
  const dust = new T.Points(particles(high ? 1220 : low ? 420 : 865),new T.ShaderMaterial({
    ...additive, vertexShader: flecks,
    fragmentShader: /* glsl */`
      varying float depth;
      void main() {
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(1.62,.99,.53)*depth*(1.-smoothstep(.09,.49,r)),1.);
      }
    `,
  }));
  dust.name = "Dust in the light";
  dust.frustumCulled = false;
  const glint = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    ...additive,
    vertexShader: /* glsl */`
      varying vec2 disc;
      void main() {
        disc=position.xy*2.;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(center+vec4(position.xy*.96,0.,0.));
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 disc;
      uniform float light;
      void main() {
        float r=length(disc);
        float bloom=exp(-6.3*r)+.09*exp(-1.78*r)*(1.-smoothstep(.3,1.,r));
        gl_FragColor=vec4(vec3(1.,.611,.324)*light*bloom*1.46,1.);
      }
    `,
  }));
  glint.name = "Gate flare";
  set.add(screen,beam,dust,glint);
  function update(frame: Frame, lens: Lens, light: ReturnType<typeof exposure>) {
    const service = frame.mode==="follow" && frame.selected ? frame.selected : frame.shot;
    const power = light.luminance*(1-T.MathUtils.smoothstep(frame.explode,0,.15));
    const start = lens.start*mm;
    uniforms.frame.value = (light.index%64+64)%64;
    uniforms.light.value = power;
    uniforms.blur.value = lens.blur;
    uniforms.aged.value = frame.effects && !frame.reduced ? 1 : 0;
    uniforms.drift.value = frame.reduced ? 0 : frame.time;
    uniforms.aperture.value.set(.121,.159).multiplyScalar(2.8/lens.stop);
    uniforms.screen.value.set(lens.height,lens.width).multiplyScalar(mm/2);
    uniforms.throwRange.value.set(start,screen.position.x-.01);
    screen.scale.set(lens.width*mm,lens.height*mm,1);
    screen.visible = service!=="shutter" && service!=="iris" && frame.mode!=="section" && frame.mode!=="explode";
    glint.position.x = start+.006;
    beam.visible = frame.effects && power>.001 && frame.mode!=="section"
      && !["iris","gate","print","shutter"].includes(service);
    glint.visible = dust.visible = beam.visible;
  }
  return update;
}

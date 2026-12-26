import {
  DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from "three";

const quad = /* glsl */ `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

const measure = /* glsl */ `
  varying vec2 st;
  uniform sampler2D frame;
  void main() {
    vec3 light = texture2D(frame,st).rgb;
    float y = dot(light,vec3(.2126,.7152,.0722));
    vec2 d = (st-.5)*2.;
    float weight = exp(-1.3*dot(d,d));
    gl_FragColor = vec4(weight*log2(clamp(y,.005,2.)),weight,0.,1.);
  }
`;

const expose = /* glsl */ `
  uniform sampler2D meter;
  uniform sampler2D previous;
  uniform float seconds;
  void main() {
    vec2 average = textureLod(meter,vec2(.5),6.).xy;
    float ev = average.x / max(.01, average.y);
    float goal = clamp(exp2((log2(.057)-ev)*.52),.60,2.35);
    float old = texture2D(previous,vec2(.5)).r;
    float speed = goal>old?1.45:2.65;
    float adapted = mix(goal,old,exp(-speed*seconds));
    gl_FragColor = vec4(adapted,0.,0.,1.);
  }
`;

// Successively wider filters on the unclamped image reproduce light scattered
// at the lens. Keep sky and white walls out of the broadest part of the halo.
const soften = /* glsl */ `
  varying vec2 st;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform bool first;
  void main() {
    #ifdef FAST_BLOOM
    // Two bilinear 2x2 footprints on each diagonal plus the central peak.
    vec2 t = texel * 1.17;
    vec3 c = texture2D(source,st).rgb*4.;
    c += texture2D(source,st+t).rgb;
    c += texture2D(source,st-t).rgb;
    c += texture2D(source,st+vec2(-t.x,t.y)).rgb;
    c += texture2D(source,st+vec2(t.x,-t.y)).rgb;
    c *= .125;
    #else
    // Two staggered hexagons avoid the square outline of a tent filter
    // when the headlamps occupy many pixels in a close view.
    vec3 c = 4.*texture2D(source,st).rgb;
    for (int i=0; i<6; ++i) {
      float a = float(i)*1.04719755;
      vec2 nearTap = vec2(cos(a),sin(a))*.97;
      vec2 farTap = vec2(cos(a+.523599),sin(a+.523599))*2.16;
      c += 2.*texture2D(source,st+texel*nearTap).rgb;
      c += texture2D(source,st+texel*farTap).rgb;
    }
    c /= 22.;
    #endif
    if (first) {
      float bright = max(max(c.r,c.g),c.b);
      c *= smoothstep(.36,1.6,bright)/(1.+.027*bright);
    }
    gl_FragColor = vec4(c,1.);
  }
`;

// Reconstruct the glow one octave at a time. This avoids magnifying a single
// bilinear texel into a visible square around bright, round filaments.
const spread = /* glsl */ `
  varying vec2 st;
  uniform sampler2D fine;
  uniform sampler2D coarse;
  uniform vec2 stepSize;
  uniform vec2 weight;
  void main() {
    vec2 t = stepSize*.69;
    vec3 wide = texture2D(coarse,st).rgb*4.;
    wide += texture2D(coarse,st+t).rgb;
    wide += texture2D(coarse,st-t).rgb;
    wide += texture2D(coarse,st+vec2(-t.x,t.y)).rgb;
    wide += texture2D(coarse,st+vec2(t.x,-t.y)).rgb;
    wide += 2.*texture2D(coarse,st+vec2(t.x,0.)).rgb;
    wide += 2.*texture2D(coarse,st-vec2(t.x,0.)).rgb;
    wide += 2.*texture2D(coarse,st+vec2(0.,t.y)).rgb;
    wide += 2.*texture2D(coarse,st-vec2(0.,t.y)).rgb;
    gl_FragColor = vec4(weight.x*texture2D(fine,st).rgb+weight.y*wide/16.,1.);
  }
`;

const finish = (warp?: string, grade?: string, scatter?: string) => /* glsl */ `
  ${warp ?? ""}
  ${grade ?? ""}
  varying vec2 st;
  uniform vec2 pixel;
  uniform vec2 lens;
  uniform vec2 planes;
  uniform float phase;
  uniform sampler2D frame;
  uniform sampler2D depth;
  uniform sampler2D exposure;
  uniform sampler2D glow1;
  uniform sampler2D glow2;

  float random(vec2 p) {
    vec3 a = fract(p.xyx*vec3(.1031,.11369,.13787));
    a += dot(a,a.yzx + 19.19);
    return fract((a.x+a.y)*a.z);
  }
  vec3 viewPoint(vec2 uv) {
    float z = planes.x / (planes.y-texture2D(depth,uv).r);
    return vec3((uv*2.-1.)*lens,-1.)*z;
  }

  // Screen-space contact term for sub-probe details (pots, tiles, car tyres).
  // Reject distant silhouettes when a sample crosses a depth discontinuity.
  float contact(vec2 uv) {
    uv = (floor(uv/pixel)+.5)*pixel;
    vec3 p = viewPoint(uv);
    if (p.z < -18.) return 1.;
    vec3 right = viewPoint(uv+vec2(pixel.x,0.))-p;
    vec3 left = p-viewPoint(uv-vec2(pixel.x,0.));
    vec3 top = viewPoint(uv+vec2(0.,pixel.y))-p;
    vec3 bottom = p-viewPoint(uv-vec2(0.,pixel.y));
    vec3 dx = abs(right.z)<abs(left.z) ? right : left;
    vec3 dy = abs(top.z)<abs(bottom.z) ? top : bottom;
    vec3 normal = cross(dx,dy);
    normal /= max(1.e-10,length(normal));
    float spin = 6.283*random(gl_FragCoord.xy);
    vec2 d = vec2(cos(spin),sin(spin));
    float occlusion = 0.;
    for (int i=1;i<=10;i++) {
      float f = float(i)*.1;
      vec2 radius = vec2(.12*f*f+.007)/(-p.z*lens);
      vec3 v = viewPoint(uv + radius*d) - p;
      float len = max(.0001,length(v));
      occlusion += max(0.,dot(normal,v)/len-.14)*(1.-smoothstep(.045,.29,len));
      d = mat2(-.737,.676,-.676,-.737)*d;
    }
    return 1.-min(.49,occlusion*.156)*(1.-smoothstep(8.,18.,-p.z));
  }

  vec3 film(vec3 x) {
    // A slightly raised toe retains colour in wet timber and deep eaves.
    vec3 c = x*(2.51*x+.115)/(x*(2.43*x+.62)+.14);
    return pow(clamp(c,0.,1.),vec3(.454545));
  }

  void main() {
    vec2 p = st*2.-1.;
    vec2 ratio = min(vec2(1.),pixel.yx/pixel.xy);
    vec2 square = p*ratio;
    float r2 = dot(square,square);
    // Keep even the corners of a square viewport inside the source frame.
    vec2 uv = .5+.5*p*(.952+.047*r2/dot(ratio,ratio));
    ${warp ? "uv = warpLens(uv, pixel);" : ""}
    vec2 fringe = p*pixel*.54*r2;
    vec3 color = texture2D(frame,uv).rgb;
    color.r = mix(color.r,texture2D(frame,uv+fringe).r,.58);
    color.b = mix(color.b,texture2D(frame,uv-fringe).b,.58);
    color *= contact(uv);
    vec3 fine = texture2D(glow1,uv).rgb;
    vec3 broad = texture2D(glow2,uv).rgb;
    color += ${scatter ? `${scatter}(fine, broad, -viewPoint(uv).z)` : ".55*(fine*.032+broad)"};
    float sensitivity = texture2D(exposure,vec2(.5)).r;
    color *= sensitivity*(1.-.19*r2);
    vec3 printColor = film(color * mix(vec3(.923,1.,1.056),vec3(1.),smoothstep(.023,.23,color.g)));
    ${grade ? "printColor = gradeFilm(printColor, r2);" : ""}
    float grain = random(gl_FragCoord.xy+phase)-.5;
    printColor += grain*.018;
    gl_FragColor = vec4(printColor,1.);
  }
`;

function buffer(width = 1, height = 1) {
  return new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false });
}

/** An experience may distort the final sample coordinates in the same pass.
 * Supply GLSL defining vec2 warpLens(vec2 uv, vec2 pixel) for distortion
 * or vec3 gradeFilm(vec3 color, float radiusSquared) for a print grade.
 * An optional scatter function in the grade source receives the fine and
 * broad bloom colours and the axial distance before exposure. */
export function createCameraPipeline(
  renderer: WebGLRenderer,
  samples: number,
  lens?: {
    shader?: string;
    grade?: string;
    scatter?: string;
    fastBloom?: boolean;
    uniforms: Record<string, { value: unknown }>;
  },
) {
  const frame = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthTexture: new DepthTexture(1, 1),
    samples,
  });
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new Scene();
  const geometry = new PlaneGeometry(2, 2);
  const meter = buffer(64, 64);
  meter.texture.generateMipmaps = true;
  meter.texture.minFilter = LinearMipmapLinearFilter;
  let exposure = buffer(),
    previous = buffer();
  const bloom = [buffer(), buffer(), buffer(), buffer(), buffer()] as const;
  const halos = [
    { fine: bloom[3], out: buffer(), weight: 0.112 },
    { fine: bloom[2], out: buffer(), weight: 0.083 },
    { fine: bloom[1], out: buffer(), weight: 0.056 },
  ] as const;
  const measureLight = new ShaderMaterial({
    vertexShader: quad,
    fragmentShader: measure,
    uniforms: { frame: { value: frame.texture } },
  });
  const adaptation = {
    meter: { value: meter.texture },
    previous: { value: previous.texture },
    seconds: { value: 30 },
  };
  const adapt = new ShaderMaterial({ vertexShader: quad, fragmentShader: expose, uniforms: adaptation });
  const filter = {
    source: { value: frame.texture },
    first: { value: true },
    texel: { value: new Vector2() },
  };
  const blur = new ShaderMaterial({
    vertexShader: quad,
    fragmentShader: soften,
    uniforms: filter,
    defines: lens?.fastBloom ? { FAST_BLOOM: 1 } : {},
  });
  const combine = {
    fine: { value: frame.texture },
    coarse: { value: frame.texture },
    stepSize: { value: new Vector2() },
    weight: { value: new Vector2() },
  };
  const reconstruct = new ShaderMaterial({ vertexShader: quad, fragmentShader: spread, uniforms: combine });
  const image = {
    frame: { value: frame.texture },
    depth: { value: frame.depthTexture },
    exposure: { value: exposure.texture },
    phase: { value: 0 },
    lens: { value: new Vector2() },
    planes: { value: new Vector2() },
    pixel: { value: new Vector2() },
    glow1: { value: bloom[0].texture },
    glow2: { value: halos[2].out.texture },
  };
  const grade = new ShaderMaterial({
    vertexShader: quad,
    fragmentShader: finish(lens?.shader, lens?.grade, lens?.scatter),
    uniforms: { ...image, ...lens?.uniforms },
  });
  const plane = new Mesh(geometry, measureLight);
  plane.frustumCulled = false;
  scene.add(plane);
  function pass(material: ShaderMaterial, target: WebGLRenderTarget | null) {
    plane.material = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  }
  let firstFrame = true;
  return {
    resize(width: number, height: number, multisample = true) {
      frame.samples = multisample ? samples : 0;
      frame.setSize(width, height);
      image.pixel.value.set(1 / width, 1 / height);
      for (const target of bloom) {
        width = Math.max(1, Math.ceil(width / 2));
        height = Math.max(1, Math.ceil(height / 2));
        target.setSize(width, height);
      }
      for (const { out, fine } of halos) out.setSize(fine.width, fine.height);
    },
    capture(world: Scene, eye: PerspectiveCamera, composite?: () => void) {
      renderer.setRenderTarget(frame);
      renderer.render(world, eye);
      // Allow refractive surfaces to sample the lit frame before metering and bloom.
      composite?.();
      pass(measureLight, meter);
      let source = frame;
      for (const target of bloom) {
        filter.first.value = source === frame;
        filter.source.value = source.texture;
        filter.texel.value.set(1 / source.width, 1 / source.height);
        pass(blur, target);
        source = target;
      }
      for (const { fine, out, weight } of halos) {
        combine.coarse.value = source.texture;
        combine.fine.value = fine.texture;
        combine.stepSize.value.set(1 / source.width, 1 / source.height);
        combine.weight.value.set(weight, source === bloom[4] ? 0.13 : 1);
        pass(reconstruct, out);
        source = out;
      }
    },
    present(eye: PerspectiveCamera, seconds: number, time: number) {
      adaptation.previous.value = previous.texture;
      adaptation.seconds.value = firstFrame ? 30 : seconds;
      firstFrame = false;
      pass(adapt, exposure);
      image.exposure.value = exposure.texture;
      image.phase.value = Math.floor(time * 24) % 255;
      image.lens.value.set(1 / eye.projectionMatrix.elements[0], 1 / eye.projectionMatrix.elements[5]);
      const ratio = eye.far / (eye.far - eye.near);
      image.planes.value.set(eye.near * ratio, ratio);
      pass(grade, null);
      [exposure, previous] = [previous, exposure];
    },
    dispose() {
      for (const target of [frame, meter, previous, exposure, ...bloom]) target.dispose();
      for (const { out } of halos) out.dispose();
      for (const material of [measureLight, adapt, blur, reconstruct, grade]) material.dispose();
      geometry.dispose();
    },
  };
}

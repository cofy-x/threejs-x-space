import * as T from "three";
import { windGLSL } from "../world.ts";
import { cloudGLSL } from "./atmosphere.ts";

const common = /* glsl */ `
  varying vec3 p;
  varying float depth;
  varying float gust;
  varying vec2 swell;
  uniform vec3 solar;
  uniform float seconds;
`;

const vertexShader = /* glsl */ `
  ${common}
  ${windGLSL}
  uniform float anchor;

  float shoreline(float x) {
    float u = x-31.;
    float edge = -258.+smoothstep(0.,40.,abs(u))*
      (10.*sin(u*.023)+3.8*sin(u*.047)-14.*sin(u*.009));
    return edge-5.8-1.3*sin(.095*x)-.29*sin(.53*x)-
      (1.+cos(x*.035))*1.2-.16*sin(1.52*x);
  }

  void main(){
    p = position;
    p.x += anchor;
    float bank = shoreline(p.x);
    p.z += bank;
    gust = breeze(p,seconds);
    float envelope = smoothstep(-.6,1.8,-position.z)*(.45+.64*gust);
    vec3 phase = vec3(dot(p.xz,vec2(.63,2.46)),dot(p.xz,vec2(-1.81,3.6)),
      dot(p.xz,vec2(.38,1.13)))-vec3(4.94,6.28,3.42)*seconds;
    vec3 amplitude = envelope*vec3(.042,.016,.028);
    p.y = dot(amplitude,sin(phase));
    // Pass the resolved gravity wave slopes to both optical lobes.
    vec3 slope = -amplitude*cos(phase);
    swell = vec2(dot(slope,vec3(.63,-1.81,.38)),dot(slope,vec3(2.46,3.6,1.13)));
    depth = p.y-position.z*.23;
    gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;

const fragmentShader = /* glsl */ `
  ${common}
  ${cloudGLSL}
  uniform sampler2D waves;
  uniform sampler2D bed;
  uniform mat4 projectionMatrix;
  uniform vec2 screenSize;
  uniform sampler2D mirror;
  uniform mat4 reflectedView;
  uniform float mirrorStrength;

  void main() {
    vec3 sight = cameraPosition-p;
    float d = length(sight);
    vec3 eye = sight/d;
    float beam = sunlight(p,seconds);
    float t = seconds;
    float far = smoothstep(32.,380.,d);
    // Derivatives of warped UVs can jump from one mip to the next on
    // neighbouring facets. Use the screen footprint on the level plane.
    float metres = d * (2./(screenSize.y*projectionMatrix[1][1]));
    float footprint = metres*inversesqrt(max(.006,eye.y));
    float filterWidth = clamp(footprint*.73,0.,1.);
    float level = log2(max(.001,footprint*256.));
    // Wind rows split as they ride across longer waves. Warp the shorter
    // scales in metres and rotate them to avoid aligned texture repeats.
    vec2 surface = cameraPosition.xz - sight.xz * (cameraPosition.y / max(.1,sight.y));
    vec2 drift = surface - vec2(.23,.97)*t*1.25;
    vec3 longWave = textureLod(waves,fract((surface.yx-t*vec2(2.31,.55))*vec2(.0058,.0034)),level-7.29).rgb;
    vec2 train = drift + (longWave.yx-.5)*.87;
    vec3 a = textureLod(waves,fract(train*vec2(.021,.031)),level-4.94).rgb;
    vec2 crossWind = mat2(.892,-.452,.452,.892)*surface + vec2(.022,-.69)*t;
    vec3 b = textureLod(waves,fract(crossWind*vec2(.081,.119)+(a.xy-.5)*.015),level-3.02).rgb;
    vec3 c = textureLod(waves,fract(surface.yx*vec2(.57,.421)+(b.xy-.5)*.013+vec2(-.1,.02)*t),level-.83).rgb;
    float squall = mix(gust,.42,far);
    float bank = smoothstep(-.08,.57,depth);
    vec2 slope = (a.xy-.5)*vec2(.37,.48) + (b.xy-.5)*vec2(.39,.49) + (c.yx-.5)*.26;
    slope += (longWave.yx-.5)*mix(.15,.49,far);
    slope *= (.64+squall*.87)*(.44+.56*bank);
    slope += swell*.42*(1.-smoothstep(5.,17.,d));
    vec3 n = normalize(vec3(slope.x,1.,slope.y));
    float nv = clamp(dot(n,eye),0.,1.);
    float fresnel = .024+.976*pow(1.-nv,5.);

    // Reproject the reflected ray against a rough distance estimate. Blur
    // with increasing footprint as several small wavelets occupy one pixel.
    vec3 bounce = reflect(-eye,n);
    // Downward reflected rays are blocked by neighbouring crests. Blend
    // to their blue-green radiance instead of reflecting the sky twice.
    float visible = smoothstep(-.19,.16,bounce.y+.07*far);
    vec3 bend = bounce-vec3(-eye.x,eye.y,-eye.z);
    vec4 clip = reflectedView*vec4(p+bend*(d*.38/(1.+d*.007)),1.);
    vec2 uv = clip.xy/max(.0001,clip.w)*.5+.5;
    float edge = smoothstep(0.,.06,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    float offshore = smoothstep(3.8,16.,d);
    vec3 reflected = textureLod(mirror,clamp(uv,.001,.999),.84+offshore*2.09+filterWidth*1.17).rgb;
    vec3 proxy = mix(vec3(.068,.165,.237),vec3(.56,.73,.90),smoothstep(.045,.39,bounce.y));
    reflected = mix(proxy,reflected,edge*mirrorStrength*(1.-.53*offshore));

    // Slope variance lost to mip filtering moves into the NDF, keeping
    // the sun path bright once the individual specular facets disappear.
    vec3 halfRay = normalize(eye+solar);
    // Short waves focus the glints more strongly than the reflected horizon.
    float spread = smoothstep(4.,27.,d)*(1.-smoothstep(85.,216.,d));
    vec2 unresolved = textureLod(waves,fract(surface*.073-t*vec2(.013,.038)),.42+1.7*filterWidth).rg-.5;
    vec2 focusSlope = slope + (.24+.63*spread) * unresolved * (.71+.53*squall);
    vec3 glintN = normalize(vec3(focusSlope.x*1.03,1.,focusSlope.y*1.18));
    float nh = max(.0,dot(halfRay,glintN));
    float r = .038+.089*sqrt(filterWidth)+.09*far;
    float shape = max(0.,1.-nh*nh)/(r*r);
    float glint = exp(-shape)/max(.0001,r*r);
    float haze = exp(-pow(length(eye.xz+normalize(solar.xz))*4.5,2.));
    float path = (.147*glint+.305*haze*far)*beam*beam;
    path *= smoothstep(-.016,.12,depth) * mix(.19,1.,smoothstep(1.8,7.,d));
    vec3 sparkle = vec3(1.,.945,.856)*path;

    float clarity = exp(-.77*max(depth,0.));
    vec3 deep = mix(vec3(.006,.039,.096),vec3(.005,.088,.194),beam);
    vec3 shallow = mix(vec3(.019,.123,.14),vec3(.025,.285,.255),beam);
    vec3 body = mix(deep,shallow,clarity);
    body *= (.934+.29*(a.r-.5)+.295*(longWave.r-.5))*(1.13-.29*squall);
    // At grazing angles masking between crests limits visible skylight.
    float masking = mix(.57,.22,far);
    vec3 col = mix(body,reflected,(fresnel*masking+.058)*visible);
    col = mix(col,vec3(.088,.215,.366),smoothstep(130.,5800.,d)*.68);
    // Near a dark, reflected hull the direct and sky paths can both be
    // occluded. Weight the contact locally so distant shadows stay separate.
    float occlusion = (1.-smoothstep(.028,.124,reflected.b))*(1.-smoothstep(8.,18.,d));
    col = col*(1.-.57*occlusion) + sparkle*(1.-occlusion);
    float opacity = 1.;
    if (depth < 5.) {
      // Refract through a representative depth and recompute caustics in
      // lake-bed space. Real rocks and pondweed show through the thin edge.
      vec3 refracted = refract(-eye,n,.752);
      vec2 bottom = p.xz - depth*refracted.xz/min(-.02,refracted.y);
      float focus = textureLod(waves,fract(bottom*.112-t*vec2(.008,.046)),.6).b;
      focus += textureLod(waves,fract(bottom.yx*.158-t*vec2(.041,-.007)),.44).b;
      col += clarity*beam*vec3(.67,.89,.67)*pow(max(0.,focus-.86),3.);
      float shoreFoam = exp(-23.*abs(depth-.047-.034*(a.r+b.r-1.))) * smoothstep(.53,.81,c.b);
      col += vec3(.41,.47,.46)*shoreFoam;
      opacity = clamp(1.-clarity*(.95-.81*fresnel)+min(1.,path),.065,1.);
    }
    if(opacity<.999){
      vec2 screen = gl_FragCoord.xy/screenSize;
      vec4 source = texture2D(bed,screen);
      float waterZ = 1./gl_FragCoord.w;
      float layer = clamp(source.a-waterZ,0.,4.);
      vec2 offset = (mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy;
      vec4 sampleBed = texture2D(bed,screen+clamp(offset*layer*.23/max(1.,d),-.032,.032));
      if(sampleBed.a > waterZ) source = sampleBed;
      vec3 absorbed = source.rgb*exp(-vec3(.83,.36,.23)*layer);
      col = mix(absorbed,col,opacity);
    }
    if (any(isnan(col)) || any(isinf(col))) col = proxy;
    gl_FragColor = vec4(col,1.);
  }
`;

export function lake(uniforms: Record<string, T.IUniform>, mobile: boolean) {
  const coords: number[] = [],
    faces: number[] = [];
  const half = mobile ? 58 : 84,
    span = half + 18,
    stride = span * 2 + 1;
  for (let j = 0; j <= 38; j++) {
    const distance = j <= 18 ? 0.82 * j - 3 : 11.76 + 1.2 * (Math.pow(1.668, j - 18) - 1);
    for (let i = -span; i <= span; i++) {
      const near = Math.min(Math.abs(i), half);
      const far = Math.max(Math.abs(i) - half, 0);
      const x = Math.sign(i) * (near + 2.3 * (Math.pow(1.71, far) - 1));
      const v = coords.length / 3;
      coords.push(x, 0, -distance);
      if (i > -span && j) faces.push(v - stride - 1, v - stride, v, v - stride - 1, v, v - 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geometry.setIndex(faces);
  const lake = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: false,
      depthWrite: true,
      uniforms,
      vertexShader,
      fragmentShader,
    }),
  );
  lake.frustumCulled = false;
  lake.renderOrder = -1;
  lake.name = "Erhai, advancing shore";
  return lake;
}

varying vec2 texel;
uniform sampler2D lit;
uniform sampler2D depth;
uniform sampler2D indirect;
uniform sampler2D meter;
uniform sampler2D halo;
uniform sampler2D glow;
uniform sampler2D wash;
uniform sampler2D clouds;
uniform sampler2D haze;
uniform vec2 pixel;
uniform vec2 spacing;
uniform vec2 planes;
uniform bool resolveEdges;
uniform float quality;
uniform float focus;
uniform float aperture;
uniform float clock;
uniform float dusk;

float distanceAt(vec2 uv) {
  return planes.x / (1. - texture2D(depth, uv).r * planes.y);
}

vec3 bounce(float z) {
  if (z > 65.) return vec3(1.);
  vec3 light = vec3(0.);
  float sum = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 offset = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.) * .61;
    vec4 sampleLight = texture2D(indirect, texel + offset * spacing);
    float w = max(.008, 1. - abs(sampleLight.a * 80. - z) * 2.8);
    sum += w;
    light += sampleLight.rgb * w;
  }
  return light / sum;
}

float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx) * vec3(.1031, .103, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

// On single-sample targets, sample along the local edge instead of
// softening every texture. The small footprint preserves the brass details.
float intensity(vec3 value) {
  return sqrt(min(1.6,dot(value,vec3(.23,.61,.16))));
}
vec3 contour(vec3 center) {
  vec3 e = texture2D(lit, texel + vec2(pixel.x,0.)).rgb;
  vec3 w = texture2D(lit, texel - vec2(pixel.x,0.)).rgb;
  vec3 n = texture2D(lit, texel + vec2(0.,pixel.y)).rgb;
  vec3 s = texture2D(lit, texel - vec2(0.,pixel.y)).rgb;
  vec2 delta = vec2(intensity(e)-intensity(w), intensity(n)-intensity(s));
  float contrast = length(delta);
  if (contrast < .112) return center;
  vec2 tangent = vec2(delta.y,-delta.x)*pixel*(.86 / contrast);
  vec3 strip = (texture2D(lit,texel + tangent).rgb + texture2D(lit,texel - tangent).rgb) * .5;
  vec3 mean = (n + s + e + w) * .25;
  float strength = .58 * smoothstep(.112,.414,contrast);
  return mix(center, mix(strip,mean,.17), strength);
}

void main() {
  vec2 uv = texel;
  float z = distanceAt(uv);
  float seed = hash(gl_FragCoord.xy + mod(floor(clock * 19.), 170.));
  vec3 color = texture2D(lit, uv).rgb;
  if (resolveEdges && z < 72.) color = contour(color);
  // The circle of confusion grows either side of the focus plane. Keep
  // the gameplay focus band wide enough for both hands and the next socket.
  float coc = min(abs(z - focus) / z, 1.);
  float blur = aperture * smoothstep(.14, .95, coc);
  if (z > 80.) blur = min(blur, 1.35);
  if (blur > .15 && quality > .1) {
    vec2 p = vec2(.88,.39);
    for (int i = 0; i < 8; i++) {
      vec2 offset = p * (.45 + float(i) * .119) * pixel * blur;
      color += texture2D(lit, uv + offset).rgb;
      p = mat2(-.73737,.67549,-.67549,-.73737) * p;
    }
    color /= 9.;
  }
  color *= bounce(z);
  // Let the lower portions of distant rocks disappear into drifting vapor.
  float falloff = smoothstep(focus + 4., focus + 34., z) * (1. - step(92.,z));
  color = mix(color, texture2D(clouds, uv).rgb, falloff * .23);
  if (quality > .2) {
    vec4 medium = texture2D(haze,uv);
    color = color * medium.a + medium.rgb;
  }
  vec3 bloom = texture2D(halo,uv).rgb * .057 + texture2D(glow,uv).rgb * .086 + texture2D(wash,uv).rgb * .118;
  color += bloom * mix(.9, 1.22, dusk);
  color *= texture2D(meter, vec2(.5)).r * 2.;
  float dist = length(uv - .5);
  color *= 1. - .36 * smoothstep(.28,.82,dist);
  gl_FragColor = vec4(max(vec3(0.), color),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (seed - .5) * .018;
}

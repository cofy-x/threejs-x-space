// One screen-space diffuse bounce. Distances are view-space units, so
// the sampling footprint shrinks with the miniature as the shot opens up.
varying vec2 texel;
uniform sampler2D lit;
uniform sampler2D depth;
uniform vec2 inverseFocal;
uniform vec2 lensShift;
uniform vec2 planes;
uniform float quality;
uniform float reach;

float distanceAt(vec2 uv) {
  return planes.x / (1. - texture2D(depth, uv).r * planes.y);
}

vec3 point(vec2 uv, float z) {
  return vec3((uv * 2. - 1. + lensShift) * inverseFocal, -1.) * z;
}

void main() {
  float z = distanceAt(texel);
  vec3 p = point(texel, z);
  vec3 N = normalize(cross(dFdx(p),dFdy(p)));
  if (z > 65.) {
    gl_FragColor = vec4(1.);
    return;
  }
  float occ = 0.;
  vec3 incoming = vec3(0.);
  float phase = 6.283 * fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 r = vec2(cos(phase),sin(phase));
  vec2 radius = .5 * reach / (z * inverseFocal);
  float count = mix(6., 13., quality);
  for (int i = 0; i < 13; i++) {
    if (float(i) >= count) break;
    float ratio = (float(i) + .65) / count;
    vec2 q = texel + r * radius * (.048 + .94 * ratio * ratio);
    vec3 diff = point(q, distanceAt(q)) - p;
    float len = max(length(diff), .0001);
    float cosine = max(0., (dot(N,diff) - .006) / len - .039);
    float weight = cosine * (1. - smoothstep(.025, reach, len));
    occ += weight;
    incoming += weight * min(texture2D(lit, q).rgb, vec3(2.5));
    r = mat2(-.73737,.67549,-.67549,-.73737) * r;
  }
  vec3 factor = vec3(1. - clamp(3.6 * occ / count, 0., .59));
  factor += incoming * (1.52 / count);
  gl_FragColor = vec4(factor, z / 80.);
}

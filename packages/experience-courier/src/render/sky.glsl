// The ray and the scatter solution both live in world space. The cloud
// volume is periodic in XZ, with a denser, higher rim beyond the islands.
varying vec2 texel;
uniform mat4 rayMatrix;
uniform vec3 eye;
uniform float clock;
uniform float dusk;
uniform float quality;
uniform highp sampler3D field;
uniform highp sampler3D erosion;
uniform sampler2D mountain;

float interleavedNoise(vec2 p){
  return fract(52.982 * fract(dot(p, vec2(.06711056, .00583715))));
}
vec3 phase(vec3 morning, vec3 evening, vec3 night) {
  vec3 c = mix(morning, evening, smoothstep(0., .67, dusk));
  return mix(c, night, smoothstep(.64, 1., dusk));
}
void main() {
  vec3 ray = normalize((rayMatrix * vec4(texel * 2. - 1., 1., 1.)).xyz);
  vec3 wind = clock * vec3(.132, 0., .033);
  vec3 sun = normalize(vec3(1., mix(.167, -.08, dusk), -.29));
  float alignment = clamp(dot(ray, sun), 0., 1.);
  float late = smoothstep(.6, 1., dusk);
  float skyHeight = max(0., ray.y);
  float air = pow(1. - min(skyHeight, 1.), 8.);
  float glare = pow(alignment, 8.);
  vec3 zenith = phase(vec3(.022,.203,.54), vec3(.09,.136,.39), vec3(.009,.019,.099));
  vec3 horizon = phase(vec3(1.52,.741,.308), vec3(1.51,.491,.327), vec3(.146,.155,.369));
  vec3 sunlight = phase(vec3(1.,.69,.328), vec3(1.,.38,.107), vec3(.182,.188,.333));
  vec3 sky = mix(zenith, horizon, air);
  sky = mix(sky, horizon * .81, exp(-max(ray.y, 0.) * 14.));
  sky += sunlight * ((.4 * glare + pow(alignment, 124.) * 1.45) * (1. - late * .84));
  sky += vec3(17.,10.8,4.86) * smoothstep(.99971,.99984,alignment) * (1. - late);

  // High, translucent ice streaks travel faster than the deck.
  if (ray.y > .012) {
    vec3 high = (eye + ray * (64. / ray.y) - wind * 2.) * vec3(.0019,.002,.009);
    float veil = texture(erosion, high).r * .68 + texture(erosion, high * 2.73).r * .32;
    sky += smoothstep(.49,.74,veil) * sunlight * .29 * smoothstep(.04,.23,ray.y);
  }
  vec3 shadow = phase(vec3(.035,.061,.153), vec3(.048,.032,.109), vec3(.016,.025,.095));
  vec3 fill = phase(vec3(.089,.173,.346), vec3(.219,.085,.211), vec3(.055,.096,.231));
  vec3 warm = phase(vec3(1.76,.846,.246), vec3(1.43,.329,.127), vec3(.18,.199,.34));
  float phaseForward = pow(alignment, 16.) + .25 * glare + pow(alignment, 144.);
  vec4 ridge = texture2D(mountain, texel);
  float limit = 164.;
  if (ridge.w > .12) {
    float distance = ridge.w * 192.;
    vec3 granite = phase(vec3(.055,.092,.183),vec3(.095,.046,.11),vec3(.012,.022,.062));
    granite += ridge.r * sunlight * (.215 + .77 * ridge.g);
    granite += ridge.g * fill * .68;
    float thickness = smoothstep(.07,.55,ridge.b) * smoothstep(30.,60.,distance);
    float contrast = thickness * (.67 - .37 * smoothstep(72.,137.,distance));
    sky = mix(sky,granite,contrast);
    limit = mix(limit,distance,thickness);
  }
  float jitter = interleavedNoise(gl_FragCoord.xy);
  vec3 scattered = vec3(0.);
  float visibility = 1.;
  // A portrait overview can put the camera well above the top of the
  // density field. Enter the slab first, including rays from a high orbit.
  float slope = max(.15, -ray.y);
  float stepSize = clamp(mix(.58,.245,quality) / slope, .4, mix(1.96,.91,quality));
  float depth = max(.3, min(eye.y / slope - 1.8, 14.));
  if (ray.y > -.012) depth = .3;
  else depth = max(depth, (eye.y - 21.) / -ray.y);
  // Footprints expand slowly with distance. Jitter the entire interval
  // rather than just the first sample to avoid bands at glancing angles.
  float rate = .0061 * stepSize;
  depth += stepSize * jitter * (1. + depth * .0061);
  float steps = mix(57., 105., quality);
  for (int i=0; i < 105; i++) {
    if (float(i) >= steps || depth > limit || visibility < .008) break;
    vec3 p = eye + ray * depth;
    if (p.y < -16. || p.y > 26.) break;
    float dist = length(p.xz - vec2(11.,-4.));
    float rim = smoothstep(23., 70., dist);
    float thickness = 14.3 + rim * (18. + 9. * sin(p.x * .102 + p.z * .076));
    vec3 coord = p - wind;
    float h = (p.y + 15.6) / thickness;
    float ds = stepSize + rate * depth;
    if (h < 1. && h > 0.) {
      vec3 uvw = vec3(coord.xz / 57. + vec2(.314,.482), h);
      vec3 cloud = texture(field, uvw).rgb;
      float d = cloud.r;
      if (d > .005) {
        vec3 q = (coord - wind * .19) * .083;
        float f = texture(erosion, q).r;
        if (quality > .15) f += (texture(erosion, q * 3.86).r - .5) * .52;
        d = smoothstep(.065, .86, d + (f - .59) * 1.03);
        // Forward scattering at the sunlit fringes and blue skylight in the
        // recesses. G and B are integrated visibility, not baked RGB color.
        float sunV = pow(cloud.g, 2.04) * (.78 + .34 * f);
        float skyV = pow(cloud.b, 1.85);
        float silver = pow(sunV, 3.) * (1. - d * .67);
        vec3 light = shadow * (.55 + .45 * h) + fill * skyV + warm * (sunV * sunV);
        light += sunlight * (silver * (.82 + phaseForward * 1.52));
        float haze = 1. - exp(-.0039 * max(depth - 21., 0.));
        light = mix(light, horizon * .71, haze);
        float alpha = 1. - exp(-d * ds * 1.27);
        scattered += visibility * light * alpha;
        visibility *= (1. - alpha);
      }
      // Shafts are visible when neighboring air is only partly obscured
      // from the sun by the same 3D medium.
      scattered += visibility * ds * sunlight * pow(cloud.g, 10.)
        * (.00032 + phaseForward * .0032) * (1. - late * .84);
    }
    depth += ds;
  }
  gl_FragColor = vec4(scattered + sky * visibility, 1.);
}

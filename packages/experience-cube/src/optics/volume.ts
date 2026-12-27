import { lightCoordinates } from "./caustics";

const cameraSpace = /* glsl */ `
  #include <common>
  #include <packing>
  varying vec2 st;
  uniform sampler2D depths;
  uniform sampler2D plate;
  uniform vec2 texel;
  uniform vec2 clipPlanes;
  uniform vec2 tanHalfFov;
  uniform mat4 cameraWorld;
  vec3 viewAt(vec2 uv) {
    // The half-resolution pass lands between depth texels. Use the exact
    // sample's ray too, or a flat face develops a false striped horizon.
    ivec2 pixel = ivec2(floor(uv / texel + .001));
    // Extend the outermost depth, keeping distinct rays across the border
    // so the normal reconstruction never crosses two zero-length vectors.
    ivec2 coord = clamp(pixel, ivec2(0), textureSize(depths, 0)-1);
    float z = texelFetch(depths, coord, 0).x;
    float distance = -perspectiveDepthToViewZ(z, clipPlanes.x, clipPlanes.y);
    vec2 center = (vec2(pixel) + .5) * texel;
    return vec3((center * 2. - 1.) * tanHalfFov, -1.) * distance;
  }
`;

// Work in view units so the contact radius follows the animal through a zoom.
// Reconstruct the normal from the shorter differences at a silhouette.
export const volume = /* glsl */ `
  ${cameraSpace}
  ${lightCoordinates}
  uniform sampler2D sunDepth;
  uniform mat4 lightProjection;

  vec3 gradient(vec3 p, vec2 du) {
    vec3 left = p - viewAt(st - du);
    vec3 right = viewAt(st + du) - p;
    return abs(left.z) < abs(right.z) ? left : right;
  }

  vec3 localBounce(vec3 p, float noise) {
    if (-p.z > 20.) return vec3(1.);
    vec3 n = normalize(cross(gradient(p, vec2(texel.x,0.)),gradient(p,vec2(0.,texel.y))));
    float angle = noise * 6.283185;
    vec2 direction = vec2(cos(angle),sin(angle));
    const mat2 spin = mat2(-.73737,.67549,-.67549,-.73737);
    float blocked = 0.;
    vec3 reflected = vec3(0.);
    vec2 scale = .5 / (tanHalfFov * max(.1, -p.z));
    for(int i=0; i<CONTACT_STEPS; i++) {
      float f = (float(i)+.7)/float(CONTACT_STEPS);
      vec2 uv = st + direction * (.011 + f*f*.38) * scale;
      direction = spin * direction;
      vec3 toNeighbour = viewAt(uv) - p;
      float d2 = dot(toNeighbour,toNeighbour) + .000014;
      float cosTheta = max(0., (dot(n,toNeighbour) - .002) * inversesqrt(d2) - .045);
      float weight = cosTheta / (1. + 22. * d2);
      blocked += weight;
      reflected += weight * min(texture2D(plate, uv).rgb, vec3(1.6));
    }
    float ao = max(.38, 1. - 2.13 * blocked / float(CONTACT_STEPS));
    return vec3(ao) + .9 * reflected / float(CONTACT_STEPS);
  }

  float visibility(vec3 coord) {
    if (max(abs(coord.x-.5),abs(coord.y-.5)) > .5) return 1.;
    float depth = unpackRGBAToDepth(texture2D(sunDepth,coord.xy));
    return step(coord.z - .00026,depth);
  }

  // Integrate in-scattering over the visible water column. Both ends of a
  // ray are projected once, then interpolated in orthographic light space.
  float shafts(vec3 view, float noise) {
    vec3 start = cameraWorld[3].xyz;
    vec3 span = mat3(cameraWorld) * view;
    span *= min(1., 24. / length(span));
    vec3 shadowStart = (lightProjection*vec4(start,1.)).xyz;
    vec3 shadowSpan = mat3(lightProjection)*span;
    vec2 uv = waveUV(start);
    vec2 drift = waveUV(span);
    float lit = 0.;
    for(int i=0; i<RAY_STEPS; i++){
      float t = (float(i)+noise)/float(RAY_STEPS);
      vec2 p = uv + drift*t;
      // The swell and a crossing set of shorter ripples run past the mouth
      // of the den. Project the same field along both sets of crests so
      // that the shafts stay in the water as the observer moves around.
      vec2 crest = mat2(.75,-.66,.66,.75) * p;
      vec2 longWave = mat2(.91,-.41,.41,.91) * p;
      float focus = textureLod(causticMap, p, 3.5).r;
      float swell = textureLod(causticMap, longWave * vec2(1.75,.035), 3.).r;
      float filaments = textureLod(causticMap, crest * vec2(3.3,.045), 2.85).r;
      float energy = .48 + focus * .95
        + smoothstep(-.28, .57, crest.x) * (.34 + filaments * 2.15)
        + smoothstep(-.59, -.02, longWave.x) * swell * 1.51;
      lit += visibility(shadowStart + t * shadowSpan) * min(2.6, energy);
    }
    return lit / float(RAY_STEPS);
  }

  void main() {
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
    vec3 view = viewAt(st);
    gl_FragColor = vec4(localBounce(view,grain),shafts(view,grain) * .33);
  }
`;

export const underwater = /* glsl */ `
  ${cameraSpace}
  uniform sampler2D transport;
  uniform float focalDistance;
  uniform float aperture;
  uniform float sharpBand;

  void main() {
    vec3 v = viewAt(st);
    vec3 ray = normalize(mat3(cameraWorld)*v);
    float distanceInWater = length(v);
    vec2 duv = texel * 1.21;
    vec4 light = texture2D(transport, st) * .4
      + .15 * (texture2D(transport, st+duv) + texture2D(transport, st-duv)
      + texture2D(transport, st+vec2(duv.x,-duv.y)) + texture2D(transport, st+vec2(-duv.x,duv.y)));
    vec3 radiance = texture2D(plate, st).rgb * light.rgb;

    // A diver's short-range white balance keeps the near field warm.
    // The open-water path attenuates red first, then green and blue.
    float path = .085*distanceInWater + max(0., distanceInWater - focalDistance - .92);
    vec3 transmission = exp(-vec3(.268,.159,.128)*path);
    float upwards = smoothstep(-.23,.23,ray.y);
    vec3 sea = mix(vec3(.002,.023,.042),vec3(.003,.153,.18),upwards);
    float column = light.a / .33;
    vec3 scatter = sea * (1. - transmission) * (.51 + .65*column);
    float sunlight = max(0.,column-.94);
    scatter += vec3(.066,.14,.17) * sunlight * (1.-exp(-.083*path));
    float openWater = smoothstep(-.095,.185,ray.y);
    vec3 result = radiance * transmission + scatter;
    result += vec3(.35,.82,.6)*openWater*openWater*(1.-exp(-.088*path))*max(0.,column-.7);
    if (-v.z > clipPlanes.y * .99) result += radiance * .06;

    // Pack a signed circle of confusion with the scene-linear radiance.
    float offset = -v.z - focalDistance;
    float coc = sign(offset) * max(0.,abs(offset)-sharpBand) / max(.1,-v.z) * aperture;
    gl_FragColor = vec4(result, .5 + .5*clamp(coc,-1.,1.));
  }
`;

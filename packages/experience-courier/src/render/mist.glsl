// Integrate the shallow layer of mist touching the islands separately from
// the deep cloud deck. Both the foreground depth and the sun's shadow map
// participate, so a turning sail or an opening bridge can cut the sunbeams.
#include <packing>
varying vec2 texel;
uniform mat4 rayMatrix;
uniform mat4 toSun;
uniform sampler2D occluders;
uniform sampler2D depth;
uniform highp sampler3D erosion;
uniform vec3 sunColor;
uniform vec3 towardsSun;
uniform float clock;
uniform float dusk;
uniform float quality;

float sunlight(vec3 point) {
  vec3 projected = (toSun * vec4(point,1.)).xyz;
  float border = max(abs(projected.x - .5), abs(projected.y - .5));
  if (border >= .5) return 1.;
  float moment = unpackRGBAToDepth(texture2D(occluders,projected.xy));
  float lit = smoothstep(-.0008,.0002,moment - projected.z);
  return mix(lit,1.,smoothstep(.45,.5,border));
}

void main() {
  float z = texture2D(depth,texel).x;
  vec4 relative = rayMatrix * vec4(texel * 2. - 1.,z * 2. - 1.,1.);
  vec3 ray = normalize(relative.xyz);
  // Clip to the air around the route, including views from high above it.
  vec3 offset = cameraPosition - vec3(10.5,1.,-4.5);
  float along = -dot(offset, ray);
  float radius = sqrt(max(0.,along * along + 538. - dot(offset,offset)));
  float entry = max(.15, along - radius);
  float end = min(length(relative.xyz) / relative.w, along + radius);
  if (ray.y < -.001) {
    entry = max(entry,(cameraPosition.y - 12.) / -ray.y);
    end = min(end,(cameraPosition.y + 8.) / -ray.y);
  } else if (ray.y > .001) {
    entry = max(entry,(-8. - cameraPosition.y) / ray.y);
    end = min(end,(12. - cameraPosition.y) / ray.y);
  }
  if (entry >= end) {
    gl_FragColor = vec4(0.,0.,0.,1.);
    return;
  }
  float count = floor(mix(5.,15.,quality)+.5);
  float ds = (end - entry) / count;
  float shift = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  vec3 wind = clock * vec3(.132,0.,.033);
  float alignment = pow(max(0.,dot(ray,towardsSun)),4.);
  float night = smoothstep(.56,1.,dusk);
  vec3 sunlightColor = sunColor * (1. - .83*night) * (.84 + 2.86*alignment);
  vec3 ambient = mix(vec3(.17,.201,.331),vec3(.034,.052,.139),night);
  vec3 light = vec3(0.);
  float visibility = 1.;
  for (int i = 0; i < 15; i++) {
    if (float(i) >= count) break;
    float t = entry + ds * (float(i) + shift);
    vec3 p = cameraPosition + ray * t;
    float zone = 1. - smoothstep(12.,23.,length(p-vec3(10.5,1.,-4.5)));
    if (zone < .01 || p.y < -8. || p.y > 12.) continue;
    vec3 q = p - wind;
    float haze = texture(erosion, q * vec3(.045,.111,.061)).r;
    float mist = 0.;
    if (p.y < 1.8) {
      float curl = texture(erosion, (q-wind*.22)*vec3(.105,.286,.133)).r;
      float vapour = haze * .73 + curl * .27;
      float sheet = (1. - smoothstep(-2.2,1.8,p.y)) * smoothstep(-8.,-3.6,p.y);
      mist = smoothstep(.463,.764,vapour) * sheet;
    }
    float density = zone * (.0035 * haze * (1. - smoothstep(4.,12.,p.y)) + .245 * mist);
    float a = 1. - exp(-ds * density);
    vec3 color = ambient + sunlightColor * sunlight(p) * (.42 + .83*haze);
    light += visibility * color * a;
    visibility *= 1. - a;
  }
  gl_FragColor = vec4(light,visibility);
}

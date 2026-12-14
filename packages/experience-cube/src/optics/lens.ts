export const bokeh = /* glsl */ `
  varying vec2 st;
  uniform sampler2D image;
  uniform vec2 texel;
  uniform float radius;
  void main() {
    vec4 center = texture2D(image,st);
    float coc = 2. * center.a - 1.;
    float extent = abs(coc);
    if (extent < .045) {
      gl_FragColor = center;
      return;
    }
    vec2 radial = vec2(extent * radius) * texel;
    float lod = max(0.,log2(extent*radius*.28));
    vec3 sum = textureLod(image,st,lod).rgb;
    float weight = 1.;
    vec2 direction = vec2(.6,.8);
    const mat2 spiral = mat2(-.73737,.67549,-.67549,-.73737);
    for (int i = 0; i < DISK_STEPS; i++) {
      float r = sqrt((float(i) + .5) / float(DISK_STEPS));
      vec4 neighbour = textureLod(image,st + direction*radial*r,lod);
      float other = 2.*neighbour.a - 1.;
      // A distant bright sample cannot wash across a focused silhouette.
      float w = smoothstep(-.11,.02,abs(other) - r*extent);
      w *= (coc*other < -.01) ? .03 : 1.;
      sum += neighbour.rgb * w;
      weight += w;
      direction = spiral * direction;
    }
    gl_FragColor = vec4(sum/weight,center.a);
  }
`;

// A one-pixel ping-pong meter. Adapt on the GPU without blocking readback.
export const meter = /* glsl */ `
  varying vec2 st;
  uniform sampler2D image;
  uniform sampler2D previous;
  uniform float adaptation;
  void main(){
    float logL = 0.;
    for (int i=0;i<96;i++){
      vec2 uv = vec2(fract(float(i)*.618033989), (float(i)+.5)/96.);
      vec3 c = texture2D(image,.5 + .80*(uv-.5)).rgb;
      logL += log(.012 + dot(c,vec3(.2126,.7152,.0722)));
    }
    float average = exp(logL/96.);
    float target = clamp(pow(.17/average,.32), .78, 1.22);
    float prior = texture2D(previous,vec2(.5)).r * 2.;
    float ev = mix(prior,target,adaptation);
    gl_FragColor = vec4(ev*.5,0.,0.,1.);
  }
`;

export const finish = /* glsl */ `
  varying vec2 st;
  uniform sampler2D image;
  uniform sampler2D soft;
  uniform sampler2D exposure;
  uniform float seconds;
  uniform vec2 texel;
  uniform float radius;
  void main(){
    vec4 original = texture2D(image,st);
    vec2 disk = st - .5;
    float edge = dot(disk,disk);
    vec2 shift = 1.6*texel*disk*edge;
    vec3 sharp = vec3(texture2D(image,st-shift).r,original.g,texture2D(image,st+shift).b);
    float blur = smoothstep(.32,2.25,abs(2.*original.a-1.)*radius);
    vec3 color = mix(sharp,texture2D(soft,st).rgb,blur);
    color *= texture2D(exposure,vec2(.5)).r * 2.;
    color *= 1. - 1.24*edge*edge;
    // Keep cyan detail in the toe while rolling pale sand toward ivory.
    color = max(vec3(0.), color * vec3(1.022,1.,.993) + vec3(-.003,.001,.003));
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)) + floor(seconds*18.)*.016));
    gl_FragColor.rgb += (grain-.5) * .012;
  }
`;

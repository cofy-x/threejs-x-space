// All image operations before the final display transform use linear scene radiance.
export const vertex = /* glsl */`
  varying vec2 uv0;
  void main() { uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

const common = /* glsl */`
  varying vec2 uv0;
  uniform sampler2D plate, depth;
  uniform vec2 pixel, clip, gate, principal;
  uniform float focus, iris;
  float zAt(vec2 p) {
    float d = texture2D(depth, p).r;
    return clip.x*clip.y / (clip.y - d*(clip.y - clip.x));
  }
  float hash(vec2 pos) {
    return fract(52.982*fract(dot(pos, vec2(.06711056,.00583715))));
  }
  float coc(float z) {
    // Signed thin-lens approximation expressed as a fraction of image height.
    float r = (1. - focus / z)*iris;
    return sign(r)*clamp(abs(r)-.00045, 0., .023);
  }
`;

// Meter only the central 80% so a bright opening at the edge of the hangar
// doesn't pump the exposure. Store log-average compensation in one texel.
export const meter = common + /* glsl */`
  uniform sampler2D history;
  uniform float adapt;
  void main(){
    float sum = 0.;
    for(int i=0;i<6;i++) for(int j=0;j<6;j++){
      vec2 at = (vec2(float(i),float(j))+.5)/6.;
      vec3 linear = textureLod(plate,.1+.8*at, 4.).rgb;
      sum += log2(.018+dot(linear, vec3(.2126,.7152,.0722)));
    }
    float target = clamp((log2(.174) - sum/36.)*.34, -.56,.6);
    float old = texture2D(history,vec2(.5)).r * 2. - 1.;
    gl_FragColor = vec4(vec3(mix(old,target,adapt)*.5+.5),1.);
  }
`;

// A spiral aperture with independent near coverage. Reject far samples outside
// the centre's circle of confusion and near samples that cannot reach this pixel.
export const gather = common + /* glsl */`
  void main(){
    float z = zAt(uv0);
    float centerRadius = abs(coc(z));
    float radius = max(centerRadius, .003);
    vec2 aspect = vec2(pixel.x/pixel.y, 1.);
    for(int i=0;i<4;i++){
      float a = float(i)*1.570796;
      vec2 d = vec2(cos(a),sin(a))*.008*aspect;
      radius = max(radius, -coc(zAt(uv0+d)));
    }
    float weight = 1.;
    vec3 sum = texture2D(plate,uv0).rgb;
    vec3 front = vec3(0.);
    float coverage = 0.;
    vec2 direction = vec2(1.,0.);
    for(int i=0;i<DISK;i++){
      direction = mat2(-.737369,.67549,-.67549,-.737369)*direction;
      float r = sqrt((float(i)+.5)/float(DISK))*radius;
      vec2 p = uv0 + r*direction*aspect;
      float sampleZ = zAt(p);
      float sampleRadius = coc(sampleZ);
      float kernel = max(1., r / (pixel.y*sqrt(float(DISK))));
      vec3 c = textureLod(plate,p,log2(kernel)).rgb;
      float reach = smoothstep(r-pixel.y,r+pixel.y,abs(sampleRadius));
      float near = smoothstep(.004,.04,(z-sampleZ)/z);
      float far = smoothstep(.004,.04,(sampleZ-z)/z);
      float mask = smoothstep(r-pixel.y,r+pixel.y,centerRadius);
      float w = mask * mix(1.,reach,near) * (1.-far*(1.-mask));
      sum += c*w;
      weight += w;
      float f = near*reach*(1.-smoothstep(-.002,0.,sampleRadius));
      coverage += f;
      front += f*c;
    }
    float veil = clamp(coverage / float(DISK)*1.5,0.,1.);
    vec3 color = mix(sum / weight,front / max(coverage,.001),veil);
    gl_FragColor = vec4(color, veil);
  }
`;

export const finish = common + /* glsl */`
  uniform sampler2D soft, reading;
  uniform float seconds, ev, fx, exposureAuto, grade, motion, edgeFilter;
  uniform mat4 previous;
  vec3 positionAt(vec2 p) {
    return vec3((p*2.-1.+principal)*gate,-1.)*zAt(p);
  }
  float visibility(vec2 p, vec3 here) {
    // Choose the shallower gradient on each axis, keeping silhouettes out of the
    // normal estimate. The two radii pick up both deep recesses and small joints.
    vec3 dx = positionAt(p+vec2(pixel.x,0.))-here;
    vec3 rx = here-positionAt(p-vec2(pixel.x,0.));
    vec3 dy = positionAt(p+vec2(0.,pixel.y))-here;
    vec3 ry = here-positionAt(p-vec2(0.,pixel.y));
    vec3 n = normalize(cross(abs(dx.z)<abs(rx.z)?dx:rx, abs(dy.z)<abs(ry.z)?dy:ry));
    float obscurance = 0.;
    float reach = clamp(-here.z * gate.y * .123,.012,.38);
    float angle = hash(gl_FragCoord.xy)*6.283;
    vec2 dir = vec2(cos(angle),sin(angle));
    for(int i=0; i<SAMPLES; i++){
      dir = mat2(-.737369,.67549,-.67549,-.737369)*dir;
      float r = (float(i)+.7)/float(SAMPLES);
      vec2 offset = dir*max(1.5*pixel.y, .044*r*r)*vec2(pixel.x/pixel.y,1.);
      vec3 d = positionAt(p+offset)-here;
      float dist = max(length(d),.00001);
      float falloff = clamp(1.-dist/reach,0.,1.);
      obscurance += max(0., dot(n,d)/dist-.085) * falloff;
    }
    return max(.32,1.-2.4*obscurance/float(SAMPLES));
  }
  vec3 blurMotion(vec3 color, vec2 p) {
    vec4 last = previous * vec4(p*2.-1., texture2D(depth,p).r*2.-1.,1.);
    vec2 velocity = (last.xy / max(.001,last.w) *.5+.5-p) * motion;
    velocity /= max(1.,length(velocity)/.009);
    float sum = 1.;
    float z = zAt(p);
    for(int i=1;i<=4;i++){
      vec2 q = p+velocity*float(i)*.25;
      float w = 1.-smoothstep(.003,.04,abs(zAt(q)-z)/z);
      color += texture2D(plate,q).rgb*w;
      sum += w;
    }
    return color/sum;
  }
  // Use the local luminance gradient to sample along fine silhouettes on
  // devices running without multisample coverage.
  vec3 resolveEdge(vec2 p, vec3 center) {
    vec3 y = vec3(.21,.72,.07);
    float l = sqrt(dot(center,y));
    vec2 dx = vec2(pixel.x,0.), dy = vec2(0.,pixel.y);
    float n = sqrt(dot(texture2D(plate,p+dy).rgb,y));
    float e = sqrt(dot(texture2D(plate,p+dx).rgb,y));
    float s = sqrt(dot(texture2D(plate,p-dy).rgb,y));
    float w = sqrt(dot(texture2D(plate,p-dx).rgb,y));
    vec2 slope = vec2(e-w,n-s);
    float d = length(slope);
    if (d < .055) return center;
    vec2 tangent = vec2(slope.y,-slope.x)/d * pixel * .72;
    vec3 pair = .5*(texture2D(plate,p+tangent).rgb+texture2D(plate,p-tangent).rgb);
    float bias = abs(l-(n+s+w+e)*.25);
    return mix(center,pair,.6*smoothstep(.023,.12,bias));
  }
  vec3 diffusion(vec2 p, float level) {
    vec2 q = pixel * exp2(level) * .55;
    return .25*(textureLod(plate,p+q,level).rgb+textureLod(plate,p-q,level).rgb+
      textureLod(plate,p+vec2(q.x,-q.y),level).rgb+textureLod(plate,p+vec2(-q.x,q.y),level).rgb);
  }
  void main(){
    vec2 edge = uv0*2.-1.;
    float r2 = dot(edge,edge);
    vec2 p = uv0 - .0012*fx*r2*edge;
    vec3 pos = positionAt(p);
    vec3 color = texture2D(plate,p).rgb;
    if(edgeFilter>0.) color = resolveEdge(p,color);
    if(motion>0.) color = blurMotion(color,p);
    float ao = visibility(p, pos);
    if(fx > 0.) {
      float blur = abs(coc(-pos.z));
      #ifndef ECONOMY
        vec2 fringe = edge * r2 * .00018;
        color.rb = mix(color.rb, vec2(texture2D(plate,p+fringe).r,texture2D(plate,p-fringe).b), .64);
        if(iris>.00001){
          vec4 disk = texture2D(soft,p);
          float mixWeight = max(smoothstep(.55,3.,blur/pixel.y),disk.a);
          color = mix(color,disk.rgb,mixWeight);
          ao = mix(ao, .93, mixWeight*.48);
        }
        vec3 bloom = diffusion(p,3.)*.63+diffusion(p,5.)*.37;
        color += max(bloom-.26,vec3(0.))*.105;
        color += max(diffusion(vec2(1.)-p,6.)-1.5,vec3(0.))*.022;
      #endif
      color *= 1.-.16*r2;
    }
    color *= ao;
    float gain = ev + exposureAuto * (texture2D(reading,vec2(.5)).r*2.-1.);
    color = max(color*exp2(gain)*grade,vec3(0.));
    // Display transform is applied here once, after highlights have contributed
    // to the lens. A slight S curve restores contrast in the middle tones.
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    gl_FragColor.rgb = pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1.17));
    vec3 negative = gl_FragColor.rgb;
    gl_FragColor.rgb = negative * (1. + .28*(1.-negative)*smoothstep(.08,.48,negative));
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy+floor(seconds*24.))-.5)*(.012*fx);
  }
`;

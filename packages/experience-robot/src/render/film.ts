export const screen = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }
`;

export const luminance = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D source;
  void main() {
    vec2 d = (vUv-.5)*2.;
    float weight = exp(-1.64 * dot(d,d));
    float y = dot(texture2D(source,vUv).rgb,vec3(.2126,.7152,.0722));
    gl_FragColor = vec4((log2(clamp(y,.003,3.))+9.)*.09*weight,weight,0.,1.);
  }
`;

export const adaptation = /* glsl */ `
  uniform sampler2D meter;
  uniform sampler2D previous;
  uniform float seconds;
  void main() {
    vec2 reading = textureLod(meter,vec2(.5),6.).rg;
    float y = reading.x / max(.001,reading.y*.09)-9.;
    float goal = clamp(.68*exp2((log2(.04)-y)*.26),.412,.99);
    float initial = texture2D(previous,vec2(.5)).r;
    float response = initial > goal ? 3.171 : 1.53;
    gl_FragColor = vec4(mix(goal,initial,exp(-seconds*response)),0.,0.,1.);
  }
`;

export const gather = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 pixel;
  uniform bool threshold;
  varying vec2 vUv;
  vec3 tap(vec2 offset) {
    vec3 flux = texture2D(source,vUv + offset * pixel).rgb;
    if (!threshold) return flux;
    float power = max(flux.x,max(flux.y,flux.z));
    return flux * smoothstep(.52,1.461,power) / (1.+.113*power);
  }
  void main() {
    vec3 sum = tap(vec2(.0)) * 4.;
    for (int i=0; i<8; ++i) {
      float a = float(i)*.78539816;
      vec2 r = vec2(cos(a),sin(a));
      sum += tap(r * 1.29) * 2. + tap(r * 2.63);
    }
    gl_FragColor = vec4(sum/28.,1.);
  }
`;

// Half-resolution depth contacts and tapered volumes from the door and the
// clerestory. Ray length is clipped at the nearest opaque surface.
export const atmosphere = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D depth;
  uniform sampler2D weather;
  uniform mat4 viewToWorld;
  uniform mat4 projectionToView;
  uniform vec2 pixel;
  uniform float phase;
  uniform float strength;
  uniform float scale;
  uniform bool shafts;

  vec3 at(vec2 uv) {
    vec4 v = projectionToView * vec4(uv*2.-1.,texture2D(depth,uv).x*2.-1.,1.);
    return v.xyz/v.w;
  }

  vec3 beam(vec3 eye, vec3 delta, float jitter) {
    vec3 p = eye;
    vec3 stepRay = normalize(delta)*min(44.,length(delta))/12.;
    float sum = .0;
    p += stepRay*jitter;
    for (int i=0; i<12; ++i) {
      vec2 xz = mat2(.942755,.333487,-.333487,.942755)*p.xz;
      vec2 coord = vec2(xz.x-.281*xz.y, p.y+.32*xz.y);
      float within = smoothstep(-24.2,-21.7,xz.y) * (1.-smoothstep(1.,6.,xz.y));
      float air = texture2D(weather,p.xz*.069+vec2(.003,.001)*phase).g;
      float gate = (1.-smoothstep(1.82,4.19,abs(coord.x+.7))) *
                   (1.-smoothstep(1.1,3.7,abs(coord.y-1.05))) * within;
      float shaft = (1.-smoothstep(.25,1.35,abs(p.x+.42*p.y+4.99))) *
                    (1.-smoothstep(1.2,3.69,abs(p.z-.16*p.y+2.5)));
      sum += (.29+air)*(.009*gate+.007*shaft);
      p += stepRay;
    }
    return vec3(.33,.615,1.) * sum * length(stepRay);
  }
  void main() {
    vec3 p = at(vUv);
    vec3 face = normalize(cross(dFdx(p), dFdy(p)));
    float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005839))));
    float ao = 0.;
    if (-p.z < 28. && strength > .0) {
      vec2 dir = vec2(cos(6.283*noise),sin(6.283*noise));
      vec2 radius = pixel * clamp(scale / max(.01,-p.z), 2., 48.);
      for (int i=0; i<12; ++i) {
        float r = (float(i)+.431)/12.;
        vec3 to = at(vUv+dir*radius*(.069+.93*r*r)) - p;
        float dist = max(.001,length(to));
        ao += max(0.,dot(face,to/dist)-.104) * (1.-smoothstep(.013,.353,dist));
        dir = mat2(-.737369,.67549,-.67549,-.737369) * dir;
      }
    }
    vec3 veil = vec3(.0);
    if (shafts) veil = beam(viewToWorld[3].xyz,mat3(viewToWorld)*p,noise);
    gl_FragColor = vec4(veil,clamp(1.-ao*strength*.162, .261,1.));
  }
`;

export const develop = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D frame;
  uniform sampler2D depth;
  uniform sampler2D air;
  uniform sampler2D exposure;
  uniform sampler2D glowA;
  uniform sampler2D glowB;
  uniform sampler2D glowC;
  uniform sampler2D glowD;
  uniform sampler2D marking;
  uniform sampler2D motion;
  uniform mat4 projectionToWorld;
  uniform mat4 previous;
  uniform vec2 pixel;
  uniform vec2 planes;
  uniform vec2 lens;
  uniform vec3 outline;
  uniform vec4 guide;
  uniform float phase;
  uniform float ev;
  uniform vec3 jets[2];
  uniform float wash;
  uniform float diffusion;
  uniform float shutter;
  uniform float iridescence;
  uniform bool effects;
  uniform bool autoMeter;
  uniform bool selected;
  uniform bool detail;
  uniform bool defocus;
  uniform bool fade;
  uniform float iris;
  float range(float z) {
    return planes.x*planes.y / max(.0001,(planes.y - z*(planes.y-planes.x)));
  }
  float circle(float z) {
    return clamp(lens.y * abs(z - lens.x) / max(.01,z), .0, 22.);
  }
  vec3 readLens(vec2 uv, float d, float noise) {
    vec3 center = texture2D(frame,uv).rgb;
    float z = range(d);
    float coc = defocus ? circle(z) : .0;
    vec2 velocity = vec2(.0);
    if (shutter > .0) {
      vec4 mech = texture2D(motion,uv);
      vec4 world = projectionToWorld * vec4(uv*2.-1.,d*2.-1.,1.);
      vec4 old = previous * world;
      vec2 dolly = uv - (old.xy/old.w*.5+.5);
      velocity = mix(dolly,(mech.xy-.5)/9.,step(.59,mech.a)) * shutter;
      velocity /= max(1.,length(velocity/pixel)/11.);
    }
    float speed = length(velocity/pixel);
    float blur = max(speed, coc);
    if (blur < .57) return center;
    vec3 c = center;
    float w = 1.;
    vec2 dir = vec2(cos(noise*6.283),sin(noise*6.283));
    int taps = detail ? 18 : 9;
    for (int i=0; i<18; ++i) {
      if (i >= taps) break;
      float x = (float(i)+.5) / float(taps);
      vec2 coord = uv + dir * sqrt(x) * pixel * coc + (x-.5)*velocity;
      vec3 sampleRGB = texture2D(frame,coord).rgb;
      float test = range(texture2D(depth,coord).x);
      // Protect the sharp silhouette of the near plate when background
      // bokeh reaches past its edge. Let highlights form a bright aperture.
      float edge = smoothstep(.0,.081,(z-test)/max(.01,z));
      float gain = 1.+.38*min(4.,dot(sampleRGB,vec3(.33)));
      float weight = gain * (1. - edge * .995);
      c += sampleRGB * weight;
      w += weight;
      dir = mat2(-.737369,.67549,-.67549,-.737369) * dir;
    }
    return mix(center,c/w,smoothstep(.54,1.88,blur));
  }
  vec3 halation(vec2 uv) {
    vec3 small = texture2D(glowA,uv).rgb;
    vec3 medium = texture2D(glowB,uv).rgb;
    vec3 wide = texture2D(glowC,uv).rgb;
    vec3 halo = texture2D(glowD,uv).rgb;
    vec3 glare = vec3(.0);
    for (int i=1; i<=5; i++) {
      float d = float(i);
      vec2 r = vec2(.0016*d*d,0.);
      glare += (texture2D(glowB,uv+r).rgb+texture2D(glowB,uv-r).rgb) / (2.+d);
    }
    return small*.147 + medium*.123 + wide*.153 + halo*.188 + glare*.038;
  }

  float mask(vec2 uv) { return texture2D(marking,uv).r; }
  vec3 highlight(vec2 uv, vec3 color) {
    float inner = mask(uv);
    vec2 s = pixel * clamp(1.8/(pixel.y*940.),1.312,4.76);
    float hi = inner;
    float lo = inner;
    for (int i=0; i<8; ++i) {
      float a = float(i)*.78539816;
      float at = mask(uv+s*vec2(cos(a),sin(a)));
      hi = max(hi,at);
      lo = min(lo,at);
    }
    color = mix(color,outline,.727*(hi-lo)+inner*.049);
    // One open ring on the assembled centre, one solid stud on the part.
    // Project into the same lens coordinates as the selection mask.
    vec2 unit = pixel * clamp(1./(pixel.y*890.),.83,2.6);
    vec2 travel = (guide.zw-guide.xy)/unit;
    float span = length(travel);
    if (span > 14.) {
      vec2 p = (uv-guide.xy)/unit;
      vec2 axis = travel/span;
      float x = dot(axis,p);
      float side = abs(dot(vec2(-axis.y,axis.x),p));
      float ring = abs(length(p)-5.);
      float stud = length(p-travel);
      float edge = min(ring,stud-2.3);
      float dash = smoothstep(1.2,2.4,abs(mod(x,10.)-5.));
      dash *= step(8.,x)*step(x,span-6.);
      float ink = max(1.-smoothstep(.7,1.8,edge),dash*(1.-smoothstep(.16,1.35,side)));
      float shade = max(1.-smoothstep(1.1,3.1,edge),dash*(1.-smoothstep(.8,2.3,side)));
      vec3 mark = stud < 5. ? outline : vec3(.89,.95,1.);
      vec3 trace = mix(color*(1.-.74*shade),mark,ink);
      color = mix(color,trace,smoothstep(14.,25.,span));
    }
    return color;
  }

  // Only refract rays that cross the column of turbulent air under a fan.
  // Clamp the closest point to opaque depth to leave the foreground sharp.
  vec2 downwash(vec2 uv) {
    vec4 hit = projectionToWorld * vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
    vec4 origin = projectionToWorld * vec4(uv*2.-1.,-1.,1.);
    vec3 eye = origin.xyz/origin.w;
    vec3 ray = hit.xyz/hit.w-eye;
    float magnitude = .0;
    for (int i=0; i<2; ++i) {
      vec3 center = jets[i];
      vec3 ratio = vec3(1.,1.65/center.y,1.);
      center.y *= .5;
      vec3 offset = (center-eye)*ratio;
      vec3 v = ray*ratio;
      float a = clamp(dot(offset,v)/max(.001,dot(v,v)),.0,1.);
      float distance = length(offset-v*a);
      magnitude += 1.-smoothstep(.26,1.04,distance);
    }
    float ripple = sin(uv.y*288.-phase*32.+sin(uv.x*127.-phase*17.));
    return pixel * vec2(ripple,cos(uv.x*173.+phase*29.)*.44) * magnitude*wash*1.53;
  }

  vec3 tone(vec3 c) {
    c = max(vec3(0.),c);
    // A soft shoulder with a small amount of highlight desaturation retains
    // the orange core of the lamp while avoiding clipped white paint.
    float high = max(c.r,max(c.g,c.b));
    c = mix(c,vec3(high),.097*smoothstep(2.65,12.,high));
    return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  }
  void main() {
    vec2 d = vUv - .5;
    float r = dot(d,d);
    vec2 uv = vUv + (effects ? d*(r-.44)*.022 : vec2(.0));
    if (wash > .0) uv += downwash(uv);
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy+phase,vec2(.06711,.005837))));
    float depth0 = texture2D(depth,uv).r;
    vec3 c = readLens(uv,depth0,grain);
    vec4 scatter = texture2D(air,uv);
    c *= scatter.a;
    if (effects) {
      vec2 fringe = d*r*iridescence;
      c.r += (texture2D(frame,uv+fringe).r-texture2D(frame,uv).r)*.264;
      c.b += (texture2D(frame,uv-fringe).b-texture2D(frame,uv).b)*.264;
      c = max(c,vec3(.0)) + halation(uv)*diffusion + scatter.rgb;
      c *= 1.-smoothstep(.081,.55,r)*.49;
    }
    c = tone(c * ev * (autoMeter ? texture2D(exposure,vec2(.5)).x : .689));
    c = pow(c,vec3(1./2.2));
    if (effects) {
      c *= vec3(1.014,1.008,.989);
      c += vec3(.009,.016,.023) * (1.-c);
      c += (grain-.5)*.016;
    }
    if (selected) c = highlight(uv,c);
    if (fade) c *= iris;
    gl_FragColor = vec4(c,1.);
  }
`;

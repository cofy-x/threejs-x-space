const shared = /* glsl */ `
  varying vec3 p;
  varying vec2 limits;
  varying vec4 trail;
  varying vec2 hull;
  uniform float seconds;
  uniform vec4 vessel;
  // Primary divergent fronts spread in canal coordinates. At each bank the
  // image source folds the crest back toward the channel with less energy.
  vec4 wake() {
    float x = p.x-trail.x;
    float age = seconds-trail.y - x*trail.w/max(.15,trail.z);
    float width = .355+.39*age;
    float side = sign(x);
    float wall = mix(limits.x,limits.y,step(0.,x));
    float power = smoothstep(.0,.44,age)*exp(-.123*max(age,0.))*min(trail.z,1.6);
    power*=1.-smoothstep(2.57,2.87,hull.y);
    return vec4(abs(x)-width,abs(2.*wall-p.x-trail.x)-width,side,power);
  }
`;

export const waterVertex =
  shared +
  /* glsl */ `
  attribute vec2 banks;
  attribute vec4 history;
  void main(){
    p=position;
    limits=banks;
    trail=history;
    vec2 rel=p.xz-vessel.xy;
    hull=vec2(dot(rel,vec2(vessel.w,-vessel.z)),dot(rel,vessel.zw));
    float bow=length(vec2(hull.x,hull.y-2.82));
    vec4 w=wake();
    p.y = .0031*sin(3.3*p.x+2.1*p.z-seconds*1.54)+.0022*sin(5.3*p.z-.7*p.x+seconds);
    p.y += .022*w.w*exp(-14.*w.x*w.x)+.034*exp(-4.*bow*bow);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;

export const rainCells = /* glsl */ `
  vec3 hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+33.33);
    return fract((a.xxy+a.yzz)*a.zyx);
  }
  vec3 impact(vec2 cell, float time) {
    vec3 h=hash(cell);
    float age=mod(time+3.2*h.z,.66+.52*h.x);
    return vec3(.34+.32*hash(cell+floor((time+3.2*h.z)/(.66+.52*h.x))).xy,age);
  }
`;

export const waterFragment =
  shared +
  rainCells +
  /* glsl */ `
  uniform sampler2D reflected;
  uniform mat4 mirror;
  uniform vec4 blade;
  uniform vec4 eddies[7];
  uniform sampler2D current;

  vec3 rings(vec2 point,float time) {
    vec2 cell=floor(point);
    vec3 hit=impact(cell,time);
    vec2 d=fract(point)-hit.xy;
    float age=hit.z;
    float r=length(d);
    float scale=.63+hit.x;
    float phase=r-(.446+.132*hit.y)*age;
    float wave=smoothstep(-.159,-.027,phase)*(1.-smoothstep(-.027,.023,phase));
    wave*=1.-smoothstep(.012,.592,age);
    float flash=(1.-smoothstep(.005,.026,r))*(1.-smoothstep(0.,.106,age));
    return vec3(d/max(.004,r)*wave*sin(phase*131.*scale)*.087*scale,flash);
  }

  float front(float distance) {
    return exp(-abs(distance)*3.05)*sin(distance*18.)* (1.-smoothstep(.01,.3,distance));
  }

  void main() {
    vec3 sight=cameraPosition-p;
    float d=length(sight);
    vec3 eye=sight/d;
    float bridge=min(abs(p.z),abs(p.z+45.));
    float bank=max(.0,min(p.x-limits.x,limits.y-p.x));
    float height=smoothstep(1.13,3.28,bridge);
    float edge=smoothstep(.03,.72,bank);
    float exposed=smoothstep(1.33,1.53,bridge)*smoothstep(.07,.45,bank);
    float nearField=1.-smoothstep(4.,16.,d);
    float t=seconds;
    vec2 flow = p.xz - vec2(.008,.058)*t + vec2(.054,.101)*(1.-edge)*sin(t*.51);
    vec2 swell = texture2D(current,flow*.057+vec2(.005,.012)*t).rg-.5;
    vec2 ripple = texture2D(current,flow*vec2(.184,.298)+swell*.026-vec2(.012,-.035)*t).rg-.5;
    vec2 chop = texture2D(current,flow*vec2(.691,1.34)+ripple*.039+vec2(.017,-.06)*t).rg-.5;
    float wind=.8+.3*sin(.725*p.x+.38*p.z-t*.37);
    vec2 slope=(.059*swell+.083*ripple+.046*chop)*wind*(.54+.46*height)*(.72+.28*edge);
    float flash=0.;
    float resolve=1.-smoothstep(.016,.059,max(fwidth(p.x),fwidth(p.z)));
    if (d<16. && exposed>0.) {
      vec3 a=rings(p.xz*1.31,t);
      vec3 b=rings(p.zx*1.87+vec2(.78,.88),t*.867).yxz;
      vec3 c=rings(p.xz*2.52+vec2(.374,.719),t*1.12);
      vec3 rain=(a+b*.86+c*.66)*exposed*nearField*resolve;
      slope+=rain.xy;
      // Bright crests and darker trailing troughs remain readable over a
      // uniform reflection of the sky. Cut the signal below pixel scale.
      flash+=rain.z*.39+max(-.012,dot(rain.xy,vec2(.36,-.54)))+.34*length(rain.xy);
    }
    vec4 w=wake();
    float turbulence=0.;
    if(w.w>.001) {
      float crest=front(w.x+ripple.x*.082)+.36*front(w.x+.49)+.38*front(w.y+chop.y*.15);
      slope+=vec2(w.z,.39)*crest*w.w*.214;
      turbulence=w.w*(.91*exp(-abs(w.x)*2.23)+.61*exp(-abs(w.x+.74)*1.83));
      flash+=max(.0,crest)*max(.0,.132+chop.x)*w.w*.36;
    }
    float side=abs(hull.x)-(.72-.37*pow(min(1.,abs(hull.y)/3.),3.));
    float contact=exp(-5.*max(0.,side))*(1.-smoothstep(2.81,3.39,abs(hull.y)));
    float bow=length(vec2(hull.x,hull.y-2.91));
    vec2 pressure=vec2(hull.x*.53,hull.y-2.82);
    slope+=.107*pressure*exp(-2.76*bow)*sin(27.*bow-.92*t);
    slope+=.094*contact*vec2(sin(32.*side-5.*t),.25*sin(hull.y*21.+3.*t));
    turbulence+=1.18*contact+1.43*exp(-2.03*bow);
    vec2 bladeDist=p.xz-blade.xy;
    float dip=exp(-15.*dot(bladeDist,bladeDist));
    turbulence+=2.17*blade.z*dip;
    flash+=dip*blade.z*max(.0,.07+chop.x)*.21;
    if(abs(p.x-vessel.x)<6. && abs(p.z-vessel.y+8.)<10.){
      for(int i=0;i<7;i++){
        vec4 e=eddies[i];
        float age=t-e.z;
        if(age>8.)continue;
        vec2 q=p.xz-e.xy-vec2(.056*e.w,.073)*age;
        float radius=length(q);
        float r=radius-.372*age;
        float power=exp(-.49*age);
        vec2 azimuth=q/max(.001,radius);
        slope+=azimuth*(front(1.46*r)*power*.175);
        flash+=max(.0,front(1.46*r))*power*.085;
        slope+=vec2(-azimuth.y,azimuth.x)*(.038*e.w*power*exp(-3.*radius));
        turbulence+=2.3*power*exp(-2.7*radius);
      }
    }
    slope+=turbulence*(chop+ripple)*.109;
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    float nv=clamp(dot(n,eye),0.,1.);
    float fresnel=.139+.837*pow(1.-nv,3.29);
    // Compare the two reflected rays at an estimated distance to the opposite
    // facade. The larger reflected frustum retains detail near the screen edge.
    vec3 bend=reflect(-eye,n)-vec3(-eye.x,eye.y,-eye.z);
    vec4 projected=mirror*vec4(p+bend*(d*.49/(1.+.061*d)),1.);
    vec2 uv=clamp(projected.xy/max(.0001,projected.w),vec2(.003),vec2(.997));
    float blur=clamp(.18+.46*turbulence+.086*max(0.,d-8.),0.,3.75);
    vec3 light=textureLod(reflected,uv,blur).rgb;

    float landing=min(abs(p.z+16.),abs(p.z-34.5));
    float shallows=(1.-smoothstep(1.22,1.71,landing))*(1.-smoothstep(2.67,3.04,bank));
    float depth=mix(.38,1.84,smoothstep(0.,2.45,bank));
    depth=mix(depth,.093+.68*max(0.,bank-2.34),shallows);
    depth=mix(depth,.09,dip);
    vec3 silt=mix(vec3(.062,.087,.068),vec3(.036,.061,.051),1.-exp(-1.76*depth));
    float shade=(.39+.61*height)*(.34+.66*edge)*(.98+.29*swell.x)*(1.-.63*contact);
    float moored=length(vec2((p.x-limits.y+1.095),.35*(p.z-18.)));
    shade*=.49+.51*smoothstep(.59,1.24,moored);
    float air=exp(-.00058*d*d);
    vec3 fog=vec3(.686,.774,.785);
    vec3 scatter=mix(fog,silt*shade,air);
    vec3 color=mix(scatter,light,fresnel)+flash*air;
    color+=vec3(.034,.041,.041)*turbulence*(.74+chop.x)*air;
    float transmit=max(shallows,dip)*(1.-fresnel)*air*exp(-3.88*depth/max(.38,eye.y))*.72;
    color*=.63+.37*smoothstep(.0,.29,bank);
    gl_FragColor=vec4(color,1.-transmit);
    #include <colorspace_fragment>
  }
`;

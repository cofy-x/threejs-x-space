import * as T from "three";
import { Parts, type V } from "./parts";

const pivots = [-0.052, 0.605];
const park = 0.067;
const arc = 1.57;
const inner = 0.124;
const outer = 0.704;
const rake = Math.atan2(0.57, 0.555);
const bladeLength = outer - inner;

// The local XY plane of the linkage is coincident with the windscreen.
// The same metric pivot coordinates and sweep radii drive the water mask.
export function linkage(root: T.Group, base: T.Material) {
  const mount = new T.Group();
  mount.position.set(0, 0.9 + 0.009 * Math.sin(rake), -1.05 - 0.009 * Math.cos(rake));
  mount.rotation.x = rake;
  root.add(mount);
  const links = pivots.map((x) => {
    const joint = new T.Group();
    joint.position.x = x;
    mount.add(joint);
    const bar = new Parts(base);
    bar.rod([0, 0, 0], [0, 0, -0.038], 0.019, 0x303435, 0.014);
    bar.box([-(inner + outer) * 0.5, 0, 0], [bladeLength, 0.012, 0.014], 0x121517);
    bar.line(
      [
        [-inner - 0.022, 0, -0.006],
        [-0.33, 0, -0.024],
        [-0.45, 0, -0.024],
        [-outer + 0.03, 0, -0.006],
      ],
      0.004,
      0x272c30,
    );
    bar.line(
      [
        [0, 0, -0.027],
        [-0.09, -0.025, -0.025],
        [-0.28, -0.018, -0.03],
        [-0.39, 0, -0.03],
      ],
      0.008,
      0x232629,
    );
    bar.box([-0.39, 0, -0.021], [0.06, 0.017, 0.025], 0x3a3f42, 0.004);
    bar.finish(joint);
    return joint;
  });
  return (phase: number) => {
    const sweep = park + arc * 0.5 * (1 - Math.cos(phase));
    for (const link of links) link.rotation.z = -sweep;
  };
}

// Cluster falling spray around larger impacts. Overlapping caps share one
// height field, so there is a single refracting surface at each point.
// The two encoded slopes are premultiplied by coverage for mip filtering.
function beadField() {
  const size = 512;
  const h = new Float32Array(size * size);
  const phase = new Float32Array(h.length);
  const data = new Uint8Array(h.length * 4);
  let seed = 50797;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const index = (x: number, y: number) => (x & (size - 1)) + (y & (size - 1)) * size;
  function bead(cx: number, cy: number, r: number) {
    const skew = 0.29 * (random() - 0.5);
    const stretch = 0.72 + 0.49 * random() + r * 0.061;
    const salt = random();
    const span = Math.ceil(r * 2.1);
    for (let j = -span; j <= span; j++) {
      const y = Math.floor(cy) + j,
        v = (y - cy) / (r * stretch);
      for (let i = -span; i <= span; i++) {
        const x = Math.floor(cx) + i,
          u = ((x - cx) / r + skew * v) * (1 + 0.24 * v);
        const z = 1 - u * u - v * v;
        if (z <= 0) continue;
        const k = index(x, y);
        const height = r * (Math.sqrt(0.36 + 0.64 * z) - 0.6);
        if (height > (h[k] ?? 0)) {
          h[k] = height;
          phase[k] = salt;
        }
      }
    }
  }
  for (let i = 0; i < 1440; i++) {
    const x = random() * size,
      y = random() * size;
    const r = 1.15 + 5.25 * random() ** 2.5;
    bead(x, y, r);
    for (let n = 0; n < 4; n++) {
      const a = random() * Math.PI * 2,
        d = r + 1 + random() * 12;
      bead(x + d * Math.cos(a), y + d * Math.sin(a), 0.53 + 1.4 * random());
    }
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = index(x, y);
      const u = (h[index(x - 1, y)] ?? 0) - (h[index(x + 1, y)] ?? 0);
      const v = (h[index(x, y - 1)] ?? 0) - (h[index(x, y + 1)] ?? 0);
      const coverage = Math.min(1, (h[i] ?? 0) * 4);
      const gain = coverage / Math.sqrt(0.59 + u * u + v * v);
      data[i * 4] = Math.round((u * gain + 1) * 127.5);
      data[i * 4 + 1] = Math.round((v * gain + 1) * 127.5);
      data[i * 4 + 2] = Math.round(coverage * 255);
      data[i * 4 + 3] = Math.round((phase[i] ?? 0) * coverage * 255);
    }
  const texture = new T.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapNearestFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = `
varying vec2 local;
varying vec3 viewPoint;
varying vec3 viewNormal;
void main(){
  local=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  viewPoint=mv.xyz;
  viewNormal=normalMatrix*normal;
  gl_Position=projectionMatrix*mv;
}`;

const fragmentShader = `
varying vec2 local;
varying vec3 viewPoint;
varying vec3 viewNormal;
uniform sampler2D background, beads;
uniform float phase, seconds, speed, isInside, windowId;
const float tau=6.2831853;
// Reject invalid radiance before it can be mirrored across the window.
vec3 finite(vec3 value){
  return any(isnan(value)) ? vec3(0.) : clamp(value,0.,256.);
}
vec3 random3(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.xxy+v.yzz)*v.zyx);
}
// Time since the last crossing in either direction. Radius is in metres,
// phase in radians. A short-lived streak and a moving meniscus follow
// the actual linkage even if the simulation skips over several rotations.
vec3 sinceBlade(float x){
  vec2 v=local-vec2(x,0.);
  float r=length(v);
  float a=atan(v.y,-v.x);
  float t=(a-${park})/${arc};
  if(r<${inner} || r>${outer} || t<0. || t>1.)return vec3(12.,0.,0.);
  float crossing=acos(1.-2.*t);
  float age=min(mod(phase-crossing,tau),mod(phase+crossing,tau));
  float blade=(a-(${park}+${arc}*.5*(1.-cos(phase))))*r;
  float ridge=(1.-smoothstep(.003,.011,abs(blade)))*sign(blade);
  float furrow=sin(426.*r)+.66*sin(r*1660.);
  return vec3(age,ridge,furrow*(1.-smoothstep(.02,1.6,age)));
}

// Runoff follows meandering channels in pane space. The varying slope of
// the clock makes the drops cling, release, and accelerate independently.
vec4 runoff(vec2 p, float age){
  float band=p.x*23.;
  vec3 k=random3(vec2(floor(band),windowId));
  float clock=seconds*(.17+.57*k.x)+k.y*10.;
  float fall=clock-.113*sin(tau*clock);
  float y=p.y*4.6+fall;
  float size=fract(floor(y)*.417+k.z);
  float bend=.055*sin(p.y*52.+31.*k.y)+.024*sin(187.*p.y+9.*k.z);
  float x=fract(band)-.5+.36*(k.y-.5)+bend;
  float r=.074+.127*size;
  float v=(fract(y)-.24)*4.99;
  float trail=smoothstep(0.,r*1.8,v)*(1.-smoothstep(.42,1.1+2.28*size,v));
  trail*=.32+.68*size;
  float taper=.39+.18*sin(p.y*321.);
  vec2 q=vec2(x*(1.+.21*clamp(v/r,-1.,1.)),v*.64)/r;
  float d=dot(q,q);
  float formed=smoothstep(.5,3.9,age-.65*size);
  float cap=(1.-smoothstep(.61,1.16,d))*formed;
  float line=trail*(1.-smoothstep(.4,1.,abs(x)/(r*taper)))*formed;
  float wake=trail*(1.-smoothstep(.26,1.38,abs(q.x)))*formed;
  return vec4(q*cap+vec2(x/(r*taper)*line*.81,line*.126),cap+.72*line,wake);
}

vec3 spray(vec2 p,float age){
  vec4 sampleDrop=texture2D(beads,p);
  float k=sampleDrop.a/max(.004,sampleDrop.b);
  float born=fract(k+seconds*.208);
  float growth=smoothstep(.0,.058,born)*(1.-smoothstep(.83,1.,born));
  float rewet=smoothstep(.01,.41,age-.25-k*3.38);
  return vec3((sampleDrop.xy-vec2(128./255.))*2.,sampleDrop.b)*growth*rewet;
}

void main(){
  vec2 pixel=1./vec2(textureSize(background,0));
  vec2 screen=gl_FragCoord.xy*pixel;
  vec2 aspect=vec2(pixel.x/pixel.y,1.);
  vec3 wipe=vec3(12.,0.,0.);
  if(windowId==0.){
    vec3 left=sinceBlade(${pivots[0]}),right=sinceBlade(${pivots[1]});
    wipe=left.x<right.x?left:right;
  }
  float wet=smoothstep(.12,3.62,wipe.x);
  vec2 p=local+vec2(windowId*.423,windowId*.78);
  vec3 stuck=spray(p*1.61+vec2(.035,.11)*local.yx,wipe.x);
  // The slipstream draws water towards the rear of the side windows.
  float air=windowId>=2.?min(speed*.018,.26)*local.y:0.;
  vec4 runs=runoff(p+vec2(air,0.),wipe.x);
  vec3 drops=stuck*(1.-max(runs.w,min(1.,runs.z)))+runs.xyz;
  vec2 du=dFdx(local),dv=dFdy(local);
  float visibility=1.-smoothstep(.005,.018,max(length(du),length(dv)));
  vec2 normal=vec2(dot(drops.xy,normalize(du)),dot(drops.xy,normalize(dv)))*visibility;
  float fresnel=pow(clamp(1.-abs(dot(normalize(viewPoint),normalize(viewNormal))),0.,1.),3.);
  float cap=clamp(drops.z*visibility,0.,1.);
  // A thin sheet scatters the image between beads. Creases at the blade
  // and the traces left by its edge decay separately from new rainfall.
  vec2 film=sin(p.yx*178.+vec2(seconds*3.,seconds*.24))+sin(89.*p.xy+seconds*1.72);
  // A meniscus collects along the base of every pane, above the seal.
  float pool=1.-smoothstep(.032,.057,local.y+film.x*.005);
  float flow=wet*(.00068+.0044*runs.w+.002*pool);
  vec2 veil=film*flow+vec2(.48,1.)*(wipe.z*.00084+wipe.y*.0055);
  vec2 loc=screen+aspect*veil;
  float haze=wet*(1.-runs.w);
  vec2 radius=aspect*(.001+.0029*haze);
  vec3 central=texture2D(background,loc).rgb;
  vec3 spread=texture2D(background,loc+radius).rgb+texture2D(background,loc-radius).rgb;
  vec3 field=mix(central,spread*.5,haze*.36);
  // Light bends towards the centre of a convex cap. The ray through a
  // droplet can reach a different, much brighter part of a nearby sign.
  vec2 deflection=normal*aspect;
  vec3 refracted=texture2D(background,loc-.181*deflection).rgb;
  vec3 edge=texture2D(background,loc+.23*deflection).rgb;
  float meniscus=smoothstep(.15,.74,length(normal));
  float glint=smoothstep(.17,.72,normal.y-.14*normal.x);
  vec3 light=mix(field,refracted,cap*.87)*(1.-.41*meniscus);
  light+=edge*(.19*meniscus+glint*1.32)+vec3(.043,.054,.078)*glint;
  light+=runs.w*(edge*.31+vec3(.006,.011,.015))*(.72+normal.x);
  light+=max(wipe.y,0.)*(.31*field+.016);
  float tint=mix(.72,.954,isInside);
  vec3 ghost=finite(texture2D(background,vec2(screen.x,1.-screen.y)+veil).rgb);
  if(any(isnan(light)))light=finite(central);
  light*=tint*vec3(.96,1.,.994);
  light+=(.012+.13*fresnel+.029*(1.-isInside))*ghost+vec3(.0016,.003,.004);
  gl_FragColor=vec4(light,1.);
}`;

// UV values are metres measured in the pane, including the taper of the A
// pillars. The visible mesh stops at the rubber seals.
export function windows(root: T.Group, door: T.Group, background: T.Texture) {
  const glass: T.Mesh[] = [];
  const uniforms = {
    background: { value: background },
    beads: { value: beadField() },
    seconds: { value: 0 },
    phase: { value: 0 },
    speed: { value: 0 },
    isInside: { value: 0 },
  };
  function pane(id: number, points: [V, V, V, V], uv: number[], parent = root) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    if (parent === door) g.translate(-door.position.x, 0, -door.position.z);
    g.computeVertexNormals();
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: T.DoubleSide,
        uniforms: { ...uniforms, windowId: { value: id } },
      }),
    );
    parent.add(mesh);
    glass.push(mesh);
  }
  for (const side of [-1, 1]) {
    const x = side * 0.826,
      xt = side * 0.69;
    pane(
      side < 0 ? 2 : 4,
      [
        [x, 0.9, -1.05],
        [x, 0.9, 0.126],
        [xt, 1.455, 0.126],
        [xt, 1.455, -0.48],
      ],
      [-1.05, 0, 0.126, 0, 0.126, 0.571, -0.48, 0.571],
    );
    pane(
      side < 0 ? 3 : 5,
      [
        [x, 0.9, 0.164],
        [x, 0.9, 1.125],
        [xt, 1.455, 0.944],
        [xt, 1.455, 0.164],
      ],
      [0.164, 0, 1.125, 0, 0.944, 0.571, 0.164, 0.571],
      side < 0 ? door : root,
    );
  }
  pane(
    0,
    [
      [-0.826, 0.9, -1.05],
      [0.826, 0.9, -1.05],
      [0.69, 1.455, -0.48],
      [-0.69, 1.455, -0.48],
    ],
    [-0.826, 0, 0.826, 0, 0.69, 0.795, -0.69, 0.795],
  );
  pane(
    1,
    [
      [-0.824, 0.9, 1.61],
      [0.824, 0.9, 1.61],
      [0.69, 1.455, 1.045],
      [-0.69, 1.455, 1.045],
    ],
    [-0.824, 0, 0.824, 0, 0.69, 0.792, -0.69, 0.792],
  );
  return {
    glass,
    update(time: number, speed: number, phase: number, inside: boolean) {
      uniforms.seconds.value = time;
      uniforms.phase.value = phase;
      uniforms.speed.value = speed;
      uniforms.isInside.value = +inside;
    },
  };
}

import * as T from "three";
import { sampleGI } from "./lighting";
import type { Walker } from "./walk";
function umbrella() {
  const group = new T.Group();
  const fabric = new T.MeshStandardMaterial({ color: 0x203342, side: T.DoubleSide, roughness: 0.49 });
  const metal = new T.MeshStandardMaterial({ color: 0x454039 });
  const vertices: number[] = [];
  function point(i: number, t: number) {
    const a = (i * Math.PI) / 24;
    const sag = Math.abs(Math.sin((i * Math.PI) / 6));
    return new T.Vector3(
      Math.cos(a) * 0.78 * t,
      0.716 - 0.3 * t * t - 0.048 * sag * t,
      Math.sin(a) * 0.78 * t,
    );
  }
  function rib(a: T.Vector3, b: T.Vector3) {
    const m = new T.Mesh(new T.CylinderGeometry(0.0027, 0.0027, a.distanceTo(b), 5), metal);
    m.position.lerpVectors(a, b, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(m);
  }
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 5; j++) {
      const a = point(i, j / 5),
        b = point(i, (j + 1) / 5),
        c = point(i + 1, (j + 1) / 5),
        d = point(i + 1, j / 5);
      for (const p of [a, b, c, a, c, d]) vertices.push(...p.toArray());
      if (i % 6 === 0) {
        rib(a.clone().setY(a.y - 0.008), b.clone().setY(b.y - 0.008));
        if (j === 2) rib(point(i, 0).setY(0.356), a);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  group.add(new T.Mesh(g, fabric));
  group.userData.noReflection = true;
  return group;
}

// The streak is swept backwards through a short exposure. Its width has
// a subpixel energy correction and the path is fixed in world space.
const streak =
  sampleGI +
  /* glsl */ `
attribute vec4 seed;
attribute float kind;
uniform float clock, cabHeading, rideSpeed;
uniform vec4 car, oncoming;
uniform vec2 pixel;
uniform bool open;
varying vec3 tint;
varying vec2 uvDrop;
float beam(vec2 p,float h){
  float radius=.55+p.y*.185;
  vec2 q=vec2(p.x,max(0.,abs(h-.68+.048*p.y)*2.-.26))/max(.1,radius);
  return max(0.,1.-dot(q,q))*smoothstep(.0,1.3,p.y)*(1.-smoothstep(3.,15.,p.y));
}
void main(){
  float k=seed.w;
  float wind=.82+.45*cos(.73*clock)+.38*k;
  float fall=8.8+k*3.7;
  float y=mod(seed.y*10.-clock*fall,10.);
  float lengthM=(.059+.182*k)*(.89+.42*seed.x);
  float a=.39+.42*k*k;
  float width=.0011+.00083*k;
  vec2 drift=vec2((.82+.38*k)*clock+.62*sin(clock*.73),-.29*clock);
  vec3 p;
  float span=seed.x<.55 ? 13. : 29.;
  vec2 origin=vec2(seed.x<.55 ? seed.x/.55 : (seed.x-.55)/.45,seed.z);
  p.xz=mod(origin*span-cameraPosition.xz+drift,span)+cameraPosition.xz-span*.5;
  vec3 trail=vec3(-wind/fall,1.,(.29-rideSpeed)/fall);
  if(kind==1.){
    float t=mod(seed.x*4.+clock,.74+.36*k);
    p.xz=vec2(-4.916+.038*k,4.-seed.z*10.);
    y=2.98-4.905*t*t;
    a=.74*step(.19,y); lengthM=.026+.22*t; width=.0027;
    trail=vec3(-.014,1.,0.);
  }else if(kind==2.){
    float t=mod(seed.y*.73+clock,.51);
    p.xz=car.xz+vec2(sign(k-.5)*(.84+t*(.5+seed.x)),sign(seed.z-.5)*1.39+car.w*t);
    y=.01+t*(1.4+seed.x-4.9*t);
    a=step(.05,y)*.88*smoothstep(.45,6.,car.w);
    lengthM=.028;
    trail=vec3(sign(k-.5),1.-5.*t,1.4);
  }else if(kind==3.){
    float t=mod(clock+seed.y*3.,.37+.17*k);
    p.xz=mod(seed.xz*14.-cameraPosition.xz+7.,14.)+cameraPosition.xz-7.;
    float lift=.64+k*.8;
    y=t*(lift-4.905*t)+step(4.5,abs(p.x))*.14;
    lengthM=.009+.007*k;
    a=(1.-smoothstep(.03,.2*lift,t))*1.18;
    trail=vec3(seed.z-.5,lift-9.81*t,seed.x-.5);
    width=.003;
  }
  p.y=.065*max(p.z,-350.)+y;
  vec2 rel=mat2(cos(cabHeading),sin(cabHeading),-sin(cabHeading),cos(cabHeading))*(p.xz-car.xz);
  bool roof=abs(rel.x)<.91 && abs(rel.y)<1.59 && p.y<car.y+1.64;
  bool shade=open && length(p.xz-cameraPosition.xz)<.74 && p.y<cameraPosition.y+.68;
  bool lane=p.z< -20.8&&p.z> -43.2&&p.x< -7.;
  bool under=p.x< -4.95&&p.x> -7.&&p.z<4.&&p.z> -6.;
  bool wall=abs(p.x)>6.85 && !lane && p.z> -358.;
  bool awning=abs(p.x)>5.88 && abs(p.x)<7. && y<3. && p.z> -358. && !lane;
  vec4 head=projectionMatrix*viewMatrix*vec4(p,1.);
  if(roof||shade||(under&&y<3.1)||wall||awning||a<=.001||head.w<.28||any(greaterThan(abs(head.xy),vec2(head.w+.55)))){
    gl_Position=vec4(2.,2.,2.,1.);
    tint=vec3(0.); uvDrop=vec2(0.);
    return;
  }
  float d=distance(p,cameraPosition);
  float veil=.87+.19*sin(.56*p.z+clock*1.4)+.11*cos(.79*p.x-.38*p.z-.55*clock);
  a*=smoothstep(.33,1.75,d)*(1.-smoothstep(8.,17.,d))*veil;
  vec3 lamp=irradianceAt(p);
  float cone=beam(vec2(rel.x,-rel.y-2.24),p.y-car.y);
  cone+=oncoming.w*beam(vec2(p.x-oncoming.x,p.z-oncoming.z),p.y-oncoming.y);
  vec3 light=vec3(.068,.104,.154)+min(vec3(1.55),lamp*.083)+cone*vec3(1.43,1.09,.61);
  vec4 tail=projectionMatrix*viewMatrix*vec4(p+lengthM*trail,1.);
  vec2 line=(tail.xy*head.w-head.xy*tail.w)/pixel;
  vec2 side=normalize(vec2(line.y,-line.x)+vec2(.00001));
  float projected=width*projectionMatrix[1][1]/(head.w*pixel.y);
  float radius=clamp(projected+.54,.85,2.4);
  uvDrop=position.xy;
  gl_Position=mix(head,tail,position.y);
  gl_Position.xy+=side*pixel*2.*radius*position.x*gl_Position.w;
  tint=light*a*min(1.,(projected+.19)/radius);
}
`;

export function storm(scene: T.Scene, grid: { value: T.Data3DTexture | null }, touch: boolean) {
  const canopy = umbrella();
  const uniforms = {
    lightGrid: grid,
    clock: { value: 0 },
    car: { value: new T.Vector4() },
    oncoming: { value: new T.Vector4() },
    open: { value: false },
    pixel: { value: new T.Vector2() },
    rideSpeed: { value: 0 },
    cabHeading: { value: 0 },
  };
  let n = 19;
  function random() {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  }
  // Keep all streaks in a single indexed stream. Four-vertex instances
  // incur disproportionate dispatch overhead on software WebGL.
  const count = touch ? 8400 : 16200;
  const seeds = new Float32Array(16 * count);
  const types = new Uint8Array(4 * count);
  const indices = new Uint16Array(6 * count);
  const corners = new Int8Array(12 * count);
  const quad = [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0];
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) seeds[i * 16 + k] = random();
    for (let k = 1; k < 4; k++) seeds.copyWithin(i * 16 + k * 4, i * 16, i * 16 + 4);
    const start = 4 * i;
    const kind = i < 155 ? 1 : i < 545 ? 2 : i < (touch ? 1800 : 3400) ? 3 : 0;
    types.fill(kind, start, start + 4);
    corners.set(quad, i * 12);
    indices.set([start, start + 1, start + 2, start + 2, start + 1, start + 3], i * 6);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(corners, 3));
  g.setIndex(new T.BufferAttribute(indices, 1));
  g.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  g.setAttribute("kind", new T.BufferAttribute(types, 1));
  const rain = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: streak,
      fragmentShader: /* glsl */ `
        varying vec3 tint;
        varying vec2 uvDrop;
        void main(){
          float x=1.-uvDrop.x*uvDrop.x;
          float head=smoothstep(0.,.11,uvDrop.y);
          gl_FragColor=vec4(tint,x*x*head*(1.-smoothstep(.08,1.,uvDrop.y)));
        }
      `,
    }),
  );
  rain.renderOrder = 7;
  rain.frustumCulled = false;
  rain.userData.noReflection = true;
  rain.layers.set(2);
  scene.add(rain, canopy);
  const beams = scene.children.filter((m): m is T.SpotLight => m instanceof T.SpotLight);
  return (w: Walker, show: boolean, width: number, height: number) => {
    uniforms.pixel.value.set(1 / width, 1 / height);
    uniforms.clock.value = w.time;
    uniforms.car.value.set(w.approach >= 0 ? w.cabX : 555, -0.065 * Math.min(w.cabS, 350), -w.cabS, w.speed);
    uniforms.rideSpeed.value = w.speed * w.seat;
    uniforms.cabHeading.value = w.cabYaw;
    const [, left, right] = beams;
    if (left && right) {
      const a = left.position,
        b = right.position;
      const power = left.target.position.z > a.z + 4 ? left.intensity / 90 : 0;
      uniforms.oncoming.value.set((a.x + b.x) * 0.5, a.y - 0.71, (a.z + b.z) * 0.5, power);
    }
    canopy.visible = uniforms.open.value = show && !w.covered && (w.mode === "walk" || w.mode === "quay");
    canopy.position.set(w.x, w.y + 0.066, -w.s);
    canopy.rotation.set(w.pitch * 0.69, w.yaw, 0.025, "YXZ");
  };
}

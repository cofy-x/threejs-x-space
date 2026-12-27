import * as T from "three";
import { rng } from "./surfaces";
import type { World } from "./world";

const wind = /* glsl */ `
 vec3 drift(vec3 p,float t) {
   return vec3(.34+.11*sin(p.z*.45+t*.54)+.12*cos(p.y*.85+t),
      .093*sin(t+p.x),.12*cos(p.x*.64+p.y*.73+t*.63));
 }
`;
const vertex = /* glsl */ `
 attribute vec4 particle;
 uniform float clock,budget;
 uniform vec2 resolution;
 uniform sampler2D shelter;
 uniform vec3 lights[7],powers[7];
 varying vec3 tint;
 varying float opacity,spin,focus,crystal;
 varying vec2 coord;
 ${wind}
 void main(){
   float seed=particle.w;
   float span=seed<.10?7.:seed<.46?22.:54.;
   vec3 size=vec3(span,12.,span);
   float k=fract(seed*1533.);
   float t=clock*(.53+.77*k);
   vec3 p=particle.xyz*size;
   float roll=15.*seed+clock*(.64+fract(seed*192.)*.9);
   vec3 center=vec3(cameraPosition.x,5.97,cameraPosition.z);
   p+=vec3(.189*t,-t,-.041*t);
   p=mod(p-center+size*.5,size)-size*.5+center;
   p+=drift(p,clock)+vec3(.135*cos(roll*1.31),.067*sin(roll),.155*sin(roll*.81));
   float z=length(p-cameraPosition);
   float surface=texture2D(shelter,(p.xz+vec2(6.,106.))/vec2(40.,116.)).r*10.625;
   float alpha=smoothstep(.08,.42,z)*(1.-smoothstep(span*.4,span*.49,z));
   alpha*=smoothstep(surface+.015,surface+.12,p.y);
   if(seed>budget || alpha<=.001 || (p.z< -98. && p.x>14.55 && p.x<25.5 && p.y<3.6)){
     gl_Position=vec4(3.,3.,3.,1.);return;
   }
   vec3 flux=vec3(.45,.558,.71);
   for(int j=0;j<7;j++){
     vec3 delta=lights[j]-p;
     flux+=powers[j]*.33/(.45+dot(delta,delta));
   }
   tint=flux;
   focus=1.-smoothstep(.12,1.05,z);
   opacity=alpha*mix(.83,.27,focus)*(.72+.28*sin(roll));
   spin=roll;crystal=seed;
   vec4 view=viewMatrix*vec4(p,1.);
   float radius=.0028+.007*k+.001*focus;
   float visibleRadius=max(z*.96/resolution.y,radius)*(1.+focus*1.3);
   opacity*=min(1.,2.45*radius/visibleRadius+.06);
   vec2 uv=position.xy;
   coord=uv;
   uv.x*=.62+.38*abs(cos(roll));
   uv=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*uv;
   view.xy+=visibleRadius*uv;
   view.y+=position.y*.004;
   gl_Position=projectionMatrix*view;
 }
`;
const fragment = /* glsl */ `
 varying vec3 tint;
 varying float opacity,spin,focus,crystal;
 varying vec2 coord;
 void main() {
   float theta=atan(coord.y,coord.x);
   float r=length(coord);
   float branch=.57+.092*cos(6.*theta+2.*crystal)+.106*cos(theta*12.+crystal*42.)+.106*sin(3.*theta+spin)+.073*cos(5.*theta+spin*2.);
   float blur=.13+focus*.39+min(.26,fwidth(r));
   float a=1.-smoothstep(branch-blur,branch+blur,r);
   gl_FragColor=vec4(tint,opacity*a);
 }
`;
function quads(n: number) {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = n;
  return g;
}

export function weather(w: World, roof: T.Texture, lights: T.PointLight[], mobile: boolean) {
  const random = rng(1992),
    count = mobile ? 12400 : 24300;
  const geometry = quads(count);
  const seeds = Float32Array.from({ length: count * 4 }, random);
  geometry.setAttribute("particle", new T.InstancedBufferAttribute(seeds, 4));
  const clock = { value: 0 },
    resolution = { value: new T.Vector2() },
    budget = { value: 1 };
  const powers = lights.map(() => new T.Color());
  const snowfall = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        clock,
        budget,
        resolution,
        shelter: { value: roof },
        lights: { value: lights.map((l) => l.position) },
        powers: { value: powers },
      },
    }),
  );
  snowfall.frustumCulled = false;
  snowfall.renderOrder = 7;
  w.scene.add(snowfall);
  const n = 18;
  const volume = quads(w.vapours.length * n);
  const origins = new T.InstancedBufferAttribute(new Float32Array(volume.instanceCount * 4), 4).setUsage(
    T.DynamicDrawUsage,
  );
  const parameters = new T.InstancedBufferAttribute(new Float32Array(volume.instanceCount * 4), 4);
  w.vapours.forEach((p, i) => {
    for (let j = 0; j < n; j++)
      parameters.setXYZW(
        i * n + j,
        (j + random() * 0.54) / n,
        random() * 61,
        p.size,
        ["chimney", "steam", "breath", "door"].indexOf(p.kind),
      );
  });
  volume.setAttribute("origin", origins);
  volume.setAttribute("parameters", parameters);
  const smoke = new T.Mesh(
    volume,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock },
      vertexShader: /* glsl */ `
    uniform float clock;
    attribute vec4 origin,parameters;
    varying vec3 colorFog;
    varying float visibility,phase;
    varying vec2 st;
    ${wind}
    void main(){
      vec3 p=origin.xyz;
      float seed=parameters.y,type=parameters.w;
      float speed=type<.5?.165:type<1.5?.55:1.05;
      float age=fract(parameters.x+clock*speed);
      phase=seed+clock*.44;
      float heat=type<.5?0.:type<1.5?.73:type<2.5?.0:1.;
      float h=type<.5?3.5:type<1.5?.68:type<2.5?.22:1.;
      float scale=parameters.z;
      vec3 breeze=drift(p,clock-age);
      float r=type<.5?.154+age*.83:type<1.5?.052+age*.18:.068+age*.32;
      r*=scale;
      p.y+=age*h*scale;
      p+=breeze*age*age*(type<.5?5.:.4)*scale;
      p.xz+=vec2(sin(seed+age*4.),cos(phase+age*3.))*.51*r;
      if(type>1.5)p.z+=age*scale*.376;
      vec4 view=viewMatrix*vec4(p,1.);
      float a=smoothstep(0.,.1,age)*(1.-age);
      if(type>1.5&&type<2.5)a*=smoothstep(.14,.84,cos(clock*2.9-age*2.55));
      colorFog=mix(vec3(.561,.65,.76),vec3(.866,.69,.478),heat);
      visibility=origin.w*a*(type<.5?.136:.093)*smoothstep(.04,.35,-view.z)*(1.-smoothstep(18.,58.,-view.z));
      st=position.xy;
      view.xy+=position.xy*r;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: /* glsl */ `
      varying vec2 st;
      varying vec3 colorFog;
      varying float visibility,phase;
      void main(){
        float f=sin(st.y*8.+phase+sin(st.x*5.))*cos(st.x*8.+phase);
        float body=max(0.,1.-dot(st,st));
        gl_FragColor=vec4(colorFog,visibility*body*body*(.85+.34*f));
      }
    `,
    }),
  );
  smoke.frustumCulled = false;
  smoke.renderOrder = 6;
  w.scene.add(smoke);
  // Small clumps shake off the lintel, then break up on impact.
  const powder = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.014),
    new T.MeshBasicMaterial({ color: 0xbac5da }),
    56,
  );
  powder.frustumCulled = false;
  w.scene.add(powder);
  const matrix = new T.Matrix4();
  const particles = Array.from({ length: 56 }, () => [random(), random(), random()] as const);
  let shaken = -10,
    opening = false;
  return (time: number, canvas: HTMLCanvasElement, compact: boolean, gate: number) => {
    if (gate > 0.08 && !opening) shaken = time;
    opening = gate > 0.08;
    const age = time - shaken;
    powder.visible = age >= 0 && age < 1.35;
    if (powder.visible)
      particles.forEach(([a, b, c], i) => {
        const dt = Math.max(0, age - 0.34 * b);
        const s = (0.46 + c) * Math.max(0, 1 - dt);
        matrix.makeScale(s, s * 0.76, s);
        matrix.setPosition(
          23 + 2 * a + (c - 0.5) * dt,
          Math.max(
            0.139 + Math.sin(Math.min(1, Math.max(0, dt - 0.69) * 4) * Math.PI) * 0.087 * b,
            2.46 - 4.86 * dt * dt,
          ),
          -83.84 + dt * (b - 0.22),
        );
        powder.setMatrixAt(i, matrix);
      });
    powder.instanceMatrix.needsUpdate = powder.visible;
    clock.value = time;
    resolution.value.set(canvas.width, canvas.height);
    budget.value = compact ? 0.68 : 1;
    lights.forEach((l, i) => powers[i]?.copy(l.color).multiplyScalar(l.intensity));
    w.vapours.forEach((p, i) => {
      for (let j = 0; j < n; j++) origins.setXYZW(i * n + j, ...p.at, p.strength);
    });
    origins.needsUpdate = true;
  };
}

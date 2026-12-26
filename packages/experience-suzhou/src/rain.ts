import * as T from "three";
import type { World } from "./world";

// A roof-height map doubles as the impact surface. Use the actual tiles,
// crowns and arch, including pieces that are outside the main view.
function catchment(renderer: T.WebGLRenderer, scene: T.Scene) {
  const survey = new T.OrthographicCamera(-24, 24, 44, -44, 0, 26);
  survey.position.set(10, 26, 0);
  survey.up.set(0, 0, -1);
  survey.lookAt(10, 0, 0);
  const roof = new T.WebGLRenderTarget(768, 1408, { depthTexture: new T.DepthTexture(768, 1408) });
  const solid = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const restore: T.Object3D[] = [];
  scene.traverse((m) => {
    if (
      m.visible &&
      (m instanceof T.Sprite ||
        (m instanceof T.Mesh && (m.material.transparent || !m.frustumCulled || m.userData.noReflection)))
    ) {
      restore.push(m);
      m.visible = false;
    }
  });
  scene.overrideMaterial = solid;
  renderer.setRenderTarget(roof);
  renderer.render(scene, survey);
  scene.overrideMaterial = null;
  for (const m of restore) m.visible = true;
  renderer.setRenderTarget(null);
  solid.dispose();
  return roof;
}

const projected = /* glsl */ `
  uniform float clock;
  uniform sampler2D roof;
  varying float strength;
  float catchAt(vec2 q){
    vec2 uv=vec2((q.x+14.)/48.,.5-q.y/88.);
    return 26.*(1.-texture2D(roof,uv).r);
  }
`;

function umbrella() {
  const group = new T.Group();
  const fabric = new T.MeshStandardMaterial({ color: 0x394641, side: T.DoubleSide, roughness: 0.49 });
  const metal = new T.MeshStandardMaterial({ color: 0x454039 });
  const vertices: number[] = [];
  function point(i: number, t: number) {
    const a = (i * Math.PI) / 24;
    const sag = Math.abs(Math.sin((i * Math.PI) / 6));
    return new T.Vector3(
      Math.cos(a) * 0.78 * t,
      0.635 - 0.338 * t * t - 0.048 * sag * t,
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

export function drizzle(renderer: T.WebGLRenderer, w: World, touch: boolean) {
  const roof = catchment(renderer, w.scene);
  const seconds = { value: 0 };
  const uniforms = { clock: seconds, roof: { value: roof.depthTexture }, covered: { value: false } };
  const positions: number[] = [],
    params: number[] = [];
  let seed = 932;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < (touch ? 4800 : 11000) + w.drips.length; i++) {
    const eave = w.drips[i];
    const at = eave ?? [rand() * 28, rand(), rand() * 28];
    const speed = rand(),
      age = rand();
    for (let end = 0; end < 2; end++) {
      positions.push(...at);
      params.push(speed, age, end, eave ? 1 : 0);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("params", new T.Float32BufferAttribute(params, 4));
  const rain = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        projected +
        `
      attribute vec4 params;
      uniform bool covered;
      void main(){
        float speed=5.8+params.x*2.42;
        float t=clock*speed+params.y*13.;
        vec3 p=position;
        float y=mod(-t,13.)+params.z*(.043+.076*params.x);
        p.xz=mod(position.xz-cameraPosition.xz+14.+vec2(.38,.15)*clock,28.)+cameraPosition.xz-14.;
        p.y=y;
        float fade=smoothstep(.26,1.,length(p-cameraPosition))*(1.-smoothstep(8.,14.,distance(p.xz,cameraPosition.xz)));
        strength=(.043+.067*params.x)*fade*step(catchAt(p.xz),p.y);
        if(params.w>.5){
          float a=mod(clock+params.y*3.,1.1+params.x*2.);
          p=position;
          p.y-=4.905*a*a;
          p.y+=params.z*(.018+.102*a);
          p.x+=a*.031;
          strength=.36*step(.76,p.y)*(1.-smoothstep(6.,15.,distance(p,cameraPosition)));
        }
        if(covered && distance(p.xz,cameraPosition.xz)<.69 && p.y<cameraPosition.y+.5) strength=0.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `varying float strength;
      void main(){ gl_FragColor=vec4(.73,.79,.82,strength); }`,
    }),
  );
  rain.frustumCulled = false;
  rain.userData.noReflection = true;
  rain.renderOrder = 3;
  const hits = new T.BufferGeometry();
  const cells = Float32Array.from({ length: 3 * 1600 }, () => rand());
  hits.setAttribute("position", new T.BufferAttribute(cells, 3));
  const spray = new T.Points(
    hits,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        projected +
        `
      void main(){
        vec2 q=mod(position.xz*10.-cameraPosition.xz+5.,10.)+cameraPosition.xz-5.;
        float t=mod(clock+position.y*3.,.87+position.x*.89);
        float y=catchAt(q);
        vec3 p=vec3(q.x,y+.004+t*(.84-4.9*t),q.y);
        float d=length(cameraPosition-p);
        strength=step(.1,y)*(1.-smoothstep(.01,.155,t))*.56*(1.-smoothstep(2.,5.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(4./d,1.,3.);
      }`,
      fragmentShader: `varying float strength;
    void main(){gl_FragColor=vec4(.79,.85,.86,strength*(1.-smoothstep(.22,.52,length(gl_PointCoord-.5))));}`,
    }),
  );
  spray.frustumCulled = false;
  spray.userData.noReflection = true;
  spray.renderOrder = 4;
  const canopy = umbrella();
  w.scene.add(rain, spray, canopy);
  return {
    update(time: number, eye: T.PerspectiveCamera, open: boolean) {
      seconds.value = time;
      canopy.visible = uniforms.covered.value = open;
      canopy.position.copy(eye.position);
      canopy.position.y += 0.16;
      canopy.rotation.y = eye.rotation.y;
      canopy.rotation.z = 0.028 * Math.sin(time * 0.74);
    },
    dispose: () => roof.dispose(),
  };
}

export function lensDrops() {
  const uniforms = { dropletTime: { value: -1 } };
  const shader = /* glsl */ `
    uniform float dropletTime;
    vec2 warpLens(vec2 uv,vec2 pixel){
      if(dropletTime<0. || (uv.x>.16 && uv.x<.84)) return uv;
      vec2 d=vec2(0.);
      for(int i=0;i<9;i++){
        float k=float(i);
        float r=fract(75.819*sin(k*15.72+9.1));
        float t=fract(dropletTime*(.046+.105*r)+k*.721);
        float y=.068+.91*fract(k*.277+.26)-.19*t*t-.27*smoothstep(.63,1.,t);
        float x=mix(.026+.091*r,.975-.088*r,mod(k,2.))+.002*sin(83.*y);
        vec2 q=(uv-vec2(x,y))/pixel/min(1./pixel.x,1./pixel.y);
        float radius=(.005+.010*r)*smoothstep(0.,.18,t)*(1.-smoothstep(.88,1.,t));
        q.y*=.87+.1*sin(t*7.);
        float f=length(q)/max(.0001,radius);
        d+=q*(1.-smoothstep(.72,1.,f))*(.79+.21*f);
      }
      return clamp(uv-d,vec2(.001),vec2(.999));
    }
  `;
  return { uniforms, shader };
}

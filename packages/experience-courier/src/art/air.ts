import * as T from "three";
import type { Frame } from "./types";

// The birds glide around the outside of the route. Each wing has a shoulder
// and a folding outer pinion, with a short delay between the two downstrokes.
function swifts(clock: T.IUniform<number>, dusk: T.IUniform<number>) {
  const mesh = new T.InstancedBufferGeometry();
  const points: number[] = [], elements: number[] = [];
  const vertex = (x: number, y: number, z: number) => points.push(x,y,z) / 3 - 1;
  const bill = vertex(0, .013, .266), breast = vertex(0, -.052, .067);
  const back = vertex(0, .048, .014), end = vertex(0, -.02, -.157);
  for (const side of [-1,1]) {
    const l = vertex(side * .054, -.002, .064);
    const tail = vertex(side * .088, .008, -.34);
    elements.push(bill,back,l, bill,l,breast, breast,l,end, l,back,end, end,tail,l);
    let a = l, b = end;
    for (const [x,y,front,rear] of [[.178,.024,.096,-.059],[.336,.032,.061,-.068],
      [.451,.026,-.009,-.097],[.553,.022,-.157,-.174]] as const) {
      const c = vertex(side * x,y,front), d = vertex(side * x,y,rear);
      elements.push(a,c,b,b,c,d);
      a = c;
      b = d;
    }
  }
  mesh.setAttribute("position",new T.Float32BufferAttribute(points,3));
  mesh.setIndex(elements);
  const tracks = [
    [-.61, 26.1, 9.86, .76], [-.689, 26.6, 9.31, .64], [-.716, 24.7, 10.19, .58],
    [-.824, 25.5, 9.48, .54], [1.393, 28.1, 3.7, .78], [1.52, 27.3, 4.36, .62],
    [3.912, 21.7, .82, .65], [3.753, 20.86, 1.37, .71],
  ];
  mesh.setAttribute("flight",new T.InstancedBufferAttribute(new Float32Array(tracks.flat()),4));
  mesh.instanceCount = tracks.length;
  mesh.boundingSphere = new T.Sphere(new T.Vector3(10,4,-4.5),31);
  const surface = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {clock,dusk},
    vertexShader: `
      uniform float clock;
      attribute vec4 flight;
      varying float banking;
      void main(){
        vec3 v = position;
        float phase = flight.y * 14.89;
        float t = clock * .081 + flight.x;
        float flying = smoothstep(.01,.61,sin(clock*1.41 + phase));
        float beat = sin(clock*17.61 + phase);
        float tip = sin(clock*17.61 + phase-.84);
        float joint = min(abs(v.x),.317);
        v.y += joint * mix(.157,beat*.72,flying)
             + max(0.,abs(v.x)-.317) * mix(-.17,tip*.71,flying);
        float bank = .19*sin(t*5.9+flight.z)+.19;
        v.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*v.xy;
        v *= flight.w;
        float radius = flight.y + sin(t*3.6+flight.w*2.) * 1.84;
        vec3 across = vec3(sin(t),0.,-cos(t));
        vec3 along = vec3(cos(t),0.,sin(t));
        vec3 p = vec3(10.,flight.z+.8*sin(t*5.1)+.08*beat*flying,-4.5)
               + across * (radius+v.x) + along * v.z + vec3(0.,v.y,0.);
        banking = .48 + .34*beat*flying + .128*cos(t);
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      uniform float dusk;
      varying float banking;
      void main(){
        vec3 light = vec3(.114,.079,.076) + banking*vec3(.122,.085,.045);
        gl_FragColor = vec4(mix(light,vec3(.023,.028,.079),dusk),1.);
      }
    `,
  });
  const flock = new T.Mesh(mesh,surface);
  flock.name = "Swifts riding the updraft";
  return flock;
}

function dust(clock: T.IUniform<number>, dusk: T.IUniform<number>) {
  const geometry = new T.BufferGeometry();
  const points: number[] = [], seeds: number[] = [];
  let state = 17150;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const places = [[0,0,0], [11,.55,0], [11,4.25,-8.37], [21,4.8,-8.3]] as const;
  for (const [x,y,z] of places) {
    for (let i=0;i<100;i++) {
      points.push(x-4.7,y+.14+random()*3.41,z-5.3+random()*9.04);
      seeds.push(random(), random(), random());
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("seed", new T.Float32BufferAttribute(seeds,3));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(10,3,-4.5),19);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {clock,dusk},
    vertexShader: `
      attribute vec3 seed;
      uniform float clock;
      varying float opacity;
      void main(){
        float t = clock * (.8 + .26*seed.x);
        float drift = fract(t * (.023 + seed.z*.031) + seed.y);
        vec3 p = position + drift*vec3(9.4,0.,2.35);
        p.y += .27 * sin(t*.751 + seed.y*12.41) + .207*cos(t*1.51 + seed.z*4.65);
        vec4 eye = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix*eye;
        float d = -eye.z;
        gl_PointSize = clamp((11.+seed.x*21.)/max(d,2.),1.6,9.);
        opacity = (1.-smoothstep(.21,.48,abs(drift-.5)))*
          smoothstep(1.5,4.,d) * (1.-smoothstep(10.,19.,d))*
          pow(.5+.5*sin(t*1.39+seed.z*24.),3.);
      }
    `,
    fragmentShader: `
      uniform float dusk;
      varying float opacity;
      void main(){
        vec2 p = gl_PointCoord - .5;
        float intensity = exp(-13.*dot(p,p));
        gl_FragColor = vec4(vec3(1.53,1.017,.44),opacity*intensity*(.41-.277*dusk));
      }
    `,
  });
  const flecks = new T.Points(geometry,material);
  flecks.name = "Dust in the low sun";
  return flecks;
}

export function createAir() {
  const clock = {value:0}, dusk = {value:0};
  const root = new T.Group();
  const birds = swifts(clock,dusk), motes = dust(clock,dusk);
  root.add(birds,motes);
  return {
    root,
    update(frame: Frame, quality: number) {
      clock.value = frame.time;
      dusk.value = frame.dusk;
      root.visible = !frame.reduced;
      birds.geometry.instanceCount = quality < .2 ? 3 : 8;
      motes.visible = quality > .18;
    },
  };
}

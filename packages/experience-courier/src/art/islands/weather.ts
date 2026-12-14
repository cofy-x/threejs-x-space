import * as T from "three";
import type { Frame } from "../types.ts";
import { LEVEL } from "../layout.ts";
import { Random } from "./workshop.ts";

// A few translucent billows at the chimney and intermittent pressure releases
// at the observatory. Shader time also drives the falling droplets and spray.
export function afterRain(parent: T.Group) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const sources: number[] = [],
    timings: number[] = [];
  const r = new Random(1834);
  for (let i = 0; i < 21; i++) {
    sources.push(-0.633, 4.379, -5.823, 0);
    timings.push(i / 21, r.next(), r.next(), r.next());
  }
  for (let i = 0; i < 11; i++) {
    sources.push(12.84, LEVEL[2] + 1.423, -11.684, 1);
    timings.push(i / 11, r.next(), r.next(), r.next());
  }
  for (const [x, y, z] of [
    [0.374, 1.864, -3.368],
    [-3.256, 1.881, -3.369],
    [0.375, 1.862, -4.31],
    [8.928, 1.812, -3.098],
    [7.584, 1.831, -3.225],
  ] as const) {
    sources.push(x, y, z, 2);
    timings.push(r.next(), r.next(), r.next(), r.next());
  }
  for (let i = 0; i < 47; i++) {
    const splash = i < 16;
    sources.push(
      splash ? 11.879 : 11.329 + r.between(-0.33, 0.311),
      LEVEL[1] + 0.193,
      splash ? 3.349 : 4.23,
      splash ? 3 : 4,
    );
    timings.push(r.next(), r.next(), r.next(), r.next());
  }
  geometry.instanceCount = sources.length / 4;
  geometry.setAttribute("source", new T.InstancedBufferAttribute(new Float32Array(sources), 4));
  geometry.setAttribute("timing", new T.InstancedBufferAttribute(new Float32Array(timings), 4));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(5, 2, -4), 14);
  const seconds = { value: 0 },
    dusk = { value: 0 };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds, dusk },
    vertexShader: `
      uniform float seconds;
      attribute vec4 source;
      attribute vec4 timing;
      varying vec2 uvBillow;
      varying vec3 shape;
      void main(){
        vec3 p = source.xyz;
        float kind = source.w, opacity = 1., angle = timing.z*6.283;
        vec2 size = vec2(.013);
        if(kind<1.5){
          bool release = kind>.5;
          float t = fract(seconds * (release?.716:.161)+timing.x);
          float rise = t*(release?1.67:2.73);
          float curl = sin(seconds*1.27+t*3.+timing.y)*.248*t;
          float east = (release?.411:1.682)*t*t + .296*t;
          p += vec3(east+curl,rise,east*.25-curl*.49);
          p.xz += (timing.zw-.5)*(.13+.376*t);
          angle += t*2.56;
          size = vec2((.148 + t*.576 + .247*t*timing.z)*(release?.676:1.));
          opacity = (1.-smoothstep(.16,1.,t))*smoothstep(0.,.123,t);
          if(release){
            float age = mod(seconds - 1.396*t + 3.,9.653);
            opacity *= (1.-smoothstep(.67,1.22,age))*.446;
          } else opacity *= .219;
        } else if(kind<2.5) {
          float age = mod(seconds + timing.x*7.,1.869+timing.y*3.615);
          float t = max(0.,age-.387);
          p += vec3(.149*t*t,-4.9*t*t,.031*t*t);
          size = vec2(.012,.021+.044*t)*smoothstep(.01,.335,age);
          opacity = .938 * (1.-smoothstep(.483,.619,t));
          angle = .041;
        } else {
          bool splash = kind < 3.5;
          float age = fract(seconds*(splash?3.17:.893) + timing.x);
          float t=age*(splash?.277:1.12);
          float v = splash?.4+.887*timing.z:-.431;
          p += vec3(t*cos(angle)*.597 + t*t*.39,v*t-4.9*t*t,
                    splash?t*sin(angle)*.692:t*(.56+timing.y*.6));
          size = vec2(.011,.011+abs(t-.15)*(splash?.03:.073));
          opacity = (1.-smoothstep(.07,.921,age))*.793;
          angle = splash?0.:.19;
        }
        uvBillow = position.xy;
        shape=vec3(kind,opacity,timing.w);
        vec4 cam = modelViewMatrix * vec4(p,1.);
        float c=cos(angle),s=sin(angle);
        cam.xy += mat2(c,s,-s,c) * (position.xy * size);
        gl_Position = projectionMatrix*cam;
      }
    `,
    fragmentShader: `
      uniform float dusk;
      varying vec2 uvBillow;
      varying vec3 shape;
      void main(){
        vec2 q = uvBillow;
        float r = dot(q,q);
        if(r>1. || shape.y<.001)discard;
        float a=shape.y;
        vec3 color;
        if(shape.x<1.5){
          float noise = sin(q.x*9.+shape.z)*cos(q.y*9.-1.34)
            + .41*sin(q.x*20.+sin(q.y*13.))*sin(q.y*16.);
          a *= 1.-smoothstep(.01,.89,r+noise*.093);
          color = mix(vec3(1.314,1.208,1.12), vec3(.356,.425,.623),dusk);
        }else{
          a *= 1.-smoothstep(.25,1.,r);
          color = mix(vec3(1.94,2.613,2.87),vec3(.56,.847,1.03),dusk);
        }
        gl_FragColor=vec4(color,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const wisps = new T.Mesh(geometry, material);
  wisps.name = "Chimney, pressure releases and rain";
  parent.add(wisps);
  return (frame: Frame) => {
    wisps.visible = !frame.reduced;
    seconds.value = frame.time;
    dusk.value = frame.dusk;
  };
}

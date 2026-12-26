import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Group,
} from "three";

// The floodplain, bridge and skyline share a baked lighting model in linear HDR.
// The short blue component is the humid air along the channel. Farther uphill
// the atmosphere picks up more pink light from the sunset on the left.
export const air = /* glsl */ `
  vec3 aerial(vec3 c, vec3 world) {
    vec3 p = world-cameraPosition;
    float d = length(p);
    float bank = smoothstep(180.,1600.,d);
    float vapor = exp(-.000372*min(900.,d)*(.34+.66*bank));
    float sunset = smoothstep(.75,1.,dot(normalize(p.xz),vec2(-.41,-.912)));
    vec3 tint = mix(vec3(.068,.083,.16),vec3(.199,.101,.148),sunset*.54);
    vec3 distant = mix(vec3(.249,.258,.398),vec3(.76,.373,.321),sunset*.71);
    float trans = exp(-pow(max(0.,d-1010.)*.00045,1.76));
    return mix(distant,mix(tint,c,vapor),trans);
  }
`;

export type RGB = [number, number, number];
export interface Clock {
  value: number;
}
export const reflectionLayer = 5;
export const waterLevel = -105;

export function seeded(seed: number) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (seed / 4294967296) * (max - min);
  };
}

export function shade(rgb: RGB, k: number): RGB {
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k];
}

export function instances(base: BoxGeometry | PlaneGeometry, fields: Record<string, [number[], number]>) {
  const geo = new InstancedBufferGeometry();
  geo.setIndex(base.index);
  for (const key of Object.keys(base.attributes)) geo.setAttribute(key, base.getAttribute(key));
  for (const [name, [values, size]] of Object.entries(fields)) {
    geo.setAttribute(name, new InstancedBufferAttribute(new Float32Array(values), size));
    geo.instanceCount = values.length / size;
  }
  return geo;
}

const structure = /* glsl */ `
  varying vec3 vColor;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix*vec4(position,1.);
    vWorld = world.xyz;
    vColor = color;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const pigment = /* glsl */ `
  varying vec3 vColor;
  varying vec3 vWorld;
  ${air}
  float grain(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1069,.1378));
    q += dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  void main() {
    vec3 col = vColor;
    vec3 n = normalize(cross(dFdx(vWorld),dFdy(vWorld)));
    if (vWorld.z > -179. && length(vWorld)<145.) {
      vec2 axis = vWorld.xz + vWorld.y*vec2(.15,1.);
      float scratch = grain(floor(axis*28.));
      float stain = grain(floor(axis*3.7));
      float seep = grain(floor(axis*mix(vec2(7.,.49),vec2(6.2),abs(n.y))));
      float wash = .64+.29*scratch+.093*stain+.1*seep;
      col *= wash*(.81+.06*sin(vWorld.y*.7));
      col += vec3(.006,.009,.018)*max(.0,n.y)*smoothstep(.53,.88,seep);
    }
    if (vWorld.z < -218. && vWorld.z > -816. && col.b>.09 && col.r<.9) {
      // Formwork bands, rain deposits and pool of floodlight on the piers.
      float forms = mod(vWorld.y,3.6);
      float spill = exp(-abs(vWorld.y+50.)*.029);
      float drip = grain(floor(vWorld.xz*4.2));
      col *= (.81+.18*drip)*(.805+.22*smoothstep(0.,.38,forms));
      col += spill*vec3(.161,.083,.024)*smoothstep(.12,.5,col.r);
    }
    gl_FragColor = vec4(aerial(col, vWorld),1.);
  }
`;

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

/** Indexed faces with baked facet lighting. Inputs are in metres, including the
 * two cross sections of a taper. A single draw handles the entire steelwork. */
export class Structure {
  private readonly xyz: number[] = [];
  private readonly colors: number[] = [];
  private readonly faces: number[] = [];

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, rgb: RGB, end = rgb) {
    const i = this.xyz.length / 3;
    this.xyz.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    this.colors.push(...rgb, ...rgb, ...end, ...end);
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  bar(
    a: Vector3,
    b: Vector3,
    width: number,
    rgb: RGB,
    depth = width,
    endWidth = width,
    endDepth = depth,
    axis?: Vector3,
  ) {
    const v = b.clone().sub(a).normalize();
    const s =
      axis?.clone() ??
      v
        .clone()
        .cross(Math.abs(v.y) > 0.999 ? X : Y)
        .normalize();
    const t = s.clone().cross(v).normalize();
    const corners = (p: Vector3, w: number, h: number) => {
      const at = (i: number, j: number) =>
        p
          .clone()
          .addScaledVector(s, i * w * 0.5)
          .addScaledVector(t, j * h * 0.5);
      return { a: at(-1, -1), b: at(1, -1), c: at(1, 1), d: at(-1, 1) };
    };
    const p = corners(a, width, depth);
    const q = corners(b, endWidth, endDepth);
    this.quad(p.a, p.b, p.c, p.d, shade(rgb, 0.48));
    this.quad(q.a, q.b, q.c, q.d, rgb);
    this.quad(p.a, p.b, q.b, q.a, shade(rgb, 0.57));
    this.quad(p.b, p.c, q.c, q.b, shade(rgb, 0.81));
    this.quad(p.c, p.d, q.d, q.c, rgb);
    this.quad(p.d, p.a, q.a, q.d, shade(rgb, 0.68));
  }

  add(group: Group, mirrored = false) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.setIndex(new BufferAttribute(new Uint32Array(this.faces), 1));
    const mesh = new Mesh(
      geo,
      new ShaderMaterial({
        vertexColors: true,
        side: DoubleSide,
        vertexShader: structure,
        fragmentShader: pigment,
      }),
    );
    if (mirrored) mesh.layers.enable(reflectionLayer);
    group.add(mesh);
  }
}

// Follow the near viaduct with both the car and its lights. The other two
// roads are straight. Negative speeds are reserved for obstruction beacons.
const motion = /* glsl */ `
  vec3 alongRoad(float phase) {
    vec3 p = mix(origin.xyz,target.xyz,phase);
    if (target.w>0. && origin.z > -218. && target.z > -218.) {
      p.z += 8.*sin(p.x/98.);
    }
    return p;
  }
`;

// Keep distant sources larger than one fragment. The broad component represents
// local scattering at each light and is independent of the final lens pass.
const lightVertex = /* glsl */ `
  attribute vec4 origin, target, energy;
  ${motion}
  uniform float time;
  varying vec3 radiance;
  varying vec2 local;
  void main() {
    float phase = fract(origin.w + time*abs(target.w));
    vec3 p = alongRoad(phase);
    float d = length(p-cameraPosition);
    vec4 eye = viewMatrix*vec4(p,1.);
    float blink = target.w < 0. ? .05+smoothstep(.55,.96,sin(phase*6.283)) : 1.;
    float extent = max(energy.w,d*.0055);
    local = position.xy;
    eye.xy += local*extent;
    gl_Position = projectionMatrix*eye;
    radiance = energy.rgb * blink * (energy.w/extent) * exp(-d*.00042);
  }
`;

const lightFragment = /* glsl */ `
  varying vec2 local;
  varying vec3 radiance;
  void main() {
    float q = dot(local,local);
    gl_FragColor = vec4(radiance*(exp(-140.*q)+.083*exp(-23.*q)),1.);
  }
`;

const carVertex = /* glsl */ `
  attribute vec4 origin, target, energy;
  ${motion}
  uniform float time;
  varying vec3 vColor, vWorld;
  void main() {
    float phase = fract(origin.w+time*target.w);
    vec3 p = alongRoad(phase);
    vec3 forward = normalize(alongRoad(phase+.001)-p);
    vec3 side = vec3(-forward.z,0.,forward.x);
    float dusk = fract(origin.w*24.433);
    float end = energy.g < .21 ? 1. : -1.;
    float roof = position.y+.5;
    float van = step(.845,dusk);
    float length = 4.45+van*1.5;
    p += forward * length * (.51*end+position.z*(1.-roof*.31));
    p += side*position.x*(1.99-.27*roof);
    p.y += roof*(1.42+.63*van)-1.12;
    vec3 paint = mix(vec3(.038,.041,.056),vec3(.295,.306,.35),dusk*dusk);
    vColor = mix(paint*.23,paint,step(.48,normal.y));
    vWorld=p;
    gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;

export class Lights {
  private readonly origin: number[] = [];
  private readonly target: number[] = [];
  private readonly energy: number[] = [];
  private readonly cars: number[] = [];

  lamp(p: Vector3, color: RGB, radius: number, q = p, speed = 0, phase = 0) {
    this.origin.push(p.x, p.y, p.z, phase);
    this.target.push(q.x, q.y, q.z, speed);
    this.energy.push(...color, radius);
    if (speed > 0) this.cars.push(this.energy.length - 4);
  }

  add(group: Group, time: Clock, mirrored = false) {
    const geo = instances(new PlaneGeometry(), {
      origin: [this.origin, 4],
      target: [this.target, 4],
      energy: [this.energy, 4],
    });
    const mesh = new Mesh(
      geo,
      new ShaderMaterial({
        uniforms: { time },
        vertexShader: lightVertex,
        fragmentShader: lightFragment,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    if (mirrored) mesh.layers.enable(reflectionLayer);
    mesh.frustumCulled = false;
    group.add(mesh);
    if (this.cars.length > 0) {
      const moving = (values: number[]) => this.cars.flatMap((i) => values.slice(i, i + 4));
      const cars = new Mesh(
        instances(new BoxGeometry(), {
          origin: [moving(this.origin), 4],
          target: [moving(this.target), 4],
          energy: [moving(this.energy), 4],
        }),
        new ShaderMaterial({
          uniforms: { time },
          vertexShader: carVertex,
          fragmentShader: pigment,
        }),
      );
      cars.frustumCulled = false;
      group.add(cars);
    }
  }
}

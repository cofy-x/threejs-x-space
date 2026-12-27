import { Vector3 } from "three";

// Metres above Erhai. The courtyard faces west (-Z), north is +X.
export const sun = new Vector3(-0.41, 0.66, -0.63).normalize();
export const pier = 728;
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export function ease(a: number, b: number, n: number) {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const { sin, cos } = Math;
export function lane(s: number) {
  return (
    ease(10, 21, s) *
    (1 - ease(200, 226, s)) *
    (2.75 * sin((s - 14) * 0.071) + 1.15 * sin(s * 0.158) - 0.48 * cos(s * 0.247))
  );
}

export function coast(x: number) {
  const u = x - 31;
  return -258 + ease(0, 40, Math.abs(u)) * (10 * sin(u * 0.023) + 3.8 * sin(u * 0.047) - 14 * sin(u * 0.009));
}

export function shore(x: number) {
  return (
    coast(x) -
    5.8 -
    1.3 * sin(x * 0.095) -
    0.29 * sin(x * 0.53) -
    (1 + cos(x * 0.035)) * 1.2 -
    0.16 * sin(x * 1.52)
  );
}

export function height(x: number, z: number) {
  const d = z - shore(x);
  const s = -z;
  const plain = 0.91 + 0.19 * sin(x * 0.024) + 0.085 * sin(x * 0.087);
  const slope = ease(250, 161, s) * 10.65 + ease(146, 18, s) * 1.44;
  const road = z - coast(x);
  const inland = ease(30, 105, x) * ease(0, 82, road);
  const farm = 0.025 * road + sin(x * 0.035) * sin(z * 0.073) * 1.6;
  const village = (1 - ease(9, 50, Math.abs(x))) * (slope + (0.91 - plain) * ease(185, 158, s));
  const rise = ease(28, 180, road) * (10 + 5 * sin(x * 0.028 + z * 0.017));
  const top = plain + village + inland * (farm + rise);

  if (d < 0) return Math.max(-6, d * 0.23);
  return top * (1 - (1 - ease(0, 1, d / Math.max(2.1, coast(x) - shore(x) - 1.9))) ** 2);
}

export const deck = shore(pier) + 5.5;
export function onPier(x: number, z: number) {
  return Math.abs(x - pier) < 1.03 && z < deck && z > deck - 12;
}
export function footing(x: number, z: number) {
  return onPier(x, z) ? Math.max(height(x, z), 0.823) : height(x, z) + 0.034;
}

// Advect a long gust and two shorter turbulent fronts from the lake. Sample
// the same phases on both processors, in simulation seconds, including shelter.
export function wind(x: number, y: number, z: number, t: number) {
  const p = 0.23 * x + 0.97 * z - t * 5.2;
  const q = 0.97 * x - 0.23 * z;
  const g =
    0.42 +
    0.27 * sin(0.075 * p + 1.1 * sin(q * 0.055)) +
    0.2 * cos(0.148 * p + q * 0.086) +
    0.095 * sin(p * 0.43 - q * 0.33 + t * 1.2);
  const channel = 0.59 + 0.19 * sin(0.16 * z) + 0.12 * cos(0.36 * x);
  const shelter =
    channel + (1 - channel) * Math.max(ease(-190, -234, z), ease(15, 22, y), ease(7, 22, Math.abs(x)));
  return clamp(g, 0.045, 1) * shelter;
}
export const windGLSL = /* glsl */ `
  float breeze(vec3 v, float t){
    float p=dot(v.xz,vec2(.23,.97))-t*5.2;
    float q=dot(v.xz,vec2(.97,-.23));
    float g=.42+.27*sin(.075*p+1.1*sin(q*.055))+.2*cos(.148*p+q*.086)+.095*sin(p*.43-q*.33+t*1.2);
    float channel=.59+.19*sin(.16*v.z)+.12*cos(.36*v.x);
    float shelter=mix(channel,1.,max(smoothstep(190.,234.,-v.z),max(smoothstep(15.,22.,v.y),smoothstep(7.,22.,abs(v.x)))));
    return clamp(g,.045,1.)*shelter;
  }
`;

export const bend = 227;
export const offset = bend + (31 * Math.PI) / 2 - 31;
export const end = offset + 948;
export const mooring = offset + pier;
export function route(u: number) {
  if (u < bend) return { x: lane(u), z: -u };
  if (u < offset + 31) {
    const a = (u - bend) / 31;
    return { x: 31 * (1 - cos(a)), z: -bend - 31 * sin(a) };
  }
  return { x: u - offset, z: coast(u - offset) };
}

export function tangent(u: number) {
  const a = route(u - 0.5),
    b = route(u + 0.5);
  return Math.atan2(b.x - a.x, a.z - b.z);
}

export function roughness(x: number, z: number) {
  if (z > -229) return 0.82;
  if (Math.abs(z - coast(x)) > 2 && x > 34) return 0.95;
  return x > 417 && x < 605 ? 0.73 : 0.26;
}

import * as T from "three";
import type { World } from "./world";
import { lanes } from "./layout";

export const pools: [number, number, number, number][] = [
  [-0.34, 7.8, 1.5, 1.23],
  [1.34, 11.45, 1.6, 2.2],
  [-1.24, 16, 1.12, 1.58],
  [1.68, 23.4, 1.69, 1.56],
  [-5.93, 27.2, 1.32, 0.87],
  [-7.86, 35, 1.25, 1.84],
  [-1.36, 37.1, 1.36, 2.2],
  [-3.3, 44.72, 2.07, 0.94],
  [-0.61, 51.4, 1.54, 1.12],
  [3.54, 53.38, 1.67, 1.96],
  [-2.64, 58.34, 2.41, 1.31],
  [0.48, 66, 1.56, 1.23],
  [3.44, 73, 2.08, 1.5],
  [0.31, 78.6, 1.48, 2.12],
  [2.68, 84.4, 1.24, 2.06],
];

export function wet(x: number, z: number) {
  return pools.some(([a, s, w, h]) => ((x - a) / w) ** 2 + ((z + s) / h) ** 2 < 0.85);
}

export async function pave(w: World) {
  const [map, normalMap] = await Promise.all([
    new T.TextureLoader().loadAsync(new URL("./assets/cement.webp", import.meta.url).href),
    new T.TextureLoader().loadAsync(new URL("./assets/relief.webp", import.meta.url).href),
  ]);
  for (const t of [map, normalMap]) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(30 / 5.6, 116 / 5.6);
    t.anisotropy = 6;
  }
  map.colorSpace = T.SRGBColorSpace;
  const cement = new T.MeshStandardMaterial({
    name: "paving",
    color: 0xe0e2df,
    map,
    normalMap,
    normalScale: new T.Vector2(0.65, 0.65),
    roughness: 0.89,
  });
  const surface = new T.Mesh(new T.PlaneGeometry(30, 116), cement);
  surface.rotation.x = -Math.PI * 0.5;
  surface.position.z = -46;
  surface.receiveShadow = true;
  surface.userData.noReflection = true;
  w.scene.add(surface);
  w.box([0, 0.016, -4.78], [3.54, 0.033, 0.34], 0x847e73);

  // Oblique gaps end at a drain channel cast into the lane. Small lip above the seam.
  for (const [a, b, left, right] of lanes) {
    for (const [edge, side] of [
      [left, 1],
      [right, -1],
    ] as const) {
      const x = edge + 0.15 * side;
      w.box([x, 0.003, -(a + b) * 0.5], [0.19, 0.006, b - a], 0x5f6056);
      for (let t = a; t < b; t += 0.66) {
        const l = Math.min(b - t, 0.66);
        if (l < 0.01) continue;
        w.box([x, 0.012, -t - l * 0.5], [0.175, 0.021, l - 0.009], 0x88857a);
      }
      for (let s = a + 1.3; s < b; s += 5.65) {
        w.box([x, 0.024, -s], [0.18, 0.005, 0.38], 0x272824);
        for (let i = -6; i <= 6; i++) w.box([x, 0.028, -s + i * 0.028], [0.18, 0.008, 0.012], 0x5a564b);
      }
    }
  }
  for (const [x, s] of [
    [0.82, 5.83],
    [-0.62, 19.3],
    [0.69, 32.48],
    [-1.72, 46.5],
    [1.4, 58.52],
    [2.06, 73],
    [0.74, 91],
  ] as const) {
    w.rod([x, 0, -s], [x, 0.009, -s], 0.361, 0x4b4843);
    w.rod([x, 0.008, -s], [x, 0.012, -s], 0.332, 0x242626);
    w.rod([x, 0.011, -s], [x, 0.015, -s], 0.32, 0x514e47);
    for (let i = -6; i <= 6; i++) {
      const l = 2 * Math.sqrt(0.305 ** 2 - (0.046 * i) ** 2);
      w.box([x + i * 0.046, 0.017, -s], [0.006, 0.005, l], 0x69655c);
      w.box([x, 0.017, -s + i * 0.046], [l, 0.005, 0.006], 0x676359);
    }
  }
}

export const pavingShader = /* glsl */ `
  uniform sampler2D reflection;
  uniform mat4 reflectedView;
  uniform float mirrorHeight;
  uniform float laneTime;
  uniform vec4 pools[${pools.length}];
  vec3 concrete(vec3 p, vec3 n, vec3 v, inout vec3 diffuse, inout float rough) {
    vec2 q = vec2(p.x,-p.z);
    float distanceToWater = 8.;
    for (int i=0;i<${pools.length};++i) {
      vec2 r = (q-pools[i].xy)/pools[i].zw;
      distanceToWater=min(distanceToWater,dot(r,r));
    }
    float grain=texture2D(map,vMapUv).g;
    float m = texture2D(map,q*.077).g;
    float f = texture2D(map,q*.544).g;
    float tide = distanceToWater + (m-.34)*2.5+(f-.36)*1.32+(grain-.32)*.72;
    tide += .22*(1.-exp(-.003*laneTime));
    float damp=1.-smoothstep(.84,1.43,tide);
    float puddle = 1.-smoothstep(.34,.445,tide);
    vec2 slabs=q*vec2(.371,.527)+vec2(.08,.32)+(grain-.34)*.012;
    vec2 edge=abs(fract(slabs-.5)-.5);
    vec2 aa=min(fwidth(slabs),vec2(.02));
    vec2 gap=1.-smoothstep(vec2(.001),.0021+aa,edge);
    float shade = fract(dot(floor(slabs),vec2(.4352,.8638)));
    diffuse *= (.82+shade*.24+(.28-m)*.33)*(1.-.52*max(gap.x,gap.y))*(1.-.53*damp-.17*puddle);
    rough=mix(.91,.42,damp);
    rough=mix(rough,.106,puddle);
    vec4 hit=reflectedView*vec4(p,1.);
    vec2 uv=hit.xy/hit.w;
    uv+=n.xz*mix(.17,.008,puddle)+vec2(m,f)*.004;
    float level = log2(1.08 + rough*rough*mirrorHeight*.116);
    vec3 scene = textureLod(reflection,clamp(uv,.001,.999),level).rgb;
    float fresnel=.028+.85*pow(1.-clamp(v.y,0.,1.),4.5);
    return scene * fresnel * (.36*damp+.64*puddle);
  }
`;

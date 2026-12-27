import * as T from "three";
import type { Surface } from "./world";
export function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function tiled(data: Uint8ClampedArray, n: number) {
  const t = new T.DataTexture(new Uint8Array(data.buffer), n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipMapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 1;
  t.needsUpdate = true;
  return { value: t };
}

// Pack fine aggregate, fractal clouds, ridged grain and coarse stains in one
// texture. A second stores fired clay tone, chipped relief and mortar masks.
export function textures() {
  const n = 512,
    random = rng(92),
    grit = new Uint8ClampedArray(n * n * 4),
    bricks = grit.slice();
  const lattice = Float32Array.from({ length: n * n }, random);
  const ease = (v: number) => v * v * (3 - 2 * v);
  const mix = (a: number, b: number, f: number) => a + f * (b - a);
  function noise(x: number, y: number, k: number) {
    x = (x / n) * k;
    y = (y / n) * k;
    const a = Math.floor(x),
      b = Math.floor(y),
      tx = ease(x - a),
      ty = ease(y - b);
    const i = a & (k - 1),
      j = (a + 1) & (k - 1),
      r = (b & (k - 1)) * n,
      s = ((b + 1) & (k - 1)) * n;
    return mix(
      mix(lattice[i + r] ?? 0, lattice[j + r] ?? 0, tx),
      mix(lattice[i + s] ?? 0, lattice[j + s] ?? 0, tx),
      ty,
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + n * y) * 4,
        f =
          noise(x, y, 4) * 0.4 +
          noise(x, y, 8) * 0.25 +
          noise(x, y, 16) * 0.15 +
          noise(x, y, 32) * 0.1 +
          noise(x, y, 64) * 0.1;
      const grain = noise(x, y, 128) * 0.57 + noise(x, y, 256) * 0.43;
      const warp = x + f * 24 + noise(x, y, 32) * 1.4;
      const fiber = noise(warp, y * 0.0625, 128) * 0.65 + noise(warp, y * 0.0625, 256) * 0.35;
      const g = random();
      grit.set([g * 255, f * 255, 255 * fiber, grain * 255], i);
      const h = (y + 0.65 * grain + g * 0.38 + f * 1.7 + 4) / 32;
      const row = Math.floor(h);
      const u = (x + grain * 2 + g * 0.38 + f * 3 + 64 * (row % 2)) / 128;
      const j = lattice[(row % 16) * 4 + (Math.floor(u) % 4)] ?? 0;
      const v = h - row,
        l = u % 1;
      const edge = Math.min(128 * Math.min(l, 1 - l), 32 * Math.min(v, 1 - v));
      const chip = grain > 0.71 ? (grain - 0.71) * 13 : 0;
      const relief = Math.min(1, Math.max(0, (edge - 0.36 - chip) / 2.1));
      const clay = 130 + 91 * (j - 0.5) + 71 * (grain - 0.5) + 55 * (g - 0.5) + 85 * (f - 0.5);
      bricks.set(
        [mix(163, clay, relief), relief * 190 + grain * 35 + g * 21, j * 255, 255 * (1 - relief)],
        i,
      );
    }
  return { grit: tiled(grit, n), bricks: tiled(bricks, n) };
}

const recipes: Record<Surface, string> = {
  brick: `
    vec4 course=texture2D(bricks,uvStone/vec2(1.24,1.36));
    float damp=smoothstep(.12,.86,wall.y+.65*stains.g-.38);
    float scale=texture2D(grit,uvStone*vec2(.248,.138)).g;
    diffuseColor.rgb*=max(.33,course.r*1.93)*(.39+.71*stains.g+.475*scale)*(.49+.51*damp);
    diffuseColor.rgb+=smoothstep(.53,.87,scale*.27+stains.g*.39+stains.a*.34)*vec3(.069,.057,.04);
    diffuseColor.rgb+=course.a*vec3(.056,.052,.045);
    diffuseColor.rgb*=1.+(course.b-.5)*vec3(.17,.05,-.07);
    relief=course.g*.009+stains.a*.002;
 `,
  paint: `
    vec4 age=texture2D(grit,uvStone*vec2(1.65,.45));
    float flake=smoothstep(.646,.713,age.b*.28+age.a*.21+stains.g*.3+stains.r*.12+.125*(1.-smoothstep(.22,1.2,wall.y)));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.52+age.b*.53+stains.g*.43),vec3(.22,.122,.05)*stains.g,flake);
    relief=.0017*age.b-.0035*flake;
 `,
  wood: `
    float fiber=texture2D(grit,uvStone*vec2(1.9,.64)).b;
    diffuseColor.rgb*=.42+fiber*.79+stains.g*.43;
    relief=.0024*fiber;
 `,
  bark: `
    float furrow=texture2D(grit,uvStone*vec2(.72,.92)).b;
    diffuseColor.rgb*=.24+1.37*furrow+stains.a*.25;
    relief=.016*furrow;
 `,
  metal: `diffuseColor.rgb*=.68+.4*stains.g+.18*stains.a;relief=.001*stains.a;`,
  stone: `diffuseColor.rgb*=.55+.45*stains.g+.38*stains.a;relief=.0046*stains.a+.0008*stains.r;`,
  tile: `diffuseColor.rgb*=.65+.47*stains.g+.23*stains.a;relief=.003*stains.a;`,
  plaster: `diffuseColor.rgb*=.71+.41*stains.g+.16*stains.a;relief=.0024*stains.a;`,
  fabric: `diffuseColor.rgb*=.73+.28*stains.g+.27*stains.r;relief=.00095*stains.r;`,
  snow: `
    diffuseColor.rgb*=.884+.155*stains.g+.09*stains.a;
    float gleam=texture2D(grit,uvStone*2.8).r;
    relief=.00056*gleam+.002*stains.a+.012*stains.g;
    roughnessFactor=.69-.21*gleam;
 `,
};
export function finishSurface(s: { fragmentShader: string }, kind?: Surface) {
  if (!kind || !recipes[kind]) return;
  s.fragmentShader = s.fragmentShader.replace(
    "#include <normal_fragment_maps>",
    `
    #include <normal_fragment_maps>
    vec3 wall=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 axis=abs(inverseTransformDirection(normal,viewMatrix));
    vec2 uvStone=axis.y>max(axis.x,axis.z)?wall.xz:(axis.x>axis.z?wall.zy:wall.xy);
    vec4 stains=texture2D(grit,uvStone*.65);
    float relief=0.;
    ${recipes[kind]}
    vec3 u1=dFdx(-vViewPosition),u2=dFdy(-vViewPosition);
    vec3 t1=cross(u2,normal),t2=cross(normal,u1);
    float determinantN=dot(u1,t1);
    normal=normalize(normal-sign(determinantN)*(dFdx(relief)*t1+dFdy(relief)*t2)/max(.0000001,abs(determinantN)));
 `,
  );
}

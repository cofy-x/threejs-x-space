import * as T from "three";
import type { World } from "./world";
import { rng } from "./surfaces.ts";

const edge = 4,
  density = 112,
  pixels = edge * density;
export type Track = "boot" | "paw" | "tire";
export function footprint(kind: Track, x: number, z: number, side = 1) {
  if (kind === "tire") return Math.hypot(x / 0.019, z / 0.027);
  if (kind === "paw") {
    let d = Math.hypot(x / 0.012, (z + 0.005) / 0.008);
    for (let i = 0; i < 4; i++) {
      const j = i - 1.5;
      d = Math.min(d, Math.hypot((x + 0.009 * j) / 0.0047, (z - 0.012 + 0.003 * j * j) / 0.0056));
    }
    return d;
  }
  const toe = Math.hypot((x - side * 0.004) / 0.054, (z - 0.045) / 0.092);
  const heel = Math.hypot(x / 0.043, (z + 0.087) / 0.046);
  return Math.min(toe, heel, Math.hypot((x - side * 0.012) / 0.027, (z + 0.042) / 0.068));
}

export function shelterMap(world: World) {
  const width = 640,
    height = 1856,
    data = new Uint8Array(width * height);
  function raster(x: number, z: number, w: number, d: number, h: number) {
    const i0 = Math.max(0, Math.floor((x + 6 - w / 2) * 16)),
      j0 = Math.max(0, Math.floor((z + 106 - d / 2) * 16));
    const i1 = Math.min(width, Math.ceil((x + 6 + w / 2) * 16)),
      j1 = Math.min(height, Math.ceil((z + 106 + d / 2) * 16));
    const v = Math.min(255, Math.round(h * 24));
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const a = i + width * j;
        data[a] = Math.max(v, data[a] ?? 0);
      }
  }
  for (const {
    box: { min, max },
  } of world.solids)
    if (min.y < 2.5 || max.y - min.y < 0.6)
      raster((min.x + max.x) * 0.5, (min.z + max.z) * 0.5, max.x - min.x, max.z - min.z, max.y);
  for (const { x, z, width, depth, y } of world.roofs) raster(x, z, width, depth, y);
  // Keep a hard height channel for particles. Convolve the second channel to
  // model snow blown under eaves, so coverage has no rectangular cutouts.
  const soft = Float32Array.from(data, (v) => Math.min(255, v * 39));
  const buffer = soft.slice();
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < height; j++) {
      let total = 0;
      for (let x = -4; x < width; x++) {
        total += (soft[j * width + x + 4] ?? 0) - (soft[j * width + x - 5] ?? 0);
        if (x >= 0) buffer[j * width + x] = total / 9;
      }
    }
    for (let x = 0; x < width; x++) {
      let total = 0;
      for (let y = -4; y < height; y++) {
        total += (buffer[(y + 4) * width + x] ?? 0) - (buffer[(y - 5) * width + x] ?? 0);
        if (y >= 0) soft[y * width + x] = total / 9;
      }
    }
  }
  const packed = new Uint8Array(data.length * 2);
  for (let i = 0; i < data.length; i++) {
    packed[2 * i] = data[i] ?? 0;
    packed[2 * i + 1] = Math.max(0, Math.min(255, soft[i] ?? 0));
  }
  const texture = new T.DataTexture(packed, width, height, T.RGFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const field = /* glsl */ `
  uniform sampler2D tracks,shelter;
  uniform float snowfall;
  varying vec2 snowUV;
  varying vec2 localXZ;
  float wave(vec2 p){return sin(p.x*1.7+sin(p.y*1.34))*sin(p.y*2.37-p.x*.64);}
  float layer(vec2 p) {
    float shade=texture2D(shelter,(p+vec2(6.,106.))/vec2(40.,116.)).g;
    float sky=1.-smoothstep(.14,.98,shade+.076*wave(p*6.));
    float lane=abs(p.x+.37*sin(p.y*.48));
    float yard=length(p-vec2(20.,-96.));
    float stall=length(p-vec2(-1.65,-63.));
    float wear=1.-smoothstep(.04,.67,lane);
    float cleared=1.-smoothstep(.41,.98,yard*.49+.14*wave(p*2.));
    float threshold=length((p-vec2(24.,-84.))*vec2(.77,1.));
    cleared=max(cleared,1.-smoothstep(.72,1.6,min(threshold,stall)));
    float stripe=abs(mod(p.y+2.,12.)-6.);
    float sweep=smoothstep(.38,1.42,lane)*(1.-smoothstep(.26,1.54,stripe+.13*wave(p*6.)));
    float swept=max(cleared,sweep*step(p.x,2.5)*step(-58.,p.y));
    float snow=.026+.004*wave(p)+.002*wave(p*3.8)+.0012*wave(p*12.)+snowfall;
    snow*=.053+.947*sky;
    snow*=1.-.28*wear;
    snow+=.017*smoothstep(1.62,2.29,lane)*step(p.x,2.5)*step(-59.,p.y);
    return max(.0006,snow*(1.-swept*.96));
  }
`;
const snowFragment = /* glsl */ `
  vec4 crystal=texture2D(grit,localXZ*.73);
  vec4 detail=texture2D(grit,localXZ*1.83);
  vec2 compact=texture2D(tracks,snowUV).rg;
  float depthSnow=layer(localXZ);
  float arcs=sin(128.*length(vec2(abs(localXZ.x)-.86,mod(localXZ.y+2.,12.)-6.))+.75*crystal.a);
  float cover=smoothstep(.0015,.010,depthSnow+.005*(crystal.a-.56)+.002*(detail.r-.5)+.00054*arcs+.0057*(crystal.g-.5));
  float ice=smoothstep(.56,.75,crystal.g)*(1.-cover*.89);
  vec3 bare=mix(vec3(.133,.127,.11),vec3(.081,.098,.105),ice)*(.3+crystal.g+crystal.a*.45);
  vec3 frost=vec3(.84,.871,.92)*(.63+.46*crystal.g+.18*detail.a+.094*detail.r+.069*sin(3.56*localXZ.x+crystal.b)*sin(2.4*localXZ.y));
  float lee=texture2D(shelter,(localXZ+vec2(6.,106.))/vec2(40.,116.)).g;
  frost*=1.-.43*lee;
  float dent=compact.r;
  vec3 pressed=mix(frost,vec3(.097,.134,.174),dent*.93);
  diffuseColor.rgb=mix(bare,pressed,cover)+compact.g*.066;
  roughnessFactor=mix(.38-.22*ice,.79-.42*dent-.15*detail.r,cover);
  vec2 v=vec2(.002232143,0.);
  float left=texture2D(tracks,snowUV-v).r;
  float right=texture2D(tracks,snowUV+v).r;
  float back=texture2D(tracks,snowUV-v.yx).r;
  float front=texture2D(tracks,snowUV+v.yx).r;
  vec2 sl=(vec2(right-left,front-back)*.86*cover+(detail.ra-.5)*.16+(crystal.ba-.5)*.065);
  normal=normalize(mat3(viewMatrix)*normalize(vec3(sl.x,1.,sl.y)));
  totalEmissiveRadiance+=vec3(.014,.018,.026)*cover*(1.-dent)+.092*vec3(smoothstep(.955,1.,detail.r)*max(0.,dot(normal,normalize(vViewPosition))))*cover;
`;
interface Tile {
  x: number;
  z: number;
  data: Uint8Array;
  map: T.DataTexture;
  mesh: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>;
  dirty: boolean;
  marked: boolean;
}
export function ground(world: World, shelter: T.DataTexture) {
  const tiles = new Map<number, Tile>();
  const snow = { value: 0 };
  const grids = [112, 34, 7].map((n) => new T.PlaneGeometry(edge, edge, n, n).rotateX(-Math.PI / 2));
  function put(i: number, j: number) {
    if (tiles.has(i + 100 * j)) return;
    const data = new Uint8Array(pixels * pixels * 2);
    const map = new T.DataTexture(data, pixels, pixels, T.RGFormat);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    const mat = new T.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.78 });
    mat.name = "snowfield";
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tracks: { value: map }, shelter: { value: shelter }, snowfall: snow });
      s.vertexShader =
        field +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        localXZ=(modelMatrix*vec4(position,1.)).xz;
        snowUV=position.xz*.25+.5;
        vec2 hit=texture2D(tracks,snowUV).rg;
        transformed.y=layer(localXZ)*(1.-hit.r*.79+hit.g*.14);
      `,
        );
      s.fragmentShader = field + s.fragmentShader.replace("#include <normal_fragment_maps>", snowFragment);
    };
    const mesh = new T.Mesh(grids[2], mat);
    mesh.position.set(i * edge + 2, 0, j * edge + 2);
    mesh.receiveShadow = true;
    world.scene.add(mesh);
    tiles.set(i + 100 * j, { x: i * edge, z: j * edge, mesh, map, data, dirty: false, marked: false });
  }
  for (let j = -18; j < 2; j++) for (let i = -1; i < 1; i++) put(i, j);
  for (let i = -2; i < 8; i++) for (let j = -17; j <= -15; j++) put(i, j);
  for (let j = -21; j <= -17; j++) for (let i = 5; i <= 6; i++) put(i, j);
  for (let j = -25; j <= -22; j++) for (let i = 2; i < 8; i++) put(i, j);
  // Underlay extends the street beyond the playable limits.
  world.box([13, -0.08, -49], [47, 0.158, 119], 0xbac6ce);
  function stamp(kind: Track, x: number, z: number, yaw: number, side = 1, pressure = 1) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const r = kind === "boot" ? 0.17 : 0.037;
    for (let j = Math.floor((z - r) / edge); j <= Math.floor((z + r) / edge); j++)
      for (let i = Math.floor((x - r) / edge); i <= Math.floor((x + r) / edge); i++) {
        const tile = tiles.get(i + 100 * j);
        if (!tile) continue;
        const ox = (x - tile.x) * density - 0.5,
          oz = (z - tile.z) * density - 0.5;
        const maxZ = Math.min(pixels - 1, oz + r * density),
          maxX = Math.min(pixels - 1, ox + r * density);
        for (let b = Math.max(0, Math.ceil(oz - r * density)); b <= maxZ; b++)
          for (let a = Math.max(0, Math.ceil(ox - r * density)); a <= maxX; a++) {
            const u = (a - ox) / density,
              v = (b - oz) / density;
            const width = u * dz - v * dx,
              length = u * dx + v * dz;
            const shape = footprint(kind, width, length, side);
            if (shape >= 1.3) continue;
            const tread =
              kind === "boot" && Math.cos((length - Math.abs(width) * 0.45) * 285) > 0.28 ? 0.66 : 1;
            const weight = pressure * (kind === "boot" ? 0.79 : kind === "paw" ? 0.96 : 0.43);
            const k = 2 * (a + b * pixels);
            tile.data[k] = Math.min(
              255,
              (tile.data[k] ?? 0) +
                (255 - (tile.data[k] ?? 0)) * weight * tread * T.MathUtils.smoothstep(1.14 - shape, 0, 0.31),
            );
            tile.data[k + 1] = Math.max(
              tile.data[k + 1] ?? 0,
              Math.max(0, 1 - 5 * Math.abs(shape - 1.06)) * 145,
            );
          }
        tile.dirty = tile.marked = true;
      }
  }
  function seed() {
    const random = rng(12);
    for (const t of tiles.values()) {
      t.data.fill(0);
      t.dirty = true;
      t.marked = false;
    }
    for (let i = 0; i < 3; i++)
      for (let z = -62; z < 6; z += 0.022)
        stamp(
          "tire",
          -0.96 + i * 0.84 + 0.25 * Math.sin(z * 0.42 + i * 2) + 0.08 * Math.cos(z),
          z,
          0.1,
          1,
          0.45,
        );
    for (let i = 0; i < 131; i++)
      stamp(
        "boot",
        -0.28 + 0.52 * Math.sin(i * 0.21) + 0.12 * (-1) ** i,
        i * -0.516 + 4,
        3 + random() * 0.32,
        (-1) ** i,
        0.42 + random() * 0.27,
      );
    for (let i = 0; i < 22; i++)
      stamp(
        "boot",
        20.6 + Math.sin(i * 0.42) * 0.28 + 0.1 * (-1) ** i,
        -96.9 + i * 0.48,
        0.14,
        (-1) ** i,
        0.46,
      );
    for (let i = 0; i < 17; i++)
      stamp("boot", 20 - i * 0.35, -96.7 + i * 0.22 + 0.1 * (-1) ** i, -1.05, (-1) ** i, 0.6);
    for (let i = 0; i < 40; i++)
      stamp(
        "boot",
        2 + i * 0.528,
        -61.67 + Math.sin(i * 0.24) * 0.37 + 0.1 * (-1) ** i,
        1.55,
        (-1) ** i,
        0.45,
      );
    for (let i = 0; i < 35; i++)
      stamp(
        "boot",
        24.16 + Math.cos(i * 0.34) * 0.23 + 0.092 * (-1) ** i,
        -62.5 - i * 0.56,
        3.1,
        (-1) ** i,
        0.39,
      );
    for (let i = 0; i < 94; i++)
      stamp("paw", 23.32 + Math.sin(i * 0.19) * 0.16 + 0.035 * (-1) ** i, -68 - i * 0.157, 3, 1, 0.76);
  }
  seed();
  let last = 0;
  return {
    stamp,
    seed,
    tiles,
    packed(x: number, z: number) {
      const a = tiles.get(Math.floor(x / edge) + 100 * Math.floor(z / edge));
      if (!a) return false;
      return (
        (a.data[2 * (Math.floor((x - a.x) * density) + pixels * Math.floor((z - a.z) * density))] ?? 0) > 72
      );
    },
    update(x: number, z: number, t: number) {
      snow.value = 0.007 * Math.min(1, t / 600);
      const fade = t - last > 6;
      if (fade || t < last) last = t;
      for (const tile of tiles.values()) {
        if (fade && tile.marked) {
          let filled = true;
          for (let i = 0; i < tile.data.length; i++)
            if ((tile.data[i] ?? 0) > 0) {
              tile.data[i] = (tile.data[i] ?? 0) - 1;
              filled = false;
            }
          tile.marked = !filled;
          tile.dirty = true;
        }
        const d = Math.hypot(tile.x + 2 - x, tile.z + 2 - z);
        tile.mesh.visible = d < 52;
        const lod = grids[d < 4.55 ? 0 : d < 9 ? 1 : 2];
        if (lod) tile.mesh.geometry = lod;
        if (tile.dirty && tile.mesh.visible) {
          tile.map.needsUpdate = true;
          tile.dirty = false;
        }
      }
    },
    dispose() {
      for (const grid of grids) grid.dispose();
      for (const t of tiles.values()) t.map.dispose();
    },
  };
}

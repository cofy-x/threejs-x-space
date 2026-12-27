import * as T from "three";
import type { World, Emitter } from "./world";
import { finishSurface, textures } from "./surfaces";

// A probe is half a metre on each side. Positive Z points south.
const nx = 80,
  ny = 16,
  nz = 232,
  plane = nx * ny,
  count = plane * nz;
const cell = (x: number, y: number, z: number) => x + nx * y + plane * z;
const clamp = (n: number, max: number) => Math.max(0, Math.min(max - 1, Math.floor(n)));

// Voxelise large solids only. Thin rails, doors and moving figures are
// resolved by depth contacts in the camera pass, not by the static bake.
function transport(world: World) {
  const albedo = new Float32Array(count * 3);
  const solid = new Uint8Array(count);
  function set(i: number, r: number, g: number, b: number) {
    solid[i] = 1;
    albedo.set([r, g, b], i * 3);
  }
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++) {
      if (z < 16 && x > 41 && x < 63) set(cell(x, 0, z), 0.28, 0.18, 0.11);
      else set(cell(x, 0, z), 0.76, 0.8, 0.83);
    }
  for (const {
    box: { min, max },
    color: c,
    snow,
  } of world.solids) {
    // Do not turn a tilted rafter into a solid block of masonry.
    if (max.y - min.y > 1 && min.y > 2) continue;
    for (let z = clamp(2 * (min.z + 106), nz); z <= clamp(2 * (max.z + 106) - 0.04, nz); z++)
      for (let y = clamp(2 * min.y + 1, ny); y <= clamp(2 * max.y + 0.96, ny); y++)
        for (let x = clamp(2 * (min.x + 6), nx); x <= clamp(2 * (max.x + 6) - 0.04, nx); x++)
          set(cell(x, y, z), snow ? 0.8 : c.r, snow ? 0.82 : c.g, snow ? 0.85 : c.b);
  }
  for (const roof of world.roofs) {
    for (
      let z = clamp(2 * (roof.z + 106) - roof.depth, nz);
      z <= clamp(2 * (roof.z + 106) + roof.depth, nz);
      z++
    )
      for (
        let x = clamp(2 * (roof.x + 6) - roof.width, nx);
        x <= clamp(2 * (roof.x + 6) + roof.width, nx);
        x++
      )
        set(cell(x, clamp(2 * roof.y + 1, ny), z), 0.71, 0.76, 0.8);
  }
  // Alpha stores the cosine weighted skylight aperture. Parallel bundles
  // propagate down the volume at four inclinations in each cardinal plane.
  const aperture = new Float32Array(count);
  const source = new Float32Array(count * 3);
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++)
      for (let y = ny - 1; y >= 0; y--) {
        const i = cell(x, y, z);
        let sky = 0;
        for (let d = 0; d < 9; d++) {
          const sx = [0, 1, -1, 0, 0, 1, 1, -1, -1][d] ?? 0,
            sz = [0, 0, 0, 1, -1, 1, -1, 1, -1][d] ?? 0;
          let hit = false;
          for (let h = 1; h < ny - y; h++) {
            const stride = d < 5 ? (h + 1) >> 1 : h;
            const a = x + stride * sx,
              b = z + stride * sz;
            if (a < 0 || a >= nx || b < 0 || b >= nz) break;
            if (solid[cell(a, y + h, b)]) {
              hit = true;
              break;
            }
          }
          if (!hit) sky += d === 0 ? 0.24 : d < 5 ? 0.13 : 0.06;
        }
        aperture[i] = sky;
        if (solid[i]) {
          source.set([sky * 0.49, sky * 0.62, sky * 0.84], 3 * i);
        }
      }
  for (const lamp of world.lights) {
    const [px, py, pz] = lamp.position;
    const hue = new T.Color(lamp.color);
    const cx = 2 * (px + 6) - 0.5,
      cy = 2 * py + 0.5,
      cz = 2 * (pz + 106) - 0.5;
    const range = lamp.radius * 2;
    for (let z = clamp(cz - range, nz); z <= clamp(cz + range, nz); z++)
      for (let y = clamp(cy - range, ny); y <= clamp(cy + range, ny); y++)
        for (let x = clamp(cx - range, nx); x <= clamp(cx + range, nx); x++) {
          const i = cell(x, y, z);
          if (!solid[i]) continue;
          const d2 = 0.25 * ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2);
          const intensity = (lamp.intensity * Math.max(0, 1 - d2 / lamp.radius ** 2) ** 2) / (1 + d2);
          source[i * 3] = (source[i * 3] ?? 0) + hue.r * intensity;
          source[i * 3 + 1] = (source[i * 3 + 1] ?? 0) + hue.g * intensity;
          source[i * 3 + 2] = (source[i * 3 + 2] ?? 0) + hue.b * intensity;
        }
  }
  // Discrete ordinates. Sweep from both ends of each axis, carrying
  // radiance across air, stopping at the next diffuse boundary.
  let incoming = source,
    next = new Float32Array(source.length);
  const packed = new Uint16Array(count * 4),
    result = new Float32Array(source.length);
  for (let bounce = 0; bounce < 3; bounce++) {
    next.fill(0);
    function sweep(start: number, step: number, n: number) {
      let r = 0,
        g = 0,
        b = 0;
      for (let k = 0, i = start; k < n; k++, i += step) {
        const j = i * 3;
        if (solid[i]) {
          const factor = bounce === 0 ? 0.29 : 0.145;
          next[j] = (next[j] ?? 0) + r;
          next[j + 1] = (next[j + 1] ?? 0) + g;
          next[j + 2] = (next[j + 2] ?? 0) + b;
          r = (albedo[j] ?? 0) * (incoming[j] ?? 0) * factor;
          g = (albedo[j + 1] ?? 0) * (incoming[j + 1] ?? 0) * factor;
          b = (albedo[j + 2] ?? 0) * (incoming[j + 2] ?? 0) * factor;
        } else {
          result[j] = (result[j] ?? 0) + r;
          result[j + 1] = (result[j + 1] ?? 0) + g;
          result[j + 2] = (result[j + 2] ?? 0) + b;
          r *= 0.93;
          g *= 0.93;
          b *= 0.93;
        }
      }
    }
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        sweep(cell(0, y, z), 1, nx);
        sweep(cell(nx - 1, y, z), -1, nx);
      }
      for (let x = 0; x < nx; x++) {
        sweep(cell(x, 0, z), nx, ny);
        sweep(cell(x, ny - 1, z), -nx, ny);
      }
    }
    for (let x = 0; x < nx; x++)
      for (let y = 0; y < ny; y++) {
        sweep(cell(x, y, 0), plane, nz);
        sweep(cell(x, y, nz - 1), -plane, nz);
      }
    [incoming, next] = [next, incoming];
  }
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) packed[i * 4 + j] = T.DataUtils.toHalfFloat(result[i * 3 + j] ?? 0);
    packed[i * 4 + 3] = T.DataUtils.toHalfFloat(aperture[i] ?? 0);
  }
  const volume = new T.Data3DTexture(packed, nx, ny, nz);
  volume.type = T.HalfFloatType;
  volume.minFilter = volume.magFilter = T.LinearFilter;
  volume.needsUpdate = true;
  return volume;
}

const lighting = /* glsl */ `
  vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
  vec3 pWorld=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec4 probe=texture(bounceLight,(pWorld+nWorld*.39+vec3(6.,.5,106.))/vec3(40.,8.,116.));
  float inside=(1.-smoothstep(-98.28,-97.88,pWorld.z))*step(14.4,pWorld.x)*step(pWorld.x,25.6)*(1.-smoothstep(3.32,3.57,pWorld.y));
  float skyWeight=mix(.23,1.,probe.a)*(1.-.92*inside);
  vec3 ambient=skyWeight*vec3(.50,.637,.92)*dusk*(.58+.42*nWorld.y);
  ambient+=probe.rgb*(1.22-nWorld.y*.5)*mix(dusk,1.,inside);
  ambient+=inside*vec3(.125,.064,.026);
  ambient+=doorGlow*vec3(.4,.178,.05)*max(0.,1.-.41*length(pWorld-vec3(20.,.2,-97.65)))*(1.-nWorld.y*.55);
  float nv=clamp(abs(dot(normal,geometryViewDir)),.0,1.);
  vec3 fresnel=mix(material.specularColor,vec3(.55),pow(1.-nv,5.));
  reflectedLight.indirectDiffuse+=ambient*material.diffuseColor*RECIPROCAL_PI;
  reflectedLight.indirectSpecular+=ambient*fresnel*(1.-roughnessFactor)*.46;
`;

export function lightingRig(w: World) {
  const volume = transport(w);
  const maps = textures();
  const uniforms = { bounceLight: { value: volume }, dusk: { value: 1 }, doorGlow: { value: 0 }, ...maps };
  const materials = new Set<T.MeshStandardMaterial>();
  w.scene.traverse((obj) => {
    if (obj instanceof T.Mesh)
      for (const m of [obj.material].flat()) if (m instanceof T.MeshStandardMaterial) materials.add(m);
  });
  for (const m of materials) {
    const old = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "snow" + (m.userData.surface ?? "plain");
    m.onBeforeCompile = (s, r) => {
      old.call(m, s, r);
      Object.assign(s.uniforms, uniforms);
      s.fragmentShader =
        `uniform highp sampler3D bounceLight;
        uniform float dusk,doorGlow;
        uniform sampler2D grit,bricks;
        ` +
        s.fragmentShader.replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\n" + lighting,
        );
      finishSurface(s, m.userData.surface);
    };
  }
  const lamps = Array.from({ length: 7 }, () => new T.PointLight(0xffc477, 0, 6));
  w.scene.add(...lamps);
  const sources = w.lights.map((l) => ({ l, d: 0 }));
  const fog = new T.FogExp2(new T.Color(0.28, 0.363, 0.486), 0.034);
  w.scene.fog = fog;
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D grit;uniform float dusk;
    void main(){
      vec3 d=normalize(ray);
      vec2 p=d.xz/(max(d.y,0.)+.085);
      float f=texture2D(grit,p*.083).g+.48*texture2D(grit,p*.29).g-.72;
      vec3 horizon=vec3(.456,.505,.615)+vec3(.18,.08,.01)*max(0.,-d.z);
      vec3 high=vec3(.177,.253,.406)*(.96+f*1.32);
      gl_FragColor=vec4(mix(horizon,high,smoothstep(.025,.69,d.y)) * dusk,1.);
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 800;
  w.scene.add(sky);
  return {
    lamps,
    update(p: T.Vector3, t: number, door: number) {
      uniforms.doorGlow.value = door;
      const dusk = 1 - 0.48 * T.MathUtils.smoothstep(t, 10, 600);
      uniforms.dusk.value = dusk;
      fog.color.setRGB(0.29 * dusk, 0.364 * dusk, 0.477 * dusk);
      for (const s of sources) {
        const [x, y, z] = s.l.position;
        s.d = ((x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2) / Math.sqrt(s.l.intensity + 0.04);
      }
      sources.sort((a, b) => a.d - b.d);
      const end = sources[lamps.length]?.d ?? 500;
      lamps.forEach((light, i) => {
        const entry = sources[i];
        if (!entry) return;
        const { l, d } = entry;
        light.position.set(...l.position);
        light.color.set(l.color);
        light.distance = l.radius;
        light.intensity = l.intensity * Math.min(1, Math.max(0, 4 * (1 - d / end)));
      });
    },
    dispose() {
      volume.dispose();
      maps.grit.value.dispose();
      maps.bricks.value.dispose();
    },
  };
}
export function bulb(w: World, position: Emitter["position"], color: number, radius: number) {
  const source = { position, color, radius, intensity: 0 };
  w.lights.push(source);
  return source;
}

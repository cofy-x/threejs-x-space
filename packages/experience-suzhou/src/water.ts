import * as T from "three";
import type { BoatState } from "./boat";
import { bank, center } from "./layout";
import { channel } from "./water/channel";
import { waterVertex, waterFragment, rainCells } from "./water/shader";

function stream(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223;
    return (seed >>> 0) / 4294967296;
  };
}

// A tileable slope field in linear space. Integrating it over each pixel with
// hardware mip filtering keeps short wavelets stable on the distant water.
function slopes() {
  const random = stream(619);
  const n = 256;
  const h = Float32Array.from({ length: n * n }, random);
  const sample = (x: number, y: number) => h[(x & 255) + (y & 255) * n] as number;
  const data = new Uint8Array(n * n * 2);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const offset = 2 * (x + n * y);
      data[offset] = 128 + 126 * (sample(x + 1, y) - sample(x - 1, y));
      data[offset + 1] = 128 + 126 * (sample(x, y + 1) - sample(x, y - 1));
    }
  const map = new T.DataTexture(data, n, n, T.RGFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function spray(scene: T.Scene, seconds: { value: number }) {
  const cells: number[] = [];
  for (let iz = -81; iz <= 81; iz++) {
    const z = (iz + 0.5) / 1.31;
    if (Math.abs(z) < 1.6 || Math.abs(z + 45) < 1.6) continue;
    for (let ix = Math.ceil(bank(-1, z) * 1.31); ix < bank(1, z) * 1.31 - 1; ix++) {
      cells.push(ix, 0, iz);
    }
  }
  const points = new T.BufferGeometry();
  points.setAttribute("position", new T.Float32BufferAttribute(cells, 3));
  const drops = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: { seconds },
      transparent: true,
      depthWrite: false,
      vertexShader:
        rainCells +
        /* glsl */ `
      uniform float seconds;
      varying float opacity;
      void main(){
        vec3 hit=impact(position.xz,seconds);
        float t=hit.z;
        vec2 point=(position.xz+hit.xy)/1.31;
        vec3 p=vec3(point.x,t*(.954-4.9*t),point.y);
        float range=length(cameraPosition-p);
        opacity=(1.-smoothstep(.0,.165,t))*(1.-smoothstep(2.,8.,range));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(4./range,1.,2.1);
      }`,
      fragmentShader: /* glsl */ `
      varying float opacity;
      void main(){
        gl_FragColor=vec4(.87,.96,.97,opacity);
      }`,
    }),
  );
  drops.userData.noReflection = true;
  drops.renderOrder = 1;
  scene.add(drops);
}

function flotsam(scene: T.Scene, seconds: { value: number }) {
  const r = stream(427);
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const shades = [0x93804a, 0x645731, 0x976536, 0x7b8848, 0x4a5529, 0xb6a252];
  for (let i = 0; i < 246; i++) {
    const z = i < 38 ? -16 + (r() - 0.5) * 5 : r() * 114 - 57;
    const side = r() > 0.5 && i >= 38 ? 1 : -1;
    const x = bank(side, z) - side * (0.35 + r() ** 2 * (i < 38 ? 3.17 : 3.6));
    if (Math.abs(x - center(z)) < 1.4) continue;
    const angle = r() * Math.PI * 2,
      length = 0.014 + 0.056 * r(),
      half = (0.14 + 0.33 * r()) * length;
    const c = new T.Color(shades[Math.floor(r() * shades.length)] as number);
    const start = vertices.length / 3;
    for (const [u, v] of [
      [-1, 0],
      [-0.36, -1],
      [0.42, -0.81],
      [1, 0],
      [0.4, 0.78],
      [-0.32, 0.97],
      [0, 0],
    ] as const) {
      vertices.push(
        x + u * length * Math.cos(angle) - v * half * Math.sin(angle),
        0.005 + (u === 0 ? 0 : 0.006),
        z + u * length * Math.sin(angle) + v * half * Math.cos(angle),
      );
      colors.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < 6; j++) indices.push(start + 6, start + j, start + ((j + 1) % 6));
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.43 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.drift = seconds;
    shader.vertexShader =
      "uniform float drift;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      transformed.x+=.047*sin(.61*drift+position.z);
      transformed.z+=.39*sin(.13*drift+.41*position.x);
      transformed.y+=.0031*sin(3.3*transformed.x+2.1*transformed.z-drift*1.54)+.0022*sin(5.3*transformed.z-.7*transformed.x+drift);
    `,
      );
  };
  const leaves = new T.Mesh(g, m);
  leaves.userData.noReflection = true;
  scene.add(leaves);
}

export function buildWater(scene: T.Scene, texture: T.Texture, projection: T.Matrix4) {
  const bed = channel();
  const seconds = { value: 0 };
  const vessel = new T.Vector4(),
    blade = new T.Vector4();
  const current = slopes();
  const material = new T.ShaderMaterial({
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    transparent: true,
    uniforms: {
      current: { value: current },
      seconds,
      vessel: { value: vessel },
      blade: { value: blade },
      eddies: { value: bed.eddies },
      reflected: { value: texture },
      mirror: { value: projection },
    },
  });
  const surface = new T.Mesh(bed.geometry, material);
  surface.name = "Canal";
  surface.renderOrder = -8;
  surface.userData.noReflection = true;
  scene.add(surface);
  // Mask the HDR sky visible beyond the last submerged tread or the oar.
  const bottom = new T.Mesh(
    new T.PlaneGeometry(48, 200),
    new T.MeshBasicMaterial({ color: 0x152623, fog: false }),
  );
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -0.57;
  bottom.userData.noReflection = true;
  scene.add(bottom);
  material.addEventListener("dispose", () => current.dispose());
  spray(scene, seconds);
  flotsam(scene, seconds);
  return (time: number, boat: BoatState) => {
    seconds.value = time;
    vessel.set(boat.x, boat.z, Math.sin(boat.yaw), Math.cos(boat.yaw));
    blade.set(boat.blade.x, boat.blade.z, boat.stroke, 0);
    bed.advance(time, boat);
  };
}

import * as T from "three";
import type { Paint, Point, World } from "../world";

type Finish = Awaited<ReturnType<typeof palettes>>;
export type Advance = (time: number, event: number) => void;

// Based on Suzhou's world-scaled material projection. Red and blue carry
// tangent-space slopes, with perceptual roughness in the remaining channel.
export async function palettes() {
  const loader = new T.TextureLoader();
  function image(name: string) {
    return loader.loadAsync(new URL(`../assets/homes/${name}.webp`, import.meta.url).href);
  }
  const runoff = await image("runoff");
  runoff.wrapS = runoff.wrapT = T.RepeatWrapping;
  runoff.anisotropy = 2;
  async function surface(name: string, metres: number) {
    const [map, relief] = await Promise.all([image(name), image(name + "-detail")]);
    for (const t of [map, relief]) {
      t.anisotropy = 4;
      t.wrapS = t.wrapT = T.RepeatWrapping;
    }
    map.colorSpace = T.SRGBColorSpace;
    return (color = 0xffffff, grey = false, roughness = 1) => {
      const m = new T.MeshStandardMaterial({
        color,
        map,
        roughness,
        aoMap: runoff,
        normalMap: relief,
        roughnessMap: relief,
      });
      m.name = grey ? "blue brick" : name;
      m.customProgramCacheKey = () => (grey ? "ash-brick" : "masonry");
      m.onBeforeCompile = (shader) => {
        shader.uniforms.span = { value: metres };
        shader.vertexShader =
          "uniform float span; varying vec3 blockCoord;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `
          vec4 masonryPoint = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
          masonryPoint = instanceMatrix * masonryPoint;
          #endif
          blockCoord = (modelMatrix * masonryPoint).xyz;
          vec3 wallAxis = abs(normalize(transformedNormal * mat3(viewMatrix)));
          vec2 planeUV = wallAxis.y > .68 ? vec2(blockCoord.x,-blockCoord.z) : vec2(wallAxis.x > .68 ? blockCoord.z : blockCoord.x, blockCoord.y);
          vMapUv = vNormalMapUv = vRoughnessMapUv = planeUV / span;
          #include <project_vertex>
        `,
          );
        shader.fragmentShader =
          "varying vec3 blockCoord;\n" +
          shader.fragmentShader
            .replace(
              "#include <map_fragment>",
              `
            vec4 sampleTile = texture2D(map,vMapUv);
            ${grey ? "sampleTile.rgb = vec3(dot(sampleTile.rgb,vec3(.29,.6,.11)));" : ""}
            vec2 coords = vec2(blockCoord.x+blockCoord.z, blockCoord.y);
            vec3 worn = texture2D(aoMap,coords*vec2(.184,.219)).rgb;
            float splash = 1.-smoothstep(.1,1.35,coords.y-.64*worn.g);
            float damp = 1.-smoothstep(.0,.45,coords.y-.14*worn.b);
            float lintel = mod(3.26-coords.y,3.27);
            float sill = mod(.813-coords.y,3.27);
            float drip = .33+1.08*(1.-smoothstep(.04,.76,lintel))+.8*(1.-smoothstep(.04,.52,sill));
            float water = min(1.,drip*smoothstep(.52,.98,worn.r)+splash*worn.g*.48);
            vec3 dust = mix(vec3(1.17), vec3(.77,.74,.71), worn.g);
            dust *= mix(vec3(1.),vec3(.49,.46,.41),water);
            dust *= mix(vec3(1.),vec3(.43,.49,.36),damp);
            float patches = smoothstep(1.405,1.64,worn.g+worn.b*.95);
            sampleTile.rgb = mix(sampleTile.rgb,vec3(.23,.192,.15),patches*.36);
            sampleTile.rgb *= dust;
            diffuseColor *= sampleTile;
          `,
            )
            .replace("#include <aomap_fragment>", "")
            .replace(
              "#include <normal_fragment_maps>",
              `
            vec2 slope = texture2D(normalMap,vNormalMapUv).rb*2.-1.;
            normal = normalize(tbn * vec3(slope,1.));
          `,
            );
      };
      return m;
    };
  }
  async function sign(name: string) {
    const map = await image(name);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshStandardMaterial({ map, roughness: 0.79 });
  }
  const [brick, plaster, stone, wood, notice, lane, calendar, advice] = await Promise.all([
    surface("brick", 3.072),
    surface("plaster", 3.072),
    surface("stone", 1.67),
    surface("wood", 1.024),
    sign("notice"),
    sign("lane"),
    sign("calendar"),
    sign("advice"),
  ]);
  const numbers = new Map<number, T.Material>();
  function address(n: number) {
    if (!numbers.has(n)) {
      const c = document.createElement("canvas");
      c.width = 144;
      c.height = 92;
      const p = c.getContext("2d");
      if (!p) throw new Error("Canvas 2D unavailable.");
      p.fillStyle = "#175071";
      p.fillRect(0, 0, 144, 92);
      p.strokeStyle = p.fillStyle = "#f0e9d4";
      p.lineWidth = 3;
      p.strokeRect(5, 5, 134, 82);
      p.font = "bold 74px sans-serif";
      p.textAlign = "center";
      p.fillText(String(n), 72, 72);
      for (const x of [12, 132]) {
        p.fillStyle = "#726a5b";
        p.beginPath();
        p.arc(x, 46, 3, 0, 2 * Math.PI);
        p.fill();
      }
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      numbers.set(n, new T.MeshStandardMaterial({ map, roughness: 0.42 }));
    }
    return numbers.get(n) ?? 0x184865;
  }
  function glass(lit: boolean) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const p = c.getContext("2d");
    if (!p) throw new Error("Canvas 2D unavailable.");
    const g = p.createRadialGradient(116, 77, 3, 128, 124, 165);
    g.addColorStop(0, lit ? "#f4ce92" : "#545753");
    g.addColorStop(0.6, lit ? "#875437" : "#323531");
    g.addColorStop(1, lit ? "#281912" : "#101517");
    p.fillStyle = g;
    p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 50; i++) {
      p.fillStyle = `rgba(25,20,16,${0.1 + 0.09 * Math.cos(i * 1.57)})`;
      p.fillRect(i * 5, 0, 5, 256);
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map,
      metalness: 0.35,
      roughness: 0.2,
      emissive: lit ? 0xfacc8c : 0,
      emissiveMap: lit ? map : null,
      emissiveIntensity: 1.4,
    });
  }
  return {
    red: brick(),
    grey: brick(0xc6cfd2, true),
    plaster: plaster(),
    stone: stone(),
    dark: wood(0x424855, false, 0.73),
    timber: wood(0xb99a82),
    jade: wood(0x52988a),
    iron: new T.MeshStandardMaterial({ color: 0x7a786e, metalness: 0.68, roughness: 0.4 }),
    brass: new T.MeshStandardMaterial({ color: 0xc29859, metalness: 0.71, roughness: 0.39 }),
    bulb: new T.MeshBasicMaterial({ color: new T.Color(5.7, 3.1, 1.2) }),
    notice,
    lane,
    calendar,
    advice,
    address,
    glass: glass(false),
    warm: glass(true),
  };
}

// +X follows the house front, +Z points from the interior towards the street.
export class Frame {
  constructor(
    readonly w: World,
    readonly m: Finish,
    readonly tick: Advance[],
    readonly x: number,
    readonly z: number,
    readonly yaw = 0,
  ) {}
  at(u: number, y: number, d: number): Point {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    return [this.x + u * c + d * s, y, this.z - u * s + d * c];
  }
  face(u: number, d = 0, yaw = 0) {
    const [x, , z] = this.at(u, 0, d);
    return new Frame(this.w, this.m, this.tick, x, z, this.yaw + yaw);
  }
  box(
    x: number,
    y: number,
    z: number,
    b: number,
    h: number,
    d: number,
    m: Paint,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.w.box(this.at(x, y, z), [b, h, d], m, this.yaw + yaw, pitch, roll);
  }
  rod(a: Point, b: Point, r: number, m: Paint, end = r) {
    this.w.rod(this.at(...a), this.at(...b), r, m, end);
  }
  post(x: number, y: number, z: number, r: number, h: number, m: Paint, end = r) {
    this.rod([x, y, z], [x, y + h, z], r, m, end);
  }
  ball(x: number, y: number, z: number, a: number, b: number, c: number, m: Paint) {
    const side = Math.abs(Math.sin(this.yaw)) > 0.68;
    this.w.ball(this.at(x, y, z), side ? [c, b, a] : [a, b, c], m);
  }
  ring(x: number, y: number, z: number, r: number, t: number, m: Paint, n = 12) {
    const p = (i: number): Point => [
      x + r * Math.cos((i * Math.PI * 2) / n),
      y + r * Math.sin((i * Math.PI * 2) / n),
      z,
    ];
    for (let j = 0; j < n; j++) this.rod(p(j), p(j + 1), t, m);
  }
  wire(a: Point, b: Point, sag: number, r = 0.009, paint: Paint = 0x282521, n = 10) {
    const p = (i: number): Point => [
      a[0] + (b[0] - a[0]) * i,
      a[1] + (b[1] - a[1]) * i - sag * 4 * i * (1 - i),
      a[2] + (b[2] - a[2]) * i,
    ];
    for (let j = 0; j < n; j++) this.rod(p(j / n), p((j + 1) / n), r, paint);
  }
  group(x: number, y: number, z: number) {
    const group = new T.Group();
    group.position.set(...this.at(x, y, z));
    group.rotation.y = this.yaw;
    this.w.scene.add(group);
    return group;
  }
}

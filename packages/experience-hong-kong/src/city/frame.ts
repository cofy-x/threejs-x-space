import * as T from "three";
import { level, step, type Source } from "../layout";

export type Point = [number, number, number];
export type Tick = (time: number, s: number) => void;
interface Batch {
  shape: T.BufferGeometry;
  paint: T.Material;
  matrices: T.Matrix4[];
  inks: T.Color[];
  zone: number;
  reach: number;
}
export const steel = 0x535651,
  iron = 0x2a2723,
  brass = 0x928267;
export const half = Math.PI / 2;

// Channels share a periodic lattice. R carries plaster aggregate, G is the
// vertical stain field, B is a breakup mask and A holds smaller pitting.
function patina() {
  const n = 512;
  const data = new Uint8Array(n * n * 4);
  let seed = 84931;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const aggregate = new Float32Array(n * n);
  const streaks = new Float32Array(n * n);
  function layer(field: Float32Array, sx: number, sy: number, weight: number) {
    const grid = Float32Array.from({ length: sx * sy }, noise);
    for (let y = 0; y < n; y++) {
      const v = (y * sy) / n;
      const a = Math.floor(v) * sx;
      const b = (a + sx) % grid.length;
      const t = v - Math.floor(v);
      for (let x = 0; x < n; x++) {
        const u = (x * sx) / n;
        const l = Math.floor(u);
        const r = (l + 1) % sx;
        const f = u - l;
        const low = (grid[a + l] ?? 0) * (1 - f) + (grid[a + r] ?? 0) * f;
        const high = (grid[b + l] ?? 0) * (1 - f) + (grid[b + r] ?? 0) * f;
        const i = y * n + x;
        field[i] = (field[i] ?? 0) + weight * (low + (high - low) * t);
      }
    }
  }
  for (const [k, strength] of [0.29, 0.226, 0.17, 0.141, 0.107, 0.066].entries()) {
    layer(aggregate, 8 << k, 8 << k, strength);
    layer(streaks, 16 << k, 2 << k, strength);
  }
  for (let j = 0; j < n * n; j++) {
    const grain = noise();
    const clump = aggregate[j] ?? 0;
    data[j * 4] = Math.round(255 * (clump * 0.864 + 0.136 * grain));
    data[j * 4 + 1] = Math.round(255 * (streaks[j] ?? 0));
    data[j * 4 + 2] = Math.round(255 * Math.min(1, Math.max(0, (clump + 0.073 * grain - 0.61) * 7)));
    data[j * 4 + 3] = Math.floor(grain * 255);
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function masonry(finish: "stone" | "tile" | "shutter" | "awning" | "paint", map: T.Texture) {
  const hard = finish === "shutter" || finish === "awning";
  const paint = finish === "paint";
  const surface = new T.MeshStandardMaterial({
    map,
    roughness: finish === "tile" ? 0.31 : hard ? 0.43 : paint ? 0.51 : 0.68,
    metalness: hard ? 0.38 : paint ? 0.094 : 0.027,
  });
  surface.customProgramCacheKey = () => "street-" + finish;
  surface.onBeforeCompile = (shader) => {
    const fields = "varying vec3 vStone; varying vec2 vPanel; \n";
    shader.vertexShader =
      fields +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        mat4 stoneTransform = modelMatrix*instanceMatrix;
      #else
        mat4 stoneTransform = modelMatrix;
      #endif
      vec3 p=(stoneTransform*vec4(position,1.)).xyz;
      vStone=p;
      vec3 planeNormal=abs(normalize(mat3(stoneTransform)*normal));
      vPanel=planeNormal.y>.72?p.zx:vec2(planeNormal.x>.72?p.z:p.x,p.y);
    `,
      );
    shader.fragmentShader =
      fields +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec2 wall=vPanel;
      vec4 stains=texture2D(map,wall*vec2(.25,.19));
      vec4 chips=texture2D(map,wall*vec2(.73,.819)+.143);
      vec4 pores=texture2D(map,wall*vec2(2.41,2.17));
      float damp=1.-smoothstep(.15,1.15,vStone.y-.065*max(-350.,vStone.z)+.47*(stains.r-.5));
      float wetLine=smoothstep(.526,.687,stains.g*.67+chips.g*.33);
      float grit=stains.r*.47+chips.r*.31+pores.a*.22;
      float loose=smoothstep(.58,.69,grit*.8+.2*chips.g);
      float pit=pores.b+chips.b*.26;
      float grain=pores.a-.5;
      float heightMM=.22*grain+.68*chips.r+.42*stains.r-.27*pit;
      diffuseColor.rgb*=max(.24,.19+1.46*grit-.26*damp);
      ${
        finish === "paint"
          ? `
        diffuseColor.rgb*=1.-.32*wetLine;
        diffuseColor.rgb+=vec3(.067,.052,.033)*chips.b*pores.r;
      `
          : `
        float dampTrack=max(wetLine,.33*damp);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.25,.24,.17),dampTrack);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.42,.26),stains.b);
        diffuseColor.rgb+=loose*vec3(.124,.12,.108);
        diffuseColor.rgb*=1.-.28*pit;
        heightMM+=loose-1.17*stains.b;
      `
      }
      ${
        finish === "tile"
          ? `
        vec2 masonryGrid=wall*vec2(10.,15.);
        vec2 seam=abs(fract(masonryGrid)-.5);
        float ratio=max(fwidth(masonryGrid.x),fwidth(masonryGrid.y));
        float visible=1.-smoothstep(.19,.76,ratio);
        float ridge=max(seam.x,seam.y);
        float joint=smoothstep(.405-.42*ratio,.487+.47*ratio,ridge);
        float tileValue=texture2D(map,(floor(masonryGrid)+.5)/512.).a;
        float damage=smoothstep(.68,.93,tileValue*.52+stains.b*.47)*visible;
        diffuseColor.rgb*=mix(.914,(.67+.52*tileValue)*(1.-.76*joint)*(1.-damage*.74),visible);
        heightMM-=visible*(joint*1.92+damage*1.47);
      `
          : ""
      }
      ${
        hard
          ? `
        float phase=${finish === "shutter" ? "wall.y*12.6" : "vStone.z*6.32"};
        float visible=1.-smoothstep(.21,.821,fwidth(phase));
        float rib=smoothstep(.265,.41,abs(fract(phase)-.5));
        float lip=smoothstep(.355,.47,abs(fract(phase+.125)-.5));
        diffuseColor.rgb*=mix(.81,1.-.68*rib+.31*lip,visible);
        float rust=smoothstep(.49,.775,stains.r*.37+chips.g*.24+stains.b*.39+rib*.11);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.182,.068,.023)*(.52+grit),rust);
        heightMM+=visible*(2.2*lip-4.6*rib)-1.08*rust;
      `
          : ""
      }
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.144*wetLine+.145*pit+.084*grain,.17,.94);
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      // Project millimetres of relief onto the tangent plane without a second atlas.
      vec3 axisU=dFdx(-vViewPosition),axisV=dFdy(-vViewPosition);
      vec3 tangentU=cross(axisV,normal);
      vec3 tangentV=cross(normal,axisU);
      float area=dot(axisU,tangentU);
      vec3 relief=(dFdx(heightMM)*tangentU+dFdy(heightMM)*tangentV);
      normal=normalize(normal-.001*relief*sign(area)/max(.0000001,abs(area)));
    `,
        );
  };
  return surface;
}

// Modulate lit rooms in local space so reveals and curtains stay at the frame
// when the player walks past. The emissive tube itself rolls off toward its rim.
function luminaires() {
  const bulb = new T.MeshBasicMaterial();
  bulb.customProgramCacheKey = () => "street-bulb";
  bulb.onBeforeCompile = (shader) => {
    const fields =
      "varying vec2 localPane; varying vec3 paneSize; varying float hueShift; varying float brightness;\n";
    shader.vertexShader =
      fields +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      localPane = position.xy;
      paneSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      hueShift=fract(dot(instanceMatrix[3].xyz,vec3(.313,1.13,.517)));
      vec3 point=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
      vec3 side=normalize(mat3(modelViewMatrix*instanceMatrix)*normal);
      brightness=max(.0,dot(normalize(-point),side));
    `,
      );
    shader.fragmentShader =
      fields +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      if(paneSize.x>.61 && paneSize.y>.9 && paneSize.z<.12) {
        vec2 uv=localPane+.5;
        vec2 taper=smoothstep(vec2(.0),vec2(.19),uv*(1.-uv));
        float stripe=sin(uv.x*(86.+42.*hueShift));
        float veil=smoothstep(.32,.37,abs(localPane.x+.27*(hueShift-.5)));
        float curtain=.76+.22*stripe;
        if(paneSize.x>3.) {
          float panel=fract(uv.x*13.);
          float strip=smoothstep(.475,.499,abs(panel-.5));
          diffuseColor.rgb*=(.48+.82*taper.y)*(.81+.19*sin(uv.x*13.))*(1.-.42*strip);
        } else {
          float shade=step(.35,hueShift)*step(.6+.31*hueShift,uv.y);
          diffuseColor.rgb*=(.45+.87*taper.x*taper.y)*mix(1.,curtain,veil);
          diffuseColor.rgb*=1.-shade*(.58+.32*sin(uv.y*122.));
        }
      } else if (paneSize.x<.061) diffuseColor.rgb*=.54+.86*brightness;
    `,
      );
  };
  return bulb;
}

function signPaint(map: T.Texture) {
  const ink = new T.MeshBasicMaterial({ map });
  ink.customProgramCacheKey = () => "street-ink";
  ink.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      vec2 panelUV=vMapUv;
      vec4 faceInk=texture2D(map,panelUV);
      float heat=max(faceInk.r,max(faceInk.g,faceInk.b));
      if (vColor.r>1.52) {
        vec2 offset=vec2(1.32/2048.,.0);
        vec3 sideA=texture2D(map,panelUV-offset).rgb+texture2D(map,panelUV+offset).rgb;
        vec3 sideB=texture2D(map,panelUV-offset.yx).rgb+texture2D(map,panelUV+offset.yx).rgb;
        vec3 spill=(sideA+sideB)*.25;
        float delta=dot(abs(sideA-sideB),vec3(.21,.72,.07));
        vec3 core=faceInk.rgb*pow(heat,.59)*.224;
        faceInk.rgb+=core+.103*spill+.156*delta*faceInk.rgb;
      }
      vec2 p=floor(panelUV*2048.);
      float fade=fract(sin(dot(p,vec2(32.22,51.44)))*523.27);
      float marks=.93+.044*sin(461.*panelUV.x)*sin(711.*panelUV.y)+.087*(fade-.5);
      diffuseColor.rgb*=faceInk.rgb*marks;
    `,
    );
  };
  return ink;
}

export class Street {
  readonly lit = luminaires();
  readonly patina = patina();
  readonly paint = masonry("paint", this.patina);
  readonly tile = masonry("tile", this.patina);
  readonly stone = masonry("stone", this.patina);
  readonly glass = new T.MeshStandardMaterial({
    roughness: 0.11,
    metalness: 0.42,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  readonly cube = new T.BoxGeometry();
  readonly sphere = new T.SphereGeometry(0.5, 10, 7);
  readonly tube = new T.CylinderGeometry(1, 1, 1, 7, 1, true);
  readonly roller = masonry("shutter", this.patina);
  readonly metalRoof = masonry("awning", this.patina);
  readonly updates: Tick[] = [];
  readonly scene: T.Scene;
  readonly source: Source;
  reach = 170;
  private readonly chunks = new Map<string, Batch>();
  private readonly transform = new T.Object3D();
  private readonly axis = new T.Vector3(0, 1, 0);
  private readonly diff = new T.Vector3();
  private state = 82837;
  private readonly cards = new Map<number, T.PlaneGeometry>();
  private readonly letters: T.MeshBasicMaterial;
  readonly ink: T.Texture;

  constructor(scene: T.Scene, source: Source) {
    this.scene = scene;
    this.source = source;
    const map = new T.TextureLoader().load(new URL("./ink.webp", import.meta.url).href);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    this.ink = map;
    this.letters = signPaint(map);
  }

  random() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 4294967296;
  }

  private stage(shape: T.BufferGeometry, paint: T.Material, color: number, power: number) {
    const zone = Math.floor(
      -this.transform.position.z / (this.reach < 50 && paint !== this.letters ? 18 : 40),
    );
    const reach = this.reach < 50 ? 36 : this.reach < 100 ? 68 : 150;
    const key = [zone, reach, shape.id, paint.uuid].join(":");
    let bucket = this.chunks.get(key);
    if (!bucket) {
      bucket = { shape, paint, matrices: [], inks: [], zone, reach };
      this.chunks.set(key, bucket);
    }
    this.transform.updateMatrix();
    bucket.matrices.push(this.transform.matrix.clone());
    bucket.inks.push(new T.Color(color).multiplyScalar(power));
  }

  form(
    shape: T.BufferGeometry,
    pt: Point,
    size: Point,
    ink: number,
    paint: T.Material = this.paint,
    yaw = 0,
    pitch = 0,
    roll = 0,
    power = 1,
  ) {
    this.transform.position.set(...pt);
    this.transform.scale.set(...size);
    this.transform.rotation.set(pitch, yaw, roll, "YXZ");
    this.stage(shape, paint, ink, power);
  }

  rod(a: Point, b: Point, r: number, ink: number, power = 0) {
    this.diff.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = this.diff.length();
    this.transform.position.set(...a).addScaledVector(this.diff, 0.5);
    this.transform.quaternion.setFromUnitVectors(this.axis, this.diff.normalize());
    this.transform.scale.set(r, length, r);
    this.stage(this.tube, power ? this.lit : this.paint, ink, power || 1);
  }

  cable(a: Point, b: Point, dip: number, r = 0.017) {
    let p = a;
    for (let j = 1; j <= 8; j++) {
      const u = j / 8;
      const q: Point = [
        a[0] * (1 - u) + b[0] * u,
        a[1] * (1 - u) + b[1] * u - 4 * dip * u * (1 - u),
        a[2] * (1 - u) + b[2] * u,
      ];
      this.rod(p, q, r, 0x171913);
      p = q;
    }
  }

  // Merge the differently cropped signs into one triangle batch per district.
  card(pt: Point, yaw: number, w: number, h: number, id: number, power: number) {
    let p = this.cards.get(id);
    if (!p) {
      p = new T.PlaneGeometry();
      const [x, y, width, height] =
        id < 16
          ? [128 * id, 0, 128, 640]
          : id < 32
            ? [(id % 2) * 1024, 768 + Math.floor((id - 16) / 2) * 128, 1024, 128]
            : id < 40
              ? [(id - 32) * 256, 1792, 256, 256]
              : [(id - 40) * 128, 640, 128, 128];
      const attr = p.getAttribute("uv");
      for (let j = 0; j < 4; j++)
        attr.setXY(
          j,
          (x + 3 + attr.getX(j) * (width - 6)) / 2048,
          1 - (y + 3 + (1 - attr.getY(j)) * (height - 6)) / 2048,
        );
      this.cards.set(id, p);
    }
    this.form(p, pt, [w, h, 1], 0xffffff, this.letters, yaw, 0, 0, power);
  }

  finish() {
    const panels = new Map<number, { pos: number[]; uv: number[]; gain: number[] }>();
    for (const { shape, paint, matrices, inks, zone, reach } of this.chunks.values()) {
      if (paint === this.letters) {
        let geometry = panels.get(zone);
        if (!geometry) {
          geometry = { pos: [], uv: [], gain: [] };
          panels.set(zone, geometry);
        }
        const vertex = new T.Vector3();
        const uv = shape.getAttribute("uv");
        for (const [j, m] of matrices.entries())
          for (const k of [0, 2, 1, 2, 3, 1]) {
            vertex.fromBufferAttribute(shape.getAttribute("position"), k).applyMatrix4(m);
            geometry.pos.push(...vertex.toArray());
            geometry.uv.push(uv.getX(k), uv.getY(k));
            geometry.gain.push(...(inks[j]?.toArray() ?? [1, 1, 1]));
          }
        continue;
      }
      const mesh = new T.InstancedMesh(shape, paint, matrices.length);
      mesh.userData.streetBatch = true;
      matrices.forEach((m, j) => mesh.setMatrixAt(j, m));
      inks.forEach((c, j) => mesh.setColorAt(j, c));
      this.scene.add(mesh);
      const span = reach < 50 ? 18 : 40;
      // Shelving, meter covers and textile edges sit below the reflection filter's footprint.
      if (reach < 50) mesh.userData.noReflection = true;
      this.updates.push((_, s) => {
        mesh.visible = Math.abs(s - (zone + 0.5) * span) < reach + span / 2;
      });
    }
    this.chunks.clear();
    this.letters.vertexColors = true;
    for (const [zone, { pos, uv, gain }] of panels) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geometry.setAttribute("color", new T.Float32BufferAttribute(gain, 3));
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, this.letters);
      this.scene.add(mesh);
      this.updates.push((_, s) => {
        mesh.visible = Math.abs(s - zone * 40 - 20) < 190;
      });
    }
    return (t: number, s: number) => {
      for (const tick of this.updates) tick(t, s);
    };
  }
}

// Shop coordinates face outwards. U is horizontal on the frontage, D projects into the street.
export class Face {
  readonly w: Street;
  readonly s: number;
  readonly yaw: number;
  readonly x: number;
  readonly base: number;
  readonly side: number;
  constructor(w: Street, x: number, s: number, yaw: number, base = level(s) + step) {
    this.w = w;
    this.x = x;
    this.s = s;
    this.yaw = yaw;
    this.base = base;
    this.side = Math.sin(yaw);
  }
  pos(u: number, y: number, d: number): Point {
    return [
      this.x + u * Math.cos(this.yaw) + d * this.side,
      this.base + y,
      -this.s - u * this.side + d * Math.cos(this.yaw),
    ];
  }
  box(
    u: number,
    y: number,
    d: number,
    a: number,
    b: number,
    c: number,
    color: number,
    material: T.Material = this.w.paint,
    yaw = 0,
    pitch = 0,
    roll = 0,
    power = 1,
  ) {
    this.w.form(
      this.w.cube,
      this.pos(u, y, d),
      [a, b, c],
      color,
      material,
      this.yaw + yaw,
      pitch,
      roll,
      power,
    );
  }
  oval(u: number, y: number, d: number, a: number, b: number, c: number, color: number, roll = 0) {
    this.w.form(this.w.sphere, this.pos(u, y, d), [a, b, c], color, this.w.paint, this.yaw, 0, roll);
  }
  rod(a: Point, b: Point, r: number, ink: number, power = 0) {
    this.w.rod(this.pos(...a), this.pos(...b), r, ink, power);
  }
  light(u: number, y: number, d: number, ink: number, power: number) {
    this.w.source(...this.pos(u, y, d), ink, power);
  }
  label(u: number, y: number, d: number, width: number, h: number, id: number, power: number, yaw = 0) {
    this.w.card(this.pos(u, y, d), this.yaw + yaw, width, h, id, power);
  }
}

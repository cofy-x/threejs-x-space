import * as T from "three";
import { murals } from "./painting.ts";
import { surfaces } from "./finishes.ts";
import { random, windGLSL } from "../world.ts";

// Four hand-built surfaces share one draw per group of houses.
export function finishes(clock: T.IUniform<number>) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  if (!g) throw Error("Canvas 2D unavailable");
  const rand = random(4721);
  surfaces(g);
  // The lowest strip holds two-sided cutouts. Thin raised veins catch light
  // in close-ups but disappear in the coarser mip levels.
  g.clearRect(0, 896, 512, 128);
  for (let variant = 0; variant < 4; variant++) {
    g.save();
    g.translate(64 + variant * 128, 960);
    const n = variant === 0 ? 1 : variant === 1 ? 3 : variant === 2 ? 7 : 9;
    for (let j = 0; j < n; j++) {
      g.rotate((Math.PI * 2) / n + rand() * 0.14);
      const w = variant === 0 ? 47 : variant === 1 ? 28 : 19;
      const h = variant === 0 ? 113 : 39 + rand() * 20;
      const bottom = variant === 0 ? 56 : 4;
      const vein = g.createLinearGradient(0, bottom, 0, bottom - h);
      vein.addColorStop(0, "#959595");
      vein.addColorStop(1, rand() > 0.4 ? "#ffffff" : "#dedede");
      g.fillStyle = vein;
      g.beginPath();
      g.moveTo(0, bottom);
      g.bezierCurveTo(-w * 0.8, bottom - h * 0.24, -w, bottom - h * 0.62, 0, bottom - h);
      g.bezierCurveTo(w * 0.73, bottom - h * 0.63, w * 1.04, bottom - h * 0.15, 0, bottom);
      g.fill();
      g.strokeStyle = "#ffffff77";
      g.lineWidth = 1.9;
      g.beginPath();
      g.moveTo(0, bottom);
      g.lineTo(-1, bottom - h * 0.91);
      g.stroke();
      for (let k = 1; k < 6; k++) {
        g.lineWidth = 0.68;
        const a = bottom - h * k * 0.121;
        g.beginPath();
        g.moveTo(-w * 0.39, a - 9);
        g.lineTo(0, a);
        g.lineTo(w * 0.48, a - 10);
        g.stroke();
      }
    }
    g.restore();
  }
  murals(g);
  const tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.009,
    vertexColors: true,
    alphaTest: 0.38,
    roughness: 0.84,
    side: T.DoubleSide,
  });
  const depth = new T.MeshDepthMaterial({
    map: tex,
    alphaTest: 0.38,
    side: T.DoubleSide,
    depthPacking: T.RGBADepthPacking,
  });
  for (const mat of [material, depth]) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.sprayTime = clock;
      // Diffuse return from the open stone court brightens the lower
      // door panels and white render where the projecting roofs block sun.
      if (mat === material)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 localP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float returnLight=(1.-smoothstep(8.,11.,abs(localP.z)))*
          smoothstep(13.052,13.56,localP.y)*(1.-smoothstep(15.4,17.8,localP.y));
        outgoingLight+=diffuseColor.rgb*vec3(.267,.211,.151)*returnLight;
        #include <opaque_fragment>
      `,
        );
      shader.vertexShader =
        windGLSL +
        "uniform float sprayTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        if(uv.y<.125 && uv.x<.5){
          float gust=breeze(position,sprayTime);
          float edge=sin(position.x*9.+position.z*4.+sprayTime*6.);
          transformed+=vec3(.23,edge*.15,1.)*gust*(.068+.037*edge);
        }
      `,
        );
    };
  }
  return { material, depth };
}

export type Point = [number, number, number];
const cube = new T.BoxGeometry();
const pole = new T.CylinderGeometry(1, 1, 1, 8);
const thin = new T.CylinderGeometry(1, 1, 1, 5, 1, true);
const bulb = new T.SphereGeometry(1, 8, 6);
const hoop = new T.TorusGeometry(1, 0.106, 4, 12);
const leaf = new T.PlaneGeometry(1, 1);
const up = new T.Vector3(0, 1, 0);
const direction = new T.Vector3();
const v = new T.Vector3();
const colour = new T.Color();
const frame = new T.Matrix4();
const local = new T.Object3D();
const inv = new T.Matrix3();

export class Mason {
  private readonly vertices: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly uv: number[] = [];
  private readonly triangles: number[] = [];
  private readonly base = new T.Matrix4();
  private angle = 0;
  readonly random = random(419);
  private readonly grain = random(578);
  place(x: number, y: number, z: number, yaw = 0) {
    this.base.makeRotationY(yaw).setPosition(x, y, z);
    this.angle = yaw;
  }
  at(x: number, y: number, z: number): Point {
    return v.set(x, y, z).applyMatrix4(this.base).toArray();
  }
  get yaw() {
    return this.angle;
  }
  private append(geom: T.BufferGeometry, c: number, tile: number, rim = 1) {
    const p = geom.getAttribute("position"),
      n = geom.getAttribute("normal"),
      uv = geom.getAttribute("uv");
    const first = this.vertices.length / 3;
    const index = geom.index;
    if (!index) return;
    local.updateMatrix();
    frame.multiplyMatrices(this.base, local.matrix);
    inv.getNormalMatrix(frame);
    colour.setHex(c).multiplyScalar(0.93 + this.random() * 0.13);
    const isWood = tile === 1,
      isStone = tile === 2;
    const horizontal = isWood && local.scale.x > local.scale.y * 2;
    const startU = this.grain(),
      startV = this.grain();
    const spanU = isStone ? 0.62 : isWood ? 0.32 : 1;
    const spanV = isStone ? 0.55 : isWood ? 0.89 : 1;
    const mirror = tile === 0 && startU < 0.5;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const nearFloor = local.position.y < 0.38 && local.position.y > 0.055 && local.scale.y > 0.08;
      const shade = (0.91 + 0.09 * Math.max(-1, Math.min(v.y * 2, 1))) * (nearFloor && v.y < 0 ? 0.68 : 1);
      if (rim !== 1 && v.y > 0) {
        v.x *= rim;
        v.z *= rim;
      }
      v.applyMatrix4(frame);
      this.vertices.push(v.x, v.y, v.z);
      this.colors.push(colour.r * shade, colour.g * shade, colour.b * shade);
      v.fromBufferAttribute(n, i).applyNormalMatrix(inv);
      this.normals.push(v.x, v.y, v.z);
      const sx = uv.getX(i),
        sy = uv.getY(i);
      if (tile === 3 || tile >= 8) {
        const origin = tile === 3 ? 208 : tile === 8 ? 104 : 0;
        this.uv.push(0.503 + 0.494 * sx, (origin + 2 + (tile === 3 ? 300 : 100) * sy) / 1024);
      } else if (tile >= 4) this.uv.push((tile - 4) * 0.125 + 0.002 + 0.121 * sx, 0.002 + 0.121 * sy);
      else {
        const u = startU * (1 - spanU) + spanU * (horizontal ? sy : mirror ? 1 - sx : sx);
        const t = startV * (1 - spanV) + spanV * (horizontal ? sx : sy);
        this.uv.push((isWood ? 0.5 : 0) + 0.005 + 0.49 * u, isStone ? 0.136 + 0.357 * t : 0.505 + 0.49 * t);
      }
    }
    for (let i = 0; i < index.count; i++) this.triangles.push(first + index.getX(i));
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    tile = 2,
    pitch = 0,
    roll = 0,
    yaw = 0,
  ) {
    local.rotation.set(pitch, yaw, roll, "YXZ");
    local.scale.set(w, h, d);
    local.position.set(x, y, z);
    this.append(cube, c, tile);
  }
  rod(a: Point, b: Point, r: number, c: number, end = r, tile = 2) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    local.position.set((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    local.scale.set(r, direction.length(), r);
    local.quaternion.setFromUnitVectors(up, direction.normalize());
    this.append(r <= 0.043 || r === 0.049 ? thin : pole, c, tile, end / r);
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, c: number, roll = 0, pitch = 0) {
    local.position.set(x, y, z);
    local.scale.set(w, h, d);
    local.rotation.set(pitch, 0, roll);
    this.append(bulb, c, 2);
  }
  ring(x: number, y: number, z: number, r: number, c: number, pitch = 0) {
    local.position.set(x, y, z);
    local.scale.setScalar(r);
    local.rotation.set(pitch, 0, 0);
    this.append(hoop, c, 2);
  }
  plane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: number,
    pitch: number,
    yaw: number,
    roll: number,
    tile = 2,
  ) {
    local.position.set(x, y, z);
    local.scale.set(w, h, 1);
    local.rotation.set(pitch, yaw, roll, "YXZ");
    this.append(leaf, c, tile);
  }
  // A barrel of fired clay is open underneath. Share the six front rim
  // vertices with the cap instead of drawing a second solid cylinder.
  barrel(x: number, h: number, end: number, z: number, to: number, c: number, detail: boolean) {
    const n = detail ? 5 : 3;
    const first = this.vertices.length / 3;
    colour.setHex(c);
    for (let j = 0; j <= n; j++) {
      const a = Math.PI * (j / n - 0.5);
      const u = Math.sin(a),
        v = Math.cos(a);
      const normal = direction
        .set(u, v, ((h - end) / (to - z)) * v)
        .normalize()
        .transformDirection(this.base);
      for (let i = 0; i < 2; i++) {
        const pos = this.at(x + 0.056 * u, (i ? h : end) + 0.061 * v, i ? z : to);
        this.vertices.push(...pos);
        this.normals.push(normal.x, normal.y, normal.z);
        const light = (i ? 0.83 : 0.46) + v * 0.39;
        this.colors.push(colour.r * light, colour.g * light, colour.b * light);
        this.uv.push(0.14 + (0.26 * j) / n, i ? 0.227 : 0.434);
      }
      const k = first + j * 2;
      if (j) {
        if (to > z) this.triangles.push(k - 2, k, k - 1, k - 1, k, k + 1);
        else this.triangles.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
      if (j > 1) this.triangles.push(first, k, k - 2);
    }
  }
  // Irregular beds of split stone. Only the top, front and narrow side
  // returns can be seen over the recessed mortar bed.
  facing(x: number, y: number, z: number, w: number, h: number, c: number) {
    const inset = 0.006 + this.grain() * 0.011;
    const d = 0.046 + this.grain() * 0.017;
    const tilt = (this.grain() - 0.5) * 0.019;
    const chip = (this.grain() - 0.5) * 0.014;
    const p: Point[] = [];
    for (let k = 0; k < 8; k++) {
      const u = k & 1 ? 1 : -1,
        v = k & 2 ? 1 : -1;
      p.push(this.at(x + u * (w * 0.5 - inset * 0.31) + v * chip, y + v * h * 0.5 + u * tilt, z + (k & 4 ? 0 : d)));
    }
    colour.setHex(c);
    const ox = this.grain() * 0.25,
      oy = 0.143 + this.grain() * 0.118;
    const face = (a: number, b: number, c: number, d: number, nx: number, ny: number, nz: number) => {
      const first = this.vertices.length / 3;
      direction.set(nx, ny, nz).transformDirection(this.base);
      for (const k of [a, b, c, d]) {
        this.vertices.push(...(p[k] as Point));
        this.normals.push(direction.x, direction.y, direction.z);
        const shade = (k & 2 ? 0.913 : 0.65) * (k & 4 ? 0.54 : 1) * (y < 0.18 ? 0.65 : 1);
        this.colors.push(colour.r * shade, colour.g * shade, colour.b * shade);
        this.uv.push(
          ox + (k & 1 ? 0.214 : 0.003) + (k & 4 ? 0.012 : 0),
          oy + (k & 2 ? 0.205 : 0.002) + (k & 4 ? 0.018 : 0),
        );
      }
      this.triangles.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    };
    face(0, 1, 2, 3, tilt * 2, -chip, 1);
    face(2, 3, 6, 7, 0, 1, 0);
    face(4, 0, 6, 2, -1, 0, 0);
    face(1, 5, 3, 7, 1, 0, 0);
  }
  finish(material: T.Material, name: string, parent: T.Object3D) {
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(this.vertices, 3));
    geom.setAttribute(
      "normal",
      new T.Int16BufferAttribute(
        Int16Array.from(this.normals, (v) => v * 32767),
        3,
        true,
      ),
    );
    geom.setAttribute(
      "color",
      new T.Uint8BufferAttribute(
        Uint8Array.from(this.colors, (v) => Math.round(Math.min(1, v) * 255)),
        3,
        true,
      ),
    );
    geom.setAttribute(
      "uv",
      new T.Uint16BufferAttribute(
        Uint16Array.from(this.uv, (v) => v * 65535),
        2,
        true,
      ),
    );
    geom.setIndex(this.triangles);
    this.vertices.length = this.normals.length = this.colors.length = this.uv.length = this.triangles.length = 0;
    const mesh = new T.Mesh(geom, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

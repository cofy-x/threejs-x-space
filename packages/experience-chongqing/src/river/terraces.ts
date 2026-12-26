import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Group,
} from "three";
import { Blocks } from "./city";
import { air, instances, seeded, shade, type Clock, type Lights, type RGB, type Structure } from "./geometry";

const slate: RGB = [0.042, 0.049, 0.066];
const clay: RGB = [0.131, 0.056, 0.037];
const plaster: RGB = [0.139, 0.137, 0.174];
const metal: RGB = [0.061, 0.071, 0.093];
const wood: RGB = [0.043, 0.027, 0.024];

class Tiles {
  readonly xyz: number[] = [];
  readonly uv: number[] = [];
  readonly colors: number[] = [];

  plane(a: Vector3, b: Vector3, c: Vector3, d: Vector3, base: RGB) {
    const x = b.clone().sub(a).normalize();
    const length = a.distanceTo(b);
    const inset = c.clone().sub(a).dot(x);
    const height = c.distanceTo(a.clone().addScaledVector(x, inset));
    const push = (p: Vector3, u: number, v: number) => {
      this.xyz.push(...p.toArray());
      this.uv.push(u, v);
      this.colors.push(...base);
    };
    push(a, 0, 0);
    push(b, length, 0);
    push(c, inset, height);
    push(b, length, 0);
    push(d, length - inset, height);
    push(c, inset, height);
  }

  add(group: Group) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    group.add(
      new Mesh(
        geo,
        new ShaderMaterial({
          side: DoubleSide,
          vertexColors: true,
          vertexShader: /* glsl */ `
        varying vec2 st;
        varying vec3 world, base;
        void main() {
          st = uv;
          world = position;
          base = color;
          gl_Position = projectionMatrix*viewMatrix*vec4(position,1.);
        }
      `,
          fragmentShader: /* glsl */ `
        varying vec2 st;
        varying vec3 world, base;
        ${air}
        float grain(vec2 p) {
          vec3 q = fract(p.xyx * vec3(.1031,.1069,.1378));
          q += dot(q,q.yzx+19.19);
          return fract((q.x+q.y)*q.z);
        }
        void main() {
          vec2 tile = st*vec2(5.85,4.77);
          float worn = grain(floor(tile));
          float groove = .5+.5*sin((tile.x+.056*worn)*6.283);
          float ridge = .5+.5*cos(tile.y*6.283);
          float visible = 1.-smoothstep(.39,1.,max(fwidth(tile.x),fwidth(tile.y)));
          float micro = (.63+.49*worn)*(.72+.42*groove)*(.66+.43*ridge);
          vec3 col = base*(.71+.21*grain(floor(st*2.3)));
          col *= mix(1.,micro,visible);
          col += vec3(.042,.056,.077)*visible*pow(groove,9.)*worn*ridge;
          col *= .56+.44*smoothstep(.02,.24,st.y);
          gl_FragColor=vec4(aerial(col,world),1.);
        }
      `,
        }),
      ),
    );
  }
}

// Several overlapping crowns make each tree. The alpha mask is a tiny
// in-memory leaf atlas with mipmaps to avoid shimmering on distant roofs.
class Grove {
  private readonly places: number[] = [];
  private readonly colors: number[] = [];
  private readonly rand = seeded(845);
  tree(x: number, y: number, z: number, size: number, clusters: number) {
    for (let i = 0; i < clusters; i++) {
      const angle = this.rand(0, Math.PI * 2);
      const r = i === 0 ? 0 : this.rand(0.12, 0.49) * size;
      const gain = this.rand(0.52, 1.12);
      this.places.push(
        x + Math.cos(angle) * r,
        y + this.rand(-0.14, 0.18) * size,
        z + Math.sin(angle) * r,
        size * this.rand(0.51, 0.94),
      );
      this.colors.push(0.026 * gain, 0.047 * gain, 0.042 * gain);
    }
  }
  add(group: Group) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    for (let i = 0; i < 99; i++) {
      const a = this.rand(0, Math.PI * 2),
        r = 78 * Math.sqrt(this.rand());
      const center = 96 + Math.cos(a) * r,
        height = 96 + Math.sin(a) * r;
      for (let j = 0; j < 46; j++) {
        const b = this.rand(0, Math.PI * 2),
          spread = this.rand(0, 15);
        ctx.beginPath();
        ctx.ellipse(center + Math.cos(b) * spread, height + Math.sin(b) * spread, 3.2, 1.8, b, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(130,0%,${this.rand(31, 99)}%)`;
        ctx.fill();
      }
    }
    const tex = new CanvasTexture(canvas);
    const mesh = new Mesh(
      instances(new PlaneGeometry(), {
        crown: [this.places, 4],
        tint: [this.colors, 3],
      }),
      new ShaderMaterial({
        uniforms: { leaf: { value: tex } },
        vertexShader: /* glsl */ `
        attribute vec4 crown;
        attribute vec3 tint;
        varying vec3 base, world;
        varying vec2 st;
        void main() {
          world = crown.xyz;
          vec4 eye = viewMatrix * vec4(world,1.);
          eye.xy += position.xy*crown.w;
          st = uv;
          base = tint;
          gl_Position = projectionMatrix*eye;
        }
      `,
        fragmentShader: /* glsl */ `
        uniform sampler2D leaf;
        varying vec2 st;
        varying vec3 base, world;
        ${air}
        void main() {
          vec4 here = texture2D(leaf,st);
          if (here.a<.44) discard;
          vec3 color=base*(.36+1.29*st.y)*here.r;
          color+=vec3(.052,.055,.048)*pow(here.r,6.)*st.y;
          gl_FragColor=vec4(aerial(color,world),1.);
        }
      `,
      }),
    );
    mesh.material.addEventListener("dispose", () => tex.dispose());
    mesh.frustumCulled = false;
    group.add(mesh);
  }
}

export function terraces(group: Group, time: Clock, details: Structure, lights: Lights, mobile: boolean) {
  const tiles = new Tiles(),
    blocks = new Blocks(),
    trees = new Grove();
  const rand = seeded(7225);
  const base = new Vector3();
  const fittings = seeded(4733);
  function streetTree(x: number, y: number, z: number, size: number, count: number) {
    trees.tree(x, y, z, size, count);
    const foot = new Vector3(x - size * 0.09, y - 24, z);
    const fork = new Vector3(x, y - size * 0.65, z);
    details.bar(foot, fork, size * 0.084, wood, size * 0.082, size * 0.04, size * 0.04);
    for (const side of [-1, 1]) {
      const tip = new Vector3(x + side * size * 0.23, y, z + size * 0.064 * side);
      details.bar(fork, tip, size * 0.047, wood, size * 0.041, size * 0.017, size * 0.017);
    }
  }

  function house(x: number, z: number, roof: number, width: number, depth: number, yaw: number, pitched: boolean) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const p = (u: number, v: number, h = 0) => new Vector3(x + c * u - s * v, roof + h, z + s * u + c * v);
    const w = width * 0.5,
      d = depth * 0.5;
    const close = Math.hypot(x, z) < (mobile ? 55 : 81);
    blocks.block(x, z, roof - 31, roof, width, depth, yaw, 0.1, rand(0.19, 0.5), 0);
    if (pitched) {
      const rise = depth * rand(0.116, 0.214);
      const front = rand() < 0.22 ? clay : slate;
      const g = shade(front, rand(0.71, 1.3));
      const e = w + 0.52,
        f = d + 0.53,
        r = Math.max(0.47, w - d * 0.67);
      details.bar(p(-r - 0.33, 0, rise), p(r + 0.33, 0, rise), 0.22, shade(g, 1.16));
      for (const dir of [-1, 1]) {
        const a = p(-e, dir * f),
          b = p(e, dir * f);
        const u = p(-r, 0, rise),
          v = p(r, 0, rise);
        tiles.plane(a, b, u, v, shade(g, dir > 0 ? 0.83 : 1.14));
        const tip = dir > 0 ? v : u;
        tiles.plane(p(dir * e, -f), p(dir * e, f), tip, tip, shade(g, dir > 0 ? 0.6 : 1.24));
        details.bar(a, b, 0.17, wood);
        if (close) {
          details.bar(a, u, 0.184, g);
          details.bar(b, v, 0.184, g);
          details.bar(p(dir * e, -f), p(dir * e, f), 0.15, wood);
        }
      }
    } else {
      const cap = shade(plaster, rand(0.37, 0.74));
      details.bar(p(-w - 0.1, 0), p(w + 0.1, 0), depth + 0.2, cap, 0.24);
      for (const dir of [-1, 1]) {
        details.bar(p(-w, dir * d, 0.26), p(w, dir * d, 0.26), 0.21, cap, 0.51);
        if (close) details.bar(p(dir * w, -d, 0.26), p(dir * w, d, 0.26), 0.21, cap, 0.51);
      }
      // Different repairs accrete around each roof entrance.
      const hx = -w * fittings(0.56, 0.86),
        hz = -d * fittings(0.23, 0.55);
      const height = fittings(2.3, 2.85);
      const hatch = (u: number, v: number, h: number) => p(hx + u, hz + v, h);
      if (close || fittings() > 0.36) {
        details.bar(hatch(0, 0, height * 0.5), hatch(3, 0, height * 0.5), 2.6, shade(cap, 0.66), height);
        details.bar(hatch(-0.2, 0, height), hatch(3.2, 0, height), 2.96, cap, 0.11);
      }
      if (close) {
        const door: RGB = [0.016, 0.023, 0.041];
        details.bar(hatch(0.27, 1.31, 1.12), hatch(1.26, 1.31, 1.12), 0.06, door, 2.07);
        details.bar(hatch(1.53, 1.33, 1.62), hatch(2.65, 1.33, 1.62), 0.07, metal, 0.65);
        for (let i = 0; i < 7; i++) {
          details.bar(hatch(1.57, 1.41, 1.36 + i * 0.09), hatch(2.62, 1.41, 1.36 + i * 0.09), 0.054, door);
        }
        details.bar(hatch(0.27, 1.26, 2.19), hatch(1.24, 1.26, 2.19), 0.49, slate, 0.065);
        for (const u of [0.25, 0.81]) details.bar(hatch(u, 1, height), hatch(u, 1, height + 0.42), 0.062, metal);
        details.bar(hatch(0.25, 1, height + 0.42), hatch(0.81, 1, height + 0.42), 0.062, metal);
        if (fittings() > 0.52) {
          const light: RGB = [1.66, 0.608, 0.181];
          details.bar(hatch(0.51, 1.37, 1.86), hatch(0.95, 1.37, 1.86), 0.063, light, 0.36);
          lights.lamp(hatch(0.72, 1.4, 1.87), light, 1.64);
        }

        const tx = w * 0.53;
        if (fittings() > 0.51 || x === 6.7) {
          // Galvanized tank, raised stand and pipe climbing the parapet.
          const rim = (i: number, h: number) => {
            const a = (i * Math.PI) / 6;
            return p(tx + 0.724 * Math.cos(a), -1.5 + 0.724 * Math.sin(a), h);
          };
          const foot = p(tx, -1.5, 1.92);
          for (let i = 0; i < 12; i++) {
            const steel: RGB = [0.139, 0.148, 0.166];
            const glint = shade(steel, 1 + 0.33 * Math.sin(i * 0.78) + 0.61 * (i === 2 ? 1 : 0));
            details.quad(rim(i, 0.48), rim(i + 1, 0.48), rim(i + 1, 1.92), rim(i, 1.92), shade(glint, 0.63), glint);
            details.quad(rim(i, 1.92), rim(i + 1, 1.92), foot, foot, plaster);
            for (const h of [0.55, 1.31, 1.92]) details.bar(rim(i, h), rim(i + 1, h), 0.053, metal);
          }
          details.bar(p(tx, -1.5, 0.37), p(tx, -1.5, 0.5), 1.44, metal);
          for (const sign of [-1, 1])
            details.bar(p(tx + sign * 0.47, -1.5), p(tx + sign * 0.47, -1.5, 0.49), 0.11, metal);
          details.bar(p(tx, -1.47, 0.69), p(w - 0.14, -1.47, 0.69), 0.097, metal);
          details.bar(p(w - 0.14, -1.47, 0.69), p(w - 0.14, d - 0.14, 0.69), 0.097, metal);
        }
        if (fittings() > 0.63 || x === 6.7) {
          for (let i = 0; i < 13; i++) {
            const a = tx - 0.83 + 0.14 * i;
            details.bar(p(a, 0.37, 1.25), p(a, 1.76, 0.22), 0.121, [0.021, 0.031, 0.075]);
          }
          details.bar(p(tx - 1, 0.37, 1.3), p(tx + 1, 0.37, 1.3), 0.42, plaster);
          for (const sign of [-1, 1])
            details.bar(p(tx + sign * 0.73, 0.37), p(tx + sign * 0.73, 0.37, 1.29), 0.07, metal);
        }
        if (fittings() > 0.46 || x === 6.7) {
          const h = height + fittings(1.22, 3.75);
          details.bar(hatch(1.5, 0, height), hatch(1.5, 0, h), 0.047, metal);
          details.bar(hatch(0.5, 0, h), hatch(2.5, 0, h), 0.053, plaster);
          for (let i = -4; i <= 4; i++)
            details.bar(hatch(1.5 + i * 0.24, -0.35, h), hatch(1.5 + i * 0.24, 0.35, h), 0.038, plaster);
        }
        for (let i = 0; i < 3; i++) {
          const a = p(-w + 1 + i * 0.65, d - 0.72, 0.34);
          details.bar(a, p(-w + 1 + i * 0.65, d - 0.72, 0.79), 0.34, clay);
          trees.tree(a.x, a.y + 0.48, a.z, 0.76, 4);
        }
      }
    }
    if (close) {
      for (let i = 1; i <= 3; i++) {
        const y = -i * 3.1;
        details.bar(p(-w, d + 0.19, y), p(w, d + 0.19, y), 0.56, metal, 0.14);
        details.bar(p(-w * 0.68, d + 0.26, y + 0.55), p(-w * 0.68 + 0.86, d + 0.26, y + 0.55), 0.46, plaster, 0.57);
      }
      details.bar(p(w - 0.35, d + 0.11, -11), p(w - 0.35, d + 0.11, -0.14), 0.112, metal);
      if (rand() > 0.46) lights.lamp(p(-w * 0.31, d + 0.72, -1.23), [2.99, 1.36, 0.41], 1.52);
    }
  }

  house(-8.7, -17.5, -8.64, 11.7, 7.6, -0.18, true);
  house(6.7, -18.2, -10.88, 9.8, 8.5, 0.28, false);
  house(0.54, -27, -14.7, 12.45, 8, 0.11, true);
  streetTree(-1.15, -6.75, -13.45, 4.15, 12);
  streetTree(9.88, -4.76, -12.65, 6.3, 15);
  for (const dir of [-1, 1]) {
    house(dir * 15, -3.1, -4.9, 8.7, 12, 0.03 * dir, dir < 0);
    house(dir * 22, 8, 1.7, 10, 10, 0.1, true);
    streetTree(dir * 11, -1.95, -4, 5, 9);
    for (let i = 0; i < 11; i++) {
      house(dir * (32 + i * 12), -6, rand(-8, 5), 11, 12, rand(-0.3, 0.27), rand() > 0.5);
      house(dir * (18 + i * 16), 13, rand(5.5, 16), 15, 18, rand(-0.11, 0.11), false);
    }
  }

  for (let row = 0; row < 12; row++) {
    const d = 19 + row * 14;
    const limit = 68 + d * 2.9;
    for (let x = -limit; x < limit;) {
      const width = rand(10, 21);
      const center = x + width * 0.5;
      x += width + rand(1, 5);
      if ((row === 0 && Math.abs(center) < 27) || (row === 1 && Math.abs(center) < 11)) continue;
      const roof = -d * 0.507 + rand(-6.9, 3.6) + Math.sin(center * 0.095 + d * 0.055) * 3.4;
      const z = -d + rand(-2, 2);
      const angle = rand(-0.33, 0.33);
      house(center, z, roof, width, rand(8.4, 12.7), angle, rand() < 0.56);
      if (rand() < 0.53) streetTree(x, roof + rand(-4, 1), z + 1.27, rand(4, 10), 6);
    }
    const y = -d * 0.51 - 17;
    details.bar(base.set(-limit, y, -d), new Vector3(limit, y, -d), 16, [0.022, 0.019, 0.02], 8);
  }
  // Sagging lines on the downslope side are well below the horizon.
  for (const sign of [-1, 1]) {
    const pole = new Vector3(sign * 10.4, -3.9, -19.5);
    const baseHeight = sign === 1 ? -10.8 : -8.25;
    const base = new Vector3(pole.x, baseHeight, -19.5);
    details.bar(pole, base, 0.13, metal);
    details.bar(base, new Vector3(pole.x, baseHeight + 0.48, -19.5), 0.45, plaster);
    for (const side of [-1, 1]) {
      const brace = new Vector3(pole.x + side * 0.64, baseHeight, -19.5);
      details.bar(brace, new Vector3(pole.x, baseHeight + 1.14, -19.5), 0.053, metal);
    }
    details.bar(new Vector3(pole.x - 0.64, -4.1, -19.5), new Vector3(pole.x + 0.64, -4.1, -19.5), 0.083, metal);
  }
  for (let cable = 0; cable < 4; cable++) {
    const point = (i: number) =>
      new Vector3(
        -10.4 + (20.8 * i) / 18 + (cable - 1.5) * 0.32,
        -4.08 - Math.sin((Math.PI * i) / 18) * (1.47 + cable * 0.23),
        -19.5 + 0.26 * Math.sin((Math.PI * i) / 18) * Math.sin(i * 0.2 + cable),
      );
    for (let i = 0; i < 18; i++) details.bar(point(i), point(i + 1), 0.028, [0.012, 0.011, 0.014]);
  }
  for (let i = -30; i <= 30; i++) trees.tree(i * 7, -87 + rand(-3, 4), -191 + rand(-5, 4), rand(10, 17), 8);
  tiles.add(group);
  trees.add(group);
  blocks.add(group, time, false);
}

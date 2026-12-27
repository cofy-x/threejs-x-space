import * as T from "three";
import type { World } from "../world";
import { noise } from "./frame";

type Axis = T.Vector3;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const tau = Math.PI * 2;

// A branching axis has shared rings. A second, partial elliptical skin
// collects on its sky-facing arc, thinning as the branch turns upright.
function crown(
  w: World,
  x: number,
  z: number,
  size: number,
  kind: "locust" | "poplar" | "persimmon" | "jujube",
) {
  const old = kind === "locust" && x === -1.86;
  const fruit = kind === "persimmon";
  const poplar = kind === "poplar";
  const rng = noise(Math.abs(Math.floor(120 * x + z * 71)));
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tips: Axis[] = [];
  const bark = new T.Color(poplar ? 0x817668 : fruit ? 0x725442 : 0x68564a);
  const etching = noise(Math.abs(Math.floor(21 * x + z * 906)));
  const twigs: [Axis, Axis][] = [];
  const snow = new T.Color(0xe4edf4);

  function vertex(p: Axis, color: T.Color, k: number) {
    positions.push(p.x, p.y, p.z);
    colors.push(color.r * k, color.g * k, color.b * k);
  }

  function shoot(from: Axis, initial: Axis, r: number, length: number, depth: number, root = false): Axis[] {
    const primary = r > 0.065;
    const sides = r > 0.13 ? 14 : primary ? 9 : r > 0.025 ? 6 : 4;
    const steps = primary ? 7 : depth === 0 ? 3 : 4;
    const a = from.clone();
    const d = initial.clone().normalize();
    const side = v(d.z, 0, -d.x).normalize();
    const offset = positions.length / 3;
    const n = primary ? 6 : 3;
    const cover = r > 0.013 && !root && (primary || rng() > 0.14);
    const stride = sides + (cover ? n + 1 : 0);
    const knots: Axis[] = [];
    const phase = rng() * tau;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      if (j > 0) {
        const bend = primary ? 0.3 : 0.42;
        d.add(v((rng() - 0.5) * bend, (rng() - 0.42) * bend, (rng() - 0.5) * bend));
        if (root) d.y = -0.3 - 0.19 * Math.sin(phase + t * 4);
        d.normalize();
        a.addScaledVector(d, length / steps);
      }
      knots.push(a.clone());
      side.addScaledVector(d, -d.dot(side)).normalize();
      const top = v(0, 0, 0).crossVectors(d, side);
      const rr =
        r *
        (1 - t * (root ? 0.92 : primary ? 0.32 : depth === 0 ? 0.92 : 0.56)) *
        (1 + 0.12 * Math.sin(phase + t * 9));
      for (let i = 0; i < sides; i++) {
        const th = (i / sides) * tau;
        const scale = rr * (1 + 0.085 * Math.sin(th * 5 + phase + t * 1.8) + (rng() - 0.5) * 0.12);
        vertex(
          a
            .clone()
            .addScaledVector(top, Math.cos(th) * scale)
            .addScaledVector(side, Math.sin(th) * scale),
          bark,
          0.64 + rng() * 0.58,
        );
      }
      if (cover) {
        const localSide = v(d.z, 0, -d.x).normalize();
        const localUp = v(0, 0, 0).crossVectors(d, localSide);
        const load = Math.sqrt(Math.max(0, 1 - d.y * d.y));
        const h = Math.min(0.041, rr * 1.4) * load * load * (0.6 + 0.45 * rng());
        for (let i = 0; i <= n; i++) {
          const th = (i / n - 0.5) * 2.45;
          const q = a
            .clone()
            .addScaledVector(localUp, Math.cos(th) * (rr + h) * (0.55 + 0.505 * load))
            .addScaledVector(localSide, Math.sin(th) * rr * (0.37 + 0.76 * load));
          vertex(q, snow, 0.81 + rng() * 0.18);
        }
      }
      if (j > 0) {
        const b = offset + j * stride;
        for (let i = 0; i < stride - 1; i++) {
          const k = b + i;
          const m = i === sides - 1 ? b : k + 1;
          if (!cover && i === sides - 2) indices.push(m - stride, b - stride, m, m, b - stride, b);
          indices.push(k - stride, m - stride, k, k, m - stride, m);
        }
      }
    }
    if (depth === 0 || root) {
      if ((fruit || old) && r < 0.016 && etching() < 0.36) twigs.push([knots[1] ?? a, d]);
      return knots;
    }
    if (fruit && depth === 2 && a.y < 5.4 && a.y > 2.1 && a.x > -0.95) tips.push(a.clone());
    const azimuth = Math.atan2(d.z, d.x);
    const fork = azimuth + (rng() < 0.5 ? -1 : 1) * (0.93 + rng() * 0.64);
    const turn = (theta: number, y: number) => v(Math.cos(theta), y, Math.sin(theta)).normalize();
    const main = turn(azimuth + (rng() - 0.5) * 1.12, (poplar ? 2.4 : 0.31) + rng() * 0.85).lerp(d, 0.6);
    shoot(a, main, r * 0.62, length * (0.68 + rng() * 0.17), depth - 1);
    const spread = turn(fork, (poplar ? 1.9 : fruit ? -0.19 : 0.04) + rng() * 0.98);
    shoot(knots[steps - 1] ?? a, spread, r * 0.45, length * (0.65 + rng() * 0.21), depth - 1);
    if (rng() < (primary ? 0.93 : 0.5)) {
      const spur = turn(azimuth * 2 - fork, (poplar ? 1.6 : 0.18) + rng() * 1.45);
      shoot(knots[Math.round(steps * 0.47)] ?? a, spur, r * 0.35, length * (0.42 + rng() * 0.26), depth - 1);
    }
    return knots;
  }

  const base = v(0, -0.07, 0);
  const trunk = fruit ? 0.195 : old ? 0.325 : 0.17;
  const crook = fruit ? v(0.14, 1, 0.09) : old ? v(0.08, 1, -0.14) : v(-0.01, 1, 0.01);
  const limbs = fruit || old ? 6 : 4;
  const height = (fruit ? 1.7 : 2.56) * size;
  // Draw a continuous trunk, then attach the character limbs directly to
  // its upper rings. No unconnected branch origins as the seed changes.
  const trunkPoints = shoot(base, crook, trunk * size, height, 0);
  for (let i = 0; i < limbs; i++) {
    const az = i * 2.4 + 0.35;
    const rise = poplar ? 2.6 + rng() : i % 2 === 0 ? 0.44 + rng() * 0.42 : 1.44 + rng() * 2;
    shoot(
      trunkPoints[5 + (i % 3)] ?? base,
      v(Math.cos(az), rise, Math.sin(az)),
      trunk * size * (i === 1 ? 0.66 : 0.42),
      size * (fruit ? 1.25 : 1.7) * (0.85 + rng() * 0.27),
      fruit || old ? 5 : 4,
    );
  }
  if (fruit || old) {
    w.block(x, z, trunk + 0.04);
    for (let i = 0; i < 8; i++) {
      const theta = i * 0.78 + etching() * 0.29;
      const cx = Math.cos(theta),
        cz = Math.sin(theta);
      const foot = (0.62 + etching() * 0.86) * trunk;
      shoot(
        v(0.42 * cx * trunk, 0.063 + etching() * 0.081, 0.42 * cz * trunk),
        v(cx, -0.36, cz),
        trunk * (0.33 + etching() * 0.19),
        foot + 0.27,
        0,
        true,
      );
      // Flared roots trap small hummocks of snow in the forks between them.
      w.ball(
        [x + cx * foot, 0.027, z + cz * foot],
        [0.32 + etching() * 0.34, 0.051 + etching() * 0.051, 0.22 + etching() * 0.37],
        w.mat("snow", 0xdfe6eb),
      );
    }
    for (const [p, d] of twigs.slice(0, 243)) {
      const theta = etching() * tau;
      const dir = v(Math.cos(theta), 0.5 + etching() * 0.8, Math.sin(theta)).lerp(d, 0.14);
      shoot(p, dir, 0.004, 0.14 + etching() * 0.245, 0);
    }
  }
  // Keep the fruit, stalks and calyx in the same draw as the branches so
  // subpixel culling can never detach the persimmons from their support.
  if (fruit) {
    const row = (offset: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = offset + i,
          b = offset + ((i + 1) % n);
        indices.push(a, a + n, b, b, a + n, b + n);
      }
    };
    for (let i = 0; i < 23; i++) {
      const p = tips.splice(Math.floor(rng() * tips.length), 1)[0];
      if (!p) break;
      const r = 0.046 + rng() * 0.021;
      const y = -r - 0.07 - rng() * 0.11;
      const ink = new T.Color(rng() > 0.45 ? 0xff5d0d : 0xff8121);
      const snowcap = rng() > 0.3;
      const stem = v(0.007, y + r * 0.87, 0);
      const offset = positions.length / 3;
      for (let j = 0; j < 4; j++) {
        const a = j / 3;
        for (let k = 0; k < 5; k++) {
          const b = (k * tau) / 5;
          const q = p.clone().addScaledVector(stem, a);
          q.x += Math.sin(a * Math.PI) * 0.011 + Math.cos(b) * 0.006;
          q.z += Math.sin(b) * 0.006;
          vertex(q, bark, 0.92);
        }
        if (j > 0) row(offset + (j - 1) * 5, 5);
      }
      const start = positions.length / 3;
      const bands = 10,
        n = 14;
      for (let j = 0; j <= bands; j++) {
        const t = j / bands;
        const a = Math.PI * t;
        for (let k = 0; k < n; k++) {
          const b = (k * tau) / n;
          const lobe = 1 + 0.039 * Math.cos(b * 4 + i);
          const bulge = Math.sin(a) * lobe * (1.08 - t * 0.135);
          const h = Math.cos(a) * 0.889 - (j === 0 ? 0.13 : 0);
          const q = p.clone().add(v(0.007 + Math.cos(b) * bulge * r, y + h * r, Math.sin(b) * bulge * r));
          const cap = snowcap && t < 0.19 + 0.09 * Math.cos(b + i) + etching() * 0.06;
          if (cap) q.y += r * 0.103;
          const sepal = j === 1 && k % 3 === 0;
          vertex(q, cap ? snow : sepal ? bark : ink, 0.94 + etching() * 0.23);
        }
        if (j > 0) row(start + (j - 1) * n, n);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices.reverse());
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.93 });
  if (fruit || old) {
    mat.customProgramCacheKey = () => "winter bark";
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
        #include <normal_fragment_maps>
        vec3 woodPosition=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 barkUv=vec2(woodPosition.x+woodPosition.z,woodPosition.y);
        vec4 coarseWood=texture2D(grit,barkUv*vec2(.56,.93));
        vec4 fineWood=texture2D(grit,barkUv*vec2(1.9,.77));
        float ridge=smoothstep(.21,.69,coarseWood.b*.63+fineWood.b*.37);
        float treeSurface=1.-smoothstep(.24,.44,diffuseColor.r);
        float d=.011*treeSurface*ridge;
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 t=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,t);
        normal=normalize(normal-sign(det)*(dFdx(d)*t+dFdy(d)*b)/max(.00000001,abs(det)));
        diffuseColor.rgb*=mix(.96+coarseWood.r*.09,.165+1.28*ridge+.43*fineWood.a,treeSurface);
      `,
      );
    };
  }
  const crown = new T.Mesh(g, mat);
  crown.position.set(x, 0, z);
  crown.castShadow = crown.receiveShadow = true;
  w.scene.add(crown);
  return crown;
}

// Upper foliage of an old arborvitae, visible behind the end shop.
function arborvitae(w: World, x: number, z: number) {
  const random = noise(571);
  const xyz: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  const needles = new T.Color(0x33463a);
  const ice = new T.Color(0xb4bfbd);
  w.rod([x, 0, z], [x + 0.22, 7.05, z - 0.14], 0.148, 0x4e453a, 0.022);
  function frond(u: number, h: number, d: number, len: number) {
    for (let i = 0; i < 34; i++) {
      const a = 2.43 * i;
      const mid = xyz.length / 3;
      const height = random() * 0.8;
      const r = (0.27 + 0.37 * random()) * (1 - height);
      const y = h + height * len;
      const cx = u + r * 0.67 * Math.cos(a);
      const cz = d + r * 0.67 * Math.sin(a);
      const tone = random() * 0.61 + 0.72;
      const c = i % 7 === 0 && height > 0.41 ? ice : needles;
      xyz.push(
        u,
        y - 0.12,
        d,
        cx + r * 0.64,
        y,
        cz - r * 0.53,
        cx - r * 0.64,
        y,
        cz + r * 0.53,
        u + r * Math.cos(a),
        y + 0.14 + random() * 0.36,
        d + r * Math.sin(a),
      );
      for (let k = 0; k < 4; k++) colors.push(c.r * tone, c.g * tone, c.b * tone);
      faces.push(mid, mid + 1, mid + 3, mid + 1, mid + 2, mid + 3, mid + 2, mid, mid + 3);
    }
  }
  for (let i = 0; i < 24; i++) {
    const angle = i * 2.39;
    const h = 3.4 + i * 0.154;
    const spread = 1.26 * (1 - i / 25) + 0.16 * random();
    const u = 0.22 + spread * Math.cos(angle);
    const d = spread * Math.sin(angle);
    w.rod([x + 0.031 * h, h - 0.47, z], [x + u, h + 0.47, z + d], 0.059, 0x413c33, 0.018);
    for (let j = 0; j < 9; j++) {
      const a = u + (random() - 0.47) * 0.91;
      const b = d + (random() - 0.47) * 0.81;
      const k = h + random() * 0.399;
      frond(a, k, b, 0.48 + random() * 0.72);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const tree = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 1 }),
  );
  tree.position.set(x, 0, z);
  w.scene.add(tree);
}
export function trees(w: World) {
  arborvitae(w, 2.194, -73.57);
  crown(w, 17, -93, 1, "persimmon");
  const moving = [
    crown(w, -1.86, -4.65, 1.08, "locust"),
    crown(w, 3.45, -13, 1.25, "poplar"),
    crown(w, -4, -22, 1.21, "jujube"),
    crown(w, 4, -31, 1.55, "poplar"),
    crown(w, -4, -37, 1.12, "poplar"),
    crown(w, -3.5, -47, 1.17, "locust"),
    crown(w, 3.38, -52, 1.27, "jujube"),
    crown(w, -4.2, -61, 1.41, "locust"),
    crown(w, -2.93, -71.72, 1.29, "jujube"),
    crown(w, 12, -64.1, 1.35, "poplar"),
    crown(w, 21, -57, 1.55, "locust"),
    crown(w, 27, -73, 1.35, "jujube"),
    crown(w, 20, -80, 1.17, "locust"),
    crown(w, 8, -97, 1.69, "poplar"),
    crown(w, 29, -103, 1.29, "locust"),
  ];
  return (t: number) => {
    moving.forEach((tree, i) => {
      tree.rotation.z = 0.0022 * Math.sin(t * 0.73 + i);
    });
  };
}

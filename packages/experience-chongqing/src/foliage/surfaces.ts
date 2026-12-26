import {
  CanvasTexture,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

export function stream(seed: number) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return low + ((high - low) * seed) / 4294967296;
  };
}

// The upper row has two forked sprays of fig leaves. The lower row holds
// individual fronds and blades for the plants within arm's reach.
export const fern = 2,
  pothos = 3,
  monstera = 4,
  blade = 5;
function leafAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to paint the leaf atlas.");
  const c = context;
  const pick = stream(18857);

  function line(x: number, y: number, u: number, v: number, size: number, color: string) {
    c.strokeStyle = color;
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }

  function leaf(x: number, y: number, a: number, h: number, w: number, shape = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(w / 100, h / 300);
    const broad = shape === pothos || shape === monstera;
    const g = Math.floor(pick(125, 252));
    const gradient = c.createLinearGradient(-104, 10, 98, -23);
    const shade = (s: number) => `rgb(${g * s * 0.84},${g * s},${g * s * 0.64})`;
    gradient.addColorStop(0, shade(0.64));
    gradient.addColorStop(0.42, shade(0.95));
    gradient.addColorStop(0.509, shade(0.88));
    gradient.addColorStop(0.514, shade(0.66));
    gradient.addColorStop(0.86, shade(0.9));
    gradient.addColorStop(1, shade(1.05));
    c.fillStyle = gradient;
    c.beginPath();
    c.moveTo(0, 0);
    if (broad) {
      c.bezierCurveTo(-118, 92, -154, -190, -6, -299);
      c.bezierCurveTo(170, -139, 84, 59, 0, 0);
    } else {
      c.bezierCurveTo(-75, -38, -116, -151, -39, -243);
      c.quadraticCurveTo(-13, -267, 12, -298);
      c.bezierCurveTo(25, -252, 189, -119, 0, 0);
    }
    c.fill();
    c.clip();
    if (shape === monstera) {
      c.globalCompositeOperation = "destination-out";
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          const u = -10 - i * 34;
          c.beginPath();
          c.moveTo(120 * sign, u - 75);
          c.quadraticCurveTo(85 * sign, u - 6, (25 + 7 * pick()) * sign, u);
          c.quadraticCurveTo(74 * sign, u - 6, 120 * sign, u - 22);
          c.fill();
          if (i < 4) {
            c.beginPath();
            c.ellipse(16 * sign, u - 6, 8, 2.4, -sign * 0.12, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
      c.globalCompositeOperation = "source-over";
    }
    line(0, 5, 1, -282, shape === 0 ? 6 : 3, "rgba(255,245,133,.48)");
    if (shape >= pothos) {
      for (let j = 0; j < 35; j++) {
        for (const sign of [-1, 1]) {
          const y = 30 - j * 9;
          c.beginPath();
          c.moveTo(0, y);
          c.quadraticCurveTo(70 * sign, y - 8, 108 * sign, y - 75);
          c.strokeStyle = "rgba(236,244,176,.29)";
          c.lineWidth = j % 3 === 0 ? 1.4 : 0.42;
          c.stroke();
        }
      }
      for (let i = 0; i < 1300; i++) {
        c.fillStyle = pick() < 0.5 ? "rgba(44,42,9,.12)" : "rgba(245,225,117,.18)";
        c.fillRect(pick(-85, 85), pick(-280, 0), pick(0.5, 2), pick(0.2, 2));
      }
      for (let i = 0; i < 78; i++) {
        const px = pick(-88, 88),
          py = pick(-276, -5),
          r = pick(0.55, 2.8);
        c.fillStyle = "rgba(24,34,13,.46)";
        c.beginPath();
        c.ellipse(px, py, r, r * 1.15, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(250,255,255,.9)";
        c.fillRect(px - r * 0.53, py - r * 0.7, r * 0.7, r * 0.58);
      }
    }
    c.restore();
  }

  for (let cell = 0; cell < 2; cell++) {
    c.save();
    c.translate(cell * 512, 0);
    c.beginPath();
    c.rect(3, 3, 506, 506);
    c.clip();
    const stem = (t: number) => 256 + Math.sin(4 * t) * 16 + t * (cell * 36 - 20);
    for (let k = 0; k < 10; k++) {
      line(stem(k / 10), 512 - k * 42, stem((k + 1) / 10), 470 - k * 42, 7 - 0.53 * k, "#84795b");
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 10 + 0.09;
      const x = stem(t),
        y = 511 - 420 * t;
      const a = (i % 2 ? 1 : -1) * pick(0.57, 1.24);
      const len = Math.min(pick(169, 253) * (1.1 - t * 0.6), y - 59);
      for (let j = 0; j <= 10; j++) {
        const r = j * len * 0.1;
        const u = x + Math.sin(a) * r,
          v = y - Math.cos(a) * r;
        if (j === 10) line(x, y, u, v, 2.4, "#958361");
        if (j < 2) continue;
        const size = pick(31, 62);
        leaf(u, v, a + (j % 2 ? -1 : 1) * pick(0.49, 1.56), size, size * pick(0.17, 0.37));
        if (j > 6 || cell === 0) leaf(u, v, a + pick(-0.45, 0.45), size, size * 0.34);
      }
    }
    c.restore();
  }
  line(128, 1022, 128, 551, 4, "#babe7c");
  for (let j = 0; j < 27; j++) {
    const t = j / 27;
    const size = 111 * (1 - t ** 2 * 0.71);
    for (const sign of [-1, 1]) {
      leaf(128, 958 - 413 * t + sign * 3, sign * pick(0.87, 1.36), size, pick(5, 12));
    }
  }
  leaf(128, 558, 0, 39, 7);
  for (const cell of [pothos, monstera, blade]) {
    const x = 128 + (cell - 2) * 256;
    line(x, 1023, x, 888, 7, "#bcce75");
    leaf(x, 925, 0, 404, 115, cell);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function wetLeaves(time: { value: number }) {
  const map = leafAtlas();
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.435,
    side: DoubleSide,
    map,
    bumpMap: map,
    bumpScale: 0.0013,
    alphaTest: 0.32,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = time;
    shader.vertexShader =
      `
      uniform float breeze;
      attribute float flexibility;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float wind = 0.7 * sin(breeze * 1.18 + position.z * 1.03 + position.x * 0.68)
        + 0.3 * sin(breeze * 2.77 - position.y * 5.3);
      transformed += vec3(1., -.29, .41) * (wind * flexibility);
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `
      #include <emissivemap_fragment>
      // Keep a trace of transmitted skylight on the undersides of thin leaves.
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.043,.053,.093);
    `,
    );
  };
  return material;
}

// Seamless ridges, crevices and patches of lichen at different spatial scales.
export function wetBark() {
  const rand = stream(981);
  const size = 256;
  const table = Float32Array.from({ length: size * size }, () => rand(-1, 1));
  function noise(x: number, y: number, cols: number, rows: number) {
    const i = Math.floor(x * cols),
      j = Math.floor(y * rows);
    const a = x * cols - i,
      b = y * rows - j;
    const value = (u: number, v: number) => table[(u & (cols - 1)) + size * (v & (rows - 1))] ?? 0;
    return (
      ((1 - a) * value(i, j) + a * value(i + 1, j)) * (1 - b) +
      ((1 - a) * value(i, j + 1) + a * value(i + 1, j + 1)) * b
    );
  }
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size;
    const bend = x + noise(x, y, 8, 4) * 0.04 + noise(x, y, 64, 32) * 0.003;
    const split = Math.abs(noise(bend, y, 32, 4));
    const grain = noise(bend, y, 128, 32) * 0.27 + rand(-0.23, 0.23);
    const moss = noise(x, y, 4, 4) + 0.58 * noise(x, y, 16, 16) + grain;
    const tint = Math.max(
      0,
      Math.min(251, 145 + 47 * noise(x, y, 8, 8) - 72 * Math.max(0, 1 - split * 7) + 154 * grain),
    );
    const green = Math.min(1, Math.max(0, (moss - 0.41) * 3.4));
    pixels[i * 4] = tint * (1 - green * 0.24);
    pixels[i * 4 + 1] = tint;
    pixels[i * 4 + 2] = tint * (1 - green * 0.46);
    pixels[i * 4 + 3] = 255;
  }
  const map = new DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: 0.006,
    roughness: 0.68,
  });
}

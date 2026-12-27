import { random } from "../world.ts";

// Seeded value noise for the limewash and stone. Each octave is interpolated
// before summing, to avoid square patches in the low frequency channels.
function wash(size: number, rand: () => number) {
  const dest = new Float32Array(512 * 512);
  const n = 512 / size + 1;
  const samples = Float32Array.from({ length: n * n }, () => rand() - 0.5);
  for (let j = 0; j < 512; j++) {
    const y = Math.floor(j / size),
      t = j / size - y,
      b = t * t * (3 - 2 * t);
    for (let i = 0; i < 512; i++) {
      const x = Math.floor(i / size),
        s = i / size - x,
        a = s * s * (3 - 2 * s),
        k = x + y * n;
      dest[i + j * 512] =
        ((samples[k] ?? 0) * (1 - a) + (samples[k + 1] ?? 0) * a) * (1 - b) +
        ((samples[k + n] ?? 0) * (1 - a) + (samples[k + n + 1] ?? 0) * a) * b;
    }
  }
  return dest;
}

export function surfaces(g: CanvasRenderingContext2D) {
  const rand = random(4721);
  const pixels = g.createImageData(1024, 1024);
  const [broad, water, rough, grit, salt] = [128, 32, 8, 4, 2].map((n) => wash(n, rand)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const { sin, cos, max, min } = Math;
  const streaks = Float32Array.from({ length: 512 }, () => rand() ** 4);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = x + y * 512,
        p = (x + y * 1024) * 4;
      const a = broad[i] ?? 0,
        b = water[i] ?? 0,
        c = rough[i] ?? 0,
        d = grit[i] ?? 0,
        e = salt[i] ?? 0;
      const n = c * 0.21 + d * 0.13 + e * 0.12;
      const fine = rand() - 0.5;
      // Mineral deposits under the coping and splash erosion above the base.
      const top = max(0, 1 - y / 146);
      const foot = max(0, 1 - (511 - y) / 131);
      const soak = max(0, (streaks[x] ?? 0) * 0.41 + (water[x] ?? 0) * 0.68);
      const rot = max(0, b * 0.66 + a + n);
      const loss = min(1, max(0, 17 * (0.71 * a + 0.41 * b + n + fine * 0.089 + foot * 0.22 - 0.518)));
      const stain = top ** 2 * (0.58 + soak + 0.39 * b) + foot * (0.38 + rot + soak * 0.32);
      const lime = 229 + 17 * a + 13 * b + 41 * n + fine * 19 - 101 * stain - 64 * loss;
      pixels.data[p] = lime;
      pixels.data[p + 1] = lime - 3 * rot - 13 * loss;
      pixels.data[p + 2] = lime - 14 * stain - 7 * rot - 21 * loss;
      pixels.data[p + 3] = 255;

      // The grain bends around interrupted growth rings near two knots.
      const dx = x - 227,
        dy = y - 134;
      const k1 = dx * dx * 0.00027 + dy * dy * 0.00062;
      const k2 = (x - 387) ** 2 * 0.00017 + (y - 383) ** 2 * 0.00051;
      const knot = max(0, 1 - k1, 1 - k2);
      const u = x + 20 * a + 6 * b + 0.86 * c + 27 * knot;
      const ring = sin(0.132 * u + 1.2 * sin(0.047 * u + y * 0.012));
      const split = max(0, cos(1.72 * u) + sin(0.631 * u + 2 * b) * 0.36 - 0.79);
      const age = max(0, 0.37 + b + a + n);
      const pore = streaks[min(511, max(0, Math.floor(u)))] ?? 0;
      const wood = 208 + 12 * ring - 54 * split - 29 * knot + 13 * age + 14 * sin(1.11 * u) + fine * 19 - 45 * pore;
      const w = p + 2048;
      pixels.data[w] = wood + 6 * age;
      pixels.data[w + 1] = wood - 16 * knot - 4 * pore;
      pixels.data[w + 2] = wood - 23 * knot - 11 * pore;
      pixels.data[w + 3] = 255;

      // Small inclusions along the bedding planes of the local stone.
      const seam = sin(0.023 * x + 0.067 * y + 11 * b + 6 * n);
      const r = p + 512 * 4096;
      const fossil = max(0, 8 * (n + fine * 0.18 - 0.191));
      const rock = 218 + 24 * a + 23 * b + 47 * n + fine * 33 + seam * 7 - fossil * 47;
      pixels.data[r] = rock + 9 * b;
      pixels.data[r + 1] = rock;
      pixels.data[r + 2] = rock - 11 * b - 12 * n;
      pixels.data[r + 3] = 255;
    }
  g.putImageData(pixels, 0, 0);
  // Broken plaster and branches of hairline cracks.
  g.save();
  g.beginPath();
  g.rect(0, 0, 512, 512);
  g.clip();
  for (let j = 0; j < 46; j++) {
    const high = rand() < 0.58;
    let x = rand() * 512,
      y = high ? 0 : 512;
    const dir = high ? 1 : -1,
      tilt = rand() * 3 - 1.5,
      steps = 13 + rand() ** 3 * 42;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < steps; k++) {
      x += tilt + rand() * 4 - 2;
      y += dir * (rand() * 6 - 0.15);
      g.lineTo(x, y);
      if (rand() < 0.08) {
        g.lineTo(x + rand() * 5 - 2.5, y + dir * (rand() * 15));
        g.moveTo(x, y);
      }
    }
    g.lineWidth = 0.34 + rand() * 0.74;
    g.strokeStyle = "#52392743";
    g.stroke();
  }
  g.restore();
  g.save();
  g.beginPath();
  g.rect(512, 0, 512, 512);
  g.clip();
  for (let j = 0; j < 3500; j++) {
    g.fillStyle = rand() < 0.37 ? "#250f0249" : "#fff1be50";
    g.fillRect(513 + rand() * 511, rand() * 512, 0.44 + rand(), rand() ** 3 * 19);
  }
  g.restore();
}

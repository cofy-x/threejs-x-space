// Integrate a cloud field into three lighting coefficients for the sky shader.
// Coordinates here are in kilometres, +z points toward the west. Adapted from the Shanghai cloud baker.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>

struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator*(float a) const { return {x * a, y * a, z * a}; }
};

static float clamp(float a) { return std::clamp(a, 0.f, 1.f); }
static float smooth(float a) {
  a = clamp(a);
  return a * a * (3 - 2 * a);
}
static float lerp(float a, float b, float t) { return a + (b - a) * t; }

static uint32_t hash(uint32_t v) {
  v ^= v >> 16;
  v *= 0x7feb352du;
  v ^= v >> 15;
  v *= 0x846ca68bu;
  return v ^ (v >> 16);
}
static float rand01(uint32_t k) { return hash(k) * (1.f / 4294967296.f); }
static float values[1 << 17];
static float lattice(uint32_t v) { return values[v & ((1 << 17) - 1)]; }
static float noise(V p) {
  int x = std::floor(p.x), y = std::floor(p.y), z = std::floor(p.z);
  float u = smooth(p.x - x), v = smooth(p.y - y), w = smooth(p.z - z);
  uint32_t i = uint32_t(x) + y * 257u + z * 7307u;
  auto pair = [u](uint32_t o) { return lerp(lattice(o), lattice(o + 1), u); };
  return lerp(lerp(pair(i), pair(i + 257), v), lerp(pair(i + 7307), pair(i + 7564), v), w);
}

static V turn(V a) {
  return {-.8f * a.y - .6f * a.z, .8f * a.x + .36f * a.y - .48f * a.z, .6f * a.x - .48f * a.y + .64f * a.z};
}
static float fractal(V p, int octaves, float falloff = .51f) {
  float sum = 0, amp = 1;
  for (int n = 0; n < octaves; n++) {
    sum += noise(p) * amp;
    p = turn(p) * 2.056f;
    amp *= falloff;
  }
  return sum;
}
static float sq(float x) { return x * x; }

// Domes of moist air rise from a shared, flatter cloud base. The smaller
// cauliflower lobes at their tops split the silhouette into lit and shaded rims.
struct Lobe {
  V c;
  float r, scale;
};
static const Lobe towers[] = {{{-3.60f, 2.13f, 11.5f}, 2.02f, 1.74f}, {{-1.96f, 2.6f, 11.4f}, 1.38f, .91f},
                              {{-5.91f, 3.32f, 11.33f}, .78f, .96f}, {{-5.42f, 2.69f, 11.35f}, 1.15f, 1.28f},
                              {{-1.68f, 3.64f, 11.32f}, 1.09f, .91f}, {{-2.12f, 4.57f, 11.65f}, 1.12f, 1.0f},
                              {{-2.04f, 5.32f, 11.36f}, .86f, .95f},  {{-1.28f, 4.70f, 11.08f}, .64f, 1.055f},
                              {{-.31f, 3.69f, 10.9f}, .69f, 1.1f},    {{-.88f, 2.08f, 10.7f}, .89f, 1.32f},
                              {{-3.60f, 3.6f, 10.90f}, 1.22f, 1.15f}, {{-3.86f, 4.72f, 11.7f}, .91f, 1.13f},
                              {{-1.66f, 3.25f, 10.05f}, .92f, 1.02f}, {{-2.39f, 3.56f, 10.3f}, .79f, .88f},
                              {{3.44f, 2.0f, 12.5f}, 2.39f, 2.1f},    {{2.40f, 2.67f, 12.46f}, 1.02f, .78f},
                              {{2.79f, 3.34f, 12.78f}, .88f, .9f},    {{3.55f, 3.88f, 12.25f}, .97f, .85f},
                              {{4.52f, 3.5f, 12.16f}, 1.35f, 1.06f},  {{4.67f, 4.54f, 12.51f}, .78f, 1.11f},
                              {{1.12f, 1.67f, 12.3f}, 1.3f, 2.2f},    {{.98f, 2.44f, 12.4f}, .62f, .9f}};
static float density(V p, int detail) {
  if (p.y < .95f || p.y > 6.6f) return 0;
  float base = -1;
  if (p.z > 8 && p.z < 16 && std::abs(p.x - .48f) < 8) {
    V q = p + V{noise(p * 1.72f), noise(p * 1.87f + V{8, 17, 0}), noise(p * 1.58f + V{0, 0, 3})} * .27f;
    q.x -= .43f;
    for (const auto& t : towers) {
      float r2 = sq(q.x - t.c.x) + sq((q.y - t.c.y) * t.scale) + sq(q.z - t.c.z);
      if (r2 < sq(t.r + .87f)) base = std::max(base, t.r - std::sqrt(r2));
    }
    base = std::min(base, p.y - 1.97f + noise(p * 2) * .077f);
    base = std::min(base, 7.03f - std::abs(q.x));
  }
  // Ragged lower sheets and outlying plumes.
  if (p.y < 3.85f) {
    V q = {p.x * .38f, p.y * .86f, p.z * .44f};
    float coverage = noise(q);
    float deck = coverage * .93f - .19f - std::abs(p.y - 2.28f) * .64f;
    deck -= .9f * smooth((7.6f - std::hypot(p.x,p.z)) * 1.2f);
    if (p.z > 0) deck -= .24f * smooth((p.z * .61f - std::abs(p.x)) * .9f);
    deck -= .65f * smooth(p.z*.2f) * smooth((p.y * 4.63f - p.z) * .6f);
    deck += .22f * smooth((p.z - 13.f)*.6f);
    base = std::max(base, deck);
  }
  if (base < -.62f) return 0;
  V q = turn(p) * 2.37f;
  float shape = base + noise(q) * .29f;
  if (shape < -.40f) return 0;
  for (int o = 0; o < detail; ++o) {
    q = turn(q) * 2.09f;
    shape += (.34f - std::abs(noise(q))) * (.33f * std::pow(.54f, o));
  }
  return smooth((shape + .028f) * 8.1f);
}

// Scattered lower cloud patches are integrated in a Sun-aligned basis.
// The horizontal coordinate is where each ray crosses 2.1 km above water.
static float lowCloud(V p, int detail) {
  if (p.y < 1.72f || p.y > 2.65f) return 0;
  V q = p + V{.62f,0,-.955f} * (p.y - 2.1f);
  float x = std::abs(q.x), z = std::abs(q.z);
  if (std::max(x,z) > 3.96f) return 0;
  float deck = noise({q.x * 1.77f, 1.23f, q.z * 1.98f})*.43f - .14f;
  deck -= .44f * smooth((std::max(x,z) - 3.58f)*3.f);
  deck += fractal(p * 4.12f, detail + 1, .515f) * .113f;
  V warps = V{q.x*6.f,q.y*7.5f,q.z*6.f};
  for (int k=0;k<detail;k++) {
    warps = turn(warps) * 2.21f;
    deck += (.27f-std::abs(noise(warps))) * (.151f*std::pow(.643f,k));
  }
  return smooth((deck - std::abs(p.y-1.97f)*.63f)*8.f);
}
static V integrate(V d, V origin, float jitter, bool low) {
  V sun = {-.410f, .660f, .630f};
  float through = 1, direct = 0, sky = 0;
  // Long empty segments can be skipped before entering the base.
  float limit = low ? 2.65f / d.y : std::min(23.f, 6.60f / d.y);
  auto densityAt = low ? lowCloud : density;
  for (float t = (low ? 1.72f : .95f) / d.y + .026f * jitter; t < limit && through > .003f;) {
    V p = origin + d * t;
    float rho = densityAt(p, 6);
    float step = rho > 0 ? .017f : (low ? .024f : .041f);
    t += step;
    if (rho == 0) continue;
    float sunPath = 0, skyPath = 0, ds = .037f, travel = ds * .5f;
    for (int k = 0; k < 15; k++) {
      sunPath += ds * densityAt(p + sun * travel, k < 7 ? 4 : 2);
      if (k < 12) skyPath += ds * densityAt(p + V{0, travel, 0}, 2);
      travel += ds;
      ds *= 1.28f;
    }
    float optical = rho * step * (low ? 14.2f : 10.f);
    float scattered = through * (1 - std::exp(-optical));
    // The long, soft term approximates forward scattering after several
    // collisions. Baking only transport lets the sun and sky use distinct HDR colors.
    if (low) { sunPath *= 3.6f; skyPath *= 4.2f; }
    float sunLight = std::exp(-sunPath * 7.8f) * .66f + std::exp(-sunPath * 1.58f) * .34f;
    direct += scattered * sunLight;
    sky += scattered * (.23f + .77f * std::exp(-skyPath * 1.38f));
    through -= scattered;
  }
  if (low) return {1-through, std::sqrt(direct), sky};
  // A higher broken veil, projected above the near cumulus.
  V q = d * (3.85f / std::max(.025f, d.y));
  float cirrus = fractal({q.x * .25f, q.z * .74f, .81f}, 7, .58f);
  float haze = smooth((cirrus - .12f) * 1.13f) * .48f * smooth(d.y * 7);
  sky += through * haze * .77f;
  direct += through * haze * (.49f + noise(q) * .13f);
  return {1 - through * (1 - haze), std::sqrt(direct), sky};
}

int main(int argc, char** argv) {
  if (argc != 4) {
    std::fprintf(stderr, "Usage: clouds width layer output.rgb\n");
    return 1;
  }
  bool low = std::atoi(argv[2]) > 0;
  int w = std::atoi(argv[1]), h = low ? w : w/4;
  if (w < 128 || w % 4) return 1;
  for (int i = 0; i < (1 << 17); i++) values[i] = rand01(i + 201) * 2 - 1;
  std::vector<uint8_t> raw(size_t(w) * h * 3);
  constexpr float pi = 3.141592654f;
#pragma omp parallel for schedule(dynamic, 32) collapse(2)
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      float elev = (1 - (y + .5f) / h) * (.5f * pi), az = ((x + .5f) / w - .5f) * 2 * pi;
      V d = {std::sin(az) * std::cos(elev), std::sin(elev), std::cos(az) * std::cos(elev)};
      size_t i = size_t(y) * w + x;
      V origin = {0,0,0};
      if (low) {
        d = {-.41f,.66f,.63f};
        origin = V{((x+.5f)/w-.5f)*8,0,(.5f-(y+.5f)/h)*8} + V{.41f,0,-.63f}*(2.1f/.66f);
      }
      V c = integrate(d, origin, rand01(i), low);
      raw[i * 3] = std::round(clamp(c.x) * 255);
      raw[i * 3 + 1] = std::round(clamp(c.y) * 255);
      raw[i * 3 + 2] = std::round(clamp(c.z) * 255);
    }
  FILE* out = std::fopen(argv[3], "wb");
  if (!out) return 1;
  size_t written = std::fwrite(raw.data(), 1, raw.size(), out);
  std::fclose(out);
  return written == raw.size() ? 0 : 1;
}

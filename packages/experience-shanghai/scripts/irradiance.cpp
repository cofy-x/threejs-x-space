// Offline diffuse transport for the stationary street. Input is the binary
// export from irradiance.html. The viewer decodes the six lobes in lighting.ts.
#include <embree4/rtcore.h>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <vector>

constexpr float pi = 3.14159265359f;
constexpr int nx = 100, ny = 24, nz = 256, tiles = 16;
struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
  V operator*(float t) const { return {x * t, y * t, z * t}; }
  V& operator+=(V b) { return *this = *this + b; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  V unit() const { return *this * (1 / std::sqrt(std::max(1e-16f,dot(*this)))); }
};
struct Surface {
  V a, b, c, albedo;
};
struct Emitter {
  V pos, color;
  float power, range;
  V axis;
};
struct SkySample {
  V color;
  float alpha;
};


static SkySample sky[48][128];
static std::vector<Emitter> lights;
static std::vector<Surface> faces;
static RTCScene scene;
static std::vector<V> probes(nx* ny* nz * 6);

struct Sampler {
  uint32_t seed;
  float next() {
    seed = seed * 1664525u + 1013904223u;
    return (seed >> 8) * (1.f / 16777216.f);
  }
  V sphere(float y, float phi) {
    float r = std::sqrt(1 - y * y);
    return {std::sin(phi) * r, y, std::cos(phi) * r};
  }
  V hemisphere(V normal) { return (normal + sphere(2 * next() - 1, next() * (2 * pi))).unit(); }
};
static RTCRay ray(V p, V d, float len) {
  RTCRay r{};
  r.org_x = p.x;
  r.org_y = p.y;
  r.org_z = p.z;
  r.dir_x = d.x;
  r.dir_y = d.y;
  r.dir_z = d.z;
  r.tnear = .002f;
  r.tfar = len;
  r.mask = ~0u;
  return r;
}

// Cosine-weighted convolution along the three signed axes (ambient cube).
static void add(V* s, V c, V d) {
  s[d.x < 0 ? 3 : 0] += c * std::abs(d.x);
  s[d.y < 0 ? 4 : 1] += c * std::abs(d.y);
  s[d.z < 0 ? 5 : 2] += c * std::abs(d.z);
}
static V direct(V p, V n, V* cube = nullptr, V jitter = {}) {
  V sum{};
  for (const auto& l : lights) {
    V delta = l.pos - p;
    float d2 = delta.dot(delta);
    if (d2 >= l.range * l.range || d2 < .00001f) continue;
    delta += jitter * (l.axis.z > .5f ? .073f : .14f);
    d2 = delta.dot(delta);
    float distance = std::sqrt(d2);
    V dir = delta * (1 / distance);
    if (!cube && n.dot(dir) <= 0) continue;
    float cosine = -l.axis.dot(dir);
    float cone = 1;
    if (l.axis.z > .5f) cone = std::pow(std::max(0.f, cosine), 23.f);
    if (l.axis.y < -.5f) cone = .15f + .85f * std::max(0.f, cosine);
    if (cone < .001f) continue;
    float margin = l.axis.z > .5f ? .15f : .255f;
    if (distance > margin) {
      auto test = ray(p, dir, distance - margin);
      rtcOccluded1(scene, &test);
      if (test.tfar < 0) continue;
    }
    float fade = 1 - d2 / (l.range * l.range);
    float falloff = fade * fade / (pi * (d2 + .26f));
    V irradiance = l.color * (l.power * falloff * cone);
    if (cube)
      add(cube, irradiance, dir);
    else
      sum += irradiance * n.dot(dir);
  }
  return sum;
}
static V path(V pos, V dir, Sampler& rng) {
  V throughput{1, 1, 1}, result{};
  for (int bounce = 0; bounce <= 2; bounce++) {
    RTCRayHit rh{};
    rh.ray = ray(pos, dir, 125);
    rh.hit.geomID = RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene, &rh);
    if (rh.hit.geomID == RTC_INVALID_GEOMETRY_ID) {
      if (dir.y < 0) break;
      int y = std::clamp(int(std::asin(std::clamp(dir.y,0.f,1.f)) * (96 / pi)),0,47);
      int x = int(64 + std::atan2(dir.x, -dir.z) * (64 / pi)) & 127;
      // Cool scattered light dominates the shaded lane below the warm horizon.
      result += throughput * sky[y][x].color;
      break;
    }
    if (bounce == 2) break;
    V n = V{rh.hit.Ng_x, rh.hit.Ng_y, rh.hit.Ng_z}.unit();
    if (n.dot(dir) > 0) n = n * (-1);
    pos = pos + dir * rh.ray.tfar + n * .003f;
    throughput = throughput * faces[rh.hit.primID].albedo;
    result += throughput * direct(pos, n);
    // Sample the solar disc on each bounce. The zero-bounce term is
    // evaluated live using the moving directional shadow map.
    V sun = (V{.112f,.36f,-1.f} + rng.sphere(2* rng.next()-1, rng.next()*2*pi)*.0048f).unit();
    if (n.dot(sun)>0) {
      auto shadow = ray(pos,sun,80);
      rtcOccluded1(scene,&shadow);
      if (shadow.tfar>=0) result += throughput * V{8.4f,6.25f,4.14f} * (n.dot(sun)/pi);
    }
    dir = rng.hemisphere(n);
  }
  return result;
}
static void bake(int samples) {
#pragma omp parallel for schedule(dynamic, 32)
  for (int i = 0; i < nx * ny * nz; i++) {
    int x = i % nx, y = (i / nx) % ny, z = i / (nx * ny);
    float zPos = z*.43f-100.f;

    V p{x*.27f - 13.f, .44f*y + .06f, zPos};
    Sampler rng{uint32_t(i) * 17207u + 4317u};
    V* cube = &probes[i * 6];
    direct(p, {}, cube);
    float az = rng.next() * pi * 2;
    for (int k = 0; k < samples; k++) {
      V d = rng.sphere(2 * (k + .5f) / samples - 1, az + k * 2.39996323f);
      V light = path(p, d, rng);
      add(cube, light * (4.f / samples), d);
    }
  }
}
static uint8_t encode(float v) { return std::round(255 * std::min(1.f, std::sqrt(std::max(0.f, v) * .5f))); }

// The bottom probe row cannot resolve a tyre or the shadow cast by a pot.
// Trace the upward-facing surface separately, at 20 texels per metre. Average
// the emitters over their extent to retain a soft penumbra at the kerb.
static void ground(const char* file, int samples) {
  constexpr int w = 480, h = 2200;
  std::vector<V> light(w * h);
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < w * h; i++) {
    V p{(i % w + .5f) / 20 - 12.f, .015f, (i / w + .5f) / 20 - 100.f};
    if (p.x > 7.5f || p.x < -9.f) continue;
    Sampler rng{uint32_t(i) * 17207u + 98017u};
    float az = rng.next() * pi * 2;
    V sum{};
    for (int k = 0; k < 32; k++) {
      V shift = rng.sphere(2 * (k + .5f) / 32 - 1, az + k * 2.39996323f);
      sum += direct(p, {0, 1, 0}, nullptr, shift);
    }
    light[i] = sum * (1.f / 32);
    sum = {};
    for (int k = 0; k < samples; k++) {
      V d = rng.sphere(std::sqrt((k + .5f) / samples), az + k * 2.39996323f);
      sum += path(p, d, rng);
    }
    light[i] += sum * (1.f / samples);
  }
  std::vector<uint8_t> pixels(w * h * 3);
#pragma omp parallel for
  for (int i = 0; i < w * h; i++) {
    V c = light[i], sum{};
    float weight = 0;
    for (int y = -2; y <= 2; y++)
      for (int x = -2; x <= 2; x++) {
        int j = i + y * w + x;
        if (j < 0 || j >= w * h || std::abs(j % w - i % w) > 2) continue;
        V diff = light[j] - c;
        float k = 1 / ((1 + .3f * (x * x + y * y)) * (1 + diff.dot(diff) / (.00022f + c.dot(c) * .03f)));
        sum += light[j] * k;
        weight += k;
      }
    c = sum * (1 / weight);
    pixels[i * 3 + 0] = encode(c.x);
    pixels[i * 3 + 1] = encode(c.y);
    pixels[i * 3 + 2] = encode(c.z);
  }
  std::ofstream out(file, std::ios::binary);
  out.write(reinterpret_cast<const char*>(pixels.data()), pixels.size());
  if (!out) std::exit(1);
}
static void save(const char* file) {
  const int width = nx * 3 * tiles;
  std::vector<uint8_t> pixels(width * ny * 2 * tiles * 3);
  for (int i = 0; i < nx * ny * nz; i++) {
    int x = i % nx, y = (i / nx) % ny, z = i / (nx * ny);
    for (int k = 0; k < 6; k++) {
      // A small edge-aware filter removes Monte Carlo variance from enclosed probes.
      V c = probes[i * 6 + k], sum = c * 4;
      float weight = 4;
      for (int stride : {1, -1, nx, -nx, nx * ny, -nx * ny}) {
        int j = i + stride;
        if (j < 0 || j >= nx * ny * nz || std::abs(j % nx - x) > 1 || std::abs(j / nx % ny - y) > 1) continue;
        V other = probes[j * 6 + k], diff = other - c;
        float w = 1 / (1 + diff.dot(diff) / (.0008f + c.dot(c) * .032f));
        sum += other * w;
        weight += w;
      }
      c = sum * (1 / weight);
      int u = (z % tiles) * nx * 3 + (k % 3) * nx + x;
      int v = (z / tiles) * ny * 2 + (k / 3) * ny + y;
      int offset = (u + v * width) * 3;
      pixels[offset] = encode(c.x);
      pixels[offset + 1] = encode(c.y);
      pixels[offset + 2] = encode(c.z);
    }
  }
  std::ofstream out(file, std::ios::binary);
  out.write(reinterpret_cast<const char*>(pixels.data()), pixels.size());
  if (!out) std::exit(1);
}
int main(int argc, char** argv) {
  if (argc < 3) {
    std::fprintf(stderr, "Usage: irradiance street.bin probes.rgb [samples per probe] [ground.rgb]\n");
    return 1;
  }
  std::ifstream in(argv[1], std::ios::binary);
  float count = 0;
  in.read(reinterpret_cast<char*>(&count), sizeof(float));
  if (!in || count < 1 || count > 1024) return 1;
  lights.resize(int(count));
  in.read(reinterpret_cast<char*>(lights.data()), lights.size() * sizeof(Emitter));
  in.read(reinterpret_cast<char*>(sky), sizeof(sky));

  Surface face;
  while (in.read(reinterpret_cast<char*>(&face), sizeof(face))) faces.push_back(face);
  if (faces.empty()) return 1;
  std::printf("%zu emitters, %zu faces\n", lights.size(), faces.size());
  auto device = rtcNewDevice(nullptr);
  scene = rtcNewScene(device);
  auto geometry = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
  rtcSetSharedGeometryBuffer(geometry, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, faces.data(), 0,
                             sizeof(V), faces.size() * 4);
  auto* indices = static_cast<unsigned*>(rtcSetNewGeometryBuffer(
      geometry, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 3 * sizeof(unsigned), faces.size()));
  for (unsigned i = 0; i < faces.size(); ++i)
    for (unsigned j = 0; j < 3; j++) indices[i * 3 + j] = i * 4 + j;
  rtcCommitGeometry(geometry);
  rtcAttachGeometry(scene, geometry);
  rtcReleaseGeometry(geometry);
  rtcCommitScene(scene);
  int samples = argc > 3 ? std::max(1, std::atoi(argv[3])) : 384;
  bake(samples);
  save(argv[2]);
  if (argc > 4) ground(argv[4], std::max(16, samples / 4));
  rtcReleaseScene(scene);
  rtcReleaseDevice(device);
}

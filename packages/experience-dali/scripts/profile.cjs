// Illustrative storage accounting for the WebGL formats used by this page.
// Instrumentation is installed by Playwright only on the review page.
const { chromium } = require("playwright");
const path = require("node:path");
const url = (process.env.PORTAL || "http://localhost:5173") + "/@fs/" + path.join(__dirname, "review.html");
function allocations() {
  const api = WebGL2RenderingContext.prototype;
  const textures = new Map(),
    buffers = new Map(),
    targets = new Map();
  const bound = new Map(),
    unknown = new Set();
  let unit = api.TEXTURE0;
  function hook(name, inspect) {
    const original = api[name];
    api[name] = function (...args) {
      const answer = original.apply(this, args);
      inspect(...args);
      return answer;
    };
  }
  function bytes(format) {
    if ([api.RGBA16F, api.RG32F].includes(format)) return 8;
    if (format === api.RGBA32F) return 16;
    if (
      [
        api.RGBA8,
        api.RGBA,
        api.SRGB8_ALPHA8,
        api.DEPTH_COMPONENT24,
        api.DEPTH_COMPONENT32F,
        api.DEPTH24_STENCIL8,
      ].includes(format)
    )
      return 4;
    if (format === api.DEPTH_COMPONENT16) return 2;
    unknown.add(format);
    return 4;
  }
  // Target widths are distinct at the fixed test resolution. Count the
  // depth pass and the reflected view separately from the main camera.
  let pass = "other";
  let totals = {};
  hook("viewport", (_x, _y, w) => {
    pass = w === 2048 ? "shadow" : w === 510 || w === 440 ? "reflection" : w === 960 ? "main" : "other";
  });
  function count(mode, n, instances = 1) {
    if (mode === api.TRIANGLES) totals[pass] = (totals[pass] || 0) + (n * instances) / 3;
  }
  hook("drawArrays", (mode, first, n) => count(mode, n));
  hook("drawElements", (mode, n) => count(mode, n));
  hook("drawArraysInstanced", (mode, first, n, instances) => count(mode, n, instances));
  hook("drawElementsInstanced", (mode, n, type, offset, instances) => count(mode, n, instances));
  window.triangles = (frames) => {
    const result = Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, value / frames]));
    totals = {};
    return result;
  };
  hook("activeTexture", (v) => (unit = v));
  hook("bindTexture", (target, tex) => bound.set(target + ":" + unit, tex));
  hook("bindBuffer", (target, buf) => bound.set(target, buf));
  hook("bindRenderbuffer", (target, rb) => bound.set(target, rb));
  hook("bufferData", (target, input) => buffers.set(bound.get(target), input.byteLength ?? input));
  for (const method of ["texStorage2D", "texStorage3D"]) {
    hook(method, (target, levels, format, w, h, d = 1) => {
      let n = 0;
      for (let i = 0; i < levels; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * Math.max(1, d >> i);
      textures.set(
        bound.get(target + ":" + unit),
        n * bytes(format) * (target === api.TEXTURE_CUBE_MAP ? 6 : 1),
      );
    });
  }
  hook("renderbufferStorage", (t, f, w, h) => targets.set(bound.get(t), bytes(f) * w * h));
  hook("renderbufferStorageMultisample", (t, s, f, w, h) => targets.set(bound.get(t), s * bytes(f) * w * h));
  hook("deleteTexture", (t) => textures.delete(t));
  hook("deleteBuffer", (t) => buffers.delete(t));
  hook("deleteRenderbuffer", (t) => targets.delete(t));
  const total = (store) => [...store.values()].reduce((a, b) => a + b, 0) / 1048576;
  window.memory = () => ({
    textures: total(textures),
    renderbuffers: total(targets),
    buffers: total(buffers),
    unknown: [...unknown],
  });
}
(async () => {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    await page.addInitScript(allocations);
    await page.routeWebSocket("**/*", () => {});
    await page.goto(url);
    await page.waitForFunction(() => window.r);
    if (process.argv.includes("--ride")) {
      // Keep exposure, LOD and mirror history between consecutive frames.
      for (const [location, seconds, count] of [
        ["Descent", 96, 80],
        ["Grove", 125, 40],
      ]) {
        const frames = await page.evaluate(
          ([time, n]) => {
            const { trip } = window.r;
            trip.time = 0;
            trip.place("court");
            trip.toggle();
            window.shot(time - 0.3);
            window.shot(0.15);
            return Array.from({ length: n }, () => window.shot(0.15));
          },
          [seconds, count],
        );
        for (const frame of frames) console.log(JSON.stringify({ location, ...frame }));
      }
      return;
    }
    for (const [location, seconds] of [
      ["Courtyard", 0],
      ["Walk", 26],
      ["Ride", 91],
      ["Descent", 98],
      ["Last wall", 101],
      ["Panorama", 104],
      ["Reeds", 128],
      ["Fields", 175],
      ["Shore", 206],
      ["Pier", 271],
    ]) {
      const stats = await page.evaluate((time) => {
        const { trip } = window.r;
        trip.time = 0;
        trip.place("court");
        trip.toggle();
        const first = window.shot(time);
        window.shot(0.1);
        window.triangles(1);
        const frames = Array.from({ length: 6 }, () => window.shot(0.1));
        const mean = (k) => frames.reduce((sum, x) => sum + x[k], 0) / frames.length;
        return {
          device: first.device,
          ms: mean("ms"),
          samples: frames.map(({ ms }) => +ms.toFixed(2)),
          pose: [first.time, first.x, first.y, first.z, first.yaw, first.pitch],
          fps: 1000 / mean("ms"),
          triangles: mean("triangles"),
          calls: mean("calls"),
          textureCount: mean("textures"),
          byPass: window.triangles(frames.length),
          mib: window.memory(),
        };
      }, seconds);
      console.log(JSON.stringify({ location, ...stats }));
    }
  } finally {
    await browser.close();
  }
})();

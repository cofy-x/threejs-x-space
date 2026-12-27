// Review utility for a local Vite instance. Playwright is a separate tooling install.
const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path");
const [out, mode = "stills", from = "0", until = "9999"] = process.argv.slice(2);
const rate = 16;
const cuts = [
  [0, 9, 8],
  [38, 45, 5],
  [62, 70, 4],
  [74, 88, 10],
  [88, 101, 11],
  [101, 114, 11],
  [114, 126, 8],
  [126, 133, 7],
];
const frames = cuts.flatMap(([a, b, len]) =>
  Array.from({ length: rate * len }, (_, i) => Math.round(50 * (a + ((b - a) * i) / (rate * len))) / 50),
);
const url = process.env.REVIEW_URL ?? "http://localhost:5491/scripts/review.html";
const width = Number(process.env.WIDTH ?? (mode === "stills" ? 1920 : 1280));
// Measure immutable WebGL texture storage in the review page only. Include
// mip levels, but no driver padding, geometry, canvas backing stores or MSAA.
function countStorage() {
  const proto = WebGL2RenderingContext.prototype;
  const bytes = {
    R8: 1,
    RG8: 2,
    RGBA8: 4,
    SRGB8_ALPHA8: 4,
    R16F: 2,
    RG16F: 4,
    RGBA16F: 8,
    R32F: 4,
    RG32F: 8,
    RGBA32F: 16,
    DEPTH_COMPONENT16: 2,
    DEPTH_COMPONENT24: 4,
    DEPTH_COMPONENT32F: 4,
    DEPTH24_STENCIL8: 4,
  };
  const formats = new Map(Object.entries(bytes).map(([key, n]) => [proto[key], n]));
  const allocated = new Map();
  for (const name of ["texStorage2D", "texStorage3D"]) {
    const allocate = proto[name];
    proto[name] = function (...args) {
      allocate.apply(this, args);
      const [target, levels, format, w, h, d = 1] = args;
      const binding =
        target === this.TEXTURE_2D
          ? this.TEXTURE_BINDING_2D
          : target === this.TEXTURE_3D
            ? this.TEXTURE_BINDING_3D
            : null;
      if (!binding || !formats.has(format)) {
        console.warn("Storage uncounted", target, format);
        return;
      }
      let total = 0;
      for (let m = 0; m < levels; m++)
        total += Math.max(1, w >> m) * Math.max(1, h >> m) * Math.max(1, d >> m) * formats.get(format);
      allocated.set(this.getParameter(binding), total);
    };
  }
  const remove = proto.deleteTexture;
  proto.deleteTexture = function (texture) {
    allocated.delete(texture);
    remove.call(this, texture);
  };
  window.storageBytes = () => [...allocated.values()].reduce((a, b) => a + b, 0);
}

async function run() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width, height: (width * 9) / 16 } });
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().startsWith("Storage uncounted")) console.log(m.text());
  });
  page.on("pageerror", console.error);
  try {
    if (mode === "profile") await page.addInitScript(countStorage);
    const launch = Date.now();
    await page.goto(url, { timeout: 120000 });
    await page.waitForFunction(() => !!window.r, null, { timeout: 120000 });
    console.log("Init", Date.now() - launch);
    if (mode === "audio") {
      const download = page.waitForEvent("download", { timeout: 90000 });
      await page.evaluate(({ frames, rate }) => soundtrack(frames, rate), { frames, rate });
      await (await download).saveAs(path.join(out, "first-snow.s16le"));
      return;
    }
    async function save(name, dt, pose) {
      const [stats, data] = await page.evaluate(
        ([dt, pose]) => [shot(dt, pose), r.canvas.toDataURL("image/jpeg", 0.965)],
        [dt, pose],
      );
      fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from(data.split(",")[1], "base64"));
      console.log(name, JSON.stringify(stats));
    }
    if (mode === "frames") {
      await page.evaluate(() => walk.toggle());
      for (let i = +from; i < Math.min(+until, frames.length); i++) {
        const t = frames[i],
          delta = t - (i === +from ? 0 : frames[i - 1]);
        if (t > 126.6) {
          await page.evaluate((time) => {
            const q = Math.min(1, (time - 126.6) / 4.94);
            for (let k = 0; k < 6; k++) {
              const s = Math.max(0, q - (5 - k) * 0.0021),
                a = s * 53;
              r.window.stroke(
                0,
                505 + Math.cos(a) * Math.min(137, 275 * s),
                193 + Math.sin(a) * Math.min(91, 191 * s),
                time + k * 0.011,
              );
            }
          }, t);
        }
        await save(String(i).padStart(5, "0"), delta);
      }
      return;
    }
    if (mode === "route") {
      await page.evaluate(() => walk.toggle());
      let prev = 0;
      for (const time of [
        0, 2, 6, 7.1, 8, 9, 21, 39, 42, 45, 58, 67, 74, 77, 78.35, 79, 81, 83.8, 85.6, 87.6, 89, 91, 93, 95,
        97, 99, 101, 103, 104.8, 106, 109, 112, 114, 116, 119, 122, 124, 127,
      ]) {
        await save("time-" + time, time - prev);
        prev = time;
      }
      return;
    }
    if (mode === "profile") {
      const report = [];
      for (const [place, x, z, yaw] of [
        ["Lane", 0, 0, 0],
        ["Market", -0.52, -61.3, -0.55],
        ["Court", 20.85, -88.8, -0.34],
        ["Dinner", 20, -99.3, -0.51],
        ["Window", 17.99, -99, -3.14],
      ]) {
        const result = await page.evaluate(
          ([x, z, yaw]) => {
            const init = shot(0.04, { x, z, yaw, greeting: 12, pitch: -0.112 });
            const times = [];
            let stats;
            for (let j = 0; j < 10; j++) {
              const t = performance.now();
              stats = shot(0.05);
              if (j >= 2) times.push(performance.now() - t);
            }
            return { init, stats, times, bytes: storageBytes() };
          },
          [x, z, yaw],
        );
        const ms = result.times.reduce((a, b) => a + b) / result.times.length;
        report.push({ place, ms, fps: 1000 / ms, ...result });
        console.log(place, ms);
      }
      fs.writeFileSync(path.join(out, "profile.json"), JSON.stringify(report, null, 2));
      return;
    }
    const views = [
      [0, 0, 0.025, 0.037],
      [0.44, -5.82, 1.05, 0.22],
      [0.44, -3.51, -0.125, 0.33],
      [0.5, -2.02, 0.756, -0.448],
      [0.12, -7.26, 3.14, -1.03],
      [0.19, -9.18, 3.14, -0.31],
      [0.26, -10.7, -0.39, -0.44],
      [-0.56, -61.44, -0.635, -0.31],
      [0.06, -23, 0.27, 0.38],
      [24, -67, 0, 0.05],
      [24, -80.12, 0, 0.082],
      [24.17, -82.46, -0.113, -0.044],
      [24, -84.26, -0.04, 0.022],
      [20.94, -88.49, -0.268, 0.113],
      [22.02, -89.27, -0.55, 0.143],
      [21.3, -94.43, 0.194, -0.34],
      [19.97, -91.64, 0.713, -0.556],
      [18.01, -95.06, -0.2, 0.113],
      [20, -95.19, 0.017, 0.018],
      [20, -95.64, 0, -0.06],
      [20.14, -98.86, -0.11, -0.138],
      [20.17, -99.73, -0.58, -0.29],
      [19.09, -100.78, -1.095, -0.591],
      [17.92, -98.92, -3.14, 0.021],
      [17.92, -98.92, -3.14, 0.021],
      [21.6, -101.5, -2.725, 0.042],
      [21.67, -92.34, -0.25, 0.121],
      [20.08, -94.65, 2.72, 0.088],
    ];
    await page.evaluate(() => walk.toggle());
    for (let i = 0; i < views.length; i++) {
      const [x, z, yaw, pitch] = views[i];
      if (i === 1) {
        await page.keyboard.down("w");
        await page.evaluate(() => shot(8.7, undefined, false));
        await page.keyboard.up("w");
        await page.evaluate(() => r.walker().stop());
      }
      const pose = {
        x,
        z,
        yaw,
        pitch,
        height: z < -98 ? 1.866 : 1.638,
        direction: false,
        crouch: i === 4 || i === 16,
        seated: i === 25,
      };
      if (i === 7) pose.time = 15.17;
      if (i === 11) pose.openGate = true;
      if (i === 24) {
        await page.mouse.move(width * 0.28, width * 0.24);
        await page.mouse.down();
        for (let j = 0; j < 265; j++) {
          const a = j * 0.16;
          await page.mouse.move(
            width * (0.5 + (0.203 * Math.cos(a) * j) / 265),
            width * (0.28 + (0.123 * Math.sin(a) * j) / 265),
          );
        }
        await page.mouse.up();
      }
      const dt =
        {
          4: 0.65,
          5: 0.61,
          11: 0.345,
          12: 2,
          13: 0.21,
          14: 0.44,
          15: 0.76,
          16: 5.28,
          18: 1.03,
          19: 1.8,
          20: 5.8,
          25: 1,
          26: 1,
        }[i] ?? 0.06;
      await save(String(i + 1).padStart(2, "0"), dt, pose);
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

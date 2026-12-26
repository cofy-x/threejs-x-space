// Offline review driver. Install Playwright separately from the runtime packages.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const [folder, mode = "stills", start = "0", end = "2208"] = process.argv.slice(2);
const width = ["frames", "profile"].includes(mode) ? 1280 : 1920;
const base = process.env.REVIEW_URL ?? "http://localhost:5197/scripts/";
const views = [
  [0, 2.4, 0, 0.015],
  [0, 4.92, -0.06, -0.09],
  [-0.32, 8.37, 0.06, 0.071],
  [0.47, 10.24, 0.08, 0.81],
  [-0.62, 9.92, 1.19, 0.08],
  [0.2, 7.41, -1, -0.37],
  [-7, 30.05, 0.04, -0.012],
  [-6.72, 35.14, 1.55, -0.071],
  [0.22, 5.92, 0.14, -0.68],
  [0.48, 49.09, 0.34, 0.08],
  [-0.4, 50.25, 0.12, -0.06, 0],
  [-0.48, 50.28, 0.08, -0.11, 1.86],
  [-1.72, 57.92, -2.93, -0.061, 4.9],
  [-0.51, 50.55, 0.082, -0.12, 9.84],
  [0.18, 50.79, -0.52, -0.073, 12.88],
  [1.22, 51.28, -0.711, 0.104, 13.98],
  [2.61, 52.57, -0.65, -0.13, 17.16],
  [0.05, 80.33, 0.84, -0.414],
  [-0.92, 83.09, 3.32, -0.08, 24, 1.11],
  [1.23, 86.75, 3.05, -0.024],
  [0.22, 54.91, -1.57, -0.22, 13.23],
  [-0.49, 2.19, -0.23, -0.089],
  [0.67, 5.76, 0.18, 0.19],
];
const rate = 24;
async function main() {
  fs.mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
  try {
    const page = await browser.newPage({ viewport: { width, height: (width * 9) / 16 } });
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    page.on("pageerror", console.error);
    const now = Date.now();
    if (mode === "audio") {
      await page.goto(base + "soundtrack.html", { waitUntil: "domcontentloaded", timeout: 200000 });
      await page.waitForFunction(() => !document.querySelector("button").disabled, null, { timeout: 220000 });
      const download = page.waitForEvent("download");
      await page.locator("button").click();
      await (await download).saveAs(path.join(folder, "walk.s16le"));
      return;
    }
    await page.goto(base + "review.html", { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForFunction(() => !!window.step, null, { timeout: 90000 });
    if (mode === "profile") {
      const measurements = await page.evaluate((views) => {
        const canvas = document.querySelector("canvas");
        const gl = canvas.getContext("webgl2");
        const debug = gl.getExtension("WEBGL_debug_renderer_info");
        const pixel = new Uint8Array(4);
        const results = [];
        for (const index of [0, 7, 13, 18]) {
          const [x, s, yaw, pitch, event = -1, height = 1.62] = views[index];
          window.step(0, { x, z: -s, yaw, pitch, height, event: event > 0 ? 0 : -1, seated: index === 18 });
          window.advance(event > 0 ? event : 1);
          const times = [];
          let stats;
          for (let i = 0; i < 10; i++) {
            const start = performance.now();
            [stats] = window.step(1 / 24);
            // Include GPU completion, without JPEG readback or encoding.
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            if (i >= 2) times.push(performance.now() - start);
          }
          const ms = times.reduce((sum, n) => sum + n, 0) / times.length;
          const { calls, triangles, textures } = stats;
          results.push({ view: index + 1, ms, fps: 1000 / ms, calls, triangles, textures, times });
        }
        return {
          gpu: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
          size: [canvas.width, canvas.height],
          results,
        };
      }, views);
      const report = JSON.stringify(measurements, null, 2);
      fs.writeFileSync(path.join(folder, "profile.json"), report + "\n");
      console.log(report);
      return;
    }
    async function save(name, dt, pose, quality) {
      const [stats, jpeg] = await page.evaluate((args) => window.step(...args), [dt, pose, quality]);
      fs.writeFileSync(path.join(folder, name + ".jpg"), Buffer.from(jpeg.split(",")[1], "base64"));
      const { calls, triangles, event, x, z, time, seated } = stats;
      console.log(
        name,
        JSON.stringify({ calls, triangles, event, x, z, time, seated, elapsed: Date.now() - now }),
      );
    }
    if (mode === "frames") {
      const pre = Math.max(0, +start - 12);
      await page.evaluate(
        ([pre, rate]) => {
          window.walk.toggle();
          for (let i = 0; i < pre; i++) window.advance(1 / rate);
        },
        [pre, rate],
      );
      for (let i = pre; i < +start; i++) await page.evaluate((rate) => window.step(1 / rate), rate);
      for (let i = +start; i < +end; i++) await save(String(i).padStart(5, "0"), 1 / rate, {}, 0.943);
    } else {
      for (let i = +start; i < Math.min(views.length, +end); i++) {
        const [x, s, yaw, pitch, event = -1, height = 1.62] = views[i];
        await page.evaluate(() => window.walk.reset());
        if (event >= 0)
          await page.evaluate(
            ([x, s, event, seated]) => {
              window.step(0, { x, z: -s, time: 38.79, event: 0, seated });
              window.advance(event);
            },
            [x, s, event, i === 18],
          );
        await save(
          String(i + 1).padStart(2, "0"),
          0,
          { x, z: -s, yaw, pitch, event, height, time: event >= 0 ? 38.79 + event : 3 },
          0.97,
        );
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

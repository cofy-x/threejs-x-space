// Run against a local portal development server. Playwright is a review-only tool.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const [folder, mode = "profile", first = "0", last = "1140"] = process.argv.slice(2);
if (!folder) throw Error("Pass a destination directory outside the project.");
const origin = process.env.REVIEW_URL ?? "http://localhost:5173";
const source = "/@fs" + path.resolve(__dirname, "../src").split(path.sep).join("/");
const rate = 15;
const timeline = [
  [0, 0],
  [5, 9],
  [10, 20],
  [14, 31],
  [19, 46],
  [22, 52],
  [29, 59],
  [34, 64],
  [38, 73],
  [41, 80],
  [45, 98],
  [54, 113],
  [57, 121],
  [61, 127],
  [66, 132],
  [73, 147],
  [76, 150],
];
function sim(frame) {
  const seconds = frame / rate;
  for (let i = 1; i < timeline.length; i++) {
    const [a, x] = timeline[i - 1],
      [b, y] = timeline[i];
    if (seconds <= b) return x + ((seconds - a) * (y - x)) / (b - a);
  }
  return 150;
}
const poses = [
  ["01-Shelter", 0],
  ["02-Cafe", 0.3, 1.04, -0.048],
  ["03-Downpour", 3.9],
  ["04-Blades", 5.9, -0.43, 0.32],
  ["05-Asphalt", 7.35, -0.78, -0.52],
  ["06-Passing", 1.19, -1.14, -0.135],
  ["07-Alley", 20.1],
  ["08-Hill", 36.6, -0.31, 0.045],
  ["09-Headlights", 54.5],
  ["10-Pickup", 57.35],
  ["11-Door", 58.87],
  ["12-Boarding", 62.9],
  ["13-Beads", 76.8, 1.25, 0.012],
  ["14-Driver", 81.7],
  ["15a-Wet", 83],
  ["15b-Sweep", 83.8],
  ["16-Light", 91],
  ["17-Red", 101.1],
  ["18-Tram", 105.6],
  ["19-Harbour", 107.78],
  ["20-Clear", 109.09, -0.126, -0.012],
  ["21-Arrival", 121.6],
  ["22-Promenade", 146.8, -0.12, -0.03],
  ["23-Departure", 136.4, -0.71, -0.12],
  ["24-Ferry", 149, 0.07, -0.008],
];

// Additional close views are independent of the original 24 camera positions.
const details = [
  ["25-Diner", 1.8, 1.28, -0.31, -6.38, 1.29],
  ["26-Worker", 2, 1.79, -0.23, -6.4, 4.56],
  ["27-Pedestrian", 9.4, 0.12, -0.22, -5.31, 35.85],
  ["28-Driver", 17.2, -0.57, 0],
  ["29-RecordShop", 79.2, 1.31, 0.13],
  ["30-Facade", 2.4, -1.39, 0.435, -5.26, 10.4],
  ["31-Cinema", 73.7, 0.99, 0.17],
  ["32-Curb", 2.7, -0.82, -0.344, -5.46, 6.3],
];

async function renderAudio(page) {
  const samples = Array.from({ length: 1140 }, (_, i) =>
    JSON.parse(fs.readFileSync(path.join(folder, "logs", String(i).padStart(4, "0") + ".json"))),
  );
  const request = page.waitForEvent("download", { timeout: 120000 });
  await page.evaluate(
    async ({ samples, rate, source }) => {
      const { mixStreet } = await import(source + "/audio.ts");
      const context = new OfflineAudioContext(2, (48000 * samples.length) / rate, 48000);
      const scene = await mixStreet(context);
      for (const [i, state] of samples.entries()) {
        // A second simulation can round the boarding transition to a different frame.
        if ((state.mode === "ride" || state.mode === "park") && !state.inside)
          throw Error("Incomplete passenger state at frame " + i);
        scene.update(state, { radio: false, volume: 0.86, umbrella: true }, state.car, i / rate);
      }
      const rendered = await context.startRendering(),
        pcm = new Int16Array(rendered.length * 2);
      for (let c = 0; c < 2; c++) {
        const channel = rendered.getChannelData(c);
        for (let i = 0; i < rendered.length; i++)
          pcm[2 * i + c] = Math.min(1, Math.max(-1, channel[i])) * 32767;
      }
      const a = document.createElement("a");
      a.download = "street.s16le";
      a.href = URL.createObjectURL(new Blob([pcm]));
      a.click();
    },
    { samples, rate, source },
  );
  await (await request).saveAs(path.join(folder, "street.s16le"));
}

async function main() {
  const highResolution = mode === "stills" || mode === "details";
  const width = highResolution ? 1920 : 1280;
  fs.mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage({ viewport: { width, height: (width * 9) / 16 } });
    page.on("pageerror", console.error);
    await page.route("**/hk-review", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas><div></div>",
      }),
    );
    await page.goto(origin + "/hk-review");
    if (mode === "audio") return await renderAudio(page);
    await page.evaluate(async (source) => {
      const { start } = await import(source + "/runtime.ts");
      const noop = () => {};
      window.canvas = document.querySelector("canvas");
      window.run = start(
        canvas,
        document.querySelector("div"),
        { walking: noop, riding: noop, active: noop, ready: noop, prompt: noop, error: console.error },
        (fn) => (window.step = fn),
      );
    }, source);
    await page.waitForFunction(() => typeof window.step === "function");
    await page.waitForTimeout(500);
    await page.evaluate(() => run.toggle());
    const capture = async (name, dt, setup = {}) => {
      const { stats, jpeg } = await page.evaluate(
        ([dt, setup, quality]) => {
          step(dt, setup);
          return { stats: canvas.dataset.stats, jpeg: canvas.toDataURL("image/jpeg", quality).split(",")[1] };
        },
        [dt, setup, highResolution ? 0.97 : 0.93],
      );
      fs.writeFileSync(path.join(folder, name + ".jpg"), Buffer.from(jpeg, "base64"));
      return JSON.parse(stats);
    };
    if (mode === "frames") {
      for (const dir of ["frames", "logs"]) fs.mkdirSync(path.join(folder, dir), { recursive: true });
      const steps = Array.from({ length: Number(last) }, (_, i) => (i ? sim(i) - sim(i - 1) : 0));
      await page.evaluate(
        ({ steps, rate }) => {
          window.cue = (i) => {
            if (i === 61 * rate) run.interact();
            if (i === 66 * rate) run.toggle();
          };
          steps.forEach((d, i) => {
            cue(i);
            step(d, {}, true);
          });
        },
        { steps: steps.slice(0, Number(first)), rate },
      );
      for (let i = Number(first); i < Number(last); i++) {
        await page.evaluate((i) => cue(i), i);
        const id = String(i).padStart(4, "0");
        const stats = await capture("frames/" + id, steps[i]);
        fs.writeFileSync(path.join(folder, "logs", id + ".json"), JSON.stringify(stats));
      }
    } else if (mode === "stills") {
      for (const [name, seconds, yaw, pitch] of poses) {
        await page.evaluate(
          ([t, waitAtCafe]) => {
            run.reset();
            if (!waitAtCafe) run.toggle();
            if (t > 127) {
              step(127, {}, true);
              run.interact();
              step(5, {}, true);
              if (t >= 145) run.toggle();
              step(t - 132, {}, true);
            } else {
              const whole = Math.floor(t);
              for (let i = 0; i < whole; i++) step(1, {}, true);
              step(t - whole, {}, true);
            }
          },
          [seconds, name === "06-Passing"],
        );
        await capture(name, 0, yaw === undefined ? {} : { yaw, pitch, freeLook: true });
      }
    } else if (mode === "details") {
      for (const [name, seconds, yaw, pitch, x, s] of details) {
        await page.evaluate(
          ([name, seconds, fixed]) => {
            run.reset();
            if (fixed) return;
            if (name === "28-Driver") run.ride();
            else run.toggle();
            for (let i = 0; i < Math.floor(seconds); i++) step(1, {}, true);
            step(seconds - Math.floor(seconds), {}, true);
          },
          [name, seconds, x !== undefined],
        );
        const setup = { yaw, pitch, freeLook: true };
        if (x !== undefined) Object.assign(setup, { x, s, time: seconds });
        await capture(name, 0, setup);
      }
    } else if (mode === "profile") {
      const result = await page.evaluate(() => {
        const gl = canvas.getContext("webgl2");
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const result = {
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unreported",
          views: [],
        };
        const pixel = new Uint8Array(4);
        const frame = (dt) => {
          step(dt);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        };
        for (const t of [0, 20, 57, 68, 105, 147]) {
          run.reset();
          run.toggle();
          const until = t > 127 ? 127 : t;
          for (let i = 0; i < until; i++) step(1, {}, true);
          if (t > 127) {
            run.interact();
            step(5, {}, true);
            run.toggle();
            step(t - 132, {}, true);
          }
          frame(0);
          frame(0.04);
          const start = performance.now();
          for (let i = 0; i < 6; i++) frame(0.04);
          const elapsed = (performance.now() - start) / 6;
          result.views.push({ ...JSON.parse(canvas.dataset.stats), elapsed, fps: 1000 / elapsed });
        }
        return result;
      });
      console.table(result.views);
      console.log(result.renderer);
      fs.writeFileSync(path.join(folder, "profile.json"), JSON.stringify(result, null, 2));
    } else throw Error("Select frames, audio, stills, details or profile.");
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

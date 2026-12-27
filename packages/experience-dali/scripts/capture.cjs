// Start the Portal dev server first. See docs/review.md for the capture clock.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("Supply an external output directory.");
fs.mkdirSync(out, { recursive: true });
const url = (process.env.PORTAL || "http://localhost:5173") + "/@fs/" + path.join(__dirname, "review.html");
const rate = 24;
const timeline = [];
// Preserve every stretch of the route and spend the most screen time on
// entering the village, mounting, making the turn and approaching the pier.
for (const [from, to, seconds] of [
  [0, 8, 7],
  [8, 78, 12],
  [78, 87, 7],
  [87, 98, 6],
  [98, 112, 13],
  [112, 133, 5],
  [133, 249, 12],
  [249, 267, 10],
  [267, 318, 10],
]) {
  for (let i = 0; i < seconds * rate; i++) timeline.push(from + ((to - from) * i) / (seconds * rate));
}

async function run() {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on("pageerror", (e) => console.error(e));
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await page.routeWebSocket("**/*", () => {});
    await page.goto(url, { timeout: 120000 });
    await page.waitForFunction(() => window.r, null, { timeout: 120000 });
    const mode = process.argv[3];
    if (mode === "audio") {
      const pending = page.waitForEvent("download", { timeout: 240000 });
      await page.evaluate(([t, rate]) => window.soundtrack(t, rate), [timeline, rate]);
      await (await pending).saveAs(path.join(out, "wind.s16le"));
      return;
    }
    const part = Number(mode || 0),
      jobs = Number(process.argv[4] || 1);
    let first = Math.floor((timeline.length * part) / jobs),
      last = Math.floor((timeline.length * (part + 1)) / jobs);
    const file = (i) => path.join(out, String(i).padStart(5, "0") + ".jpg");
    while (first < last && fs.existsSync(file(first))) first++;
    if (first === last) return;
    await page.evaluate(() => window.ride.toggle());
    for (let i = Math.max(0, first - 6); i < last; i++) {
      if (i >= first && fs.existsSync(file(i))) continue;
      const [stats, image] = await page.evaluate(
        ([time, bell]) => {
          const dt = Math.max(0, time - window.r.trip.time);
          if (bell) window.r.bike.ring();
          const stats = window.shot(dt);
          return [stats, document.querySelector("canvas").toDataURL("image/jpeg", 0.94).split(",")[1]];
        },
        [timeline[i], timeline[i] >= 87 && timeline[i - 1] < 87],
      );
      if (i < first) continue;
      if (!stats.auto && stats.seat === 0 && stats.time < 250) throw Error("Tour stopped early.");
      fs.writeFileSync(file(i), Buffer.from(image, "base64"));
      console.log(JSON.stringify({ i, ...stats }));
    }
  } finally {
    await browser.close();
  }
}
void run();

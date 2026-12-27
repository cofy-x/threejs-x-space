const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("Supply an external output directory.");
const url = (process.env.PORTAL || "http://localhost:5173") + "/@fs/" + path.join(__dirname, "review.html");
fs.mkdirSync(out, { recursive: true });
// The fourth entry is an optional look adjustment. All moving viewpoints
// first integrate the tour from its beginning, including the coasting turn.
const views = [
  ["yard", 0],
  ["indigo", 0.41, { x: -0.45, z: 2.96, yaw: -0.81, pitch: -0.06 }],
  ["bougainvillea", 4.61, { yaw: 1.06, pitch: 0.25 }],
  ["shade", 26],
  ["gate", 5.9, { x: -0.45, z: -4.42, yaw: -0.26, pitch: 0.018 }],
  ["sky", 15, { pitch: 0.83 }],
  ["square", 81, { x: -3.25, z: -147.2, yaw: 0.66, pitch: -0.155 }],
  ["roadster", 81, { x: -2.47, z: -149.84, yaw: 1.38, pitch: -0.627 }],
  ["pedals", 87.5],
  ["lane", 91],
  ["approach", 94.5],
  ["turn", 99.71],
  ["gap", 100.21],
  ["wall", 101.32],
  ["panorama", 102.71],
  ["sun", 104.65],
  ["wind", 108.34],
  ["grove", 128],
  ["reeds", 131.5],
  ["erhai", 147, {}, -1.37],
  ["farms", 175],
  ["parked", 260, { x: 726.4, z: -260.2, yaw: 2.65, pitch: -0.19 }],
  ["shallows", 265, { x: 731, z: -264.3, yaw: -0.04, pitch: -0.92, seated: false, sit: 0 }],
  ["skiff", 263, { x: 727.16, z: -272, yaw: -0.91, pitch: -0.31 }],
  ["egrets", 108.05, { x: 38, z: -263.64, yaw: 0.74, head: 0, pitch: -0.06, mount: 0, bx: 30, bz: -252 }],
  ["cloud", 295],
  ["sunlight", 317],
  ["rest", 324],
  ["dog", 20.9, { pitch: -0.36 }, -0.47],
  ["workshop", 25, {}, -0.61],
  ["well", 58.5, {}, 0.59],
  ["pier", 259.7],
  ["freewheel", 96.8],
  ["eaves", 52, { pitch: 0.16 }, 0.67],
  ["canopy", 130.25, { pitch: 0.49 }, -0.39],
  ["reed-bed", 175, { pitch: -0.15 }, -0.92],
  ["shoreline", 142.67, { pitch: 0.02 }, -0.57],
  ["moorings", 266, { yaw: 0.84, pitch: -0.22 }],
];
async function run() {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on("pageerror", (e) => console.error(e));
    await page.routeWebSocket("**/*", () => {});
    await page.goto(url, { timeout: 120000 });
    await page.waitForFunction(() => window.r, null, { timeout: 120000 });
    let i = 0;
    for (const [label, time, pose, pan] of views) {
      i++;
      if (process.argv[3] && !process.argv.slice(3).includes(label)) continue;
      const [metrics, raw] = await page.evaluate(
        ({ time, pose, pan, label }) => {
          const { trip: t } = window.r;
          t.time = 0;
          t.place("court");
          t.toggle();
          if (label === "egrets") {
            window.shot(106.1);
            window.shot(1.25);
          }
          window.shot(time - t.time, null, false);
          if (pan) t.yaw += pan;
          const info = window.shot(0, pose || {});
          return [info, document.querySelector("canvas").toDataURL("image/jpeg", 0.965).split(",")[1]];
        },
        { time, pose, pan, label },
      );
      fs.writeFileSync(
        path.join(out, String(i).padStart(2, "0") + "-" + label + ".jpg"),
        Buffer.from(raw, "base64"),
      );
      console.log(JSON.stringify({ label, ...metrics }));
    }
  } finally {
    await browser.close();
  }
}
void run();

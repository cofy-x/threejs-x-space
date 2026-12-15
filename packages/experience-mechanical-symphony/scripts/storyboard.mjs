import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review } from "./browser.mjs";

// The head, middle and tail of every actual cut, plus the opening journey.
// Portrait and landscape lenses have different camera paths on the same dolly.
const browser = await launch();
const output = process.argv[2];
if (!output) throw Error("Choose a directory for the contact sheets");
await mkdir(output,{ recursive: true });
const selected = process.argv.slice(3);
const portrait = process.env.OPUS_PORTRAIT === "1";
const all = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const width = portrait ? 390 : 672, height = portrait ? 844 : 378;
try {
  for (const piece of selected.length ? selected : all) {
    const page = await review(browser,piece,{ width,height,quality: "balanced" });
    for (const section of ["opening","score"]) {
      const sheet = await page.evaluate(async ({ section, piece, portrait })=>{
        const { sample, canvas, study, cues, openingAt } = window.review;
        const shots = [];
        if (section === "opening") {
          for (let i=0; i<=24; i++) {
            const position = i/24;
            shots.push({ label: (100*position).toFixed(1)+"%", ...openingAt(position) });
          }
        } else {
          for (const cue of cues.filter(c=>c.piece===piece)) {
            if (!study.shots[cue.shot]) throw Error(piece+" missing lens "+cue.shot);
            for (const fraction of [0,.5,1]) {
              const time = cue.start + (cue.end - cue.start - 1/60)*fraction;
              shots.push({ label: time.toFixed(2)+"  "+cue.shot, time, speed: 1, playing: true, concert: true });
            }
          }
        }
        if (study.ready) {
          sample(shots[0]);
          await study.ready();
        }
        const target = document.createElement("canvas");
        const cols = section === "opening" ? 5 : (portrait ? 6 : 3);
        const w = portrait ? 190 : 352, h = portrait ? 411 : 198, gap = 24;
        target.width = w*cols;
        target.height = Math.ceil(shots.length/cols)*(h+gap);
        const ctx = target.getContext("2d",{ alpha: false });
        ctx.imageSmoothingQuality = "high";
        ctx.font = "14px monospace";
        ctx.fillStyle = "#f8e4cc";
        for (const [i,item] of shots.entries()) {
          const x = (i % cols)*w, y = Math.floor(i/cols)*(h+gap);
          const stats = sample({ ...item, dt: 1/60, interval: 1/60 });
          if (stats.triangles < 12 || !Number.isFinite(stats.focus)) throw Error("Invalid pose "+item.label);
          ctx.drawImage(canvas,x,y,w,h);
          ctx.fillText(item.label,x+8,y+h+16);
        }
        return { count: shots.length, jpg: target.toDataURL("image/jpeg",.95).split(",")[1] };
      },{ section, piece, portrait });
      const suffix = portrait ? "-portrait" : "";
      await writeFile(resolve(output,piece+"-"+section+suffix+".jpg"),Buffer.from(sheet.jpg,"base64"));
      console.log(piece,section,sheet.count);
    }
    await page.close();
  }
} finally { await browser.close(); }

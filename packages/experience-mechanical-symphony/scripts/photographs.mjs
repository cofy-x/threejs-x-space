import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review } from "./browser.mjs";

// Exposure book. The main photographs are UHD, and technical illustrations
// use the same physical shutter and optics on a 2560 × 1440 gate.
const exposures = {
  turbofan:   { time:.285, part:"compressor", details:["intake","interior","exhaust","service"] },
  v12:        { time:.695, part:"pistons", details:["intake","timing","crank","valves"] },
  tourbillon: { time:2.75, part:"escape", details:["jewel","back","train","hands"] },
  projector:  { time:2, part:"shutter", details:["shutter","reel","gate","screen"] },
  loom:       { time:10.171, part:"shuttle", details:["cards","shuttle","fabric"] },
  hummingbird:{ time:8.125, part:"drum", details:["drum","flight","wing","contact"] },
};
const folder = process.argv[2];
if (!folder) throw Error("Supply an output directory");
const selected = process.argv.slice(3);
const requested = process.env.OPUS_PLATES?.split(",");
const browser = await launch();
try {
  for (const piece of selected.length ? selected : Object.keys(exposures)) {
    const page = await review(browser,piece);
    const path = resolve(folder,piece);
    await mkdir(path,{ recursive:true });
    const { time, part, details } = exposures[piece];
    const options = piece==="projector" ? { film:3 } : {};
    const shoot = async (title,shot,fields={},width=3840,height=2160)=>{
      if (requested && !requested.includes(title)) return;
      const image = await page.evaluate(async fields=>{
        const { sample, study, canvas, renderer } = window.review;
        const kind = fields.shot;
        if (!study.shots[kind]) throw Error("Missing lens "+kind);
        if (fields.mode==="follow") {
          fields.selected ??= study.parts[Math.floor(study.parts.length*.5)].id;
          if (!study.parts.some(p=>p.id===fields.selected)) throw Error("Missing part "+fields.selected);
        }
        if (study.ready) {
          sample({ ...fields,width:640,height:360 });
          await study.ready();
        }
        const stats = sample(fields);
        const gl = renderer.getContext();
        if (gl.isContextLost() || gl.getError() || !Number.isFinite(stats.focus)) throw Error("Invalid photograph "+kind);
        return canvas.toDataURL("image/png").split(",")[1];
      },{ width,height,time,shot,options,...fields });
      const file = Buffer.from(image,"base64");
      if (file.readUInt32BE(16)!==width || file.readUInt32BE(20)!==height) throw Error("Incorrect image dimensions");
      await writeFile(resolve(path,title+".png"),file);
      console.log(piece,title,width,height,file.length);
    };
    await shoot("hero","hero");
    await shoot("macro","macro");
    await shoot("portrait","hero",{},2160,3840);
    for (const shot of details) {
      const moment = shot==="contact" ? 10.625 : shot==="interior" ? 76.65 : time;
      await shoot(shot,shot,{ time:moment });
    }
    await shoot("explode","explode",{ explode:1 },2560,1440);
    await shoot("section","section",{},2560,1440);
    await shoot("follow","hero",{ mode:"follow",selected:part },2560,1440);
    await shoot("engineering","hero",{ effects:false,view:{ auto:false } },2560,1440);
    await page.close();
  }
} finally { await browser.close(); }

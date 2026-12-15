import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review } from "./browser.mjs";

// Review the actual assembly nodes and detect empty isolation shots.
const browser = await launch();
const output = process.argv[2];
const portrait = process.env.OPUS_PORTRAIT === "1";
const time = Number(process.env.OPUS_TIME ?? .837);
const spread = Number(process.env.OPUS_SPREAD ?? .87);
if (output) await mkdir(output,{ recursive: true });
const requested = process.argv.slice(3);
const all = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
try {
  for (const piece of requested.length ? requested : all) {
    const page = await review(browser,piece,{
      width: portrait ? 390 : 576, height: portrait ? 844 : 324, quality: "balanced",
    });
    const results = await page.evaluate(({ portrait,time,spread })=>{
      const { study, sample, canvas } = window.review;
      const views = [];
      const target = document.createElement("canvas");
      const cols = portrait ? 6 : 4;
      const w = portrait ? 182 : 320, h = portrait ? 394 : 180, gap = 24;
      target.width = w*cols;
      target.height = Math.ceil(study.parts.length*2/cols)*(h+gap);
      const ctx = target.getContext("2d",{ alpha: false, willReadFrequently: true });
      ctx.font = portrait ? "12px monospace" : "14px monospace";
      ctx.fillStyle = "#f8e4cc";
      for (const part of study.parts) for (const solitary of [false,true]) {
        const i = views.length;
        const x = (i % cols)*w, y = Math.floor(i/cols)*(h+gap);
        const shot = solitary ? "explode" : "hero";
        const stats = sample({
          shot, mode: solitary ? "explode" : "follow", explode: solitary ? spread : 0, selected: part.id,
          view: { isolate: solitary }, time,
        });
        ctx.drawImage(canvas,x,y,w,h);
        // Triangle counts include out-of-frame geometry. Look for local
        // contrast inside the photographed area before adding its caption.
        const pixels = ctx.getImageData(x,y,w,h).data;
        let edges = 0;
        for (let row=1; row<h; row++) for (let col=1; col<w; col++) {
          const i = 4*(row*w+col)+1;
          if (Math.abs(pixels[i]-pixels[i-4])>12 || Math.abs(pixels[i]-pixels[i-4*w])>12) edges++;
        }
        ctx.fillText(part.id + (solitary ? " · isolated" : ""),x+8,y+h+16);
        views.push({ name: part.id, solitary, edges, triangles: stats.triangles, focus: stats.focus });
      }
      return { views, file: target.toDataURL("image/jpeg",.92) };
    },{ portrait,time,spread });
    if (output) {
      const jpg = Buffer.from(results.file.split(",")[1],"base64");
      await writeFile(resolve(output,piece+(portrait ? "-parts-portrait.jpg" : "-parts.jpg")),jpg);
    }
    for (const item of results.views) if (item.triangles<12 || item.edges<50 || !Number.isFinite(item.focus)) {
      throw Error(piece+" "+JSON.stringify(item));
    }
    console.log(piece,results.views.length,"views, minimum edge count",Math.min(...results.views.map(v=>v.edges)));
    await page.close();
  }
} finally {
  await browser.close();
}

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review, root } from "./browser.mjs";

// Four original shorts for the film gate. Each 64-frame loop occupies a
// single 3072 × 1728 atlas. Every cell is a 2× supersampled WebGL exposure.
const directory = process.env.OPUS_ART ? resolve(process.env.OPUS_ART,"projector") : resolve(root,"src/assets/projector");
const browser = await launch();
await mkdir(directory,{ recursive: true });
try {
  const requested = process.argv.slice(2);
  for (const piece of requested.length ? requested : ["turbofan","v12","tourbillon","hummingbird"]) {
    const page = await review(browser,piece,{ width: 768, height: 432 });
    const image = await page.evaluate(id=>{
      const { canvas, sample, study } = window.review;
      const strip = document.createElement("canvas");
      strip.width = 3072;
      strip.height = 1728;
      const ctx = strip.getContext("2d", { alpha: false });
      ctx.imageSmoothingQuality = "high";
      const shot = id === "turbofan" ? "cover" : id === "v12" ? "intake" : id === "hummingbird" ? "flight" : "macro";
      if (id === "hummingbird") sample({ shot,time:8.875 });
      const initial = structuredClone(study.shots[shot]);
      for (let i=0; i<64; i++) {
        const u = i/64, a = u*Math.PI*2;
        const lens = initial.lens * (.95 + .055 * Math.cos(a));
        const eye = [...initial.eye];
        eye[0] += (id==="v12" ? .56 : .23)*Math.sin(a);
        eye[1] += .12*Math.cos(a);
        const override = { ...initial, eye, lens };
        const time = id === "hummingbird" ? 8.125 + u*1.5 : (id === "turbofan" ? 4 : 2)*u;
        sample({ time, shot, override, lightSweep: .32*Math.sin(a) });
        ctx.drawImage(canvas,(i%8)*384,Math.floor(i/8)*216,384,216);
      }
      return strip.toDataURL("image/webp",.78).split(",")[1];
    },piece);
    const buffer = Buffer.from(image,"base64");
    await writeFile(resolve(directory,piece+".webp"),buffer);
    console.log(piece,buffer.length,"bytes");
    await page.close();
  }
} finally {
  await browser.close();
}

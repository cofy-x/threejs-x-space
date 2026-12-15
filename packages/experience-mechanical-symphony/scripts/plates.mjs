import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review, root } from "./browser.mjs";

// Small, real photographs for the printed chapter index, initial load and Portal.
const directory = process.env.OPUS_ART ? resolve(process.env.OPUS_ART,"plates") : resolve(root,"src/assets/plates");
const portal = process.env.OPUS_ART ? resolve(process.env.OPUS_ART,"opus.webp") : resolve(root,"../../apps/portal/public/opus.webp");
const moments = { turbofan: .278, v12: .63, tourbillon: .5, projector: 2, loom: 10.035, hummingbird: 8.125 };
const browser = await launch();
await mkdir(directory,{ recursive: true });
const ids = process.argv.slice(2);
try {
  for (const id of ids.length ? ids : Object.keys(moments)) {
    const page = await review(browser,id);
    const plate = async (filename,width,height,fields,quality=.87) => {
      const image = await page.evaluate(({ width,height,fields,quality })=>{
        const { sample, canvas } = window.review;
        sample({ width,height, ...fields });
        return canvas.toDataURL("image/webp",quality).split(",")[1];
      },{ width,height,fields,quality });
      const data = Buffer.from(image,"base64");
      console.log(filename,data.byteLength);
      await writeFile(resolve(directory,filename),data);
    };
    await plate(id+".webp",1440,810,{ shot: "hero",time: moments[id] });
    if (id==="turbofan") {
      await plate("dawn.webp",1152,720,{ shot: "cover" },.76);
      await plate("dawn-portrait.webp",540,1168,{ shot: "cover" },.77);
    }
    if (id==="tourbillon") {
      await plate(portal,1400,1080,{
        shot:"hero", time: 2.75, view: { lens: 66, ev: .09 },
      },.87);
    }
    await page.close();
  }
} finally { await browser.close(); }

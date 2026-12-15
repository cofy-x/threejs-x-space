// Check both ends of the dissolve in the live WebGL pipeline, including
// precision fallback and resource release after a seek out of the opening.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { launch, review } from "../browser.mjs";

const folder = process.argv[2];
if (folder) await mkdir(folder,{recursive:true});
const browser = await launch();
try {
  for (const quality of ["high","performance"]) {
    const viewport = {width:960,height:540};
    const context = await browser.newContext({viewport});
    if (quality==="performance") await context.addInitScript(()=>{
      const native = WebGL2RenderingContext.prototype.getExtension;
      WebGL2RenderingContext.prototype.getExtension = function (name) {
        return /color_buffer_(half_)?float/i.test(name) ? null : native.call(this,name);
      };
    });
    const page = await review(context,"v12",{quality,...viewport});
    const {records,frames,disposed} = await page.evaluate(async ()=>{
      const {canvas, sample, openingAt, study, renderer, display} = window.review;
      const film = document.createElement("canvas");
      film.width = 320;
      film.height = 180;
      const ctx = film.getContext("2d",{willReadFrequently:true});
      const records = [], frames = {};
      let last, pixels;
      const gl = renderer.getContext();
      sample({...openingAt(0), dt:1/60, interval:1/60, immediate:true, still:false});
      let links = 0;
      const link = gl.linkProgram;
      gl.linkProgram = function(program) {
        links++;
        return link.call(this,program);
      };
      for (const frame of [
        988,989,990,991,992,993,994,995,996,997,1000,1052,1111,1112,1113,1114,1115,
        1200,1343,1344,1345,1346,1347,1403,1459,1460,1461,1462,1463,1464,1465,1466,
        1499,1052,1499,
      ]) {
        const adjacent = frame===last+1;
        const metrics = sample({
          ...openingAt((frame-660)/840), dt:1/60, interval:1/60, immediate:!adjacent, still:false,
        });
        ctx.drawImage(canvas,0,0,320,180);
        const rgb = ctx.getImageData(0,0,320,180).data;
        let sum = 0, diff = 0;
        for (let i=0; i<rgb.length; i+=4) {
          sum += .2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2];
          if (adjacent) for (let j=i; j<i+3; j++) diff += Math.abs(rgb[j]-pixels[j]);
        }
        const {textures,geometries,calls} = metrics;
        if (gl.isContextLost() || gl.getError()) throw Error("WebGL failed at frame "+frame);
        records.push({
          frame,weight:study.reveal.weight, textures, geometries, calls, links, luma:sum/57600,
          delta:adjacent ? Math.abs(sum/57600-records.at(-1).luma) : null,
          difference:adjacent ? diff/(57600*3) : null,
        });
        if (frame>=991 && frame<=996) frames[frame] = canvas.toDataURL().split(",")[1];
        last = frame;
        pixels = rgb;
      }
      // Leave the chapter halfway through a dissolve, including both depth
      // textures. The renderer must be able to discard everything at once.
      sample({...openingAt(.47),immediate:true});
      display.dispose();
      await Promise.resolve(); // shared finish textures are released by their loading promise
      return {records,frames,disposed:{...renderer.info.memory}};
    });
    if (folder) {
      await writeFile(join(folder,quality+".json"),JSON.stringify(records,null,2)+"\n");
      for (const [frame,data] of Object.entries(frames)) {
        await writeFile(join(folder,quality+"-"+frame+".png"),Buffer.from(data,"base64"));
      }
    }
    console.log(quality,"after mid-transition disposal",disposed);
    assert.equal(disposed.geometries,0);
    assert.equal(disposed.textures,0);
    const crossing = records.find(r=>r.frame===994);
    const active = records.filter(r=>r.weight>0);
    const single = records.filter(r=>!r.weight);
    console.log(quality,crossing,"textures",active[0].textures,"→",single.at(-1).textures);
    // Motion blur differs across the two presets. Measure the excess change
    // over the local rate of cam motion on either side of the transition.
    const previous = records.find(r=>r.frame===993), next = records.find(r=>r.frame===995);
    const baseline = (previous.difference+next.difference)/2;
    assert.ok(crossing.delta < 3 && crossing.difference < 1.2*baseline,"Cover flashes as the cams appear");
    assert.ok(records.every(r=>r.luma>3 && r.luma<248 && r.delta<10));
    assert.ok(single.every(r=>r.textures===single.at(-1).textures));
    assert.ok(active.every(r=>r.textures===single.at(-1).textures+4));
    assert.equal(records.at(-1).weight,0);
    assert.equal(records.at(-1).links,0,"A shader was linked after the opening began");
    await context.close();
  }
} finally { await browser.close(); }

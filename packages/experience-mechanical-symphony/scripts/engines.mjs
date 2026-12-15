import { firefox, webkit } from "playwright";
import { exhibition, file, launch, offline } from "./browser.mjs";
import { strict as assert } from "node:assert";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import "./register.mjs";

const { pieces } = await import("../src/contract.ts");
const [output, ...engines] = process.argv.slice(2);
if (!output) throw Error("Provide a directory for the browser proofs.");
await mkdir(output,{recursive:true});
const mobile = process.env.OPUS_TOUCH === "1";
const limited = process.env.OPUS_LIMITED === "1";
const [width,height] = (process.env.OPUS_SIZE ?? (mobile?"390x844":"1024x700")).split("x").map(Number);
const location = exhibition+"?piece=";

async function run(name) {
  const engine = { firefox, webkit }[name];
  if (name!=="chromium" && !engine) throw Error("Unknown browser "+name);
  const browser = name==="chromium" ? await launch() : await engine.launch({
    headless: process.env.OPUS_HEADLESS==="1",
    ...(name==="firefox" ? { firefoxUserPrefs: { "webgl.force-enabled": true } } : {}),
  });
  try {
    const page = await browser.newPage({
      viewport:{width,height}, reducedMotion:"reduce", hasTouch:mobile,
      isMobile: mobile && name!=="firefox", deviceScaleFactor:1,
    });
    page.setDefaultTimeout(90000);
    if (limited) await page.addInitScript(()=>{
      // A WebGL 2 display without renderable floating-point colors can
      // still sample the stage panorama. Exercise both missing extensions.
      const gl = WebGL2RenderingContext.prototype;
      const get = gl.getExtension, list = gl.getSupportedExtensions;
      const available = s=>!s.toLowerCase().startsWith("ext_color_buffer_");
      gl.getSupportedExtensions = function(){ return list.call(this)?.filter(available); };
      gl.getExtension = function(name){ return available(name) ? get.call(this,name) : null; };
      // Model a disconnected audio output on the first attempt only.
      if (location.href.endsWith("?piece=turbofan")) {
        const resume = AudioContext.prototype.resume;
        AudioContext.prototype.resume = function(){
          AudioContext.prototype.resume = resume;
          return new Promise(()=>{});
        };
      }
    });
    const errors = [];
    await offline(page,errors);
    const log = { name, version:browser.version(), width, height, touch:mobile, limited, offline:!!file, captures:[], errors };
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if (m.type()==="error") errors.push(m.text().slice(0,480));});
    const button = label => page.getByRole("button",{name:label,exact:true}).first();
    const click = label => mobile ? button(label).tap() : button(label).click();
    const draw = async()=>{
      await page.waitForSelector(".opus:not(.is-loading)");
      assert.equal(await page.locator(".op-failure").count(),0,await page.locator(".opus").innerText());
      await page.evaluate(async()=>{
        await document.fonts.ready;
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      });
      assert.equal(await page.locator("canvas").count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false);
    };
    const prefix = name+"-"+width+"x"+height+(limited?"-limited":"");
    for (const id of [...pieces,"finale"]) {
      if (file) await page.goto("about:blank");
      const response = await page.goto(location+id);
      if (!file) assert.equal(response?.status(),200);
      await draw();
      const stillPacked = file ? await page.locator("script[data-type='model/gltf-binary']").count() : undefined;
      if (file && id!=="finale") assert.equal(stillPacked,5,"Only the selected model should be unpacked");
      await button("Play").waitFor();
      const metrics = await page.locator("canvas").evaluate(canvas=>{
        const gl = canvas.getContext("webgl2");
        const probe = document.createElement("canvas");
        probe.width = 124; probe.height = 80;
        const two = probe.getContext("2d");
        two.drawImage(canvas,0,0,124,80);
        const pixels = two.getImageData(0,0,124,80).data;
        let total = 0, square = 0;
        for (let i=0; i<pixels.length; i+=4) {
          const value = .2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
          total += value; square += value*value;
        }
        const count = pixels.length/4;
        return {
          renderer:gl.getParameter(gl.RENDERER),
          hdr:!!gl.getExtension("EXT_color_buffer_float"),
          width:canvas.width,height:canvas.height,
          mean:+(total/count).toFixed(2), deviation:+Math.sqrt(square/count-(total/count)**2).toFixed(2),
          glError:gl.getError(),
        };
      });
      const filename = prefix+"-"+id+".jpg";
      await page.screenshot({path:resolve(output,filename),quality:92,type:"jpeg"});
      console.log(name,id,metrics.width,metrics.height,"mean",metrics.mean,"deviation",metrics.deviation,"GL",metrics.glError);
      if (errors.length) console.error(errors.slice(0,3));
      assert.ok(metrics.mean>4 && metrics.deviation>7);
      assert.equal(metrics.glError,0);
      assert.equal(errors.length,0);
      if (limited) {
        assert.equal(metrics.hdr,false);
        if (id==="turbofan") {
          await click("Enable sound");
          await page.getByRole("status").filter({ hasText:"Check your audio output" }).waitFor({timeout:12000});
          await button("Enable sound").waitFor();
          console.log("Audio output timed out and returned control to the visitor.");
        }
      }
      await click("Enable sound");
      await button("Mute sound").waitFor();
      await click("Play");
      await page.waitForFunction(()=>Number(document.querySelector(".op-timeline input")?.value)>0);
      await click("Pause");
      await click("Mute sound");
      if (id === "finale") {
        await click("Mixer");
        await click("Solo Life");
      } else {
        await click("Mechanism");
        await click("Section");
        await page.getByRole("slider",{name:"Cut angle"}).press("ArrowRight");
        await click("Close panel");
      }
      await draw();
      assert.equal(await page.locator("canvas").evaluate(el=>el.getContext("webgl2").getError()),0);
      assert.deepEqual(errors,[]);
      log.captures.push({id,filename,stillPacked,...metrics});
      await writeFile(resolve(output,prefix+".json"),JSON.stringify(log,null,2)+"\n");
    }
    if (file) {
      // Enter the local document exactly as on a double click. This visit
      // checks its hash router, the embedded index and the moving dissolve.
      await page.goto("about:blank");
      await page.emulateMedia({reducedMotion:"no-preference"});
      await page.goto(exhibition.split("#")[0]);
      await draw();
      assert.equal(await page.locator(".op-back").isVisible(),false);
      const photograph = async label=>{
        const filename = prefix+"-"+label+".jpg";
        await page.screenshot({path:resolve(output,filename),quality:92,type:"jpeg"});
        assert.equal(await page.locator("canvas").evaluate(el=>el.getContext("webgl2").getError()),0);
        return filename;
      };
      const settled = selector=>page.locator(selector).evaluate(async node=>{
        await Promise.all(node.getAnimations().map(a=>a.finished));
      });
      await settled(".op-title");
      const prologue = await photograph("prologue");
      assert.equal(await page.evaluate(()=>window.unpackedModels.length),1);
      await click("Chapters");
      await click("Pulse");
      await page.waitForFunction(()=>{
        const thumbs = document.querySelectorAll(".op-index img");
        return thumbs.length===7 && [...thumbs].every(img=>img.naturalWidth>0);
      });
      assert.equal(await page.locator(".op-interface").isVisible(),false);
      await settled(".op-index");
      await settled(".op-plate");
      const index = await photograph("index");
      await page.locator(".op-inline-link").click();
      await page.waitForURL(u=>u.hash==="#/?piece=v12");
      await draw();
      const skip = button("Skip opening");
      await skip.waitFor();
      await page.waitForTimeout(6400);
      const entering = await photograph("entering");
      await skip.waitFor({state:"detached"});
      const complete = await photograph("complete");
      const models = await page.evaluate(()=>window.unpackedModels.map(item=>item.file));
      assert.equal(models.length,2);
      await page.goBack();
      await page.waitForSelector(".op-prologue");
      await draw();
      assert.equal(await page.evaluate(()=>window.unpackedModels.length),2);
      assert.deepEqual(errors,[]);
      log.journey = {prologue,index,entering,complete,models,returned:true};
      await writeFile(resolve(output,prefix+".json"),JSON.stringify(log,null,2)+"\n");
      console.log(name,"prologue, index, V12 opening and return passed.");
    }
    console.log(name,log.version,width+"x"+height,"all seven entries passed.");
  } finally { await browser.close(); }
}
for (const name of engines.length ? engines : ["firefox","webkit","chromium"]) await run(name);

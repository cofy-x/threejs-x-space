import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch } from "./browser.mjs";

// Leave the mechanical clock stopped. Only the assembly, camera and lighting
// may move. Capture the live canvas before, during and after a complete tour.
const site = (process.env.OPUS_SITE ?? "http://127.0.0.1:4177/threejs-x-space").replace(/\/$/,"");
const base = site+"/experiences/mechanical-symphony";
const output = process.argv[2];
if (output) await mkdir(output,{recursive:true});
const pieces = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const requested = process.env.OPUS_PIECES?.split(",") ?? pieces;
assert.ok(requested.length && requested.every(id=>pieces.includes(id)),"Unknown study");
const browser = await launch();
try {
  const page = await browser.newPage({ viewport:{width:1280,height:800}, reducedMotion:"no-preference" });
  const log = [], errors = [];
  page.on("pageerror", e=>errors.push(e.message));
  page.on("console", m=>{ if (m.type()==="error") errors.push(m.text().slice(0,240)); });
  page.on("request", r=>{
    const url = new URL(r.url());
    if (/^https?:$/.test(url.protocol) && url.origin!==new URL(site).origin) errors.push(url.href);
  });
  const button = name=>page.getByRole("button",{name,exact:true}).first();
  const click = name=>button(name).click({timeout:8000});
  const elapsed = t=>page.evaluate(start=>(performance.now()-start)/1000,t);
  // The camera integrates at most 120 ms per update. On a software renderer
  // two seconds can be shorter than the transition in display updates.
  // Allow another 420 ms for the final exposure once the view rests.
  const settle = ()=>page.evaluate(()=>new Promise(resolve=>{
    const start=performance.now();
    let frames=0;
    function check(now) {
      if (++frames>=24 && now-start>=2450) resolve();
      else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  }));
  async function capture(id,stage) {
    const { bytes,playhead,time,size,delta } = await page.evaluate(index=>{
      const surface = document.querySelector("canvas");
      const image = document.createElement("canvas");
      image.width=840;
      image.height=525;
      const ctx = image.getContext("2d",{alpha:false});
      ctx.drawImage(surface,0,0,image.width,image.height);
      const bytes = image.toDataURL("image/jpeg",.92).split(",")[1];
      // Compare downsampled colors to allow small discrepancies from grain,
      // dynamic resolution, smooth motion and exposure settling.
      const sample = document.createElement("canvas");
      sample.width=96;
      sample.height=60;
      const small = sample.getContext("2d",{alpha:false});
      small.drawImage(image,0,0,96,60);
      const pixels = small.getImageData(0,0,96,60).data;
      if (index===0) window.assemblyPixels=pixels;
      let change=0;
      for (let i=0;i<pixels.length;i++) change+=Math.abs(pixels[i]-window.assemblyPixels[i]);
      return { bytes,playhead:document.querySelector(".op-timeline input").valueAsNumber,
        time:performance.now(),size:[surface.width,surface.height],delta:change/(96*60*3) };
    },stage);
    if (output) await writeFile(resolve(output,id+"-"+stage+".jpg"),Buffer.from(bytes,"base64"));
    assert.ok(Math.abs(playhead)<.001,id+" playhead moved");
    return {playhead,time,size,delta};
  }

  for (const id of requested) {
    const index = pieces.indexOf(id);
    if (!log.length) await page.goto(base+"?piece="+id);
    else {
      await page.evaluate(()=>document.activeElement?.blur());
      await page.keyboard.press(String(index+1));
      await page.waitForURL(u=>u.searchParams.get("piece")===id);
    }
    await page.waitForFunction(n=>document.querySelector(".op-brand h1 span")?.textContent===n &&
      !!document.querySelector(".opus:not(.is-loading)"),["I","II","III","IV","V","VI"][index],{timeout:90000});
    assert.equal(await page.locator(".op-failure").count(),0,id+" failed to load");
    await click("Stop and rewind");
    await page.keyboard.press("Home");
    await settle();
    const start = await capture(id,0);
    await click("Mechanism");
    await click("Explode");
    await page.getByRole("slider",{name:"Separation"}).press("Home");
    await page.waitForTimeout(660);
    await click("Watch disassembly and return");
    await button("Reassemble").waitFor({timeout:3000});
    const zero = await page.evaluate(()=>performance.now());
    const stages = [], changes = [];
    for (const [i,t] of [1.2,3.7,6.65].entries()) {
      await page.waitForTimeout(Math.max(0,t-await elapsed(zero))*1000);
      const image = await capture(id,i+1);
      stages.push((image.time-zero)/1000);
      changes.push(image.delta);
    }
    await button("Reassemble").waitFor({state:"detached",timeout:5000});
    assert.equal(await button("Restore full view").count(),0);
    const length = await elapsed(zero);
    await settle();
    const end = await capture(id,4);
    assert.equal(start.playhead,end.playhead);
    assert.ok(changes[1]>3 && end.delta<1,id+" failed to separate or return, RGB deltas "+[...changes,end.delta].join(", "));

    // Verify that automatic tracing still works and can be taken over.
    await page.mouse.move(89,728);
    await click("Mechanism");
    await click("Follow");
    const selected = page.getByRole("combobox",{name:"Part"});
    const first = await selected.inputValue();
    await page.waitForFunction(v=>document.querySelector("select[aria-label=Part]")?.value!==v,
      first,{timeout:9500});
    const second = await selected.inputValue();
    assert.notEqual(first,second);
    await click("Hold here");
    await click("Previous part");
    assert.equal(await selected.inputValue(),first);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Home");
    const row = {id,first,second,elapsed:length,stages,playhead:end.playhead,
      sizes:[start.size,end.size],differences:[...changes,end.delta]};
    console.log(JSON.stringify(row));
    log.push(row);
  }
  assert.deepEqual(errors,[]);
  if (output) await writeFile(resolve(output,"timings.json"),JSON.stringify(log,null,2)+"\n");
} finally {
  await browser.close();
}

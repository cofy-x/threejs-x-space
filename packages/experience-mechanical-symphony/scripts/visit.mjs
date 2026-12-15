import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch } from "./browser.mjs";

const host = (process.env.OPUS_SITE ?? "http://127.0.0.1:4177/threejs-x-space").replace(/\/$/,"");
const base = host+"/experiences/mechanical-symphony";
const ids = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const subset = process.env.OPUS_PIECES?.split(",") ?? ids;
const sizes = (process.env.OPUS_SIZES || "1440x900,1920x1080,390x844,844x390").split(",");
const output = process.argv[2];
if (output) await mkdir(output,{ recursive: true });
const browser = await launch();

async function visit(size,index) {
  const [width,height] = size.split("x").map(Number);
  const mobile = Math.min(width,height)<500;
  const page = await browser.newPage({
    viewport: { width,height },hasTouch: mobile,isMobile: mobile,
    reducedMotion: "reduce", deviceScaleFactor: mobile ? 2 : 1,acceptDownloads:true,
  });
  page.setDefaultTimeout(30000);
  await page.routeWebSocket(/.*/,()=>{});
  const errors = [];
  const loaded = [];
  let recovering = false;
  page.on("response",response=>{
    if (/\.glb($|\?)/.test(response.url())) loaded.push(response.url());
  });
  page.on("pageerror",e=>{ errors.push(e.message); });
  page.on("console",msg=>{
    if (!recovering && msg.type()==="error") errors.push(msg.text().slice(0,360));
  });
  const at = name=>page.getByRole("button",{ name,exact:true }).first();
  const press = loc=>mobile ? loc.tap() : loc.click();
  const click = name=>press(at(name));
  const snap = async name=>{
    if (output) await page.screenshot({ path:resolve(output,name+"-"+size+".png") });
  };
  const ready = async()=>{
    await page.waitForSelector(".opus:not(.is-loading)",{ timeout:90000 });
    const issue = page.locator(".op-failure");
    if (await issue.count()) throw Error(await issue.innerText());
    await page.waitForSelector("canvas");
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.equal(await page.locator("canvas").count(),1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  };
  const open = async url=>{
    const response = await page.goto(url);
    assert.equal(response?.status(),200,url);
    await ready();
  };
  const route = async id=>{
    await page.waitForURL(url=>url.pathname.endsWith("/experiences/mechanical-symphony") && url.searchParams.get("piece")===id);
    await ready();
    assert.equal(await page.locator(".op-brand h1").count(),1);
    assert.equal(await page.locator(".op-wheel [aria-label=Play]").count(),1);
  };
  try {
    await page.goto(host+"/");
    await click("Show 01 OPUS — Mechanical Symphony");
    await page.locator(".opus-preview").evaluate(img=>img.decode());
    await page.waitForTimeout(450);
    assert.equal(loaded.length,0,"Portal must not load a 3D model");
    await snap("portal");
    await press(page.getByRole("link",{name:"Open OPUS — Mechanical Symphony"}));
    await ready();
    await snap("prologue");
    assert.equal(loaded.length,1,"The prologue should only request Breath");
    assert.equal(await page.locator(".op-stops button[aria-pressed=true]").getAttribute("aria-label"),"Preview Breath");
    await press(page.locator(".op-enter"));
    await route("turbofan");
    await page.keyboard.press(".");
    assert.ok((await page.locator(".op-timeline input").inputValue())*1>0);
    await click("Stop and rewind");
    await click("Mechanism");
    await click("Explode");
    await page.getByRole("slider",{name:"Separation"}).press("End");
    await snap("explode");
    await click("Section");
    await page.getByRole("slider",{name:"Cut angle"}).press("ArrowRight");
    await snap("section");
    await click("Follow");
    await click("Next part");
    await page.getByRole("switch",{name:"Isolate part"}).click();
    await snap("isolate");
    await click("Macro");
    await click("Close panel");
    await press(page.locator("canvas"));
    await click("Photo mode");
    await snap("photo");
    if (index===0 || size==="390x844") {
      const done = page.waitForEvent("download");
      await press(page.locator(".op-drawer .op-action").first());
      const download = await done;
      const data = await readFile(await download.path());
      const dimensions = [data.readUInt32BE(16),data.readUInt32BE(20)];
      assert.deepEqual(dimensions,width>height ? [3840,2160] : [2160,3840]);
      console.log(size,"photo",dimensions,data.length);
    }
    await click("Close panel");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Home");
    await page.keyboard.press("h");
    assert.equal(await page.locator(".opus.is-hidden").count(),1);
    await page.keyboard.press("i");
    await page.getByRole("dialog",{name:"Chapter index"}).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".op-index").waitFor({state:"detached"});
    assert.equal(await page.locator(".opus.is-hidden").count(),1);
    await press(page.locator("canvas"));
    assert.equal(await page.locator(".opus.is-hidden").count(),0);
    const wheel = page.getByRole("slider",{name:"Hand crank"});
    const box = await wheel.boundingBox();
    assert.ok(box);
    const x=box.x+box.width*.5,y=box.y+box.height*.5,r=box.width*.395;
    const before = await page.locator(".op-timeline input").inputValue();
    if (mobile) {
      const touch = await page.context().newCDPSession(page);
      for (let j=0;j<=12;j++) {
        const a = j*Math.PI/24;
        await touch.send("Input.dispatchTouchEvent",{
          type:j?"touchMove":"touchStart",touchPoints:[{x:x+r*Math.sin(a),y:y-r*Math.cos(a)}],
        });
      }
      await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    } else {
      await page.mouse.move(x,y-r);
      await page.mouse.down();
      await page.mouse.move(x+r,y,{ steps:6 });
      await page.mouse.up();
    }
    assert.notEqual(await page.locator(".op-timeline input").inputValue(),before);
    await at("Chapters").press("Enter");
    await page.locator(".op-index button:focus").waitFor();
    assert.equal(await page.locator(".op-interface").isVisible(),false);
    await page.keyboard.press("Escape");
    await page.locator(".op-chapters:focus").waitFor();
    await click("Chapters");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator(".op-plate h2").innerText(),"Pulse");
    if (subset.length===6) {
      await page.waitForFunction(()=>Array.from(document.querySelectorAll(".op-index img")).every(img=>img.naturalWidth>0));
      await snap("index");
    }
    await press(page.getByRole("link",{name:"Enter study"}));
    await route("v12");
    await page.keyboard.press("ArrowRight");
    await route("tourbillon");
    await page.keyboard.press("1");
    await route("turbofan");

    if (index===0) {
      for (const old of ["turbofan","turbofan.html"]) {
        await open(host+"/experiences/"+old+"?from=archive#air");
        await route("turbofan");
        assert.ok(page.url().includes("from=archive"));
        assert.equal(new URL(page.url()).hash,"#air");
      }
      await open(base+".html?piece=v12");
      await route("v12");
      await click("Full screen");
      await page.waitForFunction(()=>!!document.fullscreenElement);
      await click("Exit full screen");
      await page.waitForFunction(()=>!document.fullscreenElement);
      await click("Enable sound");
      await at("Mute sound").waitFor();
      await click("Play");
      await page.waitForTimeout(810);
      await click("Pause");
      await click("Mute sound");
      await click("Settings");
      for (const label of ["Performance","Balanced","High","Auto"]) {
        await click(label);
        await ready();
      }
      await page.getByRole("switch",{name:"Lens effects and atmosphere"}).click();
      await click("Close panel");
      await snap("engineering");
      recovering=true;
      const context = await page.locator("canvas").evaluate(el=>{
        const gl=el.getContext("webgl2");
        window.loss=gl.getExtension("WEBGL_lose_context");
        window.loss?.loseContext();
        return !!window.loss;
      });
      assert.ok(context);
      await page.waitForSelector(".op-failure");
      await page.evaluate(()=>window.loss.restoreContext());
      await page.waitForSelector(".op-failure",{state:"hidden"});
      await route("v12");
      await page.route("**/*.glb",route=>route.abort(),{times:1});
      await page.goto(base+"?piece=tourbillon");
      await page.waitForSelector(".op-failure");
      await click("Try again");
      await route("tourbillon");
      // An old page can request a removed JS chunk after a new build. Unlike
      // a failed GLB, a changed import path can require fresh page metadata.
      await page.route("**/*.js",r=>r.fulfill({status:404,body:"Chapter replaced"}),{times:1});
      await page.keyboard.press("6");
      await at("Reload chapter").waitFor();
      await snap("module");
      await Promise.all([page.waitForEvent("domcontentloaded"),click("Reload chapter")]);
      await route("hummingbird");
      recovering=false;
    }

    for (const id of subset.concat("finale")) {
      await open(base+"?piece="+id);
      await route(id);
      await snap(id);
      const pos = await page.locator(".op-footer").boundingBox();
      assert.ok(pos && pos.y+pos.height<=height+1);
      if (id==="finale") {
        await click("Mixer");
        await click("Solo Life");
        await click("Mute Breath");
        await page.getByRole("switch",{name:"Direct the camera"}).click();
        await snap("mixer");
      }
    }
    if (index===0) {
      // Hold the first transfer longer than the inactivity interval. The
      // controls must stay visible for a full introduction after it arrives.
      let delayed = false;
      await page.emulateMedia({reducedMotion:"no-preference"});
      await page.route("**/*.glb",async r=>{
        delayed = true;
        await new Promise(resolve=>setTimeout(resolve,5700));
        await r.continue();
      },{times:1});
      await open(base+"?piece=loom");
      assert.ok(delayed);
      assert.equal(await page.locator(".opus.is-idle").count(),0);
      assert.equal(await page.locator(".op-wheel [aria-label=Pause]").count(),1);
      await page.waitForSelector(".opus.is-idle");
      await page.mouse.move(37,104);
      await page.waitForSelector(".opus:not(.is-idle)");
      await click("Stop and rewind");
      console.log(size,"slow transfer, idle and wake passed");
    }
    assert.deepEqual(errors,[]);
    console.log(size,"passed",loaded.length,"model responses");
  } catch (error) {
    await snap("failure").catch(()=>{});
    console.error(size,page.url(),errors);
    throw error;
  } finally { await page.close(); }
}

try {
  for (let i=0;i<sizes.length;i++) await visit(sizes[i],i);
} finally { await browser.close(); }

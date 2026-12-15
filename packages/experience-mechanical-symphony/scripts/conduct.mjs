import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { exhibition as base, file, launch, offline } from "./browser.mjs";

// Exercise the score through the production controls. The image saved by
// Photo mode identifies the machine still held across the conductor's cut.
const output=process.argv[2];
if (output) await mkdir(output,{recursive:true});
const browser=await launch();

function correlation(a,b) {
  assert.equal(a.length,b.length);
  const mean = data=>data.reduce((sum,n)=>sum+n,0)/data.length;
  const x=mean(a),y=mean(b);
  let product=0,u=0,v=0;
  for (let i=0;i<a.length;i++) {
    product+=(a[i]-x)*(b[i]-y);
    u+=(a[i]-x)**2;
    v+=(b[i]-y)**2;
  }
  return product/Math.sqrt(u*v);
}

async function performance(size) {
  const [width,height]=size.split("x").map(Number);
  const mobile=height>width;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:"reduce",deviceScaleFactor:mobile?2:1,acceptDownloads:true});
  const errors=[];
  await offline(page,errors);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if (e.type()==="error") errors.push(e.text().slice(0,320));});
  const touch=mobile && await page.context().newCDPSession(page);
  const event=(type,points)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:points});
  const press=loc=>mobile?loc.tap():loc.click();
  const button=name=>page.getByRole("button",{name,exact:true}).first();
  const click=name=>press(button(name));
  const slider=name=>page.getByRole("slider",{name,exact:true});
  const toggle=name=>press(page.getByRole("switch",{name,exact:true}));
  const ready=async()=>{
    await page.waitForSelector(".opus:not(.is-loading)",{timeout:90000});
    assert.equal(await page.locator(".op-failure").count(),0);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      for(let i=0;i<3;i++) await new Promise(done=>requestAnimationFrame(done));
    });
  };
  const photo=async expected=>{
    await click("Photo mode");
    await ready();
    const w=mobile?72:128,h=mobile?128:72;
    const framing=await page.evaluate(({w,h})=>{
      const canvas=document.querySelector(".opus-stage canvas");
      const guide=document.querySelector(".op-viewfinder").getBoundingClientRect();
      const box=canvas.getBoundingClientRect();
      const out=document.createElement("canvas");
      out.width=w;out.height=h;
      const ctx=out.getContext("2d");
      const x=canvas.width/box.width,y=canvas.height/box.height;
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(canvas,(guide.x-box.x)*x,(guide.y-box.y)*y,guide.width*x,guide.height*y,0,0,w,h);
      return Array.from(ctx.getImageData(0,0,w,h).data).filter((_,i)=>i%4!==3);
    },{w,h});
    const pending=page.waitForEvent("download",{timeout:60000});
    await press(page.locator(".op-drawer .op-action").first());
    const file=await pending;
    const bytes=await readFile(await file.path());
    assert.ok(file.suggestedFilename().startsWith("OPUS-"+expected+"-"),file.suggestedFilename());
    assert.equal(bytes.readUInt32BE(16),mobile?2160:3840);
    const pixels=execFileSync("ffmpeg",["-v","error","-i",await file.path(),"-vf","scale="+w+":"+h+":flags=area",
      "-pix_fmt","rgb24","-f","rawvideo","-"],{maxBuffer:1<<20});
    const match=correlation(framing,pixels);
    console.log(size,file.suggestedFilename(),"finder correlation",match.toFixed(4));
    assert.ok(match>.84,"The download differs from the guide");
    if (output) {
      await writeFile(resolve(output,"directed-"+expected+"-"+size+".png"),bytes);
      await page.screenshot({path:resolve(output,"finder-"+expected+"-"+size+".png")});
    }
    if (mobile) await click("Close panel");
    await click("Exit photo");
    await ready();
  };
  async function browse() {
    await page.goto(base);
    await ready();
    async function next() {
      if (!mobile) await page.mouse.wheel(0,260);
      else {
        for(let i=0;i<=8;i++) await event(i?"touchMove":"touchStart",[{x:width*.78-i*20,y:height*.44}]);
        await event("touchEnd",[]);
      }
    }
    await next();
    await page.waitForSelector('button[aria-pressed=true][aria-label="Preview Pulse"]');
    await ready();
    await click("Chapters");
    await next();
    await page.locator(".op-plate h2").filter({hasText:"Time"}).waitFor();
    // Chromium can suppress a click immediately after a touch fling.
    // Allow a separate tap once the thumb has left the swiped plate.
    if (mobile) await page.waitForTimeout(420);
    await press(page.getByRole("dialog").getByRole("button",{name:"Previous chapter"}));
    await page.locator(".op-plate h2").filter({hasText:"Pulse"}).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".op-index").count(),0);
    if (mobile) {
      await press(page.locator(".op-enter"));
      await page.locator(".op-brand h1").filter({hasText:"Pulse"}).waitFor();
      await ready();
      await click("Photo mode");
      await click("Hide controls · tap to return");
      await ready();
      const pixels=()=>page.locator("canvas").evaluate(c=>c.toDataURL("image/webp",.7).slice(-512));
      const initial=await pixels();
      for (let i=0;i<=8;i++) await event(i?"touchMove":"touchStart",[
        {id:1,x:150-i*9,y:415+i*5},{id:2,x:240+i*10,y:435+i*5},
      ]);
      await event("touchEnd",[]);
      await ready();
      assert.notEqual(await pixels(),initial);
      await page.waitForTimeout(420);
      await page.locator("canvas").tap();
      assert.equal(await page.locator(".opus.is-hidden").count(),0);
    }
  }
  try {
    await browse();
    if (file) await page.goto("about:blank");
    await page.goto(base+"?piece=finale");
    await ready();
    await click("Enable sound");
    await button("Mute sound").waitFor();
    await click("Mixer");
    await click("Solo Pulse");
    await click("Mute Light");
    await slider("Time").press("Home");
    await slider("Tempo").press("End");
    assert.equal(await slider("Tempo").getAttribute("aria-valuetext"),"180 bpm");
    await slider("Concert timeline").fill("10.8");
    await ready();
    await toggle("Direct the camera");
    await click("Play");
    await page.waitForFunction(()=>document.querySelector(".op-timeline input").valueAsNumber>=13.1);
    await click("Pause");
    const position=await slider("Concert timeline").inputValue();
    assert.ok(+position>12 && +position<24,"Playback did not cross the study boundary");
    assert.equal(await button("Solo Pulse").getAttribute("aria-pressed"),"true");
    assert.equal(await button("Mute Light").getAttribute("aria-pressed"),"true");
    assert.equal(await slider("Time").inputValue(),"0");
    await click("Close panel");
    await photo("turbofan");
    await click("Resume camera");
    await ready();
    await photo("v12");
    assert.equal(await slider("Concert timeline").inputValue(),position);
    await click("Reset speed");
    assert.equal(await slider("Tempo").getAttribute("aria-valuetext"),"120 bpm");
    await click("Replay");
    await ready();
    await click("Stop and rewind");
    assert.equal(await slider("Concert timeline").inputValue(),"0");
    await click("Mute sound");
    await button("Enable sound").waitFor();
    assert.deepEqual(errors,[]);
    console.log(size,"passed");
  } catch (e) {
    console.error(size,page.url(),errors);
    if(output) await page.screenshot({path:resolve(output,"failure-"+size+".png")}).catch(()=>{});
    throw e;
  } finally {await page.close();}
}

async function fallback() {
  const page=await browser.newPage();
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...rest) {
      return type==="webgl2"?null:get.call(this,type,...rest);
    };
  });
  await page.goto(base);
  await page.getByRole("alert").filter({hasText:"WebGL 2 is unavailable"}).waitFor();
  if (file) {
    assert.equal(await page.getByRole("alert").getByRole("link",{name:"All experiments"}).count(),0);
    await page.getByRole("alert").getByRole("button",{name:"Reload exhibition"}).waitFor();
  } else {
    await page.getByRole("alert").getByRole("link",{name:"All experiments"}).click();
    await page.locator(".opus").waitFor({state:"detached"});
  }
  await page.close();
  console.log("WebGL 2 fallback passed");
}

try {
  for (const size of (process.env.OPUS_SIZES ?? "1440x900,390x844").split(",")) await performance(size);
  await fallback();
} finally {await browser.close();}

import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch } from "./browser.mjs";

// Pixel coordinates on the first, still hero views. Deliberately drag the
// actual machines with the drawer closed and in Run mode. An unassigned
// surface will only orbit the camera and must fail the displacement checks.
const handles = {
  turbofan: ["Fan wheel",[580,348],[234,391],[361,151],"compressor"],
  v12: ["Crank pulley",[485,524],[96,545],[320,227],"pistons"],
  tourbillon: ["Crown",[1065,597],[364,439],[571,259],"escape"],
  projector: ["Supply reel",[759,210],[215,298],[439,91],"geneva"],
  loom: ["Handwheel",[905,450],[295,427],[502,195],"shuttle"],
  hummingbird: ["Winding key",[1079,579],[342,486],[578,251],"drum"],
};
const output = process.argv[2];
const site = (process.env.OPUS_SITE ?? "http://127.0.0.1:4177/threejs-x-space").replace(/\/$/,"");
const base = site+"/experiences/mechanical-symphony";
const sizes = (process.env.OPUS_SIZES ?? "1440x900,390x844,844x390").split(",");
const ids = process.env.OPUS_PIECES?.split(",") ?? Object.keys(handles);
if (output) await mkdir(output,{recursive:true});
const browser = await launch();

async function tour(size) {
  const [width,height]=size.split("x").map(Number);
  const mobile=width!==1440;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    deviceScaleFactor:mobile ? 2 : 1,reducedMotion:"reduce",acceptDownloads:true});
  const touch=mobile && await page.context().newCDPSession(page);
  const errors=[];
  const event = (type,points)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:points});
  const steps=async n=>page.evaluate(async n=>{
    for (let i=0;i<n;i++) await new Promise(done=>requestAnimationFrame(done));
  },n);
  const button = name=>page.getByRole("button",{name, exact:true}).first();
  const slider = name=>page.getByRole("slider",{name,exact:true});
  const press = loc=>mobile ? loc.tap() : loc.click();
  const click = name=>press(button(name));
  const position = ()=>page.locator(".op-timeline input").evaluate(input=>input.valueAsNumber);
  const ready = async()=>{
    await page.waitForSelector(".opus:not(.is-loading)",{timeout:90000});
    const failed=page.locator(".op-failure");
    if (await failed.count()) throw Error(await failed.innerText());
    await page.evaluate(()=>document.fonts.ready);
    await steps(2);
  };
  const snapshot = async name=>{
    await steps(2);
    if (output) await page.screenshot({path:resolve(output,name+"-"+size+".png")});
  };
  const drag = async (x,y,dx,dy=0,frames=5)=>{
    if (mobile) {
      for (let j=0;j<=frames;j++) await event(j?"touchMove":"touchStart",[{x:x+j/frames*dx,y:y+j/frames*dy}]);
      await event("touchEnd",[]);
    } else {
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+dx,y+dy,{steps:frames});
      await page.mouse.up();
    }
    await steps(2);
  };
  const select = async (label,value)=>{
    const list=page.getByRole("combobox",{name:label,exact:true});
    if (await list.count()) await list.selectOption({label:value});
    else await press(page.getByRole("group",{name:label,exact:true}).getByRole("button",{name:value,exact:true}));
    await steps(2);
  };
  const card = async piece=>{
    const loom=piece==="loom", width=loom||mobile?8:16;
    const cells=page.locator(".op-matrix button");
    assert.equal(await cells.count(),8*width);
    const first=cells.nth(0), last=cells.nth(width-1);
    const name=loom?"Hook 8":"F♯6";
    const initial=await first.getAttribute("aria-pressed");
    await press(first);
    assert.notEqual(await first.getAttribute("aria-pressed"),initial);
    await first.focus();
    await page.keyboard.press("ArrowLeft");
    assert.equal(await last.evaluate(b=>document.activeElement===b),true);
    await page.keyboard.press("ArrowDown");
    const target=cells.nth(width*2-1);
    assert.equal(await target.evaluate(b=>document.activeElement===b),true);
    const state = await target.getAttribute("aria-pressed");
    await page.keyboard.press("Space");
    assert.notEqual(await target.getAttribute("aria-pressed"),state);
    await page.locator(".op-matrix").evaluate(el=>el.scrollIntoView({block:"center"}));
    await snapshot(piece+"-edit");
    if (loom) {
      await select("Silk","Jade");
      await exportFabric("weave-custom-jade.png");
    } else {
      await click("Next phrase");
      assert.equal(await first.getAttribute("aria-label"),name+" at step "+(width+1));
      await click("Clear");
      assert.equal(await page.locator(".op-matrix button[aria-pressed=true]").count(),0);
      await click("Previous phrase");
      assert.notEqual(await first.getAttribute("aria-pressed"),initial);
    }
    await click("Restore original");
    assert.equal(await first.getAttribute("aria-pressed"),initial);
  };

  async function exportFabric(filename) {
    const pending=page.waitForEvent("download");
    await click("Save fabric");
    const file=await pending;
    assert.equal(file.suggestedFilename(),filename);
    const data=await readFile(await file.path());
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[3840,1760]);
    if (output && !mobile) await writeFile(resolve(output,filename),data);
    return data;
  }

  async function inspect(piece) {
    const handle=handles[piece];
    const [x,y]=handle[width===1440?1:width===390?2:3];
    const spring=piece==="tourbillon" || piece==="hummingbird";
    const index=Object.keys(handles).indexOf(piece);
    if (!index || page.url()==="about:blank") {
      await page.goto(base+"?piece="+piece);
    } else {
      await page.evaluate(()=>document.activeElement.blur());
      await page.keyboard.press(String(index+1));
      await page.waitForURL(url=>url.searchParams.get("piece")===piece);
    }
    const title = ["Breath","Pulse","Time","Light","Weave","Life"][index];
    await page.locator(".op-brand h1").filter({hasText:title}).waitFor();
    await ready();
    assert.equal(await position(),0);
    await drag(x,y,spring?-96:72,0,6);
    const advanced=await position();
    if (!spring) assert.ok(advanced>0,piece+" missed the "+handle[0]);
    await click("Mechanism");
    if (spring) {
      const reserve=page.locator(".op-wind output");
      const wound=parseInt(await reserve.innerText());
      assert.ok(wound>(piece==="tourbillon"?70:33),piece+" winding missed");
      await click(piece==="tourbillon"?"Wind crown":"Wind key");
      assert.ok(parseInt(await reserve.innerText())>wound);
    }
    if (process.env.OPUS_DRAG_ONLY) {
      console.log(size,piece,"drag passed");
      await click("Close panel");
      return;
    }
    await click("Stop and rewind");
    await click("Hand crank");
    await slider("Hand crank").press("ArrowRight");
    const step=await position();
    assert.ok(step>0);
    await slider("Hand crank").press("ArrowLeft");
    assert.equal(await position(),0);
    await slider("Motion replay").press("End");
    await slider("Motion replay").press("ArrowLeft");
    await slider("Motion replay").press("Home");
    await click("Stop and rewind");
    await slider("Speed").press("Home");
    await click("Play");
    await page.waitForTimeout(410);
    await click("Pause");
    const hold=await position();
    assert.ok(hold>0);
    await page.waitForTimeout(130);
    assert.equal(await position(),hold);
    await click("Reset speed");
    await click("Play");
    await page.waitForTimeout(255);
    await click("Pause");
    assert.notEqual(await position(),hold);
    await click("Stop and rewind");
    await click("Explode");
    await slider("Separation").press("End");
    assert.equal(await slider("Separation").inputValue(),"1");
    await snapshot(piece+"-explode");
    const part=page.getByRole("combobox",{name:"Part",exact:true});
    const isolation=page.getByRole("switch",{name:"Isolate part"});
    for (const id of piece==="loom" ? ["warp","weft","shuttle"] : [handle[4]]) {
      await part.selectOption(id);
      if (await isolation.getAttribute("aria-checked")!=="true") await press(isolation);
      assert.equal(await isolation.getAttribute("aria-checked"),"true");
      await snapshot(piece+"-isolated-"+id);
      assert.equal(await slider("Separation").inputValue(),"1");
    }
    await click("Section");
    await slider("Cut position").press("ArrowRight");
    await slider("Cut angle").press("ArrowLeft");
    await click("Center cut");
    await snapshot(piece+"-section");
    await click("Follow");
    await part.selectOption(handle[4]);
    await snapshot(piece+"-follow");
    await click("Next part");
    assert.notEqual(await part.inputValue(),handle[4]);
    await click("Previous part");
    assert.equal(await part.inputValue(),handle[4]);
    await press(page.getByRole("switch",{name:"Isolate part"}));
    await click("Macro");
    await slider("Focal length").first().press("ArrowRight");
    await click("Run");
    if (piece==="turbofan") {
      await select("Nacelle","Service");
      await select("Air paths","Both");
      await snapshot("turbofan-streams");
    } else if (piece==="v12") {
      await select("Bodywork","Transparent");
      await select("Cylinder","A3");
      await snapshot("v12-cylinder");
    } else if (piece==="tourbillon") {
      await select("Case","Platinum");
      await select("Enamel","Jade");
      const time=page.locator("input[type=time]");
      await time.fill("16:45");
      assert.equal(await time.inputValue(),"16:45");
      await click("Use local time");
      const now=await page.evaluate(()=>{const d=new Date();return [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,"0")).join(":");});
      assert.equal(await time.inputValue(),now);
      await slider("Train replay").press("ArrowRight");
      await snapshot("tourbillon-platinum");
    } else if (piece==="projector") {
      await select("Print","Hummingbird");
      await select("Inspection cover","Removed");
      await press(page.locator(".op-views").getByRole("button",{name:"Screen",exact:true}));
      await slider("Motion replay").press("ArrowRight");
      const frame=await position();
      await click("Next film frame");
      assert.ok(Math.abs(24*await position()-Math.round(frame*24)-1)<.0001);
      await snapshot("projector-screen");
    } else if (piece==="loom") {
      if (!mobile) await exportFabric("weave-hummingbird-indigo.png");
      await card(piece);
    } else {
      await select("Hibiscus","Orchid");
      await card(piece);
    }
    await click("Close panel");
    await page.keyboard.press("Home");
    console.log(size,piece,handle[0],"step",step,"held",hold,"passed");
  }

  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if (e.type()==="error") errors.push(e.text().slice(0,200));});
  page.setDefaultTimeout(30000);
  try {
    for (const piece of ids) await inspect(piece);
    assert.deepEqual(errors,[]);
  } catch (error) {
    console.error(size,page.url(),errors);
    await snapshot("failure").catch(()=>{});
    throw error;
  } finally {await page.close();}
}

try { for (const size of sizes) await tour(size); }
finally { await browser.close(); }

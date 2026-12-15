import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { launch } from "./browser.mjs";
import { recorder,encode } from "./screencast.mjs";

// Drive the production UI in real time. No application internals, synthetic
// timeline or retiming of captured frames. Keep the raw takes out of Git.
const output = process.argv[2];
if (!output) throw Error("Supply an output directory");
const host = (process.env.OPUS_SITE ?? "http://127.0.0.1:4177/threejs-x-space").replace(/\/$/,"");
const durations = { turbofan:11, v12:14, tourbillon:13, projector:14, loom:13, hummingbird:16 };
const ids = process.argv.slice(3);
const quick = !!process.env.OPUS_QUICK;
const raw = process.env.OPUS_RAW ?? resolve(output,"takes");
const [width,height] = (process.env.OPUS_SIZE ?? "1280x800").split("x").map(Number);
await mkdir(output,{recursive:true});
const browser = await launch();
const jobs=[];
async function demonstrate(piece) {
  const page = await browser.newPage({viewport:{width,height},acceptDownloads:true});
  const folder=resolve(raw,piece);
  const capture = await recorder(page,folder);
  const errors=[];
  page.setDefaultTimeout(15000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if (e.type()==="error") errors.push(e.text().slice(0,250));});
  const wait = ms=>page.waitForTimeout(quick ? Math.min(ms,380) : ms);
  const button=name=>page.getByRole("button",{name,exact:true}).first();
  const at=async label=>{
    await button(label).click();
    await wait(350);
  };
  const slider=name=>page.getByRole("slider",{name,exact:true});
  async function slide(label,fraction) {
    const loc=slider(label);
    await loc.scrollIntoViewIfNeeded();
    const box=await loc.boundingBox();
    const initial = await loc.evaluate(e=>(+e.value - +e.min)/(+e.max - +e.min));
    const hx=box.x+6, span=box.width-12, y=box.y+box.height*.5;
    await page.mouse.move(hx+initial*span,y);
    await page.mouse.down();
    const steps=quick ? 4 : 17;
    for (let i=1;i<=steps;i++) {
      await page.mouse.move(hx+(initial+(fraction-initial)*i/steps)*span,y);
      await wait(24);
    }
    await page.mouse.up();
    await wait(670);
  }
  async function part(id) {
    await page.getByRole("combobox",{ name:"Part",exact:true }).selectOption(id);
    await wait(1630);
  }
  async function wheel(turns) {
    const box = await slider("Hand crank").boundingBox();
    const [x,y,r] = [box.x+box.width/2,box.y+box.height/2,box.width*.40];
    const steps=quick?8:36;
    for (let i=0;i<=steps;i++) {
      const a = Math.PI*2*turns*i/steps;
      await page.mouse.move(x+r*Math.sin(a),y-r*Math.cos(a));
      if (!i) await page.mouse.down();
      await wait(27);
    }
    await page.mouse.up();
    await wait(430);
  }
  async function study() {
    await page.mouse.move(width*.33,height*.7);
    await wait(520);
    await at("Mechanism");
  }
  async function view(shot,ms=1930) {
    await page.locator(".op-views").getByRole("button",{name:shot,exact:true}).click();
    await wait(ms);
  }
  async function choice(label,name) {
    const select=page.getByRole("combobox",{name:label,exact:true});
    if (await select.count()) await select.selectOption({label:name});
    else await page.getByRole("group",{name:label,exact:true}).getByRole("button",{name,exact:true}).click();
    await wait(900);
  }
  const ready = async()=>{
    await page.waitForSelector(".opus:not(.is-loading)",{timeout:90000});
    assert.equal(await page.locator(".op-failure").count(),0);
    await page.evaluate(()=>document.fonts.ready);
  };
  try {
    await page.goto(host+"/experiences/mechanical-symphony?piece="+piece);
    await ready();
    await at("Stop and rewind");
    await at("Enable sound");
    await button("Mute sound").waitFor();
    await at("Settings");
    if (process.env.OPUS_LEVEL) {
      await at(process.env.OPUS_LEVEL);
      await ready();
    }
    // Let the stopped view recover its still resolution before the opening.
    if (!quick) await page.waitForTimeout(1350);
    await capture.start();
    await at("Replay opening");
    if (quick) await at("Skip opening");
    else await wait(1000*durations[piece]+1500);
    await study();
    if (piece==="turbofan") {
      await at("Hand crank");
      await wheel(.74);
      await at("Play");
      await choice("Air paths","Both");
      await wait(1900);
      await at("Explode");
      await slide("Separation",.99);
      await part("blade");
      await page.getByRole("switch",{name:"Isolate part"}).click();
      await wait(1550);
      await at("Section");
      await slide("Cut position",.63);
      await slide("Cut angle",.54);
      await at("Follow");
      await part("compressor");
      await at("Next part");
      await wait(1600);
    } else if (piece==="v12") {
      await slide("Speed",.38);
      await choice("Bodywork","Open");
      await choice("Cylinder","B5");
      await wait(1200);
      await at("Pause");
      await wheel(.9);
      await at("Play");
      await choice("Cylinder","All");
      await at("Follow");
      await part("timing");
      await part("valves");
      await at("Reset speed");
      await at("Explode");
      await at("Watch disassembly and return");
      await wait(8920);
      if (!quick) await study();
    } else if (piece==="projector") {
      await choice("Print","Hummingbird");
      await slide("Focus distance",.18);
      await slide("Focus distance",.3828);
      await slide("Focal length",.63);
      await slide("Focal length",.375);
      await at("Hand crank");
      await view("Gate");
      await at("Next film frame");
      await at("Next film frame");
      await wheel(1);
      await at("Play");
      await slide("Speed",.25);
      await view("Macro");
      await view("Shutter");
      await view("Beam");
      await at("Reset speed");
      await view("Screen");
    } else if (piece==="tourbillon") {
      await at("Wind crown");
      await choice("Case","Platinum");
      await choice("Enamel","Jade");
      await view("Back");
      await view("Escapement",3200);
      await slide("Speed",.36);
      await view("Balance");
      await view("Jewel");
      await at("Pause");
      await wheel(.27);
      await at("Play");
      await view("Barrel");
      await view("Full view");
    } else if (piece==="loom") {
      await view("Cards");
      await view("Hooks");
      await slide("Speed",.49);
      await view("Shuttle",2300);
      await at("Reset speed");
      await view("Fabric");
      await choice("Silk","Jade");
      await choice("Design","Damask");
      await at("Hook 7 at step 3");
      await at("Hook 6 at step 4");
      await wait(1050);
      const pending = page.waitForEvent("download");
      await at("Save fabric");
      const download = await pending;
      assert.match(download.suggestedFilename(),/custom.*jade.*png/i);
      await download.saveAs(resolve(output,download.suggestedFilename()));
      await at("Restore original");
      await choice("Silk","Indigo");
      await view("Macro");
      await view("Full view");
    } else if (piece==="hummingbird") {
      if (await button("Pause").count()) await at("Pause");
      await view("Key",1300);
      for (let i=0;i<3;i++) await at("Wind key");
      await view("Drum");
      await at("F♯6 at step 2");
      await at("E6 at step 4");
      await at("Next phrase");
      await at("Previous phrase");
      await at("Play");
      await wait(2000);
      await view("Gear",1300);
      await view("Full view",2300);
      await view("Flight",2150);
      await view("Contact",2350);
      await view("Wing",1700);
      await view("Full view");
      await at("Restore original");
    }
    await page.keyboard.press("Home");
    await at("Reset speed");
    await wait(1300);
    await page.keyboard.press("h");
    await wait(1850);
    const stats = await capture.finish();
    assert.deepEqual(errors,[]);
    console.log(piece,"recorded");
    jobs.push(encode(folder,stats,resolve(output,piece+".mp4")));
  } catch (e) {
    await page.screenshot({path:resolve(folder,"issue.png")}).catch(()=>{});
    console.error(piece,errors);
    throw e;
  } finally { await page.close(); }
}
try {
  for (const piece of ids.length ? ids : Object.keys(durations)) await demonstrate(piece);
} finally {
  await browser.close();
  await Promise.all(jobs);
}

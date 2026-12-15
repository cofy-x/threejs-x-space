import { writeFile } from "node:fs/promises";
import { launch, review } from "./browser.mjs";

const all = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const requested = process.argv.slice(3);
const pieces = requested.length ? requested : all;
const destination = process.argv[2];
const quality = process.env.OPUS_QUALITY ?? "high";
const [width,height] = (process.env.OPUS_SIZE ?? "1440x900").split("x").map(Number);
const count = +(process.env.OPUS_SAMPLE_COUNT ?? 18);
const cycles = +(process.env.OPUS_CYCLES ?? 3);
const browser = await launch();
const record = { width,height,quality,count, cycles, version: browser.version(), profiles: {}, resources: [] };

try {
  for (const piece of pieces) {
    const page = await review(browser,piece,{ width,height,quality });
    const stats = await page.evaluate(({ count })=>{
      const { stats, sample, canvas } = window.review;
      const g = canvas.getContext("webgl2");
      const ext = g.getExtension("WEBGL_debug_renderer_info");
      const device = ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
      const pixel = new Uint8Array(4);
      function sync() {
        // Force the queued commands to finish on the device before timing.
        g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
      }
      sync();
      const series = [];
      let measured;
      for (let i=-3;i<count;i++) {
        const start = performance.now();
        measured = sample({ time: 5+i*.037, speed:1, playing:true, shot:"hero", still:false, immediate:false, dt:1/30 });
        sync();
        if (i>=0) series.push(performance.now()-start);
      }
      const ordered = series.toSorted((a,b)=>a-b);
      const fps = 1000*count/series.reduce((a,b)=>a+b,0);
      const macro = sample({ shot:"macro", time:5.1 });
      const exploded = sample({ shot:"explode", time:.425 });
      const section = sample({ shot:"section", time:.425 });
      sync();
      const info = g.getError();
      const assets = performance.getEntriesByType("resource")
        .filter(e=>/\.(webp|hdr|glb|png|bin)(?:\?|$)/.test(e.name))
        .map(e=>({ name:e.name.split("/").at(-1),bytes:e.decodedBodySize }));
      return { device, initial: stats, measured, macro, exploded, section,
        series, fps, median: ordered[Math.floor(count/2)], p95: ordered[Math.floor(count*.95)], assets, error:info };
    },{ count });
    record.profiles[piece] = stats;
    console.log(piece,stats.measured.calls,stats.measured.triangles,stats.median.toFixed(1)+" ms",stats.fps.toFixed(1)+" fps");
    await page.close();
    if (stats.error) throw Error("WebGL error "+stats.error);
  }
  if (cycles) {
    const page = await review(browser,pieces[0],{ width:854,height:480,quality });
    const samples = await page.evaluate(async ({ ids,cycles })=>{
      const { display,renderer,values,view } = window.review;
      const record = [];
      const counts = () => ({ ...renderer.info.memory, programs:renderer.info.programs?.length });
      for (let cycle=0; cycle<cycles;cycle++) {
        for (const id of ids) {
          display.retain(id);
          await display.prepare(id);
          const study = display.select(id);
          const options=Object.fromEntries((study.options ?? []).map(o=>[o.id,o.initial]));
          const frame = { ...values,time:.21,options };
          for (const shot of ["hero","macro","explode","section","follow"]) {
            const mode = shot==="hero" ? "run" : shot;
            const selected = mode==="follow" ? study.parts[0].id : "";
            display.draw({
              frame: { ...frame, mode,shot,selected,explode:mode==="explode" ? .9 : 0 },
              view,width:854,height:480,dt:0,still:true,immediate:true,
            });
          }
          const loaded = counts();
          display.retain();
          record.push({ id,cycle,loaded,released:counts() });
        }
      }
      display.dispose();
      await Promise.resolve();
      record.push({ disposed:counts() });
      return record;
    },{ ids:pieces,cycles });
    record.resources = samples;
    for (const { id,cycle,released,disposed } of samples) console.log(id ?? "end",cycle ?? "",released ?? disposed);
    await page.close();
  }
  if (destination) await writeFile(destination,JSON.stringify(record,null,2)+"\n");
} finally { await browser.close(); }

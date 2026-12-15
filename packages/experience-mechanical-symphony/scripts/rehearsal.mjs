import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { launch, review } from "./browser.mjs";

// Exercise the offscreen shader draws as well as the visible instrument.
// Static chapter visits alone never submit geometry awaiting a first pose.
const quality = process.env.OPUS_QUALITY ?? "high";
const browser = await launch();
try {
  const page = await review(browser,"turbofan",{width:854,height:480,quality});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{ if (e.type()==="error") errors.push(e.text().slice(0,300)); });
  const result = await page.evaluate(async quality=>{
    const {display,renderer,sample,cues,standby} = window.review;
    const gl=renderer.getContext();
    const files=new Map();
    const counts=()=>({ ...renderer.info.memory,programs:renderer.info.programs.length });
    const stages=[];
    const prepare=id=>display.prepare(id,{files,initial:id==="projector"?{film:3}:undefined});
    const rapid=quality==="high";
    const openings=cues.filter((cue,i)=>cue.piece!==cues[i-1]?.piece);
    for (const [index,cue] of openings.entries()) {
      const current=cue.piece;
      await prepare(current);
      display.select(current);
      // Inspect the largest active set, just before the next change.
      const time=(openings[index+1]?.start ?? cue.end)-.25;
      const queue=standby(current,time,1.5,rapid);
      display.retain(current,...queue);
      await Promise.all(queue.map(prepare));
      for (const piece of queue) {
        for (let n=0;display.warm(piece);n++) {
          if (n>512) throw Error("Offscreen draws did not settle");
        }
      }
      sample({time,concert:true,economy:true,playing:true,speed:1.5});
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      stages.push({current,queue,time,loaded:display.loaded,counts:counts(),error:gl.getError()});
    }
    display.retain();
    const released=counts();
    display.dispose();
    await Promise.resolve();
    const bytes=[...files.values()].reduce((n,buffer)=>n+buffer.byteLength,0);
    return {quality,stages,transfers:files.size,bytes,released,disposed:counts()};
  },quality);
  console.log("Concert transfers",result.transfers,result.bytes);
  for (const stage of result.stages) {
    console.log(stage.time,stage.loaded.join(", "),stage.counts);
    assert.equal(stage.error,0);
    assert.deepEqual(stage.loaded.toSorted(),[stage.current,...stage.queue].toSorted());
    assert.ok(stage.loaded.length<=(quality==="high"?3:2));
  }
  console.log("Released",result.released,"Disposed",result.disposed);
  if (process.argv[2]) await writeFile(process.argv[2],JSON.stringify(result,null,2)+"\n");
  assert.deepEqual(errors,[]);
  assert.equal(result.transfers,6);
  assert.equal(result.disposed.geometries,0);
  assert.equal(result.disposed.textures,0);
} finally {
  await browser.close();
}

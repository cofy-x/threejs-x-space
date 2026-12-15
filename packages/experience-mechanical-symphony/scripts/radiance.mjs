import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { launch, review } from "./browser.mjs";

// Inspect the resolved plate before the meter, blur and display transform.
// A single specular outlier can tint several mip levels and the lens halo.
const browser = await launch();
const sizes = (process.env.OPUS_SIZES ?? "672x378,390x844").split(",");
const pieces = ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const measurements = [];
try {
  for (const size of sizes) {
    const [width,height] = size.split("x").map(Number);
    for (const piece of pieces) {
      const page = await review(browser,piece,{ quality:"balanced",width,height });
      const shots = await page.evaluate(async id=>{
        const { sample,renderer,cues,study } = window.review;
        const gl = renderer.getContext();
        if (!gl.getExtension("EXT_color_buffer_float")) throw Error("Floating point color buffers required");
        const original = renderer.setRenderTarget.bind(renderer);
        let plate;
        renderer.setRenderTarget = (target,...args)=>{
          if (target?.depthTexture) plate = target;
          return original(target,...args);
        };
        const w = innerWidth, h = innerHeight;
        const pixels = new Float32Array(w*h*4);
        const readings = [];
        for (const cue of cues.filter(c=>c.piece===id)) {
          for (const fraction of [0,.5,1]) {
            const time = cue.start+fraction*(cue.end-cue.start-1/60);
            const fields = { time,concert:true,speed:1,playing:true,dt:1/60,interval:1/60 };
            sample(fields);
            if (study.ready && !fraction) {
              await study.ready();
              sample(fields);
            }
            if (!plate || plate.width!==w || plate.height!==h) throw Error("Unexpected plate dimensions");
            // In Three r177 the resolved framebuffer lives beside the MSAA
            // renderbuffer. Request FLOAT for a portable RGBA16F readback.
            const previous = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
            const buffer = renderer.properties.get(plate).__webglFramebuffer;
            if (!buffer) throw Error("Missing resolve buffer");
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER,buffer);
            gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,pixels);
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER,previous);
            const error = gl.getError();
            if (error) throw Error("Readback error "+error);
            let peak=0, index=0, nonfinite=0, bright=0;
            for (let i=0;i<pixels.length;i+=4) {
              const value = Math.max(pixels[i],pixels[i+1],pixels[i+2]);
              if (!Number.isFinite(value)) nonfinite++;
              if (value>peak) { peak=value; index=i/4; }
              if (value>15) bright++;
            }
            readings.push({ time,shot:cue.shot,peak,x:index%w,y:h-1-Math.floor(index/w),bright,nonfinite });
          }
        }
        return readings;
      },piece);
      await page.close();
      const peak = Math.max(...shots.map(shot=>shot.peak));
      const faults = shots.reduce((sum,shot)=>sum+shot.nonfinite,0);
      console.log(size,piece,shots.length,"samples, maximum",peak,"non-finite",faults);
      measurements.push({ size,piece,shots });
      assert.equal(faults,0);
      assert.ok(peak<64 && shots.every(shot=>shot.peak>0),"Review the linear plate for outliers or a black frame");
    }
  }
  if (process.argv[2]) await writeFile(process.argv[2],JSON.stringify(measurements,null,2)+"\n");
} finally { await browser.close(); }

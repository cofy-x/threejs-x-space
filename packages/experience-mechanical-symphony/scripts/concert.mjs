import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch, review } from "./browser.mjs";
import { selectedPrint } from "./print-order.mjs";
import { fixedPose } from "./fixed-camera.mjs";

// Frame the live WebGL performance at a fixed shutter interval. Each
// instrument can be photographed by a separate process. Only cut boundaries
// reset lens history, as in the exhibition. No background video or DOM.
const { openings, fixed, order:{cues} } = await selectedPrint();
const folder = process.argv[2];
if (!folder) throw Error("Supply a directory for the numbered frames");
const ids = process.argv.slice(3);
const pieces = ids.length ? ids : ["turbofan","v12","tourbillon","projector","loom","hummingbird"];
const [width,height] = (process.env.OPUS_SIZE ?? "1920x1080").split("x").map(Number);
const fps = Number(process.env.OPUS_FPS ?? 60);
const format = process.env.OPUS_FORMAT === "png" ? "png" : "jpeg";
const limit = Number(process.env.OPUS_LIMIT ?? Infinity);
const starts = process.env.OPUS_STARTS?.split(",").map(Number);
if (fps%2 || fps<=0 || !Number.isInteger(fps) || !width || !height) throw Error("Use an even frame rate and a positive image size");
await mkdir(folder,{ recursive:true });
const browser = await launch();
let recorded = 0;
try {
  for (const piece of pieces) {
    const page = await review(browser,piece,{ width,height });
    const track = [];
    if (fixed) await page.evaluate(()=>{
      // Preserve the rest cameras even when a preset would normally follow a joint.
      window.tripods = structuredClone(window.review.study.shots);
    });
    for (const cue of cues.filter(c=>c.piece===piece)) {
      const { start, end, shot } = cue;
      if (starts && !starts.includes(start)) continue;
      const clock = Date.now();
      for (let frame=start*fps; frame<end*fps && recorded<limit; frame++) {
        const locked = fixed ? fixedPose(cue,frame,fps) : undefined;
        const { data, marks } = await page.evaluate(async ({ frame, shot, start, end, fps, format, openings, locked })=>{
          const { sample, canvas, renderer, study, openingAt, display } = window.review;
          if (!study.shots[shot]) throw Error("Missing shot "+shot);
          const dt = 1/fps;
          const phase = (frame-start*fps)/((end-start)*fps);
          const pose = {
            ...(locked ? { ...locked, override:window.tripods[shot] } :
              openings ? openingAt(phase) : { time:frame/fps, speed:1, playing:true, concert:true }),
            dt, interval:dt, immediate:frame===start*fps, still:false,
          };
          if (study.ready && pose.immediate) {
            sample(pose);
            await study.ready();
          }
          const metrics = sample(pose);
          const gl = renderer.getContext();
          if (gl.isContextLost() || gl.getError() || !Number.isFinite(metrics.focus)) throw Error("Invalid frame "+frame);
          let marks;
          if (openings || locked) {
            // Preserve actual camera position and mechanical time for the
            // stereo mix. Even the slow passage through the V12 stays in step.
            const camera = display.camera;
            const right = camera.position.clone().setFromMatrixColumn(camera.matrixWorld,0);
            const direction = camera.position.clone().set(...study.shots.hero.target).sub(camera.position).normalize();
            marks = {
              time: pose.time, speed: pose.speed, end: locked?.end ?? openingAt((frame+1-start*fps)/((end-start)*fps)).time,
              lens: metrics.lens, focus: metrics.focus, bearing: direction.dot(right)*.72+right.z*.14,
            };
            if (locked) {
              const matrix = [...camera.matrixWorld.elements,...camera.projectionMatrix.elements];
              if (pose.immediate) window.tripod = matrix;
              const drift = Math.max(...matrix.map((v,i)=>Math.abs(v-window.tripod[i])));
              if (drift>1e-10 || !Number.isFinite(drift)) throw Error("Camera moved at "+frame);
              Object.assign(marks,{ drift, explode:pose.explode, ev:pose.view.ev });
            }
          }
          return { data:canvas.toDataURL("image/"+format,1).split(",")[1], marks };
        },{ frame, shot, start, end, fps, format, openings, locked });
        if (marks) track.push(marks);
        const bytes = Buffer.from(data,"base64");
        if (bytes.length<2048) throw Error("Unexpected empty image at "+frame);
        const name = String(frame).padStart(5,"0")+"."+format;
        await writeFile(resolve(folder,name),bytes);
        recorded++;
        if ((frame+1)%fps===0) console.log(piece,shot,(frame+1)/fps,"s",Date.now()-clock,"ms");
      }
      if (recorded>=limit) break;
      console.log("Complete",piece,start,shot,end);
    }
    if (track.length) {
      await writeFile(resolve(folder,piece+".json"),JSON.stringify({ piece, fps, track })+"\n");
    }
    await page.close();
    if (recorded>=limit) break;
  }
  console.log("Saved",recorded,"frames at",fps,"fps");
} finally { await browser.close(); }

// Vite-only contact sheet and animation sampling tool. Uses the exhibition's
// real setup, material library and display transform without mounting its UI.
import * as T from "three";
import { projection, defaultView } from "../src/stage/projection";
import { catalog } from "../src/catalog";
import { advanceOpening, cues, cueAt, melody, standby, Transport } from "../src/motion";
import { concert, concertLight } from "../src/score";
const params = new URLSearchParams(location.search);
const canvas = document.querySelector("canvas");
const output = document.querySelector("output");
const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
renderer.debug.onShaderError = (gl,program,vertex,fragment) => {
  throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].join("\n"));
};
const display = projection(renderer, params.get("quality") ?? "balanced");
const piece = params.get("piece") ?? "turbofan";
async function initialize() {
  await display.prepare(piece);
  const study = display.select(piece);
  const options = Object.fromEntries((study.options ?? []).map(x => [x.id, x.initial]));
  const values = {
    time: 0, speed: 0, playing: false, reduced: false, effects: true, mode: "run", selected: "",
    shot: "hero", explode: 0, intro: 1, cover: false, reserve: .7, turns: 0, options, pattern: piece==="loom" ? [129,66,36,24,24,36,66,129] : melody,
  };
  const view = defaultView();
  let previous = performance.now();
  function sample(fields = {}) {
    const width = fields.width || innerWidth, height = fields.height || innerHeight;
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width,height,false);
    const frame = { ...values, ...fields, options: { ...options, ...fields.options } };
    if (frame.shot === "section" || frame.shot === "explode") frame.mode = frame.shot;
    if (frame.shot === "explode" && fields.explode == null) frame.explode = 1;
    if (frame.shot === "cover") frame.cover = true;
    const cue = cueAt(frame.time);
    const override = fields.concert ? concert(cue,frame) : fields.override;
    const lightSweep = fields.concert ? concertLight(cue,frame.time) : fields.lightSweep;
    const optical = display.draw({
      frame, view: { ...view, ...fields.view }, width, height, dt: fields.dt ?? (performance.now()-previous)/1000,
      economy: fields.economy, immediate: fields.immediate ?? true, still: fields.still ?? true, override, lightSweep,
    });
    previous = performance.now();
    return { ...display.metrics, ...optical };
  }
  const fields = { shot: params.get("shot") ?? "hero", time: Number(params.get("time") ?? 0) };
  const stats = sample(fields);
  console.log("Frame", stats);
  function openingAt(position) {
    const length = catalog[piece].opening;
    const t = new Transport(piece);
    t.start();
    const intro = advanceOpening(t,0,position*length,length);
    const shot = intro < 1 ? "hero" : study.openingEnd ?? "hero";
    return { intro, shot, time: t.time, speed: t.speed, reserve: t.reserve, playing: t.playing, lightSweep: Math.sin(intro*Math.PI)*.32 };
  }
  window.review = { display, study, sample, stats, canvas, renderer, values, view, openingAt, cues, standby };
  output.remove();
}
initialize().catch(error => { console.error(error); output.textContent = String(error); });

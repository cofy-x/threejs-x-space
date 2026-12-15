// Local Vite page. Use the same asset loader, frame budget and passes as the portal.
import { PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { Director, qualities } from "../src/state/director.ts";
import { machines, rack } from "../src/state/sequence.ts";
import { stage } from "../src/render/stage.ts";
import { inspectStorage, storageSurvey } from "./storage.mjs";

const element = (selector) => document.querySelector(selector);
const session = element("#session");
const test = element("#test");
const machine = element("#machine");
const quality = element("#quality");
const results = element("#results");
const save = element("#save");
const message = element("#message");
const number = new Intl.NumberFormat("en");
for (const id of rack) machine.add(new Option(machines[id].name, id));
for (const name of qualities) quality.add(new Option(name, name));
quality.value = "Balanced";
test.addEventListener("change", () => {
  element("#storage").hidden = test.value !== "storage";
  element("#timing").hidden = test.value !== "timing";
});

const next = () => new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())));
function percentile(values, p) {
  const sorted = values.sort((a, b) => a - b);
  return sorted[Math.ceil(p * values.length) - 1];
}

function summarize(id, tier, samples) {
  const elapsed = samples.reduce((total, frame) => total + frame.ms, 0);
  const middle = samples.find((frame) => frame.t >= 0.5);
  const fps = (1000 * samples.length) / elapsed;
  const p95 = percentile(
    samples.map((frame) => frame.ms),
    0.95,
  );
  const calls = percentile(
    samples.map((frame) => frame.calls),
    0.5,
  );
  const triangles = percentile(
    samples.map((frame) => frame.triangles),
    0.5,
  );
  const size = middle.width + " × " + middle.height;
  const cells = [
    machines[id].name,
    tier,
    fps.toFixed(1),
    p95.toFixed(1),
    calls,
    number.format(triangles),
    size,
  ];
  addRow(cells);
  return { id, tier, fps, p95, calls, triangles, elapsed, samples };
}

function addRow(cells) {
  const row = element("tbody").insertRow();
  for (const [index, text] of cells.entries()) {
    const cell = row.insertCell();
    cell.textContent = text;
    cell.dataset.label = element("thead tr").cells[index].textContent;
  }
}

function capabilities(gl) {
  const gpu = gl.getContext();
  const debug = gpu.getExtension("WEBGL_debug_renderer_info");
  return {
    renderer: debug ? gpu.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gpu.getParameter(gpu.RENDERER),
    hdr: Boolean(
      gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float"),
    ),
    multiDraw: gl.extensions.has("WEBGL_multi_draw"),
    dpr: devicePixelRatio,
    width: innerWidth,
    height: innerHeight,
  };
}

async function measure(id, tier, gl, director, runtime, signal, survey) {
  const { innerWidth: width, innerHeight: height } = window;
  function check() {
    signal.throwIfAborted();
    if (director.current.error) throw new Error(director.current.error);
    if (width !== innerWidth || height !== innerHeight) throw new Error("Window size changed.");
    if (gl.getContext().isContextLost()) throw new Error("WebGL context lost.");
  }
  director.set({ quality: tier });
  director.send({ type: "load", machine: id });
  while (director.current.loading) {
    check();
    await next();
  }
  check();
  if (survey) {
    const samples = await inspectStorage(survey, gl, runtime, director, width, height, check);
    const [still, , moving] = samples;
    const mib = (sample) => (sample.bytes.total / 1048576).toFixed(1);
    addRow([
      machines[id].name,
      tier,
      mib(still),
      mib(moving),
      still.calls,
      number.format(still.triangles),
      still.width + " × " + still.height,
    ]);
    return { id, tier, samples };
  }
  runtime.frame(0, width, height);
  check();
  // Flush the first still and shader setup before starting the wall clock.
  const gpu = gl.getContext();
  gpu.readPixels(0, 0, 1, 1, gpu.RGBA, gpu.UNSIGNED_BYTE, new Uint8Array(4));
  const samples = [];
  let start = await next();
  director.send({ type: "play" });
  do {
    const now = await next();
    check();
    const ms = now - start;
    start = now;
    runtime.frame(ms / 1000, width, height);
    check();
    const { calls, triangles, textures, geometries, width: w, height: h } = director.telemetry;
    samples.push({
      t: director.current.sequence.t,
      ms,
      calls,
      triangles,
      textures,
      geometries,
      width: w,
      height: h,
    });
  } while (director.current.sequence.playing);
  if (gpu.getError() !== gpu.NO_ERROR) throw new Error("WebGL reported a rendering error.");
  return summarize(id, tier, samples);
}

async function run(event) {
  event.preventDefault();
  if (!session.hidden) return;
  const selected = machine.value === "all" ? rack : [machine.value];
  const levels = quality.value === "all" ? qualities : [quality.value];
  const controller = new AbortController();
  const { signal } = controller;
  const stop = (reason) => controller.abort(new Error(reason));
  const main = element("main");
  const storage = test.value === "storage";
  const report = { test: test.value, runs: [] };
  element("#first").textContent = storage ? "Still MiB" : "FPS";
  element("#second").textContent = storage ? "Move MiB" : "P95 ms";
  element("#timing-notes").hidden = storage;
  element("#storage-notes").hidden = !storage;
  if (save.href) URL.revokeObjectURL(save.href);
  save.hidden = results.hidden = main.hidden = true;
  message.textContent = "";
  element("tbody").replaceChildren();
  session.hidden = false;
  const cancel = element("#stop");
  cancel.addEventListener("click", () => stop("Stopped."), { signal });
  cancel.focus();
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") stop("Stopped.");
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stop("The tab was hidden.");
    },
    { signal },
  );
  let gl, runtime;
  try {
    const options = {
      alpha: false,
      antialias: false,
      stencil: false,
      depth: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    };
    let survey;
    if (storage) {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", options);
      if (!context) throw new Error("WebGL 2 is unavailable.");
      survey = storageSurvey(context);
      Object.assign(options, { canvas, context });
    }
    gl = new WebGLRenderer(options);
    session.prepend(gl.domElement);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
    report.device = capabilities(gl);
    for (const tier of levels) {
      // Start each quality pass with a fresh adaptive resolution budget.
      const director = new Director(false, false);
      director.set({ quality: tier, sequence: { ...director.current.sequence, machine: selected[0] } });
      runtime = stage(gl, new Scene(), new PerspectiveCamera(33), director);
      for (const id of selected) {
        element("output").textContent = machines[id].name + " / " + tier;
        report.runs.push(await measure(id, tier, gl, director, runtime, signal, survey));
      }
      runtime.dispose();
      runtime = undefined;
    }
    message.textContent = "Complete.";
  } catch (error) {
    message.textContent = error.message;
  } finally {
    controller.abort();
    runtime?.dispose();
    gl?.dispose();
    gl?.domElement.remove();
    gl?.forceContextLoss();
    session.hidden = true;
    main.hidden = false;
    if (report.runs.length) {
      const data = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      save.href = URL.createObjectURL(data);
      results.hidden = save.hidden = false;
      save.focus({ preventScroll: true });
      if (element("tbody tr").getBoundingClientRect().bottom > innerHeight) {
        element(".summary").scrollIntoView({ block: "start" });
      }
    } else element("form button").focus();
  }
}
element("form").addEventListener("submit", run);

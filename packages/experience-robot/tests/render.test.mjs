import assert from "node:assert/strict";
import test from "node:test";
import { Texture, Vector3 } from "three";
import { prepareMaterials } from "../src/render/compile.ts";
import { condensation } from "../src/render/condensation.ts";

function setup() {
  const controller = new AbortController();
  const compiles = [];
  const queries = [];
  const gpu = {
    getExtension: () => ({ COMPLETION_STATUS_KHR: 91 }),
    isContextLost: () => false,
    getProgramParameter(program, property) {
      assert.equal(property, 91);
      queries.push(program);
      return queries.length > 1;
    },
  };
  const gl = {
    target: "canvas",
    moving: false,
    info: { programs: [] },
    getContext: () => gpu,
    getRenderTarget: () => gl.target,
    setRenderTarget: (target) => (gl.target = target),
    compile() {
      compiles.push([gl.target, gl.moving]);
      gl.info.programs.push({ program: gl.moving ? "motion" : "still" });
    },
  };
  const preview = { previewMaterials: (value) => (gl.moving = value) };
  const run = () => prepareMaterials(gl, {}, {}, "linear", controller.signal, preview);
  return { run, controller, gpu, gl, compiles, queries };
}

test("Both finishes compile in linear light and the canvas is restored before waiting", async () => {
  const { run, gl, compiles, queries } = setup();
  const pending = run();
  assert.equal(gl.target, "canvas");
  assert.equal(gl.moving, false);
  await pending;
  assert.deepEqual(compiles, [
    ["linear", true],
    ["linear", false],
  ]);
  assert.deepEqual(queries, ["motion", "motion", "still"]);
});

test("Cancelling a shader wait never queries disposed programs", async () => {
  const { run, controller, gpu, queries } = setup();
  const pending = run();
  controller.abort();
  gpu.isContextLost = () => assert.fail("The cancelled renderer is no longer available");
  await pending;
  assert.deepEqual(queries, ["motion"]);
});

test("Context loss, unsupported parallel compilation and thrown errors leave a usable target", async () => {
  const { run, gl, gpu, queries } = setup();
  const pending = run();
  gpu.isContextLost = () => true;
  await assert.rejects(pending, /context lost/);
  gpu.getExtension = () => null;
  gpu.isContextLost = () => false;
  await run();
  assert.deepEqual(queries, ["motion"]);
  gl.compile = () => {
    throw new Error("Driver error");
  };
  await assert.rejects(run(), /Driver error/);
  assert.equal(gl.moving, false);
  assert.equal(gl.target, "canvas");
});

test("Changing machines keeps the weather program and releases the old launch buffers", () => {
  const texture = new Texture();
  const vapour = condensation(texture);
  const events = (id) => ({ id, jets: [new Vector3(), new Vector3()], seconds: 3, wash: 0.6, sources: [] });
  vapour.configure(events("vortex"));
  const { material, geometry } = vapour.mist;
  let old = 0,
    current = 0,
    programs = 0;
  geometry.addEventListener("dispose", () => old++);
  material.addEventListener("dispose", () => programs++);
  const next = events("seraph");
  vapour.configure(next);
  vapour.update(next, true, false);
  assert.equal(old, 1);
  assert.equal(programs, 0);
  assert.equal(material, vapour.mist.material);
  assert.equal(material.uniforms.uJets.value, next.jets);
  assert.equal(material.uniforms.uRain.value, 0);
  assert.ok(geometry.index.count < vapour.mist.geometry.index.count);
  vapour.mist.geometry.addEventListener("dispose", () => current++);
  vapour.dispose();
  assert.deepEqual([old, current, programs], [1, 1, 1]);
  texture.dispose();
});

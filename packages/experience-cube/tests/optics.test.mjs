import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./load-source.mjs";

const { sceneSamples } = await loadSource("optics/post");

function context(hdr, depth, sdr = [4]) {
  const formats = { rgba16f: hdr, depth24: depth, rgba8: sdr };
  return {
    RGBA16F: "rgba16f",
    RGBA8: "rgba8",
    DEPTH_COMPONENT24: "depth24",
    getInternalformatParameter(_, format) {
      return formats[format] && new Int32Array(formats[format]);
    },
  };
}

test("the scene uses at most four samples shared by color and depth", () => {
  assert.equal(sceneSamples(context([8, 4, 2], [8, 4, 2]), true), 4);
  assert.equal(sceneSamples(context([4, 2], [2]), true), 2);
  assert.equal(sceneSamples(context([2], [4]), true), 0);
});

test("HDR without multisampling keeps the float target and the eight-bit path stays independent", () => {
  const gl = context([], [4]);
  assert.equal(sceneSamples(gl, true), 0);
  assert.equal(sceneSamples(gl, false), 4);
  assert.equal(sceneSamples(context(null, [4]), true), 0);
});

import assert from "node:assert/strict";
import test from "node:test";
import { pixelRatio, sampleCount } from "../src/render/quality.ts";

test("The drawing buffer respects its pixel budget, including on a 4K display", () => {
  for (const [width, height, device] of [[390,844,3], [1280,720,1], [3840,2160,2]]) {
    let previous = 0;
    for (const level of [0, .18, .36, .72, 1]) {
      const ratio = pixelRatio(width, height, device, level);
      assert.ok(ratio > 0 && ratio >= previous && ratio <= device);
      assert.ok(width * height * ratio ** 2 <= 920_000 + 2_200_000 * level + 1);
      previous = ratio;
    }
  }
  assert.equal(pixelRatio(390,844,3,1), 2);
  assert.equal(pixelRatio(1920,1080,1,1), 1);
});

test("HDR multisampling requires a sample count supported by both color and depth", () => {
  const select = (color, depth) => sampleCount({
    getContext: () => ({
      RGBA16F: 1, DEPTH_COMPONENT24: 2, RENDERBUFFER: 3, SAMPLES: 4,
      getInternalformatParameter(target, format, key) {
        assert.equal(target, 3);
        assert.equal(key, 4);
        const values = [null, color, depth][format];
        return values && new Int32Array(values);
      },
    }),
  });
  assert.equal(select([8,4,2], [4,2]), 4);
  assert.equal(select([4,2], [2]), 2);
  assert.equal(select([4], [2]), 0);
  assert.equal(select([], [4]), 0);
  assert.equal(select(null, [4,2]), 0);
});

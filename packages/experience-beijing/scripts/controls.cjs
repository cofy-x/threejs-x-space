const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const url = process.env.REVIEW_URL ?? "http://localhost:5491/scripts/review.html";
async function run() {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
  const p = await browser.newPage({ viewport: { width: 900, height: 540 } });
  try {
    await p.goto(url);
    await p.waitForFunction(() => !!window.r);
    const step = async (dt, pose, draw = true) =>
      p.evaluate(
        ([dt, pose, draw]) => {
          shot(dt, pose, draw);
          const w = r.walker();
          return {
            x: w.x,
            z: w.z,
            steps: w.steps,
            prompt: w.prompt,
            door: w.door,
            gate: w.gate,
            lift: w.curtain,
            radio: w.radio,
            pet: w.pet,
            seated: w.seated,
            direction: w.direction,
            pitch: w.pitch,
            height: w.height,
          };
        },
        [dt, pose, draw],
      );
    const move = async (key, t) => {
      await p.keyboard.down(key);
      await step(t, undefined, false);
      await p.keyboard.up(key);
      return step(0.48);
    };
    const use = async (t = 1.95) => {
      await p.evaluate(() => walk.interact());
      return step(t);
    };
    await step(0);
    const first = await move("w", 4);
    assert.ok(first.steps >= 8 && first.z < -5);
    const turned = await move("ArrowDown", 0.88);
    assert.ok(turned.pitch < -1 && turned.steps === first.steps);
    await p.keyboard.press("c");
    assert.ok((await step(0.75)).height < 1);
    await p.keyboard.press("r");
    await p.keyboard.press("Space");
    const before = await step(77.21);
    assert.ok(before.gate === 0 && before.direction);
    await p.keyboard.press("Space");
    assert.equal((await step(0.05)).prompt, "Push gate");
    assert.ok((await use()).gate > 0.95);
    const hall = await move("w", 2.86);
    assert.ok(hall.z < -84 && hall.z > -86.6);
    assert.ok((await use()).gate < 0.01);
    await move("a", 2.18);
    await move("w", 3.95);
    const yard = await step(5);
    assert.ok(yard.z < -90 && yard.z > -93);
    assert.equal(yard.prompt, "Pet the cat");
    assert.equal((await use(0.27)).pet, 1);
    await step(0.04, { x: 20, z: -93, yaw: 0 });
    await move("w", 1.48);
    const opened = await step(2.66);
    assert.ok(opened.door > 0.99 && opened.lift > 0.99);
    await step(4.3);
    const inside = await move("w", 3);
    assert.ok(inside.z < -98);
    assert.equal(inside.prompt, "Close door");
    const held = await use();
    if (held.door > 0.01) {
      assert.equal(held.prompt, "Step clear of the swing");
      await move("w", 0.21);
    }
    assert.ok((await step(1.55)).door < 0.01);
    assert.ok((await use()).door > 0.95);
    assert.ok((await use()).lift > 0.95);
    await step(0.05, { x: 21.61, z: -100.63 });
    assert.equal((await use()).seated, true);
    assert.equal((await use()).seated, false);
    await step(0.05, { x: 23.54, z: -102.29 });
    assert.equal((await use()).radio, true);
    assert.equal((await use()).radio, false);
    await step(0.1, { x: 17.88, z: -98.88, yaw: -Math.PI, pitch: 0.02 });
    await p.mouse.move(280, 244);
    await p.mouse.down();
    await p.mouse.move(570, 276, { steps: 32 });
    await p.mouse.up();
    await step(0.1);
    const clarity = () => p.evaluate(() => r.window.clarity(0, 0.664, 0.45));
    const clear = await clarity();
    assert.ok(clear > 64, "Dragging inside the pane should clear its local UV mask");
    const after = await move("s", 0.48);
    assert.ok((await clarity()) >= clear * 0.9, "Backing up must leave the stroke on the window");
    await p.evaluate(() => {
      const t = r.walker().time;
      for (let i = 1; i <= 40; i++) r.window.update(t + i * 0.7);
    });
    assert.ok((await clarity()) < clear * 0.7, "Mist should reform in the exposed area");
    assert.ok(after.z < -99.4);
    await step(0.1, { x: 20, z: -99.19, yaw: Math.PI, pitch: 0 });
    assert.ok((await move("w", 2.8)).z > -96.1);
    console.log("Manual input, door states, cat, chair, radio, window and return to the yard passed.");
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

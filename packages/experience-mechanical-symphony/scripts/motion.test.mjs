import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/catalog.ts";
import { advanceOpening, standby, Transport, cues, cueAt, duration, wrap, melody, notesAt, voiceLevel } from "../src/motion.ts";

const chapters = ["turbofan","v12","tourbillon","projector","loom","hummingbird","finale"];
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} ≠ ${b}`);
for (const chapter of chapters) {
  test(`${chapter} holds pause and integrates the same angle for irregular sampling`, () => {
    const sample = n => {
      const t = new Transport(chapter);
      t.start();
      for (let i=0; i<n; i++) t.advance(5/n);
      t.rate = .03125;
      for (let i=0; i<n; i++) t.advance(1/n);
      const held = t.time;
      t.pause();
      t.advance(23);
      assert.equal(t.time, held);
      t.seek(-11);
      assert.equal(t.time, chapter==="finale"?0:-11);
      t.seek(NaN);
      assert.ok(Number.isFinite(t.time));
      return held;
    };
    near(sample(17),sample(960));
  });
}
test("winding stores energy and replay cannot recharge a depleted spring", () => {
  for (const id of ["hummingbird","tourbillon"]) {
    const t = new Transport(id);
    t.start();
    t.advance(2e5);
    assert.equal(t.reserve,0);
    t.seek(-4);
    t.start();
    assert.equal(t.playing,false);
    t.wind(1);
    const partial = t.reserve;
    t.wind(-4);
    near(t.reserve,partial);
    t.wind(45);
    near(t.reserve,1);
    near(t.turns,t.barrel.turns);
    t.start();
    t.advance(.5);
    assert.ok(t.reserve<1);
  }
});
test("the concert covers all voices without gaps and holds its final pose", () => {
  let end = 0;
  for (const cue of cues) {
    assert.equal(cue.start,end);
    assert.equal(cueAt(cue.start),cue);
    assert.ok(cue.end > cue.start);
    assert.ok(voiceLevel(cue.piece,(cue.start+cue.end)/2)>0);
    end = cue.end;
  }
  assert.equal(end,duration);
  assert.equal(new Set(cues.map(c=>c.piece)).size,6);
  const t = new Transport("finale");
  t.start(); t.advance(121);
  assert.equal(t.time,duration);
  assert.equal(t.playing,false);
  t.start();
  assert.equal(t.time,0);
});
test("negative and multi-revolution contact sampling is periodic", () => {
  assert.equal(wrap(-.25,16),15.75);
  for(let i=-128;i<=128;i++) assert.equal(notesAt(melody,i),notesAt(melody,i+64));
});

for (const chapter of chapters.slice(0, -1)) {
  test(chapter+" opening holds, ramps and spring discharge agree across frame rates", () => {
    const length = catalog[chapter].opening;
    function sample(hz) {
      const t = new Transport(chapter);
      t.start();
      let opening = 0;
      const stop = length + .125;
      for (let i=0; i<stop*hz; i++) opening = advanceOpening(t,opening,Math.min(1/hz,stop-i/hz),length);
      assert.equal(opening,1);
      return [t.time,t.reserve,t.speed];
    }
    const reference = sample(144);
    for (const hz of [1,7,24,60,90]) {
      sample(hz).forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<1e-6, v+" ≠ "+reference[i]));
    }
  });
}
test("preloading follows the score and respects a held instrument",()=>{
  assert.deepEqual(standby("turbofan",1,1),[]);
  assert.deepEqual(standby("turbofan",8,1),["v12"]);
  assert.deepEqual(standby("turbofan",5,1.5),["v12"]);
  assert.deepEqual(standby("turbofan",46,1),["projector"]);
  assert.deepEqual(standby("hummingbird",119,1),[]);
});

test("only short consecutive entrances can reserve a second standby",()=>{
  assert.deepEqual(standby("turbofan",8,1.5,true),["v12"]);
  assert.deepEqual(standby("turbofan",98,.5,true),["v12"]);
  assert.deepEqual(standby("turbofan",98,1.5),["v12"]);
  assert.deepEqual(standby("turbofan",98,1.5,true),["v12","tourbillon"]);
  assert.deepEqual(standby("tourbillon",102,1,true),["projector","loom"]);
  assert.deepEqual(standby("loom",106,1.5,true),["hummingbird"]);
  for (const rate of [.5,1,1.5]) {
    for (let t=0;t<duration;t+=.125) {
      const piece=cueAt(t).piece;
      const queue=standby(piece,t,rate,true);
      assert.ok(queue.length<=2 && !queue.includes(piece));
      assert.equal(new Set(queue).size,queue.length);
      if (queue.length===2) assert.ok(t>=70);
    }
  }
});

test("the short scheduling forecast follows inertia during large changes of speed",()=>{
  for (const chapter of chapters) {
    const clock = new Transport(chapter);
    clock.start();
    for (const rate of [2,.025,4,1]) {
      clock.rate = rate;
      clock.advance(.027);
      const dt = .107, time = clock.time;
      const forecast = clock.predict(dt);
      clock.advance(dt);
      near(clock.time,time + forecast);
      assert.ok(forecast>0);
    }
    clock.pause();
    assert.equal(clock.predict(.107),0);
  }
});

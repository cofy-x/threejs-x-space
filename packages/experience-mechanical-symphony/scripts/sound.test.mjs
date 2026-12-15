import assert from "node:assert/strict";
import test from "node:test";
import { contacts } from "../src/sound/events.ts";
import { Sound } from "../src/sound/live.ts";
import { melody, notesAt, Transport, voiceLevel } from "../src/motion.ts";
import { pieces } from "../src/contract.ts";

function sequence(id,a,b,pattern = melody) {
  const result = [];
  contacts(id,a,b,pattern,h=>result.push(h));
  return result.sort((first,second)=>first.at-second.at);
}

test("physical event frequencies count strokes, releases, gate entries, picks and pins",()=>{
  const seconds = 16;
  assert.equal(sequence("v12",0,seconds).length,6*seconds);
  assert.equal(sequence("tourbillon",0,seconds).length,8*seconds);
  assert.equal(sequence("projector",0,seconds).length,24*seconds);
  const weaving = sequence("loom",0,seconds);
  assert.equal(weaving.length,4*seconds);
  for (const item of weaving) assert.ok(Math.abs(item.at%.5 - (item.sample==="shuttle" ? .14 : .375))<1e-12);
  const strikes = sequence("hummingbird",0,seconds);
  const pins = melody.reduce((n,v)=>n+v.toString(2).replaceAll("0","").length,0);
  assert.equal(strikes.length,pins);
  for (const { at,sample } of strikes) assert.ok(notesAt(melody,4*at)&(1<<Number(sample.slice(-1))));
});

test("contacts at shared or negative interval edges are scheduled exactly once",()=>{
  for (const h of [1/60,.107,.25,1/24,1/8,.14]) {
    const parts = [];
    for (let i=-100; i<381; i++) parts.push(...sequence("finale",h*i,h*(i+1)));
    for (const piece of pieces) {
      const interval = sequence("finale",-100*h,381*h).filter(hit=>hit.piece===piece);
      assert.deepEqual(parts.filter(hit=>hit.piece===piece),interval);
      assert.deepEqual(interval.map(hit=>hit.at),sequence(piece,-100*h,381*h).map(hit=>hit.at));
    }
  }
});

test("changing just one cylinder column changes only those contacts in every revolution",()=>{
  const pattern = new Array(64).fill(0);
  pattern[4] = 1|32|128;
  assert.deepEqual(sequence("hummingbird",0,32,pattern).map(i=>[i.at,i.sample]),[
    [1,"tongue-0"],[1,"tongue-5"],[1,"tongue-7"],[17,"tongue-0"],[17,"tongue-5"],[17,"tongue-7"],
  ]);
});

test("the orchestration has continuous levels, independent rests and no held tone after the coda",()=>{
  for (const piece of pieces) {
    assert.equal(voiceLevel(piece,0),0);
    assert.equal(voiceLevel(piece,120),0);
    let level = 0;
    for (let i=1; i<=12000; i++) {
      const next = voiceLevel(piece,i/100);
      assert.ok(next>=0 && next<=1.6 && Math.abs(level-next)<.012);
      level = next;
    }
  }
});

test("the live scheduler respects a depleted spring, exact manual steps and canceled tails",()=>{
  const sound = new Sound();
  const t = new Transport("hummingbird");
  const hits = [];
  let stops = 0;
  sound.enabled = true;
  sound.context = { currentTime: 0 };
  sound.instruments = {
    mix() {}, stop() { stops++; },
    schedule(piece,a,b,now,rate,pattern) { hits.push(...sequence(piece,a,b,pattern)); },
  };
  t.start();
  t.advance(1/30);
  sound.update(t,melody,0,0,0);
  assert.deepEqual(hits.map(hit=>hit.at),[0,0]);
  sound.stop();
  hits.length = 0;
  t.time = 15.97;
  t.reserve = .03 / 48;
  sound.context.currentTime = 15.97;
  sound.update(t,melody,0,15.95,0);
  assert.equal(hits.length,0);
  t.advance(.04);
  sound.context.currentTime = 16.01;
  sound.update(t,melody,0,15.97,0);
  assert.equal(stops,2);
  sound.turn("projector",0,1/24,melody,false);
  sound.turn("projector",1/24,0,melody,false);
  assert.deepEqual(hits.map(hit=>hit.at),[1/24]);
});

test("the two banks, alternating shuttles and ascending comb are spatially ordered",()=>{
  const stroke = sequence("v12",0,2);
  for (let i=1; i<stroke.length; i++) assert.equal(stroke[i].pan,-stroke[i-1].pan);
  const shuttle = sequence("loom",0,2).filter(x=>x.sample==="shuttle");
  assert.deepEqual(shuttle.map(x=>x.pan),[-.48,.48,-.48,.48]);
  const needles = sequence("hummingbird",0,.25,[255]);
  for (let i=1; i<8; i++) assert.ok(needles[i].pan>needles[i-1].pan);
});

test("a pin change cancels only the future contact window",()=>{
  const s = new Sound();
  s.enabled = true;
  s.context = {currentTime:0};
  const strikes = [];
  const cancellations = [];
  s.instruments = {
    mix() {},
    cancelFuture() { cancellations.push(s.context.currentTime); },
    schedule(piece,a,b,now,rate,pattern) { strikes.push(...sequence(piece,a,b,pattern)); },
  };
  const t = new Transport("hummingbird");
  t.start();
  t.advance(.20);
  const pattern = [0,2,...Array(62).fill(0)];
  s.update(t,pattern,0,.18,0);
  assert.equal(strikes[0].sample,"tongue-1");
  s.retime(t.time);
  pattern[1]=4;
  s.update(t,pattern,0,.2,0);
  assert.equal(strikes[1].sample,"tongue-2");
  assert.equal(cancellations.length,1);
});

test("the live score keeps every contact in phase through long frame stalls",()=>{
  const target = sequence("finale",0,120).filter(h=>voiceLevel(h.piece,h.at)>0);
  for (const rate of [.5,1,1.5]) {
    const t = new Transport("finale");
    t.rate=rate;
    const sound = new Sound();
    const hits = [];
    sound.enabled = true;
    sound.context = {currentTime:0};
    sound.instruments = {
      mix() {}, stop() {},
      schedule(piece,a,b,clock,speed,pattern) {
        for (const hit of sequence(piece,a,b,pattern)) {
          if (!voiceLevel(hit.piece,hit.at)) continue;
          const due = clock+(hit.at-a)/speed;
          assert.ok(due>=sound.context.currentTime,"a strike arrived too late");
          assert.ok(Math.abs(due-.008-hit.at/rate)<1.e-8,"off the shared clock");
          hits.push(hit);
        }
      },
    };
    t.start();
    const gaps = [.025,.016,.151,1.744,.006,.4,.071,2.8,.01];
    for (let i=0;t.playing;i++) {
      const dt = gaps[i%gaps.length], previous=t.time;
      t.advance(dt);
      sound.context.currentTime += dt;
      sound.update(t,melody,0,previous,0);
    }
    assert.deepEqual(hits.sort((a,b)=>a.at-b.at),target);
  }
});

test("the published score carries every audible contact, including simultaneous tongues",async()=>{
  const {score}=await import("./score.mjs");
  const data=score();
  assert.equal(data.cues.length,39);
  assert.equal(data.cues.at(-1).end,data.duration);
  assert.deepEqual(data.voices.map(v=>v.strikes.length),[0,631,783,1990,288,168]);
  assert.deepEqual(data.voices.filter(v=>v.continuous).map(v=>v.continuous),["air","motor"]);
  for (const v of data.voices) {
    assert.equal(v.envelope.length,data.duration/data.envelopeInterval+1);
    assert.ok(v.envelope.every(x=>Number.isFinite(x)&&x>=0));
    for (const [i,s] of v.strikes.entries()) {
      assert.ok(s.at>=0 && s.at<data.duration && voiceLevel(v.piece,s.at)>0);
      if (i) assert.ok(s.at>=v.strikes[i-1].at);
      if (v.piece==="hummingbird") {
        const pin=data.cylinder.pitches.indexOf(s.key);
        assert.ok(pin>=0 && notesAt(melody,s.at/.25)&(1<<pin));
      }
    }
  }
});

test("the music box MIDI round trip preserves 64 columns, rests, note ends and chords",async()=>{
  const {cylinder}=await import("./score.mjs");
  const {pitches}=await import("../src/motion.ts");
  for (const pattern of [melody,[...Array(63).fill(0),255],Array(64).fill(0)]) {
    const mid=cylinder(pattern);
    assert.equal(mid.toString("ascii",0,4),"MThd");
    assert.equal(mid.readUInt16BE(8),0);
    assert.equal(mid.readUInt16BE(10),1);
    assert.equal(mid.readUInt16BE(12),480);
    assert.equal(mid.toString("ascii",14,18),"MTrk");
    assert.equal(mid.readUInt32BE(18),mid.length-22);
    let pos=22, tick=0, end=false;
    const active=new Map(), columns=Array(64).fill(0);
    while(pos<mid.length) {
      let b,delta=0;
      do {
        b=mid.readUInt8(pos++);
        delta=delta*128+(b&127);
      } while(b&128);
      tick+=delta;
      const type=mid[pos++];
      if (type===255) {
        const key=mid[pos++],size=mid[pos++];
        if (key===81) assert.equal(mid.readUIntBE(pos,3),500000);
        if (key===47) end=true;
        pos+=size;
      } else if (type===192) assert.equal(mid[pos++],10);
      else {
        const note=mid[pos++],value=mid[pos++];
        assert.ok(pitches.includes(note));
        if (type===144) {
          assert.ok(value>0 && !active.has(note));
          assert.equal(tick%240,0);
          columns[tick/240] |= 1<<pitches.indexOf(note);
          active.set(note,tick);
        } else {
          assert.equal(type,128);
          assert.equal(tick-active.get(note),180);
          active.delete(note);
        }
      }
    }
    assert.ok(end && !active.size);
    assert.equal(tick,64*240);
    assert.deepEqual(columns,pattern);
  }
});

test("a missing output leaves playback on the visual clock and discards the suspended context",async t=>{
  const sound=new Sound();
  let release;
  let closed=false;
  const pending=new Promise(resolve=>{release=resolve;});
  sound.context={resume:()=>pending,close:()=>{closed=true;}};
  const alarm=t.mock.method(globalThis,"setTimeout",(callback,delay)=>{
    assert.equal(delay,4000);
    queueMicrotask(callback);
    return 0;
  });
  try {
    await assert.rejects(sound.toggle(),/audio output/);
    assert.equal(sound.context,undefined);
    assert.equal(sound.enabled,false);
    assert.equal(closed,true);
    assert.ok(Number.isFinite(sound.now));
    release();
    await pending;
    assert.equal(sound.instruments,undefined);
  } finally { alarm.mock.restore(); }
});

import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/catalog.ts";
import { pieces } from "../src/contract.ts";
import { advanceOpening, cues, melody, Transport } from "../src/motion.ts";
import { contacts } from "../src/sound/events.ts";
import { fixedCaptions, fixedOrder, fixedPose } from "./fixed-camera.mjs";
import { openingCaptions } from "./opening-captions.mjs";
import { printOrder } from "./print-order.mjs";

test("concert and overture have distinct chapter lists and gapless exposures",()=>{
  const concert = printOrder(false);
  const entrances = printOrder(true);
  assert.deepEqual(concert.cues,cues);
  assert.deepEqual(concert.chapters.map(c=>c.time),[0,12,24,36,48,60,76,98,108]);
  assert.deepEqual(entrances.chapters.map(c=>c.id),pieces);
  assert.deepEqual(entrances.chapters.map(c=>c.time),[0,11,25,38,52,65]);
  for (const [order,total] of [[concert,7200],[entrances,4860]]) {
    let frame = 0;
    for (const {start,end} of order.cues) {
      assert.equal(start*60,frame);
      assert.ok(Number.isInteger(end*60) && end>start);
      frame=end*60;
    }
    assert.equal(frame,total);
    assert.equal(frame,order.duration*60);
  }
});

test("contacts from the individually exposed opening frames match one continuous movement",()=>{
  for (const {piece,start,end} of printOrder(true).cues) {
    const length = catalog[piece].opening;
    assert.equal(end-start,length);
    const exposed=[], reference=[];
    let from=0;
    for (let i=1;i<=length*60;i++) {
      const t=new Transport(piece);
      t.start();
      advanceOpening(t,0,i/(length*60)*length,length);
      assert.ok(t.time>=from);
      contacts(piece,from,t.time,melody,hit=>exposed.push(hit));
      from=t.time;
    }
    contacts(piece,0,from,melody,hit=>reference.push(hit));
    const order=(a,b)=>a.at-b.at;
    assert.deepEqual(exposed.sort(order),reference.sort(order),piece);
    if (piece==="turbofan") assert.ok(from<length*.42);
    else assert.ok(reference.length>0);
  }
});

test("each caption track starts at zero and rejoins the complete overture without drift",()=>{
  const order = printOrder(true);
  const parse = text=>text.trim().split("\n\n").slice(1).map(row=>{
    const [stamp,line] = row.split("\n");
    const [from,to] = stamp.split(" --> ").map(t=>Date.parse("1970-01-01T"+t+"Z"));
    assert.ok(line && to>from && to-from>=1500);
    return { from,to,line };
  });
  const all = [];
  for (const {piece,start,end} of order.cues) {
    const track = parse(openingCaptions(order,piece));
    let previous=0;
    for (const { from,to,line } of track) {
      assert.equal(from,previous);
      previous=to;
      all.push({ from:from+start*1000,to:to+start*1000,line });
    }
    assert.equal(previous,(end-start)*1000);
  }
  assert.deepEqual(parse(openingCaptions(order)),all);
});

test("fixed cameras hold exposure through a full separation and the return to assembly",()=>{
  const {cues,chapters,duration} = fixedOrder();
  assert.deepEqual(chapters.map(c=>c.id),pieces);
  assert.equal(duration,112);
  let frame = 0;
  for (const piece of pieces) {
    const tripods = cues.filter(c=>c.piece===piece);
    assert.equal(tripods.length,3);
    assert.equal(tripods[1].shot,"explode");
    let time = 0;
    for (const cue of tripods) {
      assert.equal(frame,cue.start*60);
      const initial = fixedPose(cue,frame,60);
      const span = [];
      for (;frame<cue.end*60;frame++) {
        const pose = fixedPose(cue,frame,60);
        assert.equal(pose.effects,false);
        assert.equal(pose.view.auto,false);
        assert.deepEqual(pose.view,initial.view);
        assert.equal(pose.time,time);
        assert.ok(pose.end>time && pose.reserve>0 && pose.reserve<=1);
        span.push(pose.explode);
        time=pose.end;
      }
      if (cue.shot==="explode") {
        assert.equal(span.length,480);
        assert.equal(span.filter(x=>x===1).length,120);
        assert.ok(span[0]<.00003);
        span.forEach((v,i)=>assert.ok(Math.abs(v-span.at(-1-i))<1e-12));
      } else assert.ok(span.every(v=>v===0));
    }
    assert.equal(time,piece==="hummingbird" ? 32 : piece==="projector" ? 2 : 8);
  }
  assert.equal(frame,6720);
});

test("fixed-view captions name every change of lens and carry through the last wing stroke",()=>{
  const order = fixedOrder();
  const lines = fixedCaptions(order).trim().split("\n\n").slice(1);
  const starts = [];
  let end=0;
  for (const line of lines) {
    const [timing,words] = line.split("\n");
    const [from,to] = timing.split(" --> ").map(t=>Date.parse("1970-01-01T"+t+"Z")/1000);
    assert.ok(words && to-from>=2);
    assert.equal(from,end);
    starts.push(from);
    end=to;
  }
  assert.equal(end,order.duration);
  assert.ok(order.cues.every(cue=>starts.includes(cue.start)));
});

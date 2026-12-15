import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { URL } from "node:url";
import d from "../../src/pieces/loom/dimensions.json" with { type: "json" };
import design from "../../src/pieces/loom/design.json" with { type: "json" };
import {
  cardPosition, cards, course, drape, fold, pickRow, pose, radius, shaftY, shaftZ, spacing, takeUp, tie, wrap,
} from "../../src/pieces/loom/motion.ts";
import { MeshStandardMaterial } from "three";
import { chain } from "../../src/pieces/loom/cards.ts";
import { PointPaper, raster } from "../../src/pieces/loom/paper.ts";

const bytes = readFileSync(new URL("../../src/assets/loom/point-paper.bin", import.meta.url));
const near = (actual, expected, tolerance = 1e-10) => assert.ok(
  Math.abs(actual - expected) < tolerance, String(actual) + " differs from " + expected,
);
const turn = Math.PI * 2;

test("The crank, pitman and suspended sword close exactly through a signed repeat", () => {
  for (let i = -1800; i <= 3600; i++) {
    const t = i / 137;
    const p = pose(t), { reed } = p;
    near(Math.hypot(reed.pinY - shaftY, reed.pinZ - shaftZ), d.throw);
    near(Math.hypot(reed.pinY - reed.y, reed.pinZ - reed.z), d.pitman);
    near(Math.hypot(d.swordY - reed.y, d.swordZ - reed.z), d.sword);
    near(reed.y, reed.pinY - d.pitman * Math.sin(reed.pitman));
    near(reed.z, d.swordZ - d.sword * Math.sin(reed.sword));
    const again = pose(t + 48);
    near(again.reed.angle, reed.angle);
    near(again.press, p.press);
    near(again.shuttle, p.shuttle);
  }
  for (let i = -96; i <= 96; i++) {
    const beat = pose(i * .5 + .375);
    near(beat.reed.z, d.fell);
    near(beat.lift, 0);
    near(beat.advance, 0);
    near(beat.lock, 1);
    assert.equal(beat.pick, wrap(i, 96));
  }
});

test("The open shed clears the swept shuttle envelope before either bank descends", () => {
  let smallest = Infinity;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2000; i++) {
      const p = pose((j + i / 2000) * .5);
      if (p.cross > 0 && p.cross < 1) {
        near(p.lift, d.stroke);
        near(p.press, 1);
      }
      for (const end of tie) {
        if (Math.abs(end.x - p.shuttle) >= .183) continue;
        const top = d.warp + p.lift * (d.fell - p.shuttleZ - .036) / (d.fell - end.z);
        smallest = Math.min(smallest, top - p.shuttleY - .023 - .00289);
        assert.ok(p.shuttleY - .023 > d.warp + .00289);
      }
      if (p.advance > 0) assert.equal(p.lock, 1);
    }
  }
  assert.ok(smallest > .0007);
  assert.ok(smallest < .002);
  near(pose(.181).shuttle, 0);
  near(pose(.681).shuttle, 0);
});

test("All 192 eyes have distinct ties and a card is only read at full engagement", () => {
  assert.equal(tie.length, 192);
  assert.equal(new Set(tie.map(t => t.hookX + "," + t.hookZ)).size, 192);
  assert.equal(new Set(tie.map(t => t.needleY + "," + t.hookZ)).size, 192);
  near(tie[191].x - tie[0].x + spacing, design.width);
  for (let i = 0; i < 2000; i++) {
    const p = pose(i / 4000);
    if (p.index > 0) {
      near(p.press, 0);
      near(p.lift, 0);
      assert.ok(p.drumX + d.drum / Math.sqrt(2) < -.392);
    }
    if (p.lift > 0) {
      near(p.slide, d.needleThrow);
      near(p.press, 1);
      const card = cardPosition(p, 0);
      near(card.x + .00161, -.3914 + p.slide, .00002);
      assert.ok(-.3914 - p.drumX > .082);
      // The rejected crook misses its knife and the stem clears the next.
      assert.ok(.033 + .004 - p.slide < .018 - .007);
      assert.ok(p.slide + .004 < d.hookPitch - .018 - .007);
    }
  }
});

test("Each laced card meets the next, including across the indexing seam", () => {
  function joint(card, end) {
    const distance = card.length * (end ? .5 : -.5);
    return [card.x - Math.sin(card.angle) * distance, card.y + Math.cos(card.angle) * distance];
  }
  for (let i = 0; i <= 500; i++) {
    const p = pose(i / 1000);
    let previous;
    for (const k of cards) {
      const card = cardPosition(p,k);
      assert.ok(card.length > .23 && card.length <= d.drum + 1e-10);
      const [x, y] = joint(card,false);
      if (previous) {
        near(x, previous[0]);
        near(y, previous[1]);
      }
      previous = joint(card,true);
    }
  }
  const before = pose(.4999999999), after = pose(.5);
  for (const offset of cards.slice(1)) {
    const left = cardPosition(before,offset), right = cardPosition(after,offset-1);
    near(left.x,right.x);
    near(left.y,right.y);
  }
  for (const [p, k] of [[before,cards[0]],[after,cards.at(-1)]]) {
    const card = cardPosition(p,k);
    assert.ok(card.y + card.length*.5 < fold);
  }
});

test("The 96-tooth cloth beam advances one pick per card and returns without slip", () => {
  for (let pick = 0; pick < 96; pick++) {
    const start = pose(pick * .5), finish = pose(pick * .5 + .499);
    near((finish.roll - start.roll) * radius, course);
    near((finish.roll - start.roll) * radius * .5 * 2, course);
    near(finish.pawlZ, start.pawlZ);
    near(finish.pawlY, start.pawlY);
    near(pose(pick * .5 + .36).pawlZ, 0);
    near(finish.pawlZ * 96, turn * .239);
    assert.equal(pickRow(start.pick - 1), pickRow(start.pick + 95));
  }
  for (const time of [10, 58, 106]) {
    const p = pose(time);
    const center = (48 - pickRow(p.pick) + 96) * course;
    assert.ok(center - .5 * design.repeat > drape);
    assert.ok(center + .5 * design.repeat < takeUp);
    near(center, 1.397);
  }
});

test("The three finished point papers and the eight custom rows drive the same binding", () => {
  const paper = new PointPaper(bytes);
  const fingerprints = new Set();
  for (let design = 0; design < 3; design++) {
    paper.select(design, 0, []);
    assert.ok(paper.plate.some(n => n & 128));
    assert.ok(paper.plate.some(n => !(n & 128)));
    fingerprints.add(Buffer.from(paper.plate).toString("base64"));
    const version = paper.version;
    paper.select(design, 2, []);
    assert.equal(paper.version, version);
  }
  assert.equal(fingerprints.size, 3);
  const rows = [0, 1, 128, 237, 17, 85, 170, 255];
  paper.select(3, 2, rows);
  for (let j = -12; j < 110; j++) for (let i = 0; i < 192; i++) {
    const on = Boolean(rows[wrap(j,8)] & (1 << (i % 8)));
    assert.equal(paper.lifted(j, i), on);
    assert.equal(paper.pixels[(pickRow(j) * 192 + i) * 4 + 3], on ? 255 : 0);
  }
  const before = paper.version;
  rows[6] ^= 1;
  paper.select(3, 2, rows);
  assert.equal(paper.version, before + 1);
});

test("Export uses the live plate and palette at the physical cloth aspect", () => {
  const paper = new PointPaper(bytes);
  const first = raster(paper, 768);
  assert.equal(first.width, 768);
  assert.equal(first.height, 352);
  assert.equal(first.data.length, 768 * 352 * 4);
  paper.select(0, 3, []);
  const pale = raster(paper, 768);
  assert.ok(pale.data.some((c,i) => Math.abs(first.data[i] - c) > 100));
  paper.select(3, 0, Array(8).fill(0));
  const ground = raster(paper,768);
  paper.select(3, 0, Array(8).fill(255));
  const lifted = raster(paper,768);
  assert.ok(ground.data.every((c,i) => i % 4 === 3 ? c === 255 : c < 74));
  assert.ok(lifted.data.some((c,i) => i % 4 !== 3 && c > 170));
});

test("The packed GLB retains all reader bores and independent moving nodes", () => {
  const file = readFileSync(new URL("../../src/assets/loom/jacquard.glb", import.meta.url));
  const doc = JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
  assert.ok(doc.extensionsUsed.includes("EXT_meshopt_compression"));
  const named = new Map(doc.nodes.map(node => [node.name,node]));
  for (const id of ["Crank","Tappet","Carriage","Cylinder","Pawl","PawlLever","Sword","Shuttle","WhipCover"]) assert.ok(named.has(id));
  for (const id of ["Needle","NeedleEye","Hook","Neck","Lingo","Heddle","ReaderBore","ReedDent"]) {
    const node = named.get(id+"Array");
    const attributes = node.extensions.EXT_mesh_gpu_instancing.attributes;
    assert.equal(doc.accessors[attributes.TRANSLATION].count, id==="ReaderBore" ? 768 : id==="ReedDent" ? 193 : 192);
  }
  assert.ok(!named.has("OfflineSilk"));
});

test("a warm-up card releases its empty geometry before the first woven row", () => {
  const paper = new PointPaper(bytes);
  const panels = chain({ material: () => new MeshStandardMaterial() }, paper);
  const blank = panels.group.children[0].geometry;
  let releases = 0;
  blank.addEventListener("dispose", () => releases++);
  panels.update(pose(.2));
  assert.ok(panels.group.children.every(card => card.geometry !== blank));
  assert.equal(releases, 1);
  panels.update(pose(.8));
  panels.dispose();
  assert.equal(releases, 1);
});

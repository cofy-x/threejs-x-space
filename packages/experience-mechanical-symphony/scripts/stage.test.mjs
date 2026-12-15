import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { compose, easeComposition, centered } from "../src/stage/composition.ts";
import { cameraRig, opening } from "../src/stage/camera.ts";
import { optics } from "../src/stage/optics.ts";
import { adaptiveBudget } from "../src/stage/sampling.ts";
import { filterPanorama } from "../src/stage/reflections.ts";
import { inspection } from "../src/stage/inspection.ts";
import { contacts } from "../src/sound/events.ts";
import { Player } from "../src/player.ts";
import { concert } from "../src/score.ts";
import { cueAt, cues, melody } from "../src/motion.ts";

const near = (a,b,e = 1e-8) => assert.ok(Math.abs(a-b)<e,a+" ≠ "+b);
const lens = { eye:[2,3,11], target:[0,.3,0], lens:60, aperture:.3, focus:10.7, roll:.13 };
const player = () => {
  globalThis.matchMedia = () => ({ matches:false });
  globalThis.devicePixelRatio = 1;
  return new Player();
};

test("a 24 mm portrait or landscape guide stays inside the free area beside a drawer",()=>{
  for (const area of [
    { width:1440,height:900,top:85,left:419,bottom:747,right:1428 },
    { width:390,height:844,top:64,left:12,bottom:381,right:378 },
    { width:844,height:390,top:47,left:330,bottom:307,right:832 },
  ]) {
    const { x,y,scale } = compose(area,true);
    const { width, height, left, top, right,bottom } = area;
    const w = scale*height*(width<height?9/16:16/9);
    near(width*(1+x),left+right);
    near(height*(1-y),top+bottom);
    assert.ok(w<=right-left+1e-6 && scale*height<=bottom-top+1e-6);
    const position = { ...centered };
    for (let i=0;i<80;i++) easeComposition(position,{ x,y,scale },1/60,false);
    assert.deepEqual(position,{ x,y,scale });
  }
});

test("opening interpolation is continuous at intermediate camera stops and preserves focus",()=>{
  const stops = [
    { ...lens, at:0 },
    { ...lens, at:.24, eye:[3,4,10], lens:74, focus:9.4 },
    { ...lens, at:1, eye:[4,6,6], lens:130, focus:8.3, portrait:{ ...lens, lens:38 } },
  ];
  for (const stop of stops) {
    const state = opening(stops,stop.at,false);
    near(state.lens,stop.lens);
    near(state.focus,stop.focus);
    assert.deepEqual(state.eye,stop.eye);
  }
  near(opening(stops,1,true).lens,38);
  const eps = 1e-6;
  const before = (74-opening(stops,.24-eps,false).lens)/eps;
  const after = (opening(stops,.24+eps,false).lens-74)/eps;
  assert.ok(before>20);
  near(before,after,.005);
  for (let i=0;i<=100;i++) {
    const { eye } = opening(stops,i/100,false);
    assert.ok(eye[0]>=2 && eye[0]<=4 && eye[2]>=6 && eye[2]<=11);
  }
});

test("directing preserves the camera position and the previous manual focus bias",()=>{
  const camera = new T.PerspectiveCamera();
  const rig = cameraRig(camera);
  const frame = s=>rig.frame(s,1440,900,.016,false,false,0,0,-1);
  frame(lens);
  const initial = camera.position.clone();
  rig.take();
  const held = frame({ ...lens, eye:[11,0,0], lens:20 });
  near(initial.distanceTo(camera.position),0);
  near(held.focus,lens.focus);
  near(held.lens,lens.lens);
  rig.zoom(-.29);
  rig.orbit(24,14);
  for (let i=0;i<80;i++) frame(lens);
  assert.ok(rig.settled);
  assert.ok(camera.position.distanceTo(initial)>1);
  assert.equal(camera.matrixWorld.elements.every(Number.isFinite),true);
});

test("a paused shot completely sheds the last exposure then stops drawing",()=>{
  const camera = new T.PerspectiveCamera();
  const weights = [];
  let passes = 0, target;
  const lens = optics({
    extensions:{ has:()=>true },
    getContext:()=>({ getInternalformatParameter:()=>new Int32Array() }),
    setRenderTarget:value=>{ target = value; },
    render:quad=>{
      passes++;
      if (target) {
        const { adapt, reading, history } = quad.material.uniforms;
        assert.equal(target.texture,reading.value);
        assert.notEqual(target.texture,history.value);
        weights.push(adapt.value);
      }
    },
  },"performance");
  const take = { focus:1,aperture:0,ev:0,auto:true,effects:false,still:true,grade:1,seconds:0,delta:.016 };
  for (const dt of [1/144,1/60,.08,.47]) {
    lens.reset();
    lens.develop(camera,{ ...take,still:false });
    assert.equal(weights.at(-1),1);
    lens.develop(camera,take);
    weights.length=0;
    for (let i=0;i<90;i++) lens.settle(dt);
    assert.ok(weights.length>=4 && weights.length<65);
    assert.ok(weights.every(w=>w>0 && w<=1));
    assert.equal(weights.at(-1),1);
    const done = passes;
    lens.settle(dt);
    assert.equal(passes,done);
    lens.develop(camera,{ ...take,auto:false });
    lens.settle(dt);
    assert.equal(passes,done+2);
  }
  lens.dispose();
});

test("automatic sampling ignores long stalls, adapts under load and restores still detail",()=>{
  for (const quality of ["high","balanced","performance"]) {
    const budget = adaptiveBudget(quality);
    const step = (dt, moving=true) => budget(dt,1920,1080,2,moving,true);
    const initial = step(0);
    assert.deepEqual(step(8),initial);
    for (let i=0;i<80;i++) step(.128);
    const reduced = step(.128);
    assert.ok(reduced.economy && reduced.scale<initial.scale && reduced.interval>.1);
    near(step(.128,false).scale,initial.scale);
    assert.equal(step(.128,false).economy,false);
    for (let i=0;i<480;i++) step(.012);
    near(step(.012).scale,initial.scale);
  }
  const budget = adaptiveBudget("high");
  for (let i=0;i<100;i++) {
    const detail = budget(.125,960,540,1,true,false);
    assert.equal(detail.economy,false);
    assert.ok(detail.scale>=.86);
  }
});

test("a section never clips a shared studio material and hiding one branch is reversible",()=>{
  const model = new T.Group(), set = new T.Group();
  const original = new T.MeshStandardMaterial();
  const geometry = new T.BoxGeometry(.4,.5,1);
  const body = new T.Mesh(geometry,original), drive = new T.Mesh(geometry,original);
  const stand = new T.Mesh(geometry,original);
  set.add(stand);
  model.add(body,drive);
  drive.position.x = 4;
  model.updateMatrixWorld();
  const part = { nodes:[drive],id:"drive",shot:lens };
  const inspect = inspection({ model,set,parts:[part],cut:{ normal:[1,0,0],range:2 } });
  assert.equal(inspect.identify(drive),part);
  inspect.prepare({ mode:"section" },.75,Math.PI/2,false);
  assert.notEqual(stand.material,original);
  assert.equal(stand.material.clippingPlanes,null);
  near(original.clippingPlanes[0].normal.z,-1);
  near(original.clippingPlanes[0].constant,1.5);
  inspect.restore();
  inspect.prepare({ mode:"explode",selected:"drive" },0,0,true);
  assert.equal(original.clippingPlanes,null);
  assert.equal(body.layers.mask,0);
  near(inspect.portrait(part,1.6).target[0],4);
  inspect.restore();
  assert.equal(body.layers.mask,1);
  inspect.dispose();
});

test("a camera handoff holds its subject and user presets without overwriting the score",()=>{
  const p = player();
  p.enter("finale",false);
  p.transport.seek(78);
  p.displayFrame = p.pose();
  concert(cueAt(78),p.displayFrame);
  p.direct(true);
  assert.equal(p.shot,"interior");
  const selected = p.sequence;
  p.transport.advance(7);
  const held = p.pose();
  assert.equal(concert(cueAt(p.transport.time),held,p.piece),undefined);
  assert.equal(held.shot,"interior");
  assert.equal(held.time,85);
  p.direct(false);
  assert.ok(p.sequence > selected);
  const directed = p.pose();
  const apply = concert(cueAt(85),directed);
  assert.equal(directed.shot,"back");
  assert.ok(apply(lens).eye.every(Number.isFinite));
  for (const cue of cues) {
    const frame = { ...p.pose(),time:cue.start };
    const move = concert(cue,frame);
    const shot = move({ ...lens,portrait:lens });
    assert.equal(frame.shot,cue.shot);
    assert.ok(shot.portrait.eye.every(Number.isFinite));
  }
});

test("loom punch edits cannot replace the cylinder notes during a concert",()=>{
  const p = player();
  p.enter("finale",false);
  p.transport.seek(57);
  p.loading = false;
  p.piece = "loom";
  p.card = Array(8).fill(128);
  const mixes = [];
  p.sound.update = (t,pins)=>mixes.push([...pins]);
  p.tick(false);
  assert.deepEqual(mixes,[[...melody]]);
  assert.deepEqual(p.pose().pattern,p.card);
});

test("an inspection can be photographed and restored and an opening resets overlays",()=>{
  const p = player();
  p.enter("turbofan",false);
  p.selectMode("explode");
  p.choose("blade");
  p.view.isolate = true;
  p.selectMode("photo");
  p.view.ev = 1.5;
  assert.equal(p.pose().mode,"explode");
  p.endPhoto();
  assert.equal(p.selected,"blade");
  assert.equal(p.view.isolate,true);
  assert.equal(p.view.ev,0);
  p.setOption("flow",3);
  p.setOption("casing",2);
  p.replay();
  assert.equal(p.intro,0);
  assert.deepEqual(p.options,{ flow:0,casing:0 });
  assert.equal(p.mode,"run");
  assert.equal(p.selected,"");
});

test("stepping film after a continuous drag registers the next image in its gate",()=>{
  const p=player();
  p.enter("projector",false);
  p.jog(12.63);
  near(p.transport.time,12.63/24);
  const strikes = [];
  p.sound.enabled = true;
  p.sound.instruments = {
    schedule(id,start,end,at,rate,pattern) {
      contacts(id,start,end,pattern,hit=>strikes.push(hit.at));
    },
  };
  p.step(1);
  near(p.transport.time,14/24);
  p.step(-1);
  near(p.transport.time,13/24);
  assert.deepEqual(strikes,[14/24]);
  p.jog(-16.18);
  p.step(-1);
  near(p.transport.time,-4/24);
  assert.equal(p.transport.playing,false);
});

test("when power runs out the watch requests its crown and the music box its key",()=>{
  for (const [id,control] of [["tourbillon","crown"],["hummingbird","key"]]) {
    const p=player();
    let now=0;
    Object.defineProperty(p.sound,"now",{get:()=>now});
    p.reduced=true;
    p.enter(id,false);
    p.loading=false;
    p.play();
    now+=p.transport.barrel.capacity;
    p.tick(false);
    assert.equal(p.transport.reserve,0);
    assert.equal(p.transport.playing,false);
    assert.ok(p.message.includes("Wind the "+control));
    p.play();
    assert.equal(p.panel,"study");
    assert.ok(p.message.includes("Turn the "+control));
    p.jog(1,true);
    assert.equal(p.message,"");
    p.play();
    assert.ok(p.transport.playing);
    near(p.transport.reserve,1/p.transport.barrel.turns);
  }
});

test("a tempo change takes effect at the gesture, even between display frames",()=>{
  const p=player();
  p.reduced=true;
  p.enter("finale",false);
  p.loading=false;
  let now=0;
  Object.defineProperty(p.sound,"now",{get:()=>now});
  p.play();
  now=.35;
  p.rate(1.5);
  near(p.transport.time,.35);
  now=.65;
  p.tick(false);
  near(p.transport.time,.35+.3*1.5-.5*.075*(1-Math.exp(-.3/.075)));
});

test("the no-float-target probe keeps all six axes, HDR energy and CubeUV roughness levels",()=>{
  const width = 256, height = 128;
  const pixels = new Uint16Array(width*height*4);
  const pack = T.DataUtils.toHalfFloat;
  for (let j=0; j<height; j++) for (let i=0; i<width; i++) {
    const theta = Math.PI*((i+.5)/width-.5)*2;
    const phi = Math.PI*(.5-(j+.5)/height);
    pixels.set([
      pack(2+Math.cos(phi)*Math.cos(theta)),
      pack(2+Math.sin(phi)),
      pack(2+Math.cos(phi)*Math.sin(theta)),pack(1),
    ],4*(j*width+i));
  }
  const image = new T.DataTexture(pixels,width,height,T.RGBAFormat,T.HalfFloatType);
  const map = filterPanorama(image);
  assert.equal(map.mapping,T.CubeUVReflectionMapping);
  assert.equal(map.type,T.HalfFloatType);
  assert.equal(map.colorSpace,T.LinearSRGBColorSpace);
  assert.equal(map.minFilter,T.LinearFilter);
  assert.equal(map.generateMipmaps,false);
  assert.deepEqual([map.image.width,map.image.height],[384,512]);
  function sample(x,y) {
    const offset = 4*(y*384+x);
    return Array.from(map.image.data.subarray(offset,offset+4),T.DataUtils.fromHalfFloat);
  }
  for (let face=0; face<6; face++) {
    const component = face%3;
    const sign = face<3?1:-1;
    for (let level=0; level<10; level++) {
      const size = Math.max(16,128>>level);
      const x = size*component+48*Math.max(0,level-3);
      const y = 4*(128-size)+(sign<0?size:0);
      const center = sample(x+size/2,y+size/2);
      assert.equal(center[3],1);
      assert.ok(center.every(Number.isFinite));
      const along = sign*(center[component]-2);
      if (level===0) near(along,1,.004);
      if (level===9) assert.ok(along<.86 && along>.55);
      assert.ok(along>.5);
      for (const i of [x,x+size-1]) for (const j of [y,y+size-1]) {
        assert.equal(sample(i,j)[3],1,"incomplete face gutter");
      }
    }
  }
  // The +X and +Z sides meet. Both of the outermost texels overhang the seam.
  for (let y=1;y<127;y+=17) {
    const a=sample(127,y), b=sample(256,y);
    for (let c=0;c<3;c++) near(a[c],b[c],.05);
  }
  image.dispose();
  map.dispose();
});

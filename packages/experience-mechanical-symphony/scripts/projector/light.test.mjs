import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Raycaster,Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import d from "../../src/pieces/projector/dimensions.json" with { type: "json" };
import { exposure, optics } from "../../src/pieces/projector/optics.ts";
import { ribbon } from "../../src/pieces/projector/ribbon.ts";
import { framePitch, gateHome, geneva, locate, transport, wheels } from "../../src/pieces/projector/transport.ts";

const pi = Math.PI;
const { scale:mm, pitch } = d;
function near(a,b,tolerance=1e-8) {
  assert.ok(Math.abs(a-b)<tolerance, `Expected ${a} within ${tolerance} of ${b}`);
}
const sample = (path,s) => locate(path,s,{});
function angle(actual,expected,period=2*pi) {
  const turns = (actual-expected)/period;
  near(turns,Math.round(turns),2e-6);
}

test("The 35 mm print remains tangent all the way from supply to take-up", () => {
  for (const t of [-82,-80,0,45,295,365,371]) for (let i=0; i<31; i++) {
    const path = transport(t*d.fps+i/31);
    for (const span of path.spans.slice(1)) {
      const left = sample(path,span.s-1e-6);
      const right = sample(path,span.s+1e-6);
      for (const axis of ["x","y","dx","dy"]) near(left[axis],right[axis],2.1e-6);
    }
    const stops = [wheels.feed,wheels.index,wheels.hold,wheels.diverter,
      d.swivel,d.guide,{...d.feed,radius:path.supply.radius},{...d.takeup,radius:path.takeup.radius}];
    for (let s=path.start; s<path.end; s+=1.33) {
      const { x,y,dx,dy } = sample(path,s);
      near(dx*dx+dy*dy,1);
      for (const wheel of stops) assert.ok(Math.hypot(x-wheel.x,y-wheel.y)>=wheel.radius-1e-7);
    }
    for (const [wheel,s,r] of [[d.feed,path.start,path.supply.radius],[d.takeup,path.end,path.takeup.radius]]) {
      const q = sample(path,s);
      near(q.x-wheel.x,-q.dy*r);
      near(q.y-wheel.y,q.dx*r);
    }
  }
});

test("The wound area includes changing free spans and both reels match the linear feed speed", () => {
  const total = p => pi*(p.supply.radius**2+p.takeup.radius**2)+d.thickness*(p.end-p.start);
  const area = total(transport(0));
  const h = .0001;
  for (let t=-90; t<421; t+=3) {
    const f = t*d.fps+.19;
    const path = transport(f), a = transport(f-h), b = transport(f+h);
    near(total(path),area,1e-6);
    for (const name of ["supply","takeup"]) {
      const r = path[name].radius;
      assert.ok(r>d.coreRadius && r<111);
      near(r*(b[name].rotate-a[name].rotate)/(2*h*framePitch),-1,3e-6);
    }
  }
  assert.ok(transport(50).takeup.radius>transport(0).takeup.radius);
  assert.ok(transport(50).supply.radius<transport(0).supply.radius);
});

test("A radial pin indexes one quarter turn in the first quarter cycle, then locks", () => {
  for (let i=-2080; i<=2080; i++) {
    const f = i/512;
    const g = geneva(f);
    if (g.phase<=.25) {
      const x = wheels.driver.radius*Math.cos(g.angle)-d.wheelbase;
      const y = wheels.driver.radius*Math.sin(g.angle);
      angle(Math.atan2(y,x)-g.star,pi/4,pi/2);
      assert.ok(Math.hypot(x,y)<d.wingRadius);
      near(g.transmission,0);
    } else near(g.progress,1);
    const next = geneva(f+1);
    near(next.star,g.star-pi/2);
    near(next.transmission,g.transmission);
    assert.ok(next.progress>=0 && next.progress<=1);
  }
  near(geneva(.125).progress,.5);
  near(geneva(.375).transmission,1);
  near(geneva(.625).transmission,0);
  near(geneva(.875).transmission,1);
});

test("Equal and opposite changes in loop slack leave the gate stationary during dwell", () => {
  const base = transport(0);
  for (let i=-920; i<=920; i++) {
    const f = i/71;
    const path = transport(f);
    const gate = sample(path,path.gate);
    near(gate.x,d.gateX);
    near(gate.y,0);
    near(path.holdStation,base.holdStation);
    const material = path.gate-f*framePitch;
    near(material,gateHome-path.drive.slot*framePitch);
    if (path.drive.phase>=.25) near(material,gateHome-(path.drive.whole+1)*framePitch);
    const a = path.rotations, b = base.rotations;
    angle((a.Driver-b.Driver)+4*(a.Holdback-b.Holdback),0);
    near((a.Feed-b.Feed)-(a.Holdback-b.Holdback),0);
    near((a.Intermittent-b.Intermittent)-a.Cross,0);
    near(a.Shutter,a.Driver);
  }
});

test("Every perforation on each driving arc aligns with a physical tooth", () => {
  for (let i=-419; i<=419; i++) {
    const f = i/73;
    const path = transport(f);
    for (const [wheel,id] of [[wheels.index,"Intermittent"],[wheels.feed,"Feed"],[wheels.hold,"Holdback"]]) {
      const span = path.spans.find(x=>x.radius===wheel.radius && x.y===wheel.y);
      assert.ok(span);
      const start = gateHome+pitch/2+framePitch*f;
      let s = start + Math.ceil((span.s-start)/pitch)*pitch;
      assert.ok(s<span.s+span.length);
      for (; s<span.s+span.length; s+=pitch) {
        const q = sample(path,s);
        angle(Math.atan2(q.y-wheel.y,q.x-wheel.x),path.rotations[id],2*pi/d.teeth);
      }
    }
  }
});

test("Stock has opposite faces, continuous punched walls, finite normals and reversible deformation", () => {
  const sheet = ribbon(gateHome,locate);
  const edges = new Map();
  function count(a,b) {
    const key = Math.min(a,b)*65536+Math.max(a,b);
    const signed = a<b ? 1 : -1;
    const edge = edges.get(key) ?? [0,0];
    edge[0]++;
    edge[1]+=signed;
    edges.set(key,edge);
  }
  for (let i=0; i<sheet.index.length; i+=3) {
    const [a,b,c] = sheet.index.subarray(i,i+3);
    count(a,b); count(b,c); count(c,a);
  }
  for (const [n,signed] of edges.values()) {
    assert.equal(n,2);
    assert.equal(signed,0);
  }
  const reference = transport(.137);
  sheet.deform(reference);
  const rest = sheet.position.slice();
  for (const f of [-1e6,-1920,0,.375,1.001,2732,8760,1e6]) {
    const path = transport(f);
    assert.ok(sheet.stations[0]+framePitch<path.start && sheet.stations.at(-1)>path.end);
    sheet.deform(path);
    for (let row=0; row<sheet.stations.length; row++) {
      const base = row*36;
      const p = sheet.position;
      near(Math.hypot(p[base]-p[base+18],p[base+1]-p[base+19])/mm,d.thickness,.00005);
      near((p[base+17]-p[base+2])/mm,35,.00001);
      near(Math.hypot(sheet.normal[base],sheet.normal[base+1]),1,1e-6);
    }
  }
  sheet.deform(reference);
  assert.deepEqual(sheet.position,rest);
});

test("Independent focal setting, iris, shutter persistence and manual frame exposure", () => {
  const a = optics({}), b = optics({ focus: 1.6 });
  assert.ok(a.blur<.00001 && b.blur>.01);
  near(a.width,b.width);
  assert.ok(optics({focal:38}).width>optics({focal:70}).width);
  assert.ok(optics({iris:8}).blade>optics({iris:2}).blade);
  const frame = { options:{}, intro:1, speed:1, playing:true, reduced:false };
  const light = (n,extras={}) => exposure({...frame,...extras},transport(n),a);
  for (const n of [-1,0,1,10,24,63,64,79]) {
    assert.equal(light(n).index,n);
    near(light(n,{playing:false,speed:0}).luminance,1);
    near(light(n+.125).luminance,1);
    near(light(n+.5,{options:{lamp:0}}).luminance,0);
    assert.ok(light(n+.125,{playing:false,speed:0}).luminance<.05);
    const start = light(n,{intro:.18});
    near(start.pilot,1); near(start.arc,0);
  }
});

const input = readFileSync(new URL("../../src/assets/projector/lantern.glb",import.meta.url));
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(input.buffer.slice(input.byteOffset,input.byteOffset+input.length),"");
scene.updateMatrixWorld(true);
function node(name) {
  const object = scene.getObjectByName(name);
  assert.ok(object,`Missing pivot ${name}`);
  return object;
}

test("Compressed pivots, optical centres and winding packs agree with the live model", () => {
  const rest = transport(0);
  for (const [name,radians] of Object.entries(rest.rotations)) {
    const obj = node(name);
    angle(name==="Shutter" ? obj.rotation.x : obj.rotation.z,radians);
  }
  for (const [key,center] of [["Cross",wheels.index],["Driver",wheels.driver],
      ["Intermittent",wheels.index],["Feed",wheels.feed],["Holdback",wheels.hold],
      ["Handwheel",d.pilot],["Supply",d.feed],["Takeup",d.takeup]]) {
    const p = node(key).position;
    near(p.x/mm,center.x,1e-4);
    near(p.y/mm,center.y,1e-4);
  }
  for (const [key,roll] of [["SupplyRoll",d.feed],["TakeupRoll",d.takeup]]) {
    const source = node(key).geometry.getAttribute("position");
    const radii = Array.from({length:source.count},(_,i)=>Math.hypot(source.getX(i),source.getY(i))/mm);
    near(Math.min(...radii),d.coreRadius,5e-5);
    near(Math.max(...radii),roll.radius,5e-5);
  }
  node("Projector").traverse(obj=>{
    if (!obj.isMesh) return;
    const n = obj.geometry.getAttribute("normal"), c = obj.geometry.getAttribute("color");
    assert.ok(n.normalized && c.normalized);
    const axis = new Vector3();
    for (let i=0; i<n.count; i++) near(axis.fromBufferAttribute(n,i).length(),1,3e-5);
  });
  assert.equal(scene.getObjectByName("Stock"),undefined);
});

test("A ray down the physical optical axis sees the two shutter wings and the clear film gate", () => {
  const cast = new Raycaster(new Vector3(-1.5,0,0),new Vector3(1,0,0),0,3);
  assert.equal(cast.intersectObject(node("Gate")).length,0);
  for (let i=0; i<96; i++) {
    const state = geneva(i/96);
    const shutter = node("Shutter");
    shutter.rotation.x = state.shutter;
    shutter.updateMatrixWorld(true);
    const covered = cast.intersectObject(shutter).length>0;
    if (state.transmission===0) assert.ok(covered);
    if (state.transmission===1) assert.ok(!covered);
  }
});

test("The ten physical leaves bound the entrance pupil throughout the lens range", () => {
  const cast = new Raycaster(new Vector3(2,0,0),new Vector3(-1,0,0),0,1);
  const aperture = node("Aperture");
  for (const iris of [2,2.8,4,5.6,8]) for (const focal of [38,50,70]) {
    const { blade } = optics({iris,focal});
    const r = focal/(2*iris);
    for (let i=0; i<10; i++) node("Leaf0"+i).rotation.x = i*pi/5+blade;
    aperture.updateMatrixWorld(true);
    for (let i=0; i<40; i++) {
      const t = i*pi/20;
      for (const radius of [r-.12,r/Math.cos(pi/10)+.18]) {
        cast.ray.origin.set(2,radius*mm*Math.cos(t),radius*mm*Math.sin(t));
        assert.equal(cast.intersectObject(aperture).length>0,radius>r,`f/${iris}, ${focal} mm at ${t}`);
      }
    }
  }
});

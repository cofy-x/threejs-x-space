import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import d from "../../src/pieces/v12/dimensions.json" with { type: "json" };
import {
  belt, crankAngle, cycle, cylinders, lift, shellReveal, slider, tooth, valveLift,
} from "../../src/pieces/v12/mechanics.ts";

const tau = 2*Math.PI;
const deg = tau/360;
const mm = d.scale;

function near(a, b, tolerance = 1e-8) {
  assert.ok(Math.abs(a-b) < tolerance, `Expected ${a} within ${tolerance} of ${b}`);
}

test("The opening reveals the valve train smoothly and closes on the solid engine", () => {
  for (const t of [0, .395, .955, 1]) assert.equal(shellReveal(t), 0);
  for (const t of [.54, .68, .815]) assert.equal(shellReveal(t), 1);
  for (const t of [.395, .54, .815, .955]) {
    near(shellReveal(t-1e-6), shellReveal(t+1e-6), 2e-10);
  }
  for (let i = 0; i < 840; i++) {
    const step = shellReveal((i+1)/840) - shellReveal(i/840);
    assert.ok(Math.abs(step) < .013);
    assert.ok(i < .68*840 ? step >= 0 : step <= 0);
  }
});

test("One ignition every 60° for two complete turns, including backward seeks", () => {
  const order = ["A1","B6","A5","B2","A3","B4","A6","B1","A2","B5","A4","B3"];
  for (let tick = -48; tick <= 48; tick++) {
    const angle = crankAngle(tick/6);
    const now = cylinders.filter(c => cycle(angle-c.firing).angle === 0);
    assert.equal(now.length, 1);
    assert.equal(now[0].name, order[(tick+48)%12]);
    for (const [index, label] of ["Power","Exhaust","Intake","Compression"].entries()) {
      const info = cycle(angle-now[0].firing + index*Math.PI);
      assert.equal(info.stroke, label);
      near(info.angle, index*180);
    }
  }
  for (const ratio of Object.values(d.accessoryDrive)) assert.ok(Number.isInteger(2*ratio));
});

test("Both rods on each crankpin reach the same point in the crank plane throughout travel", () => {
  for (let station = 0; station < 6; station++) {
    const a = cylinders[station], b = cylinders[station+6];
    near(a.station-b.station, 2*d.sideOffset);
    for (let i = -40; i <= 720; i++) {
      let first;
      for (const cylinder of [a,b]) {
        const {x, y, rodAngle, piston} = slider(i*deg - cylinder.firing);
        near(Math.hypot(x,y), d.crank);
        near(x-d.rod*Math.sin(rodAngle), 0);
        near(y+d.rod*Math.cos(rodAngle), piston);
        assert.ok(piston >= d.rod-d.crank && piston <= d.rod+d.crank);
        const c = Math.cos(cylinder.tilt), s = Math.sin(cylinder.tilt);
        const world = [c*x-s*y, s*x+c*y];
        if (first) {
          near(world[0],first[0]);
          near(world[1],first[1]);
        }
        first = world;
      }
    }
  }
  near(slider(0).piston - slider(Math.PI).piston, 2*d.crank);
});

test("Convex flat-follower cam, spring travel and conservative piston clearance", () => {
  // A positive support function curvature radius prevents undercut lobes.
  const step = 1e-4;
  for (let i = 0; i < 3600; i++) {
    const a = i*deg/10;
    const minus = lift(a-step), h = lift(a), plus = lift(a+step);
    const radius = d.baseCircle+h + (plus+minus-2*h)/(step*step);
    const contact = (plus-minus)/(2*step);
    assert.ok(radius > 3);
    assert.ok(Math.abs(contact) < 14);
    assert.ok(h >= 0 && h <= d.lift && d.springLength-h > 6*2.76);
    for (const intake of [false,true]) {
      const clearance = d.seatY - 15.5*Math.sin(d.valveAngle*deg)
        - valveLift(a*2, intake)*Math.cos(d.valveAngle*deg)
        - slider(a*2).piston - 30;
      // Ignore the crown's four reliefs and the bevel of each valve head.
      assert.ok(clearance > .45);
    }
  }
  for (const intake of [false,true]) {
    near(valveLift(0,intake), 0);
    near(valveLift((360+(intake ? 105 : -105))*deg, intake), d.lift);
    assert.ok(valveLift(tau,intake) > 0);
  }
});

function at(distance) {
  const point = {};
  tooth(distance, point);
  return point;
}

test("Every belt tangent is continuous and the pitch line closes on an integer tooth count", () => {
  near(belt.length, belt.pitch*d.beltTeeth);
  near(belt.pitch*d.crankTeeth, belt.radius*tau);
  for (let n = -19; n <= d.beltTeeth*24; n++) {
    const distance = n*belt.pitch/24;
    const h = 1e-4, before = at(distance-h), now = at(distance), after = at(distance+h);
    const loop = at(distance-belt.length);
    near(now.x,loop.x);
    near(now.y,loop.y);
    near((after.x-before.x)/(2*h), -Math.sin(now.angle), 3e-6);
    near((after.y-before.y)/(2*h), Math.cos(now.angle), 3e-6);
  }
});

const src = readFileSync(new URL("../../src/assets/v12/pulse.glb", import.meta.url));
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(src.buffer.slice(src.byteOffset,src.byteOffset+src.length), "");
scene.updateMatrixWorld(true);

function get(key) {
  const node = scene.getObjectByName(key);
  assert.ok(node, `Missing V12 node ${key}`);
  return node;
}

test("The packed rest pose agrees with the solver for all 12 rods and all 48 followers", () => {
  const z = new Vector3(0,0,1);
  const tip = new Vector3();
  for (const c of cylinders) {
    const piston = get("Piston"+c.name), rod = get("Rod"+c.name);
    const expected = slider(-c.firing);
    near(piston.position.y/mm, expected.piston, 5e-5);
    near(rod.position.y/mm, expected.y, 5e-5);
    near(rod.position.x/mm, expected.x, 5e-5);
    near(rod.rotation.z, expected.rodAngle, 1e-6);
    rod.localToWorld(tip.set(0,d.rod*mm,0));
    near(piston.worldToLocal(tip).length(), 0, 1e-6);
    near(piston.getWorldPosition(tip).z/mm, c.station, 5e-5);
    for (const suffix of ["I0","I1","E0","E1"]) {
      const name = c.name+suffix;
      const seat = get("Seat"+name), lobe = get("Lobe"+name);
      const valve = get("Valve"+name), spring = get("Spring"+name);
      const travel = valveLift(-c.firing,suffix[0] === "I");
      near(valve.position.y/mm, -travel, 5e-5);
      near(spring.scale.y, 1-travel/d.springLength, 1e-6);
      near(seat.worldToLocal(lobe.getWorldPosition(tip)).y/mm, d.camDistance, 5e-5);
      const normal = new Vector3(0,-1,0).applyAxisAngle(z,seat.rotation.z-lobe.rotation.z);
      near(lift(Math.atan2(normal.x, -normal.y)), travel, 3e-5);
    }
  }
});

test("Actual GLB cam contact stays within 0.06 mm of the bucket lift law", () => {
  const positions = get("LobeA1I0").geometry.getAttribute("position");
  for (let i = 0; i < 720; i++) {
    const a = i*deg/2, x = Math.sin(a), y = -Math.cos(a);
    let support = 0;
    for (let j = 0; j < positions.count; j++) {
      support = Math.max(support, x*positions.getX(j) + y*positions.getY(j));
    }
    near(support/mm, d.baseCircle+lift(a), .06);
  }
});

test("All 304 exported teeth sit on the belt and mesh with both sets of actual pulley pivots", () => {
  for (const bank of ["A","B"]) {
    const wheels = [get("Pinion"+bank),get("Pulley"+bank+"I"),get("Pulley"+bank+"E")];
    for (let i = 0; i < d.beltTeeth; i++) {
      const node = get("Tooth"+bank+String(i).padStart(3,"0"));
      const pose = at(i*belt.pitch);
      near(node.position.x/mm, pose.x, .00015);
      near(node.position.y/mm, pose.y, .00015);
      near(Math.sin(node.rotation.z), Math.sin(pose.angle), .00001);
    }
    for (const [index,pulley] of wheels.entries()) {
      const ratio = index === 0 ? 1 : 2;
      const center = index === 0 ? pulley.position : pulley.parent.position;
      const step = tau/(d.crankTeeth*ratio);
      let contacts = 0;
      for (let i = 0; i < d.beltTeeth*4; i++) {
        const theta = (i%4)*tau/4/d.crankTeeth;
        const {x,y,angle} = at((i/4)*belt.pitch);
        const r = Math.hypot(x-center.x/mm,y-center.y/mm);
        if (Math.abs(r-belt.radius*ratio) > .00005) continue;
        const slot = (angle - pulley.rotation.z - theta/ratio) / step;
        near(slot, Math.round(slot), .00002);
        contacts++;
      }
      assert.ok(contacts >= 32);
    }
  }
});

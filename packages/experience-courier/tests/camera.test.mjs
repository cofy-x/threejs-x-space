import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Ray, Raycaster, Vector2, Vector3 } from "three";
import { INITIAL, STAMPS, STATIONS, heightAt } from "../src/game.ts";
import { Journey } from "../src/journey.ts";
import { DRAW_X, SPAN, TURN_X, TURN_Z, FITTINGS, TOWER, deck, place } from "../src/art/layout.ts";
import { director, View } from "../src/render/camera.ts";
import { guideLeft, roadHit } from "../src/render/picking.ts";

function down(x, z, state) {
  const ray = new Ray(new Vector3(x, 21, z), new Vector3(0, -1, 0));
  return roadHit(ray, state);
}

test("Photo mode holds a close-up or finale on its original camera and resets after an orbit", () => {
  for (const aspect of [16/9,390/844]) {
    const camera = new PerspectiveCamera(42,aspect,.08,240);
    const compose = director(), view = new View();
    for (const finale of [-1, 2.8, 5, 8, 11, 13, 17.5, 18]) {
      const pickup = finale < 0;
      const subject = {
        game: {...INITIAL, phase: pickup ? "playing" : "won"},
        position: [-1.48,0,-.23], heading: -.75 * Math.PI,
        motion: pickup ? {id:"pick",progress:.3} : null, finale,
      };
      view.photo = false;
      const lens = compose(camera,subject,view,.016);
      const original = camera.position.clone(), axis = camera.getWorldDirection(new Vector3());
      view.photo = true;
      compose(camera,subject,view,0);
      assert.ok(camera.position.distanceTo(original) < 1e-6);
      view.orbit(55,26);
      view.dolly(.83);
      const closer = compose(camera,subject,view,0);
      assert.ok(camera.position.distanceTo(original) > .1);
      assert.ok(Math.abs(closer.focus / lens.focus - .83) < 1e-6);
      view.reset();
      compose(camera,subject,view,0);
      assert.ok(camera.position.distanceTo(original) < 1e-6);
      assert.ok(camera.getWorldDirection(new Vector3()).distanceTo(axis) < 1e-6);
    }
  }
});

test("Pointer hits on both sloping spans require the same power, alignment or latch as walking", () => {
  for (const [upper, hinge, z, midpoint, powered, latched] of [
    [false, DRAW_X, 0, [5,8], {core:"bridge"}, {bridgeLocked:true}],
    [true, TURN_X, TURN_Z, [11,2], {core:"turntable",turn:2}, {turnLocked:true,turn:2}],
  ]) {
    for (const fraction of [.01,.24,.5,.76,.99]) {
      const x = hinge + SPAN * fraction;
      for (const setup of [{}, {core:"turntable",turn:1}, {turn:2}, powered, latched]) {
        const state = {...INITIAL,...setup};
        const y = deck(x,upper);
        const origin = new Vector3(x - .17, y + 2, z + .17);
        const ray = new Ray(origin, new Vector3(x,y,z).sub(origin).normalize());
        const hit = roadHit(ray,state);
        if (heightAt(midpoint,state) === null) assert.equal(hit,null);
        else assert.deepEqual(hit.point,midpoint);
      }
    }
  }
});

test("Picking does not turn blocked corners or the lighthouse footprint into paths", () => {
  for (const p of [[0,10], [6,10], [6,4], [14,1], [15,1], [11,3]]) {
    const [x,,z] = place(p,false);
    assert.equal(down(x,z,INITIAL),null);
  }
  for (const [name,[x,,z]] of Object.entries(FITTINGS)) {
    const hit = down(x,z,{...INITIAL,liftHigh:true});
    assert.equal(hit.station,name);
    assert.deepEqual(hit.point,STATIONS[name]);
  }
  for (const p of STAMPS) {
    const [x,,z] = place(p,false);
    assert.deepEqual(down(x,z,INITIAL).point,p);
  }
});

test("A map marker leaves room to click an uncollected stamp, even at the post office", () => {
  for (const [w,h] of [[320,568],[390,844],[768,1024],[1440,810],[1920,1080]]) {
    const camera = new PerspectiveCamera(42,w/h,.08,240);
    const view = new View(), j = new Journey();
    const size = new Vector2(w,h);
    j.start();
    view.map = j.reduced = true;
    director()(camera,j,view,.016);
    function project([x,y,z]) {
      const p = new Vector3(x,y,z).project(camera);
      return [(1+p.x)*w/2,(1-p.y)*h/2];
    }
    for (const stamp of STAMPS) {
      const [x,y,z] = place(stamp,false);
      const [sx,sy] = project([x,y+.677,z]);
      const left = guideLeft(sx,sy,size,camera,j.game);
      assert.ok(Math.abs(left-sx)>24);
      assert.ok(left>=24 && left<=w-24);
      assert.equal(guideLeft(sx,sy,size,camera,{...j.game,stamps:[0,1,2]}),sx);
    }
    const [x,,z] = FITTINGS.parcel;
    const [ax,ay] = project([x,1.49,z]);
    const [a,,b] = place(STAMPS[0],false);
    const [sx,sy] = project([a,.677,b]);
    assert.ok(Math.abs(guideLeft(ax,ay,size,camera,j.game)-sx)>24 || Math.abs(ay-sy)>24);
  }
});

test("Pip and the glass bell fit both follow cameras, and the map includes the light", () => {
  for (const [w,h] of [[390,844],[320,568],[768,1024],[1440,810],[844,390]]) {
    const camera = new PerspectiveCamera(42,w/h,.08,240);
    const compose = director(), j = new Journey(), view = new View();
    j.reduced = true;
    j.start();
    compose(camera,j,view,1/60);
    const project = (point) => new Vector3(...point).project(camera);
    const [x,,z] = j.position;
    const [a,,b] = FITTINGS.parcel;
    const boots = project(j.position), crown = project([x,1.55,z]);
    assert.ok(Math.abs(boots.x) < .78 && Math.abs(crown.x) < .78);
    assert.ok((crown.y-boots.y)/2 > .125);
    const core = project([a,.61,b]);
    assert.ok(Math.abs(core.x)<.9 && Math.abs(core.y)<.69);
    const cursor = new Raycaster();
    cursor.setFromCamera(new Vector2(core.x,core.y),camera);
    assert.equal(roadHit(cursor.ray,j.game).station,"parcel");
    view.map = true;
    compose(camera,j,view,1/60);
    for (const item of [...Object.values(FITTINGS), [TOWER[0],14.6,TOWER[2]]]) {
      const point = project(item);
      assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1 && point.z<1);
    }
    view.map = false;
    view.photo = true;
    view.orbit(81,37);
    view.dolly(.5);
    compose(camera,j,view,1/60);
    view.photo = false;
    view.reset();
    compose(camera,j,view,1/60);
    assert.ok(project(j.position).distanceTo(boots)<.000001);
  }
});

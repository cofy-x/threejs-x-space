import * as T from "three";
import { commands, equal, heightAt, STAMPS, STATIONS, type Game, type Point } from "../game.ts";
import { fitting, type Journey } from "../journey.ts";
import { FITTINGS, LEVEL, PITCH, SPAN, place, type Fitting } from "../art/layout.ts";
import type { View } from "./camera";

interface Hit { point: Point; station?: Fitting }
const hit = new T.Vector3(), sphere = new T.Sphere();
const plane = new T.Plane();
const stampLocations = STAMPS.map((p) => new T.Vector3(...place(p, false)));

// The map can project the guide and a nearby stamp into the same 48px
// button. Leave the illustrated face exposed, including during an orbit.
export function guideLeft(x: number, y: number, size: T.Vector2, camera: T.PerspectiveCamera, game: Game) {
  for (const [index, position] of stampLocations.entries()) {
    if (game.stamps.includes(index)) continue;
    hit.copy(position);
    hit.y += .677;
    hit.applyMatrix4(camera.matrixWorldInverse);
    if (hit.z >= -camera.near) continue;
    const clearance = 28 + Math.min(38, -.19 * camera.projectionMatrix.elements[5] * size.y / hit.z);
    hit.applyMatrix4(camera.projectionMatrix);
    const sx = (.5 + hit.x * .5) * size.x;
    const sy = (.5 - hit.y * .5) * size.y;
    if (Math.abs(x - sx) >= clearance || Math.abs(y - sy) >= clearance) continue;
    const right = sx + clearance, left = sx - clearance;
    x = (x >= sx && right < size.x - 24) || left < 24 ? right : left;
  }
  return x;
}

// Pick the actual legal deck surfaces, never a leaf, cable or transparent
// cloud behind them. A long deck still maps to just one logical grid cell.
export function roadHit(ray: T.Ray, game: Game): Hit | null {
  let best = Infinity;
  let result: Hit | null = null;
  for (let x = 0; x <= 15; x++) for (let z = 1; z <= 10; z++) {
    const point: Point = [x,z];
    if (heightAt(point,game) === null) continue;
    const [a,y,b] = place(point, game.liftHigh);
    const bridge = x === 5 || x === 11;
    const slope = bridge ? .55 / SPAN : 0;
    plane.normal.set(-slope,1,0);
    plane.constant = slope * a - y;
    if (!ray.intersectPlane(plane,hit)) continue;
    const dx = Math.abs(hit.x - a), dz = Math.abs(hit.z - b);
    if (z === 5) {
      if (Math.hypot(dx,dz) > 1.026 && !(dx < .608 && dz < 1.376)) continue;
    } else if (dx > (bridge ? SPAN * .5 : PITCH * .5) || dz > PITCH * .5) continue;
    const d = ray.origin.distanceToSquared(hit);
    if (d < best) {
      best = d;
      result = { point };
    }
  }
  function detail(point: Point, x: number, y: number, z: number, station?: Fitting) {
    sphere.center.set(x,y,z);
    sphere.radius = .405;
    if (!ray.intersectSphere(sphere,hit)) return;
    const d = ray.origin.distanceToSquared(hit);
    if (d < best) {
      best = d;
      result = { point, station };
    }
  }
  for (const name of Object.keys(STATIONS) as Fitting[]) {
    const [x,y,z] = FITTINGS[name];
    detail(STATIONS[name],x,(name === "lift" && game.liftHigh ? LEVEL[2] : y) + .45,z,name);
  }
  STAMPS.forEach((p,i) => {
    if (!game.stamps.includes(i)) {
      const [x,y,z] = place(p,false);
      detail(p,x,y + .64,z);
    }
  });
  return result;
}

export function controls(el: HTMLCanvasElement, camera: T.PerspectiveCamera, j: Journey, view: View,
                         leavePhoto: () => void, invalidate: () => void) {
  const pointer = new T.Vector2();
  const ray = new T.Raycaster();
  const fingers = new Map<number, T.Vector2>();
  let dragged = false;
  let startX = 0, startY = 0;
  let hover: Point | null = null;
  const project = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    pointer.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(pointer, camera);
    return roadHit(ray.ray,j.game);
  };
  const wheel = (e: WheelEvent) => {
    if (!view.free) return;
    e.preventDefault();
    view.dolly(Math.exp(T.MathUtils.clamp(e.deltaY * .0012,-.31,.31)));
    invalidate();
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || (!j.active && !view.photo)) return;
    el.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, new T.Vector2(e.clientX,e.clientY));
    dragged = fingers.size > 1;
    startX = e.clientX;
    startY = e.clientY;
  };
  const move = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId);
    if (f) {
      if (Math.hypot(e.clientX - startX,e.clientY - startY) > 7) dragged = true;
      if (dragged && view.free) {
        const other = [...fingers.values()].find((o) => o !== f);
        if (other) {
          const d = Math.hypot(e.clientX - other.x,e.clientY - other.y);
          if (d > 2) view.dolly(f.distanceTo(other) / d);
        } else view.orbit(e.clientX - f.x,e.clientY - f.y);
        invalidate();
      }
      f.set(e.clientX,e.clientY);
      hover = null;
    } else if (j.active && !view.photo && e.pointerType === "mouse") {
      const point = project(e)?.point ?? null;
      el.style.cursor = point ? "pointer" : view.map ? "grab" : "default";
      if (point === hover || (point && hover && equal(point, hover))) return;
      hover = point;
      invalidate();
    }
  };
  const cancel = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (hover) invalidate();
    hover = null;
  };
  const up = (e: PointerEvent) => {
    const tracked = fingers.delete(e.pointerId);
    if (hover) invalidate();
    hover = null;
    if (!tracked || dragged) return;
    if (view.photo) { leavePhoto(); return; }
    if (!j.active || j.busy) return;
    const found = project(e);
    if (!found) { j.hint("Choose a stone path or an open crossing."); return; }
    if (found.station === "lift" && j.game.core === "lift" && !j.game.liftHigh &&
      !equal(j.game.player,STATIONS.lift)) {
      j.walkTo(STATIONS.lift);
      return;
    }
    const action = commands(j.game).find((c) => found.station === fitting[c.id] && c.id !== "ride");
    if (found.station && action && !j.walking) j.interact(action.id);
    else j.walkTo(found.point);
  };
  el.addEventListener("wheel",wheel,{passive:false});
  el.addEventListener("pointerdown",down);
  el.addEventListener("pointermove",move);
  el.addEventListener("pointerup",up);
  el.addEventListener("pointercancel",cancel);
  el.addEventListener("lostpointercapture",cancel);
  el.addEventListener("pointerleave",cancel);
  return {
    get hover() { return hover; },
    dispose() {
      el.removeEventListener("wheel",wheel);
      el.removeEventListener("pointerdown",down);
      el.removeEventListener("pointermove",move);
      el.removeEventListener("pointerup",up);
      el.removeEventListener("pointercancel",cancel);
      el.removeEventListener("lostpointercapture",cancel);
      el.removeEventListener("pointerleave",cancel);
    },
  };
}

import { Plane, Raycaster, Vector2, Vector3 } from "three";
import type { Group } from "three";
import { LAUNCH_POINT, MAX_PULL, BODIES } from "./space-config";
import { clamp } from "./sky";
import { direct, type Director } from "./director";
import type { Subject } from "./mission";

export function gestures(canvas: HTMLCanvasElement, d: Director, probe: Group) {
  const touches = new Map<number, Vector2>();
  const ray = new Raycaster();
  const m = d.mission;
  let aim = false,
    moved = false,
    wasMulti = false;
  let origin = new Vector2();
  const ndc = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2);
  };
  function hitsProbe(e: PointerEvent) {
    if (!probe.visible) return false;
    const p = probe.position.clone().project(d.camera);
    const xy = ndc(e);
    ray.setFromCamera(xy, d.camera);
    return (
      Math.hypot((p.x - xy.x) * canvas.clientWidth, (p.y - xy.y) * canvas.clientHeight) < 66 ||
      !!ray.intersectObject(probe, true).length
    );
  }
  function cancelAim() {
    if (aim) {
      aim = false;
      d.pull.setScalar(0);
      m.flight.phase = "ready";
      d.redraw();
    }
  }
  function cancel() {
    cancelAim();
    for (const id of touches.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    touches.clear();
    canvas.style.cursor = "";
  }
  function down(e: PointerEvent) {
    if (m.archive || (d.ending && !m.photographing) || e.button === 1) return;
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, new Vector2(e.clientX, e.clientY));
    if (touches.size > 1 || (e.pointerType === "touch" && !e.isPrimary)) {
      wasMulti = true;
      cancelAim();
      return;
    }
    moved = wasMulti = false;
    origin = ndc(e);
    aim = e.button === 0 && m.flight.phase === "ready" && !m.frozen && hitsProbe(e);
    canvas.style.cursor = "grabbing";
  }
  function zoom(ratio: number) {
    d.view.zoom = clamp(d.view.zoom * ratio, 0.09, 5);
  }
  function move(e: PointerEvent) {
    const current = touches.get(e.pointerId);
    if (!current) {
      if (!m.frozen && m.flight.phase === "ready") canvas.style.cursor = hitsProbe(e) ? "grab" : "";
      return;
    }
    const next = new Vector2(e.clientX, e.clientY);
    const delta = next.clone().sub(current);
    const other = Array.from(touches.values()).find((t) => t !== current);
    if (other) zoom(other.distanceTo(current) / Math.max(1, other.distanceTo(next)));
    current.copy(next);
    if (other || wasMulti) return;
    const at = ndc(e);
    const offset = at.clone().sub(origin);
    if (!moved && Math.hypot(offset.x * canvas.clientWidth, offset.y * canvas.clientHeight) < 9) return;
    moved = true;
    if (aim) {
      if (d.mode !== "System map") {
        d.change("System map");
        direct(d, probe, canvas.clientWidth / canvas.clientHeight, 0);
      }
      // An overview gesture uses the launch plane at the native map scale.
      // Wait for the new projection when grabbing the introductory close-up.
      const normal = d.camera.getWorldDirection(new Vector3());
      const plane = new Plane().setFromNormalAndCoplanarPoint(normal, LAUNCH_POINT);
      const hit = (uv: Vector2) => {
        ray.setFromCamera(uv, d.camera);
        return ray.ray.intersectPlane(plane, new Vector3());
      };
      const a = hit(origin),
        b = hit(at);
      if (a && b) d.aim(b.sub(a).clampLength(0, MAX_PULL));
    } else if (e.shiftKey || e.buttons === 2 || (m.photographing && d.photo.pan)) {
      d.view.pan.add(
        new Vector3(-delta.x, delta.y, 0)
          .applyQuaternion(d.camera.quaternion)
          .multiplyScalar(d.camera.position.distanceTo(d.focus) / canvas.clientHeight),
      );
    } else {
      d.view.yaw -= delta.x * 0.007;
      d.view.pitch -= delta.y * 0.007;
    }
  }
  function end(e: PointerEvent) {
    if (!touches.delete(e.pointerId)) return;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor = "";
    if (e.type !== "pointerup" || wasMulti) {
      cancelAim();
      return;
    }
    if (d.hidden && !moved) {
      d.hidden = false;
      d.redraw();
      return;
    }
    if (aim && moved) {
      if (d.pull.length() >= 0.22) {
        aim = false;
        d.launch(false);
      } else cancelAim();
    } else if (!moved && !m.photographing) {
      ray.setFromCamera(ndc(e), d.camera);
      if (m.inspecting && d.subject === "astra") {
        const hit = ray.intersectObject(probe, true).find((x) => x.object.userData.part);
        if (hit) {
          d.part = hit.object.userData.part;
          d.redraw();
        }
      } else if (!m.inspecting) {
        if (hitsProbe(e)) d.change("Observatory", "astra");
        else
          for (const b of BODIES)
            if (ray.ray.distanceToPoint(b.position) < b.radius) {
              d.change("Observatory", b.id as Subject);
              break;
            }
      }
    }
    aim = false;
  }
  const controller = new AbortController();
  const { signal } = controller;
  // A second finger can land on an HTML planet label or a HUD control.
  // Adopt it into the active canvas gesture before release can launch.
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "touch" && touches.size && event.target !== canvas) {
        event.preventDefault();
        down(event);
      }
    },
    { capture: true, signal },
  );
  canvas.addEventListener("pointerdown", down, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    canvas.addEventListener(type, end, { signal });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY, -200, 200) * 0.0015));
    },
    { passive: false, signal },
  );
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  window.addEventListener("blur", cancel, { signal });
  d.cancelGesture = cancel;
  return () => {
    controller.abort();
    touches.clear();
    d.cancelGesture = () => undefined;
  };
}

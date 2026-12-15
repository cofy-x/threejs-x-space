import type { Player } from "../player";
import { clamp } from "../motion";
import type { Projection } from "./projection";

export function gestures(canvas: HTMLCanvasElement, player: Player, screen: Projection) {
  const contacts = new Map<number, { x: number; y: number }>();
  const { rig } = screen;
  let drag: "orbit" | "crank" | "wind" | "pan" = "orbit";
  let moved = false;
  let hit: ReturnType<typeof screen.pick>;
  let previousRadius = 0;
  const allow = () => !player.cover && !player.loading && !player.error && player.panel !== "index";

  function takeControl() {
    player.direct(true);
    if (player.tracing) player.tracing = false;
    if (player.intro < 1) player.skip();
    if (!rig.manual) rig.take();
  }

  function distance() {
    const [a,b] = [...contacts.values()];
    return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
  }

  function press(e: PointerEvent) {
    if (!allow()) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId,{ x: e.clientX,y: e.clientY });
    if (contacts.size > 1) {
      previousRadius = distance();
      moved = true;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX-rect.left)/rect.width;
    const y = (e.clientY-rect.top)/rect.height;
    hit = screen.pick(x*2-1,1-y*2);
    moved = false;
    const mechanical = !player.finale && !player.hidden && (player.mode === "crank" || player.mode === "run");
    drag = e.shiftKey || e.button === 2 || e.button === 1 ? "pan" :
      mechanical && hit?.part?.drag ? hit.part.drag :
      mechanical && player.mode === "crank" && hit ? "crank" : "orbit";
    canvas.style.cursor = drag === "pan" ? "move" : "grabbing";
  }

  function move(e: PointerEvent) {
    const prev = contacts.get(e.pointerId);
    if (!prev || !allow()) return;
    const dx = e.clientX-prev.x, dy = e.clientY-prev.y;
    if (!moved && Math.hypot(dx,dy)<3) return;
    moved = true;
    prev.x = e.clientX; prev.y = e.clientY;
    const scale = canvas.height/Math.max(1,canvas.clientHeight)/player.composition.scale;
    if (contacts.size > 1) {
      takeControl();
      const radius = distance();
      if (previousRadius && radius) rig.zoom(Math.log(previousRadius/radius));
      previousRadius = radius;
      rig.pan(dx*.5*scale,dy*.5*scale);
    } else if (drag === "crank" || drag === "wind") {
      player.jog((dx-dy)/ (drag === "wind" ? 64 : 245),drag === "wind");
      return;
    } else {
      takeControl();
      if (drag === "pan") rig.pan(dx*scale,dy*scale);
      else rig.orbit(dx,dy);
    }
    player.notify();
  }

  function release(e: PointerEvent) {
    if (!contacts.delete(e.pointerId)) return;
    if (contacts.size) {
      drag = "orbit";
      return;
    }
    canvas.style.cursor = "";
    if (e.type !== "pointerup" || moved || !allow()) return;
    if (player.hidden) {
      player.hidden = false;
      player.notify();
    } else if (hit && (player.mode === "macro" || player.mode === "photo")) {
      player.view.focus = hit.distance;
      player.notify();
    } else if (hit?.part && !player.finale) {
      if (player.mode === "run") player.panel = "study";
      player.choose(hit.part.id);
    } else if (player.panel) {
      player.open(null);
    }
  }

  function wheel(event: WheelEvent) {
    if (!allow()) return;
    event.preventDefault();
    takeControl();
    rig.zoom(clamp(event.deltaY * (event.deltaMode === 1 ? .032 : .001),-.45,.45));
    player.notify();
  }

  function prevent(e: MouseEvent) { e.preventDefault(); }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  canvas.addEventListener("pointerdown",press,options);
  canvas.addEventListener("pointermove",move,options);
  canvas.addEventListener("pointerup",release,options);
  canvas.addEventListener("pointercancel",release,options);
  canvas.addEventListener("lostpointercapture",release,options);
  canvas.addEventListener("wheel",wheel,{ ...options, passive:false });
  canvas.addEventListener("contextmenu",prevent,options);
  return () => controller.abort();
}

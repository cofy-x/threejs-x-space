import type { Trip } from "./motion.ts";
import type { Bike } from "./bike.ts";

export interface Controls {
  ready(): void;
  error(text: string): void;
  active(value: boolean): void;
  status(auto: boolean, riding: boolean, prompt: string): void;
}

export function connect(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  trip: Trip,
  bike: Bike,
  controls: Controls,
) {
  const events = new AbortController(),
    { signal } = events;
  let paused = false,
    drag = -1,
    thumb = -1,
    x = 0,
    y = 0,
    dx = 0,
    dy = 0,
    moving = false,
    pressed = "";
  const keys = new Set<string>();
  function center() {
    dx = dy = 0;
    thumb = -1;
    stick.style.transform = "";
    stick.style.removeProperty("--dx");
    stick.style.removeProperty("--dy");
  }
  function release() {
    keys.clear();
    center();
    drag = -1;
    pressed = "";
  }
  function active(value = true) {
    if (value !== moving) {
      moving = value;
      controls.active(value);
    }
  }
  function bell() {
    if (trip.riding || trip.nearBike) bike.ring();
  }
  function interact() {
    if (!paused) {
      active();
      trip.interact();
    }
  }
  function press(key: string) {
    pressed = key;
  }
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        paused ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.target instanceof HTMLInputElement
      )
        return;
      if (event.code === "Space" && event.target instanceof HTMLButtonElement) return;
      if (!/^(Key[WASDEBT]|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Space)$/.test(event.code)) return;
      event.preventDefault();
      if (event.repeat) return;
      active();
      if (event.code === "KeyE") interact();
      else if (event.code === "KeyB") bell();
      else if (event.code === "KeyT") trip.toggle();
      else keys.add(event.code);
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener("blur", release, { signal });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || drag !== -1 || e.button !== 0) return;
      drag = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      canvas.setPointerCapture(drag);
      canvas.focus();
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== drag) return;
      active();
      const gain = 2.15 / Math.max(canvas.clientHeight, 428);
      trip.look((e.clientX - x) * gain, (y - e.clientY) * gain);
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === drag) drag = -1;
    },
    { signal },
  );
  function axis(e: PointerEvent) {
    if (e.pointerId !== thumb) return;
    const bounds = stick.getBoundingClientRect();
    const a = e.clientX - bounds.left - bounds.width / 2,
      b = e.clientY - bounds.top - bounds.height / 2;
    const scale = 1 / Math.max(bounds.width * 0.34, Math.hypot(a, b));
    dx = a * scale;
    dy = -b * scale;
    stick.style.setProperty("--dx", dx * bounds.width * 0.29 + "px");
    stick.style.setProperty("--dy", -dy * bounds.width * 0.29 + "px");
  }
  stick.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || thumb !== -1) return;
      active();
      thumb = e.pointerId;
      stick.setPointerCapture(thumb);
      axis(e);
    },
    { signal },
  );
  stick.addEventListener("pointermove", axis, { signal });
  stick.addEventListener("lostpointercapture", center, { signal });
  const down = (key: string) => Number(keys.has(key) || pressed === key);
  return {
    release,
    active,
    bell,
    interact,
    press,
    pause(value: boolean) {
      release();
      paused = value;
    },
    dispose() {
      events.abort();
    },
    step(dt: number) {
      const a = down("ArrowRight") - down("ArrowLeft"),
        b = down("ArrowUp") - down("ArrowDown");
      if (a || b) trip.look(a * dt * 1.63, b * dt * 1.27);
      trip.step(
        dt,
        down("KeyW") - down("KeyS") + (trip.riding ? 0 : dy),
        dx + down("KeyD") - down("KeyA"),
        keys.has("ShiftLeft") || keys.has("ShiftRight"),
        down("Space"),
      );
    },
  };
}

import type { World } from "./world";
import { Walker } from "./walk";

const keys = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ShiftLeft",
  "ShiftRight",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyR",
  "KeyC",
  "Space",
]);

export interface Controls {
  ready: () => void;
  greeting?: (shown: boolean) => void;
  prompt: (action: string) => void;
  active: (exploring: boolean) => void;
  walking: (value: boolean) => void;
  error: (message: string) => void;
}

export function connect(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  controls: Controls,
  world: World,
  wipe: (x: number, y: number, apply: boolean) => boolean,
  end: () => void,
) {
  const events = new AbortController();
  const { signal } = events;
  const held = new Set<string>();
  let walker = new Walker(world);
  let moving = false;
  let paused = false;
  let drag: number | null = null;
  let wiping = false;
  let thumb: number | null = null;
  let lastX = 0,
    lastY = 0,
    thumbX = 0,
    thumbY = 0;
  const input = { strafe: 0, advance: 0, pan: 0, tilt: 0, brisk: false };

  function status() {
    if (moving !== Boolean(walker.direction)) {
      moving = Boolean(walker.direction);
      controls.walking(moving);
    }
  }
  function centerStick() {
    thumbX = thumbY = 0;
    thumb = null;
    stick.style.removeProperty("--dx");
    stick.style.removeProperty("--dy");
  }
  function release() {
    held.clear();
    if (drag !== null) end();
    wiping = false;
    drag = null;
    centerStick();
    walker.stop();
    status();
  }
  function reset() {
    release();
    walker = new Walker(world);
    controls.active(false);
  }
  function toggle() {
    walker.toggleWalk();
    controls.active(true);
    status();
  }

  window.addEventListener(
    "keydown",
    (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.metaKey || e.altKey || e.ctrlKey || !keys.has(e.code)) return;
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (e.repeat || (paused && e.code !== "KeyR")) return;
      if (e.code === "KeyR") reset();
      else if (e.code === "KeyC") walker.crouch = !walker.crouch;
      else if (e.code === "Space") toggle();
      else {
        held.add(e.code);
        controls.active(true);
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => held.delete(e.code), { signal });
  window.addEventListener("blur", release, { signal });

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || e.button !== 0 || drag !== null) return;
      canvas.setPointerCapture(e.pointerId);
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
      drag = e.pointerId;
      wiping = wipe(e.clientX, e.clientY, true);
      walker.stop();
      status();
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag !== e.pointerId) return;
      if (wiping) {
        if (wipe(e.clientX, e.clientY, true)) {
          lastX = e.clientX;
          lastY = e.clientY;
          return;
        }
        end();
        wiping = false;
      }
      const speed = 2.65 / Math.max(500, Math.min(canvas.clientWidth, canvas.clientHeight));
      walker.look((e.clientX - lastX) * speed, (e.clientY - lastY) * speed);
      status();
      lastX = e.clientX;
      lastY = e.clientY;
      controls.active(true);
    },
    { signal },
  );
  const drop = (e: PointerEvent) => {
    if (drag === e.pointerId) {
      drag = null;
      wiping = false;
      end();
    }
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    canvas.addEventListener(type, drop, { signal });
    stick.addEventListener(
      type,
      (e) => {
        if (e.pointerId === thumb) centerStick();
      },
      { signal },
    );
  }

  function steer(e: PointerEvent) {
    if (thumb !== e.pointerId) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const radius = rect.width * 0.33;
    const extent = Math.max(Math.hypot(x, y), radius);
    thumbX = x / extent;
    thumbY = -y / extent;
    stick.style.setProperty("--dx", `${thumbX * radius}px`);
    stick.style.setProperty("--dy", `${-thumbY * radius}px`);
  }
  stick.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || thumb !== null) return;
      thumb = e.pointerId;
      stick.setPointerCapture(thumb);
      steer(e);
      controls.active(true);
    },
    { signal },
  );
  stick.addEventListener("pointermove", steer, { signal });
  const axis = (key: string, opposite: string) => +held.has(key) - +held.has(opposite);
  return {
    reset,
    toggle,
    pause(value: boolean) {
      paused = value;
      held.clear();
      if (drag !== null) end();
      wiping = false;
      drag = null;
      centerStick();
    },
    get current() {
      return walker;
    },
    release,
    tick(dt: number, reduced: boolean) {
      input.strafe = axis("KeyD", "KeyA") + thumbX;
      input.advance = axis("KeyW", "KeyS") + thumbY;
      input.pan = axis("ArrowRight", "ArrowLeft");
      input.tilt = axis("ArrowDown", "ArrowUp");
      input.brisk = held.has("ShiftLeft") || held.has("ShiftRight");
      walker.portrait = canvas.width < canvas.height;
      walker.tick(dt, input, reduced);
      status();
      return walker;
    },
    dispose() {
      events.abort();
    },
  };
}

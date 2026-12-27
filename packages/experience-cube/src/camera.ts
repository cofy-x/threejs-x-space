import { MathUtils, Vector3, type PerspectiveCamera, type Sphere } from "three";
import { ease, INSPECTION_SECONDS, MOVE_SECONDS, type Pose } from "./timeline";

export const VIEWS = ["Habitat", "Macro", "Cinematic"] as const;
export type View = (typeof VIEWS)[number];

const { clamp, lerp } = MathUtils;
const nearEye = new Vector3(-0.61, 1.477, 0.744);
const den = new Vector3(0.024, 1.16, 0.54);
const detail = new Vector3(0.02, 1.076, 0.89);

export function createDirector(
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  obstacles: Sphere[],
  onOrbit: () => void,
) {
  const at = new Vector3();
  const station = new Vector3();
  const target = new Vector3();
  const offset = new Vector3();
  const axis = new Vector3();
  const probe = new Vector3();
  const lens = { distance: 5.8, aperture: 1, band: 0.55 };
  const manual = { azimuth: 0, elevation: 0, radius: 0, shortAxisSlope: 0 };
  const pointers = new Map<number, { x: number; y: number }>();
  let view: View = "Habitat";
  let free = false;
  let snap = true;
  let transitionLeft = 0;
  let aperture = 1;
  let fov = 30;

  function setView(next: View) {
    view = next;
    free = false;
    transitionLeft = 1;
  }

  function orbit(horizontal: number, vertical: number, scale = 1) {
    if (!free) {
      offset.subVectors(camera.position, at);
      manual.radius = offset.length();
      // Keep the framing on the short axis when the phone rotates mid-orbit.
      manual.shortAxisSlope = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect);
      manual.azimuth = Math.atan2(offset.x, offset.z);
      manual.elevation = Math.asin(offset.y / manual.radius);
      target.copy(at);
      free = true;
      onOrbit();
    }
    manual.azimuth = clamp(manual.azimuth + horizontal, -0.99, 0.72);
    manual.elevation = clamp(manual.elevation + vertical, -0.075, 0.54);
    manual.radius = clamp(manual.radius * scale, 3.1, 8.2);
  }

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function up(e: PointerEvent) {
    pointers.delete(e.pointerId);
  }
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 2) {
      for (const other of pointers.values()) {
        if (other === p) continue;
        const before = Math.hypot(p.x - other.x, p.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (before > 3 && after > 3) orbit(0, 0, before / after);
      }
    } else if (pointers.size === 1) {
      const scale = 2.65 / Math.max(420, canvas.clientHeight);
      orbit((p.x - e.clientX) * scale, (e.clientY - p.y) * scale);
    }
    p.x = e.clientX;
    p.y = e.clientY;
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    orbit(0, 0, Math.exp(clamp(delta, -160, 160) * 0.0011));
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("wheel", wheel, { passive: false });

  function compose(pose: Pose, reduced: boolean) {
    const close = view === "Macro";
    const portrait = 1 - ease(0.55, 1.43, camera.aspect);
    if (free) {
      const { radius, azimuth, elevation } = manual;
      const r = radius * Math.cos(elevation);
      station
        .set(r * Math.sin(azimuth), radius * Math.sin(elevation), r * Math.cos(azimuth))
        .add(target);
      fov = Math.min(
        78,
        (360 / Math.PI) * Math.atan(manual.shortAxisSlope / Math.min(1, camera.aspect)),
      );
      aperture = radius < 4.5 ? 1.15 : 0.92;
      return;
    }

    target.copy(close ? detail : den);
    station.set(close ? -2.02 : -3.25, close ? 1.84 : 1.98, close ? 4.18 : 6.09);
    fov = close ? 33.4 : 31.1;
    aperture = close ? 1.55 : 0.92;
    let approach = close ? 1 : 0;
    if (view === "Cinematic") {
      // Advance the dolly mostly between turns. The eased clock is still
      // addressable, so a reverse scrub traces exactly the same track.
      const phase = pose.fraction;
      const beat = phase + 0.072 * Math.sin(2 * Math.PI * phase);
      const t = reduced
        ? 16
        : (pose.index + beat) * MOVE_SECONDS + pose.inspection * INSPECTION_SECONDS;
      const emerge = ease(0, 9.4, t);
      const cross = ease(8, 32, t);
      const settle = ease(31, 54, t);
      const inspect = ease(7, 19, t) * (1 - ease(39, 54, t));
      approach = inspect * 0.76;
      station.set(
        -4.49 + 2.38 * emerge + 3.83 * cross - 4.56 * settle,
        1.47 + 0.42 * emerge - 0.27 * cross + 0.36 * settle,
        5.62 - 1.25 * emerge + 0.38 * cross + 1.33 * settle + 0.68 * inspect,
      );
      target.lerp(detail, inspect);
      target.y -= 0.041 * inspect;
      if (!reduced) target.y -= 0.025 * pose.effort;
      fov = lerp(31.7, 31.1, inspect);
      aperture = lerp(1, 1.43, inspect);
    }

    // Portrait is a separate, more frontal two-subject composition.
    station.x *= 1 - 0.45 * portrait;
    station.z += portrait * (close ? 0.31 : 0.18);
    target.x += (view === "Habitat" ? 0.028 : 0.063) * portrait;
    target.z += 0.12 * portrait;
    const span = lerp(
      3.09 - 0.58 * approach,
      4.88 - 2.03 * approach,
      ease(0.52, 1.4, camera.aspect),
    );
    const wideEnough =
      (360 / Math.PI) * Math.atan((span * 0.5) / (camera.aspect * station.distanceTo(target)));
    fov = Math.max(fov, Math.min(78, wideEnough));
    if (!reduced) {
      station.x += 0.028 * Math.sin(pose.ambient * 0.27);
      station.y += 0.018 * Math.sin(pose.ambient * 0.39);
      target.y += 0.008 * Math.sin(pose.ambient * 0.31);
    }
  }

  function update(pose: Pose, dt: number, reduced: boolean) {
    compose(pose, reduced);
    // Distance alone cannot end a transition onto a moving dolly. Consume
    // the remaining weight of a one-second quintic ease-out, then follow
    // the timeline exactly, even across a seek.
    let blend = 1;
    if (snap || reduced) transitionLeft = 0;
    else if (free) blend = 1 - Math.exp(-dt * 15);
    else if (transitionLeft > 0) {
      const remaining = Math.max(0, transitionLeft - dt);
      blend = 1 - (remaining / transitionLeft) ** 5;
      transitionLeft = remaining;
    }
    at.lerp(target, blend);
    camera.position.lerp(station, blend);
    camera.fov = lerp(camera.fov, fov, blend);
    // The orbit stops short of the den and mantle. Lift the housing over
    // near rubble if a low inspection angle approaches a rock.
    camera.position.y = Math.max(0.68, camera.position.y);
    for (const rock of obstacles) {
      const dx = rock.center.x - camera.position.x;
      const dz = rock.center.z - camera.position.z;
      const clearance = (rock.radius + 0.17) ** 2 - dx * dx - dz * dz;
      if (clearance > 0)
        camera.position.y = Math.max(camera.position.y, rock.center.y + Math.sqrt(clearance));
    }
    camera.lookAt(at);
    camera.updateProjectionMatrix();

    axis.subVectors(at, camera.position).normalize();
    const eye = probe.subVectors(nearEye, camera.position).dot(axis);
    const face = probe.subVectors(pose.cubePosition, camera.position).dot(axis) - 0.18;
    const focus = lerp(eye, face, 0.49 + pose.effort * 0.13);
    lens.distance = lerp(lens.distance, focus, blend);
    lens.aperture = lerp(lens.aperture, aperture, blend);
    const band = Math.abs(eye - face) * 0.48 + (view === "Macro" ? 0.155 : 0.27);
    lens.band = lerp(lens.band, band, blend);
    snap = false;
    return lens;
  }

  return {
    update,
    setView,
    orbit,
    resize(width: number, height: number) {
      camera.aspect = width / height;
      snap = true;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("wheel", wheel);
    },
  };
}

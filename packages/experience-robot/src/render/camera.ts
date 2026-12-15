import { Box3, MathUtils, type PerspectiveCamera, Raycaster, Vector2, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Director } from "../state/director";
import { hold, leadIn, machines } from "../state/sequence";
import type { Events } from "./events";
import type { Rig } from "./rig";
import { inspection, inspect } from "./inspection";
import { macroStops, Shot } from "./shots";

const rad = Math.PI / 180;
const sensorHeight = 24;
const field = 33;
const focalFor = (fov: number) => sensorHeight / (2 * Math.tan(fov * rad * 0.5));
const fromFocal = (focal: number) => (2 * Math.atan(sensorHeight / (2 * focal))) / rad;

export function cameraRig(camera: PerspectiveCamera, canvas: HTMLCanvasElement, director: Director) {
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 0.183;
  orbit.maxDistance = 92;
  orbit.rotateSpeed = 0.745;
  orbit.panSpeed = 0.74;
  orbit.maxTargetRadius = 10.4;
  orbit.zoomSpeed = 1.28;
  orbit.screenSpacePanning = true;
  const ray = new Raycaster();
  const pointer = new Vector2();
  const begin = new Vector2();
  const track = new Vector3();
  const local = new Vector3();
  const box = new Box3();
  const shot = new Shot();
  let framing = -1;
  let dirty = true;
  let moved = false;
  let follow = "";
  let rig: Rig | null = null;
  let frozenFocus = 0;
  let photo = false;
  let distance = 0;
  let selectedSize = 0;
  let followRange = 0;
  const parked = { position: new Vector3(), target: new Vector3(), fov: field, focus: 0 };

  function manual() {
    const { sequence, mode } = director.current;
    moved = true;
    dirty = true;
    frozenFocus = 0;
    if (director.current.drawer !== "Photo" && (mode !== "Orbit" || sequence.reel !== null)) {
      director.send({ type: "takeover" });
    }
  }

  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) {
      moved = true;
      return;
    }
    begin.set(e.clientX, e.clientY);
    moved = false;
  }

  function steady(e: PointerEvent) {
    // OrbitControls reports even a one-pixel tremor. Use the picking threshold.
    if (
      !moved &&
      e.isPrimary &&
      e.buttons === 1 &&
      Math.hypot(begin.x - e.clientX, begin.y - e.clientY) <= 6
    )
      e.stopImmediatePropagation();
  }

  function select(e: MouseEvent) {
    if (!rig || moved || director.current.loading) return;
    if (Math.hypot(begin.x - e.clientX, begin.y - e.clientY) > 6) return;
    if (director.current.hidden) {
      director.set({ hidden: false });
      return;
    }
    if (director.current.sequence.reel !== null) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    );
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObjects(rig.meshes, false);
    if (director.current.drawer === "Photo") {
      const hit = hits[0];
      if (hit) director.set({ focus: -hit.point.applyMatrix4(camera.matrixWorldInverse).z });
      return;
    }
    for (const hit of hits) {
      const name = rig.owner(hit.object);
      if (name) {
        director.send({ type: "select", name });
        return;
      }
    }
    if (director.current.sequence.selection) director.send({ type: "select", name: null });
  }
  orbit.addEventListener("change", manual);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", steady, true);
  // Opening the panel on pointerup would let a delayed touch click hit its buttons.
  canvas.addEventListener("click", select);

  return {
    orbit,
    get focus() {
      return distance;
    },
    get dirty() {
      return dirty;
    },
    get focal() {
      return focalFor(camera.fov);
    },
    setRig(model: Rig) {
      rig = model;
      dirty = true;
      follow = "";
      framing = -1;
    },
    update(width: number, height: number, events: Events) {
      if (!rig) return;
      const state = director.current;
      const { mode, drawer, sequence, hidden } = state;
      const { machine, t, reel, selection, explode } = sequence;
      const fresh = framing !== state.framing;
      const clean = hidden || drawer === "Photo" || reel !== null;
      const middle =
        window.innerWidth > window.innerHeight && (window.innerHeight <= 520 || window.innerWidth <= 820);
      const wide = width > 820 || middle;
      const open = !!drawer && !clean;
      const sidebar = open && wide ? Math.min(0.39, 337 / width) : 0;
      const tray = open && !wide;
      // Leave the bottom drawer its maximum height. Selecting a different
      // component can change the text height without moving the camera.
      const trayTop = 1 - (116 + Math.min(410, 0.42 * height)) / height;
      const toolbar = 49 / height;
      const trayRoom = Math.max(0.23, trayTop - toolbar);
      const openPhoto = drawer === "Photo";
      const aspect = openPhoto ? 16 / 9 : width / height;
      const usable = aspect * (1 - sidebar);
      const { breadth } = inspection[machine];
      const doFollow = !openPhoto && sequence.follow && selection;
      let fov = field;
      let bias = 0;
      let verticalOffset = 0;
      const wideShot = clean ? 0.955 : 1;
      const close = mode === "Macro" && !doFollow;
      const fixed = mode === "Engineering";
      const cinema = mode === "Cinematic";
      const portrait = aspect < 0.82 || (!wide && !clean);
      const shortPhone = portrait && !clean && !tray ? 1 - MathUtils.smoothstep(height, 510, 712) : 0;
      const recenter = fresh && mode === "Orbit" && t > 0.04 && t < 0.967;
      const cutaway = (explode > 0 || recenter) && !close && !doFollow;
      if (openPhoto && !photo) {
        parked.position.copy(camera.position);
        parked.target.copy(orbit.target);
        parked.fov = camera.fov;
        parked.focus = distance;
      } else if (photo && !openPhoto) {
        camera.position.copy(parked.position);
        orbit.target.copy(parked.target);
        camera.fov = parked.fov;
        frozenFocus = parked.focus;
      }
      // Compose scripted shots for the actual crop, even on a portrait phone.
      // Keep the current perspective for a manually framed or tracked shot.
      if ((!openPhoto || !photo) && (fresh || cinema || fixed || close || doFollow)) {
        if (close) {
          const macro = macroStops[machine][state.macro];
          if (macro) {
            shot.set(macro[3]);
            shot.target.add(rig.node(macro[2]).getWorldPosition(local));
          }
        } else if (fixed || cutaway) {
          fov = inspect(shot, machine, fixed ? state.view : "Three-quarter", explode, usable);
          if (!clean && !tray)
            shot.span *= middle ? 1.24 : MathUtils.clamp(1.03 + 108 / height, 1.115, 1.23);
        } else {
          shot.sample(machine, t);
          if (reel !== null) {
            const before = 1 - MathUtils.smoothstep(reel, 0, leadIn);
            const after = MathUtils.smoothstep(
              reel,
              leadIn + machines[machine].seconds,
              leadIn + machines[machine].seconds + hold,
            );
            shot.bearing += before * 13 + after * 14;
            shot.elevation += before * 4 - after * 1.73;
            shot.span *= 1 + before * 0.128 - after * 0.075;
          }
        }
        if (doFollow) {
          const entering = follow !== doFollow || fresh;
          const bounds = rig.bounds(doFollow, box);
          const extent = bounds.getSize(local);
          if (entering) selectedSize = MathUtils.clamp(extent.length(), 0.84, breadth * 0.46);
          // Leave room for a jack at full stroke and for the bottom drawer
          // after turning a phone. Preserve relative manual zoom and bearing.
          const controls = middle ? 75 : 158;
          const headroom = MathUtils.clamp(1.16 - (1.65 * controls) / height, 0.52, 0.92);
          const fit = Math.min(1, usable, tray ? trayRoom : clean ? 1 : headroom);
          const range = Math.max(selectedSize * 2.37, Math.max(extent.x, extent.y, extent.z) * 2.1) / fit;
          const offset = camera.position.sub(orbit.target);
          if (offset.lengthSq() < 0.01) offset.set(1, 0.21, 1);
          if (entering) offset.setLength(range);
          else offset.multiplyScalar(range / followRange);
          followRange = range;
          orbit.target.copy(bounds.getCenter(track));
          camera.position.add(orbit.target);
          bias = selectedSize * 0.124;
          follow = doFollow;
        } else {
          follow = "";
          // Preserve the subject's apparent size on a tall screen. Bring the
          // vehicle towards a front three-quarter aspect on the narrowest phones.
          const cycle = machine === "onyx";
          const atStart = 1 - MathUtils.smoothstep(t, 0.015, 0.17);
          const atEnd = MathUtils.smoothstep(t, 0.868, 1);
          if (!close && !fixed && !cutaway) {
            // The near duct and the near tyre otherwise almost touch the
            // frame edge at 4:3. Bias across, without a roll or yaw change.
            const across =
              machine === "vortex" ? -0.19 : machine === "seraph" ? 1.08 : cycle ? -0.152 : -0.32;
            const shift =
              atStart * across * (portrait && machine !== "seraph" ? 0.34 : 1) +
              atEnd * (machine === "seraph" ? 0.72 : machine === "vortex" ? 0.22 : 0);
            shot.target.x += Math.cos(shot.bearing * rad) * shift;
            shot.target.z -= Math.sin(shot.bearing * rad) * shift;
            if (machine === "seraph") shot.target.y += 0.51 * atStart;
            if (machine === "titan") shot.target.y += 0.17 * atStart;
            if (portrait) {
              shot.bearing -= atStart * (machine === "vortex" ? 21 : 14) + atEnd * (cycle ? 17 : 3);
              const raise = machine === "vortex" ? 14.4 : machine === "titan" ? 12.9 : 9;
              shot.elevation += atStart * raise;
              if (machine === "vortex") shot.target.z += 0.12 * atStart;
            }
            const endWidth = machine === "seraph" ? 0.994 : cycle ? 1.15 : 0.763;
            const firstWidth = portrait
              ? machine === "seraph"
                ? 1.21
                : machine === "onyx"
                  ? 1.061
                  : 1.048
              : machine === "seraph"
                ? 1.383
                : cycle
                  ? 1.226
                  : 1.36;
            const minimum = 1.105 + (firstWidth - 1.105) * atStart + (endWidth - 1.105) * atEnd;
            shot.span *= Math.max(wideShot, minimum / usable);
            if (portrait && !clean && !tray) {
              shot.span *= 1 + shortPhone * 0.26 + 0.17 * MathUtils.smoothstep(aspect, 0.57, 0.87);
            }
            if (!clean && !portrait) shot.span *= 1 + atEnd * (machine === "titan" ? 0.077 : 0.038);
          } else if (close) shot.span *= Math.max(1, 0.946 / usable);
          if (tray) {
            const minimum = close ? 0.64 : fixed || cutaway ? 0.78 : 0.845;
            shot.span *= Math.max(1.02, (minimum * Math.min(1, aspect / 0.81)) / trayRoom);
          }
          if (middle && !clean && !fixed) shot.span *= 1.095;
          orbit.target.copy(shot.target);
          const shake = events.shake;
          const radius = (shot.span * 0.5) / Math.tan(fov * rad * 0.5);
          camera.position.setFromSphericalCoords(
            radius,
            (90 - shot.elevation + 0.29 * shake) * rad,
            (shot.bearing + 0.19 * shake) * rad,
          );
          camera.position.add(shot.target);
          bias = shot.bias;
          verticalOffset = shake * 0.006;
        }
        camera.fov = fov;
        frozenFocus = 0;
      } else if (!doFollow) {
        follow = "";
      }
      if (openPhoto) {
        if (!photo)
          frozenFocus = mode === "Orbit" ? distance : orbit.target.distanceTo(camera.position) - bias;
        camera.fov = fromFocal(state.focal);
      }
      photo = openPhoto;
      framing = state.framing;
      camera.position.y = Math.max(0.048, camera.position.y);
      camera.lookAt(orbit.target);
      camera.updateMatrixWorld();
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const centreY = clean
        ? 0.5
        : tray
          ? toolbar + trayRoom * 0.5
          : middle
            ? 0.429
            : portrait
              ? 0.438 - shortPhone * 0.055
              : 0.435;
      camera.projectionMatrix.elements[8] = sidebar;
      camera.projectionMatrix.elements[9] = centreY * 2 - 1 + verticalOffset;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      distance = Math.max(
        0.08,
        state.focus ?? (frozenFocus || orbit.target.distanceTo(camera.position) - bias),
      );
      dirty = false;
    },
    dispose() {
      orbit.removeEventListener("change", manual);
      orbit.dispose();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", steady, true);
      canvas.removeEventListener("click", select);
    },
  };
}

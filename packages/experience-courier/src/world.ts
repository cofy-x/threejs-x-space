import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import pipUrl from "./assets/courier.glb?url";
import islandsUrl from "./assets/islands.glb?url";
import shipUrl from "./assets/ship.glb?url";
import { createIslands } from "./art/islands";
import { createPip } from "./art/pip";
import { createMachines } from "./art/machines";
import { createMaterials, illuminate, materialUrls } from "./art/materials";
import { STAMP_ART } from "./art/postage";
import { createWayfinding } from "./art/wayfinding";
import { createAir } from "./art/air";
import type { Frame, RunCycle } from "./art/types";
import indirectUrl from "./assets/indirect.webp?url";
import visibilityUrl from "./assets/visibility.webp?url";
import { volume } from "./render/volume";
import { cloudUrls } from "./render/clouds";
import { director, type View } from "./render/camera";
import { createFilm } from "./render/film";
import { controls, guideLeft } from "./render/picking";
import { destination, fitting, type Journey } from "./journey";
import { TOWER } from "./art/layout";

const files = [pipUrl, islandsUrl, shipUrl];
const textures = [...materialUrls, ...cloudUrls, indirectUrl, visibilityUrl, ...STAMP_ART.map((item) => item.url)];
interface Bundle { models: T.Group[]; images: T.Texture[] }

// Load only while this route is mounted. A failed batch still owns every
// successful request, including textures shared by two GLTF primitives.
export async function loadSet(progress: (amount: number) => void): Promise<Bundle> {
  const gltf = new GLTFLoader(), loader = new T.TextureLoader();
  const models: T.Group[] = [], images: T.Texture[] = [];
  let count = 0;
  const loaded = () => progress(++count / (files.length + textures.length));
  const results = await Promise.allSettled([
    ...files.map(async (url, i) => {
      models[i] = (await gltf.loadAsync(url)).scene;
      loaded();
    }),
    ...textures.map(async (url, i) => {
      images[i] = await loader.loadAsync(url);
      loaded();
    }),
  ]);
  const failed = results.find((item) => item.status === "rejected");
  if (failed) {
    disposeSet({ models, images });
    throw failed.reason;
  }
  return { models, images };
}

export function disposeSet(assets: Bundle, root?: T.Group) {
  const material = new Set<T.Material>();
  const geometry = new Set<T.BufferGeometry>();
  const maps = new Set<T.Texture>(assets.images.filter(Boolean));
  const collect = (node: T.Object3D) => {
    if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Line) {
      geometry.add(node.geometry as T.BufferGeometry);
      if (node.customDepthMaterial) material.add(node.customDepthMaterial);
      if (node instanceof T.InstancedMesh) node.dispose();
    }
    if ("material" in node) {
      const entry = node.material as T.Material | T.Material[];
      if (Array.isArray(entry)) entry.forEach((m) => material.add(m));
      else material.add(entry);
    }
  };
  root?.traverse(collect);
  assets.models.forEach((m) => m.traverse(collect));
  material.forEach((m) => {
    for (const slot of Object.values(m)) if (slot instanceof T.Texture) maps.add(slot);
    m.dispose();
  });
  const bitmaps = new Set<ImageBitmap>();
  maps.forEach((tex) => {
    if (typeof ImageBitmap !== "undefined" && tex.image instanceof ImageBitmap) bitmaps.add(tex.image);
    tex.dispose();
  });
  bitmaps.forEach((image) => image.close());
  geometry.forEach((geo) => geo.dispose());
}

export interface Stage {
  gl: T.WebGLRenderer;
  camera: T.PerspectiveCamera;
  scene: T.Scene;
  journey: Journey;
  view: View;
  leavePhoto: () => void;
  guide: () => HTMLButtonElement | null;
}

export function createWorld(stage: Stage, assets: Bundle) {
  const { gl, camera, scene, journey: j, view } = stage;
  const [pipModel, islandsModel, shipModel] = assets.models;
  const [surface, relief, field, detail, indirect, visibility] = assets.images;
  if (!pipModel || !islandsModel || !shipModel || !surface || !relief || !field || !detail || !indirect || !visibility)
    throw new Error("Missing scenery.");
  const palette = createMaterials(surface, relief, Math.min(4, gl.capabilities.getMaxAnisotropy()));
  const root = new T.Group();
  const islands = createIslands(islandsModel, palette);
  const machines = createMachines(shipModel, palette);
  const pip = createPip(pipModel);
  const signs = createWayfinding(palette, assets.images.slice(6));
  const air = createAir();
  root.add(islands.root, machines.root, pip.root, signs.root, air.root);
  const time = { value: 0 }, dusk = { value: 0 };
  const bounce = volume(indirect, "probe"), access = volume(visibility, "probe");
  illuminate(root, time, dusk, bounce, access);
  scene.add(root);
  const compose = director();
  const film = createFilm(gl, scene, field, detail);
  let dirty = true;
  const input = controls(gl.domElement, camera, j, view, stage.leavePhoto, () => { dirty = true; });
  const mark = new T.Vector3(), anchor = new T.Vector3(), size = new T.Vector2();
  const cycle: RunCycle = {
    speed: 0, distance: 0, slope: 0, turn: 0, edge: false, heading: 0,
    station: null, contact: new T.Vector3(),
  };
  let quality = .72;
  const level = () => view.quality === "auto" ? quality : view.quality === "fine" ? 1 : 0;
  let frames = 0, sample = 0;
  let photoTime = 0;
  let drawn = false, lastSettings = "", settling = 0;
  const frame: Frame = {
    game: j.game, motion: null, camera, actor: pip.root, time: 0, dt: 0,
    dusk: 0, reduced: false, liftY: j.liftY, finale: -1,
  };
  function hint() {
    const button = stage.guide();
    if (!button) return;
    const goal = destination(j.game);
    machines.contact(goal, mark);
    if (goal === "beacon") mark.x = TOWER[0] - .65;
    anchor.copy(mark);
    mark.y += goal === "parcel" ? .88 : .62;
    mark.project(camera);
    const edge = mark.z > 1 || Math.abs(mark.x) > .91 || Math.abs(mark.y) > .71;
    const x = mark.x * (mark.z > 1 ? -1 : 1);
    const y = -mark.y * (mark.z > 1 ? -1 : 1);
    gl.getSize(size);
    const cx = (.5 + T.MathUtils.clamp(x * .5, -.43, .43)) * size.x;
    const top = (.5 + T.MathUtils.clamp(y * .5, -.33, .28)) * size.y;
    const left = guideLeft(cx, top, size, camera, j.game);
    let angle = edge ? Math.atan2(-x * size.x, y * size.y) : 0;
    if (left !== cx && !edge) {
      anchor.project(camera);
      angle = Math.atan2(left - (.5 + anchor.x * .5) * size.x, (.5 - anchor.y * .5) * size.y - top);
    }
    button.style.left = left.toFixed(2) + "px";
    button.style.top = top.toFixed(2) + "px";
    button.style.setProperty("--bearing", `${angle}rad`);
    button.classList.toggle("is-distant", edge);
  }
  return {
    get level() { return level(); },
    draw(raw: number) {
      const paused = j.game.phase === "paused" && !view.photo;
      const still = view.photo && ((!!j.motion && !view.map) || j.game.phase === "won");
      const dt = paused || still ? 0 : Math.min(.22, raw);
      const inMotion = j.walking || j.busy || j.read().filming;
      if (view.photo) photoTime += j.reduced ? 0 : dt;
      else j.advance(raw);

      // Keep the score clock and announcements running while a still frame
      // is on screen. Give the guide a frame after React remounts its button.
      const settings = [level(),view.photo,view.map,view.zoom,view.yaw,view.tilt,
        j.game.phase,j.reduced,j.game.steps,j.game.recoveries,j.heading,j.finale,
        camera.aspect,gl.domElement.width,gl.domElement.height].join();
      if (dirty || settings !== lastSettings || (inMotion && !paused && !still)) settling = 2;
      if (drawn && settling === 0 && (paused || still || j.reduced)) return;
      if (settling > 0) settling--;
      dirty = false;
      lastSettings = settings;
      time.value = j.time + photoTime;
      dusk.value = T.MathUtils.lerp(dusk.value,j.evening,
        j.reduced || !drawn || j.game.phase === "ready" ? 1 : 1 - Math.exp(-dt * .69));
      const rig = compose(camera,j,view,dt);
      frame.game = j.display;
      frame.dt = dt;
      frame.time = time.value;
      frame.dusk = dusk.value;
      frame.motion = j.motion;
      frame.reduced = j.reduced;
      frame.finale = j.finale;
      frame.liftY = j.liftY;
      pip.root.position.set(...j.position);
      islands.update(frame);
      machines.update(frame);
      air.update(frame,level());
      cycle.speed = j.speed;
      cycle.distance = j.distance;
      cycle.turn = j.turning;
      cycle.slope = j.slope;
      cycle.backward = j.backward;
      cycle.edge = j.edge;
      cycle.heading = j.heading;
      if (j.finale >= 0) cycle.heading += .36 * T.MathUtils.smoothstep(j.finale, 5.6, 10.4);
      cycle.station = j.motion ? fitting[j.motion.id] : null;
      if (cycle.station) machines.contact(cycle.station, cycle.contact);
      pip.update(frame, cycle, machines.cargo);
      signs.update(frame,j,input.hover,view.photo);
      hint();

      // Re-evaluate over a window to avoid changing quality for one long
      // shader compile, tab switch or resize. The hero assets never change.
      if (!paused && !still && view.quality === "auto") {
        frames++;
        sample += Math.min(.25, raw);
        if (frames === 36 || (frames >= 9 && sample / frames > .12)) {
          const fps = frames / sample;
          if (fps < 32) quality = Math.max(0, quality - (fps < 17 ? .72 : .36));
          if (fps > 52) quality = Math.min(1, quality + .18);
          frames = sample = 0;
        }
      }
      // Reduced motion holds the weather clock still. A checkpoint return
      // or a cut to the receipt can still move casters between two draws.
      const moving = j.reduced || inMotion || j.walking || j.busy || j.read().filming;
      film.render(camera, {
        ...rig, dt, dusk: dusk.value, time: time.value, moving,
        quality: level(),
      });
      drawn = true;
    },
    dispose() {
      input.dispose();
      film.dispose();
      bounce.dispose();
      access.dispose();
      root.removeFromParent();
      disposeSet(assets,root);
    },
  };
}

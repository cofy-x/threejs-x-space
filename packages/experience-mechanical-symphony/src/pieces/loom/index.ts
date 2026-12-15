import * as T from "three";
import type { Study, Workshop } from "../../contract";
import { chain } from "./cards";
import { finish } from "./finishes";
import { pose } from "./motion";
import { PointPaper, motifs, palettes, print } from "./paper";
import { mechanism } from "./rig";
import { photography } from "./shots";
import { fabric } from "./silk";

export async function build(workshop: Workshop): Promise<Study> {
  const [file, bytes] = await Promise.all([
    workshop.load(new URL("../../assets/loom/jacquard.glb", import.meta.url).href),
    fetch(new URL("../../assets/loom/point-paper.bin", import.meta.url)).then(r => r.arrayBuffer()),
  ]);
  const names = new Map<string, T.Object3D>();
  file.traverse(item => names.set(item.name, item));
  function node(name: string) {
    const item = names.get(name);
    if (!item) throw new Error("WEAVE cannot find " + name);
    return item;
  }
  const model = new T.Group(), set = new T.Group();
  model.add(node("Jacquard"));
  set.add(node("SilkHouse"));
  const room = await finish(workshop, model, set);
  const paper = new PointPaper(new Uint8Array(bytes));
  const panels = chain(workshop, paper);
  const silk = await fabric(workshop, paper);
  function include(...items: T.Object3D[]) {
    model.add(...items);
    for (const item of items) item.traverse(obj => names.set(obj.name, obj));
  }
  include(panels.group, silk.cloth);
  const rig = mechanism(workshop, paper, node);
  include(rig.free, rig.flying);
  const { views, track } = photography(node);
  const context = ["Jacquard", "SilkHouse", "LacedCards", "FreeWarp", "FlyingPick"].map(node);
  const barrel = node("ReaderBoreArray");
  const turns = node("WarpTurnsArray");
  const walls = ["EastWall", "NorthWindow", "SouthWall", "WestClerestory"].map(node);
  let inspect = false;
  return {
    model, set, ...views, cut: { normal: [-1, 0, 0], offset: .076, range: 2.311 },
    options: [
      { id: "pattern", label: "Design", choices: motifs, initial: 0 },
      { id: "palette", label: "Silk", choices: palettes, initial: 0 },
    ],
    update(frame) {
      // Single threads and the shuttle use close lenses in assembled coordinates.
      // Preserve the slider position while the visitor inspects that one part.
      if (frame.isolated && frame.explode) frame = { ...frame, explode: 0 };
      for (const group of context) group.visible = true;
      inspect = !!frame.isolated || frame.mode === "section" || frame.explode > 0;
      const p = pose(frame.time);
      track(p);
      paper.select(frame.options.pattern ?? 0, frame.options.palette ?? 0, frame.pattern);
      panels.update(p);
      silk.update(frame, p);
      rig.update(p, frame);
      room.update(frame.time, frame.effects && !frame.reduced);
    },
    beforeRender(camera) {
      const close = silk.beforeRender(camera);
      const { x, y, z } = camera.position;
      const toward = [x, -z, z, -x];
      walls.forEach((wall, i) => { wall.visible = (toward[i] ?? 0) < 6.034; });
      if (close) for (const group of context) group.visible = false;
      barrel.visible = inspect || Math.hypot(x + .527, y - 1.776, z + .306) < 4.675;
      turns.visible = inspect || z < .413 || Math.abs(y) < 1.125;
    },
    reading(frame) {
      const { pick, u } = pose(frame.time);
      const state = u < .107 ? "Reading" : u < .237 ? "Shedding" : u < .497 ? "Picking"
        : u < .761 ? "Beating in" : "Taking up";
      return state + " · Pick " + String(pick + 1).padStart(2, "0") + " / 96";
    },
    exportFabric: () => print(paper),
    dispose() {
      panels.dispose();
      silk.dispose();
      room.dispose();
    },
  };
}

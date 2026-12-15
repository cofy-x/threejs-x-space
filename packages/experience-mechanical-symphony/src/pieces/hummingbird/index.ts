import * as T from "three";
import type { Frame, Part, Point, Study, Workshop } from "../../contract";
import { melody, notesAt, pitches } from "../../motion";
import { ribbon } from "../tourbillon/springs";
import { createMovement, noteSpacing, pinAngle, positive, reedX } from "./kinematics";
import { photography } from "./photography";
import { finishesFor, footing } from "./optical";
import layout from "./layout.json";

const { drum, motor } = layout;

function score(workshop: Workshop) {
  const r = drum.surface;
  const outline = [[0, r-.001], [.0091, r-.001], [.0081, r+.008],
    [.005, r+.039], [.0011, drum.tip], [0, drum.tip]];
  const pin = new T.LatheGeometry(outline.map(([x, y]) => new T.Vector2(x, y)), 10);
  const index = new Uint8Array(drum.steps);
  const lathe = new T.InstancedMesh(pin, workshop.material("polished", {
    color: "#f5f6f8", roughness: .109, metalness: .982,
  }), drum.steps * pitches.length);
  lathe.count = 0;
  lathe.name = "Pins";
  lathe.receiveShadow = true;
  lathe.userData.noShadow = true;
  const transform = new T.Matrix4();

  function engrave(pattern: readonly number[]) {
    let changed = false;
    for (let col = 0; col < drum.steps; col++) {
      const bits = notesAt(pattern, col);
      if (index[col] !== bits) changed = true;
      index[col] = bits;
    }
    if (!changed) return;
    let n = 0;
    for (let col = 0; col < drum.steps; col++) {
      const chord = index[col] ?? 0;
      if (!chord) continue;
      transform.makeRotationX(Math.PI/2 - pinAngle(col));
      for (let i = 0; i < pitches.length; i++) {
        if (chord & (1 << i)) lathe.setMatrixAt(n++, transform.setPosition(reedX(i), 0, 0));
      }
    }
    lathe.count = n;
    lathe.instanceMatrix.needsUpdate = true;
    lathe.computeBoundingSphere();
  }
  engrave(melody);
  return { lathe, engrave };
}

const followers = ["Tail", "Spread", "Lift", "Head", "Bloom"].map(s => s + "Follower");
const reeds = pitches.map((_, index) => "Reed" + index);
const shell = ["Glazing", "Canopy"];

/** Each petal uses the same unit stay. Bake all fifteen transforms into one draw. */
function linkages(flower: T.Object3D, pivots: T.Object3D[]) {
  const links = pivots.filter(obj => obj.parent === flower && obj.name.endsWith("Stay"));
  const prototype = links[0]?.children[0];
  if (!(prototype instanceof T.Mesh)) throw new Error("Missing flower stay");
  const batch = new T.InstancedMesh(prototype.geometry, prototype.material, links.length);
  batch.name = "Flower stays";
  batch.receiveShadow = true;
  batch.userData.noShadow = true;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.boundingSphere = new T.Sphere(new T.Vector3(), .741);
  flower.add(batch);
  for (const link of links) {
    const original = link.children[0];
    if (!(original instanceof T.Mesh)) throw new Error(`Missing ${link.name} rod`);
    if (original.geometry !== batch.geometry) original.geometry.dispose();
    link.remove(original);
  }
  return () => {
    for (const [i, link] of links.entries()) {
      link.updateMatrix();
      batch.setMatrixAt(i, link.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
  };
}

// Open the vitrine and remove the upper assembly before separating the shafts.
const layers: [string[], Point, number][] = [
  [shell, [0, .083, -3.45], 0], [["Cabinet"], [0, -1.483, -.178], .04],
  [["Key", "Click"], [1.596, 0, .042], .06],
  [["Perch"], [-1.429, .247, 0], .16], [["Body"], [-.649, 1.53, .439], .091],
  [["Head"], [.367, .007, 0], .59], [["Tail"], [-.399, .008, 0], .38],
  [["WingRight"], [0, 0, .723], .42], [["WingLeft"], [0, 0, -.723], .42],
  [["Branch"], [.986, .675, -.133], .16], [["Flower"], [.881, 1.192, -.036], .176],
  [["Sector", "Arm", "ReturnArm", "Yoke"], [0, .553, 0], .19],
  [["Camshaft", ...followers], [.021, -.04, -1.267], .19],
  [["Barrel"], [.692, .004, .239], .35],
  [["Cylinder"], [0, 0, 1.072], .398], [["Comb", ...reeds], [0, -.035, 1.912], .241],
  [["Regulator"], [-1.271, .004, .096], .26],
  [["Takeoff", "Transfer", "Intermediate", "Countershaft"], [-.723, 0, .017], .36],
];

const unobstructed = new Set(["cam", "drum", "comb", "gear", "spring"]);
const internals = new Set(["cam", "drum", "comb", "governor", "barrel"]);
function openCase({ intro, mode, selected, shot }: Frame) {
  if (intro < 1) return intro < .319;
  if ((mode === "follow" || mode === "macro") && selected) return internals.has(selected);
  return unobstructed.has(shot);
}

export async function build(workshop: Workshop): Promise<Study> {
  const model = await workshop.load(new URL("../../assets/hummingbird/life.glb", import.meta.url).href);
  const flower = await finishesFor(workshop, model);
  const find = (name: string) => {
    const obj = model.getObjectByName(name);
    if (!obj) throw new Error(`Missing OPUS VI pivot ${name}`);
    return obj;
  };
  const set = footing(find("Cabinet"), workshop.quality !== "performance");
  const { lathe, engrave } = score(workshop);
  const coil = ribbon(workshop.material("steel", { color: "#bdc6cd", roughness: .216 }),
    motor, workshop.quality === "performance" ? 620 : 960);
  coil.mesh.name = "Coil";
  // The drawing plane of this spring is YZ. The key winds in negative X.
  coil.mesh.rotation.y = Math.PI/2;
  coil.mesh.scale.x = -1;
  coil.mesh.userData.noShadow = true;
  coil.mesh.receiveShadow = true;
  find("Barrel").add(coil.mesh);
  find("Cylinder").add(lathe);
  const motion = createMovement();
  const rest = motion.sample(0, 0, pitches, melody);
  const body = rest.get("Body");
  if (!body) throw new Error("Missing lift saddle");
  const pivots = Array.from(rest.values())
    .filter(({ name }) => name !== "Coil" && name !== "Pins")
    .map(pose => ({ pose, obj: find(pose.name) }));
  const stays = linkages(find("Flower"), pivots.map(entry => entry.obj));
  const { shots, opening, move } = photography();
  move(body, 0, true);
  const panes = shell.map(find);
  const eject = layers.flatMap(([names, delta, start]) =>
    names.map(name => ({ node: find(name), delta: new T.Vector3(...delta), start })));

  const parts: Part[] = [
    { id: "key", name: "Winding key", shot: shots.key, drag: "wind",
      nodes: ["Key", "Click"].map(find),
      detail: "Turn the double bow. The click rides over 36 teeth and catches the arbor as you let go." },
    { id: "barrel", name: "Spring barrel", shot: shots.spring, drag: "wind",
      nodes: [find("Barrel")],
      detail: "Two turns of the barrel drive one performance. Six turns of the key store 48 seconds." },
    { id: "governor", name: "Governor", shot: shots.gear, drag: "crank",
      nodes: ["Regulator", "Takeoff", "Transfer", "Intermediate", "Countershaft"].map(find),
      detail: "The last pair triples the speed of the wing drive. Two shoes sweep inside the brake drum." },
    { id: "drum", name: "Pinned cylinder", shot: shots.drum, drag: "crank",
      nodes: [find("Cylinder")],
      detail: "A quarter second separates each of 64 columns. Add a note to set a new pin in the cylinder." },
    { id: "comb", name: "Steel comb", shot: shots.comb,
      nodes: ["Comb", ...reeds].map(find),
      detail: "A pin lifts its tongue and slips off the edge. The longest tongue sounds a D, the shortest an F sharp." },
    { id: "cam", name: "Camshaft", shot: shots.cam, drag: "crank",
      nodes: ["Camshaft", ...followers].map(find),
      detail: "Five rollers read the lobes. The tail, wings, lift, head and flower each have a separate track." },
    { id: "lift", name: "Parallel lift", shot: shots.lift,
      nodes: ["Sector", "Arm", "ReturnArm", "Yoke", "Perch"].map(find),
      detail: "A rack turns the toothed sector. Two parallel arms keep the saddle level as the feet leave the perch." },
    { id: "heart", name: "Breast crank", shot: shots.heart,
      nodes: ["Clutch", "Heart", "Pinion", "SliderLeft", "SliderRight", "PistonLeft", "PistonRight", "RockerLeft", "RockerRight"].map(find),
      detail: "A flexible shaft rises behind the glass. A crank under the emerald breast drives a pair of short links." },
    { id: "wings", name: "Flight feathers", shot: shots.wing,
      nodes: ["WingLeft", "WingRight"].map(find),
      detail: "At hover each wing reverses its pitch twice per beat. Overlapping metal vanes fan out from the wrist." },
    { id: "tail", name: "Tail fan", shot: shots.tail, nodes: [find("Tail")],
      detail: "Five pairs of feathers turn on one staff. Their staggered release spreads the fan as the bird balances." },
    { id: "bird", name: "Neck & bill", shot: shots.bird, nodes: ["Head", "BodyParts"].map(find),
      detail: "The neck swivels, then dips. The tip of the bill rests on a single pearl for a second and a half." },
    { id: "flower", name: "Mechanical hibiscus", shot: shots.flower,
      nodes: ["Branch", "Flower"].map(find),
      detail: "The green calyx opens first. Two sliding collars draw out the petals on fifteen hinged stays." },
  ];
  return {
    model, set, shots, opening, openingEnd: "wing", parts,
    cut: { normal: [-.128, .083, -.988], offset: .163, range: 1.95 },
    options: [{ id: "blossom", label: "Hibiscus", initial: 0, choices: ["Scarlet", "Ivory", "Orchid"] }],
    update(frame) {
      const pattern = frame.pattern.length ? frame.pattern : melody;
      motion.sample(frame.time, frame.turns, pitches, pattern);
      for (const { pose, obj } of pivots) {
        obj.position.copy(pose.position);
        obj.quaternion.copy(pose.quaternion);
        obj.scale.copy(pose.scale);
      }
      stays();
      move(body, frame.time);
      engrave(pattern);
      coil.update(motor.turns + 6 * frame.reserve);
      flower(frame.options.blossom ?? 0);
      const open = openCase(frame);
      for (const node of panes) node.visible = !open;
      for (const { node, delta, start } of eject) {
        node.position.addScaledVector(delta, T.MathUtils.smoothstep(frame.explode, start, 1));
      }
      for (const item of set.children) item.visible = frame.explode === 0 && frame.mode !== "section";
    },
    reading: frame => {
      const column = 1 + positive(Math.floor(frame.time / noteSpacing), drum.steps);
      return `${(48 * frame.reserve).toFixed(1)} s reserve  ·  Column ${column} / ${drum.steps}`;
    },
  };
}

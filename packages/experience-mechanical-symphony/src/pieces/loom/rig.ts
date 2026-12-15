import * as T from "three";
import type { Frame, Workshop } from "../../contract";
import d from "./dimensions.json" with { type: "json" };
import design from "./design.json" with { type: "json" };
import { course, gate, radius, spacing, tie, type Pose } from "./motion";
import { traced } from "./silk";
import type { PointPaper } from "./paper";

const up = new T.Vector3(0, 1, 0);
const rotation = new T.Quaternion();
const axis = new T.Vector3(), position = new T.Vector3(), scale = new T.Vector3();
const matrix = new T.Matrix4();
const ink = new T.Color("#cb843e");

/** All wire prototypes have their foot at local zero and point along +Y. */
function connect(
  target: T.InstancedMesh, index: number, x: number, y: number, z: number,
  x2: number, y2: number, z2: number,
) {
  axis.set(x2 - x, y2 - y, z2 - z);
  const length = Math.max(.00001, axis.length());
  rotation.setFromUnitVectors(up, axis.multiplyScalar(1 / length));
  matrix.compose(position.set(x, y, z), rotation, scale.set(1, length, 1));
  target.setMatrixAt(index, matrix);
}

function strand(material: T.Material, radius: number, count: number) {
  const geometry = new T.CylinderGeometry(radius, radius, 1, 6, 1, true);
  geometry.translate(0, .5, 0);
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.userData.uncapped = mesh.userData.noShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}

function threading(workshop: Workshop, paper: PointPaper) {
  const free = new T.Group();
  free.name = "FreeWarp";
  const silk = workshop.material("silk", {
    color: 0xedd9af, name: "Unwound silk", side: T.DoubleSide,
    metalness: .06, roughness: .447, anisotropy: .559,
  });
  const ends = strand(silk, .00289, 3 * design.ends);
  const single = strand(silk.clone(), .00302, 3);
  free.add(ends, single);
  const material = workshop.material("silk", {
    name: "Weft", roughness: .442, sheen: .29, side: T.DoubleSide,
  }).clone();
  const flying = strand(material, .00377, design.ends + 2);
  flying.name = "FlyingPick";
  const other = tie.filter((_, i) => i !== traced);
  function feed(p: Pose, separation: number, frame: Frame) {
    ends.visible = !(frame.isolated && frame.selected === "warp");
    if (single.material instanceof T.MeshPhysicalMaterial) {
      single.material.color.copy(frame.selected === "warp" ? ink : silk.color);
    }
    const dz = -.882 * separation;
    const clothZ = d.fell + course * p.advance + 1.284 * separation;
    const whisker = d.beam - radius * .5 + dz;
    const bend = -.238 * separation;
    function hook(target: T.InstancedMesh, index: number, end: number, slot: typeof tie[number]) {
      const { x, z } = slot;
      const flag = paper.lifted(p.pick, end);
      const y = d.warp + (flag ? p.lift : 0);
      const h = p.lock * (flag ? .002345 : -.002345);
      connect(target, 3 * index, x, -1.502, whisker, x, d.warp - radius * .5, whisker);
      connect(target, 3 * index + 1, x, d.warp, d.beam + dz, x, y, z + bend);
      connect(target, 3 * index + 2, x, y, z + bend, x, d.warp + h, clothZ);
    }
    other.forEach((slot, i) => hook(ends, i, i < traced ? i : i + 1, slot));
    const slot = tie[traced];
    if (slot) hook(single, 0, traced, slot);
    ends.instanceMatrix.needsUpdate = single.instanceMatrix.needsUpdate = true;
  }

  function pick(p: Pose, separation: number, frame: Frame) {
    const full = p.u >= .75;
    const edge = design.width * .5;
    const side = p.direction;
    const tip = T.MathUtils.clamp(side * p.shuttle, -edge, edge);
    const z = T.MathUtils.lerp(p.shuttleZ - .036 + separation * .416,
      d.fell + course * p.advance + separation * 1.284, p.lock);
    const hubY = d.warp + (1 - p.lock) * .026;
    const tagged = frame.selected === "weft";
    if (tagged) material.color.copy(ink);
    else material.color.setHex(paper.ground);
    let count = 0;
    let x = -edge, y = hubY;
    if (!full) for (let i = 0; i <= design.ends && x < tip; i++) {
      const next = Math.min(-edge + (i + .5) * spacing, tip);
      const thread = Math.min(i, design.ends - 1);
      const index = side === 1 ? thread : design.ends - 1 - thread;
      const raised = paper.lifted(p.pick, index);
      const value = hubY + p.lock * (raised ? -.002345 : .002345);
      connect(flying, count++, x * side, y, z, next * side, value, z);
      y = value;
      x = next;
    }
    const anchor = full ? edge : x;
    connect(flying, count++, anchor * side, y, z, p.shuttle, p.shuttleY + .009, p.shuttleZ - .036 + separation * .416);
    flying.count = count;
    flying.instanceMatrix.needsUpdate = true;
  }
  return { free, flying, feed, pick };
}

export function mechanism(
  workshop: Workshop, paper: PointPaper, node: (name: string) => T.Object3D,
) {
  function instances(name: string) {
    const mesh = node(name + "Array");
    if (!(mesh instanceof T.InstancedMesh) || mesh.count !== design.ends) throw new Error("Missing Jacquard " + name);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    return mesh;
  }
  const hooks = instances("Hook"), needles = instances("Needle"), eyes = instances("Heddle");
  const weights = instances("Lingo"), cords = instances("Neck"), loops = instances("NeedleEye");
  const thread = threading(workshop, paper);
  const shift = ["Selector", "HookArray", "NeedleArray", "NeedleEyeArray", "Griffe", "Carriage", "CarriageWays", "CardRack", "LacedCards"];
  const head = shift.map(node);
  const back = [node("WarpBeam"), node("Whip"), node("WhipCover")];
  const front = [node("Breast"), node("ClothBeam"), node("Brocade")];
  const moving = [node("Sword"), node("Shuttle")];
  const cardTrack = ["CarriageWays", "CardRack", "LacedCards"].map(node);

  function update(p: Pose, frame: Frame) {
    const spread = gate(frame.explode, 0, 1);
    const top = 1.087 * spread;
    for (const group of head) group.position.y = top;
    for (const group of back) group.position.z = d.beam + (group === back[0] ? radius * .5 : 0) - spread * .882;
    for (const group of front) {
      if (group.name === "Brocade") group.position.z = spread * 1.284;
      else group.position.z = d.breast + (group === front[1] ? -radius * .5 : 0) + spread * 1.284;
    }
    for (const group of cardTrack) group.position.x = -1.432 * spread;
    const crank = node("Crank");
    crank.rotation.x = p.reed.angle;
    crank.position.x = -.589 * spread;
    node("Tappet").rotation.x = p.reed.angle;
    node("Tappet").position.x = node("LeatherDrive").position.x = .773 * spread;
    const pitman = node("Pitman");
    pitman.rotation.x = p.reed.pitman;
    pitman.position.set(-.589 * spread, p.reed.pinY, p.reed.pinZ);
    const sword = node("Sword");
    sword.rotation.x = p.reed.sword;
    sword.position.z = d.swordZ;
    node("Shuttle").position.set(p.shuttle, p.shuttleY, p.shuttleZ);
    for (const group of moving) group.position.z += spread * .416;
    node("Quill").rotation.x = 18 * Math.PI * p.cross;
    node("Breast").rotation.x = node("Whip").rotation.x = p.roll * 2;
    node("WarpBeam").rotation.x = node("ClothBeam").rotation.x = p.roll;
    node("Griffe").position.y = top + p.lift;
    node("Pawl").position.set(0, p.pawlY, p.pawlZ + spread * 1.284);
    node("PawlLever").rotation.x = p.pawlLever;
    node("PawlLever").position.z = .468 + spread * 1.284;
    node("Carriage").position.set(p.drumX - 1.432 * spread, top + d.drumY, d.head);
    node("Cylinder").rotation.z = p.drumAngle;
    eyes.position.z = weights.position.z = -.238 * spread;
    tie.forEach(({ x, z, hookX, hookZ, needleY }, i) => {
      const raised = paper.lifted(p.pick, i);
      const slide = raised ? 0 : p.slide;
      const lift = raised ? p.lift : 0;
      hooks.setMatrixAt(i, matrix.makeTranslation(hookX + slide, lift, hookZ));
      needles.setMatrixAt(i, matrix.makeTranslation(slide, needleY, hookZ));
      loops.setMatrixAt(i, matrix.makeTranslation(hookX + slide, needleY, hookZ));
      eyes.setMatrixAt(i, matrix.makeTranslation(x, d.warp + lift, z));
      weights.setMatrixAt(i, matrix);
      connect(cords, i, x, .73 + top, z, hookX + slide, top + 1.349 + lift, hookZ);
    });
    for (const mesh of [hooks, needles, eyes, weights, cords, loops]) mesh.instanceMatrix.needsUpdate = true;
    thread.feed(p, spread, frame);
    thread.pick(p, spread, frame);
  }

  return { free: thread.free, flying: thread.flying, update };
}

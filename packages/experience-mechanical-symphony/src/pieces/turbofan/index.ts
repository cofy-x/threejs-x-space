import * as T from "three";
import type { Study, Workshop } from "../../contract";
import { atmosphere } from "./air";
import { exposures } from "./exposure";
import { highDrive, hinge, lowDrive, phase, ratio, separate, smooth } from "./motion";
import { photography, transmission } from "./shots";
import { finish } from "./surfaces";

export async function build(workshop: Workshop): Promise<Study> {
  const file = await workshop.load(new URL("../../assets/turbofan/breath.glb", import.meta.url).href);
  const names = new Map<string, T.Object3D>();
  file.traverse(n => names.set(n.name, n));
  const node = (name: string) => {
    const result = names.get(name);
    if (!result) throw new Error("BREATH is missing " + name);
    return result;
  };

  const model = new T.Group(), set = new T.Group();
  model.add(node("BreathEngine"));
  const hall = node("DawnHall");
  set.add(hall);
  const surface = await finish(workshop, model, set);
  // Local visibility is baked for the small fittings. Only the silhouettes
  // capable of casting a resolvable shadow need a second geometry pass.
  model.traverse(n => {
    if (!(n instanceof T.Mesh)) return;
    const { geometry, material } = n;
    const faces = (geometry.index?.count ?? 0) / 3 * (n instanceof T.InstancedMesh ? n.count : 1);
    n.userData.noShadow = faces < 842
      || /Rotor|Stator|Drum|TipBand|StationaryRail/.test(n.name)
      || /Seal|ColdEdge|Steel|Porcelain|Brass|ErosionStrip/.test(material.name)
      || /Array/.test(n.parent?.name ?? "") && material.name !== "FanTitanium";
    n.receiveShadow = true;
  });
  // The trolley stays on the apron during the section and separation studies.
  const stand = node("Stand");
  stand.traverse(n => {
    if (n instanceof T.Mesh) n.castShadow = !n.userData.noShadow;
  });
  set.add(stand);
  const air = atmosphere(model, set, workshop.quality);
  const expose = exposures(node);
  const { shots, opening, interior } = photography();
  const { parts, blade } = transmission(node);
  const high = highDrive.map(node), low = lowDrive.map(node);
  const doors = [node("NearCowl"), node("FarCowl")];
  const close = new Set(["compressor", "burner", "low", "high", "booster"]);
  const enclosed = ["Compressor", "HighTurbine", "Burner", "LowShaft", "HighShaft"].map(node);
  const jacket = [
    node("FilmCoolingArray"),
    ...node("AnnularLiner").children.filter(n => n instanceof T.Mesh && n.material.name !== "Oxide"),
  ];
  return {
    model, set, shots, opening, parts,
    cut: { normal: [-1, 0, 0], offset: .032, range: 1.79 },
    options: [
      { id: "casing", label: "Nacelle", choices: ["Complete", "Service", "Core"], initial: 0 },
      { id: "flow", label: "Air paths", choices: ["Off", "Bypass", "Core", "Both"], initial: 0 },
    ],
    reading: frame => {
      const turns = Math.abs(frame.speed) * 15;
      return "Illustrative speed · Fan " + turns.toFixed(1) + " / Core " + (turns * ratio).toFixed(1) + " rpm";
    },
    update(frame) {
      const { time, explode, selected, mode, shot, cover } = frame;
      const { fan, core } = phase(time);
      for (const obj of low) obj.rotation.z = fan;
      for (const obj of high) obj.rotation.z = core;

      const drawer = mode === "follow" || mode === "macro";
      const inside = !frame.isolated && (shot === "interior" || (drawer && close.has(selected)));
      const flow = frame.options.flow ?? 0;
      const casing = frame.options.casing ?? 0;
      const exposed = inside || (casing === 2 && selected !== "case");
      const open = casing === 1 || shot === "service";
      const near = !frame.isolated && (flow !== 0 || (drawer && selected === "bypass")) && !explode && mode !== "section";
      const split = smooth(0, .45, explode);
      const spread = Math.max(split * 1.619, open ? 1.123 : 0);
      for (const [i, door] of doors.entries()) {
        const { x, y, roll } = hinge(spread, i === 0 ? 1 : -1);
        door.rotation.z = roll;
        door.position.set(x, y, .377 * split);
        door.visible = !cover && !exposed && !(near && i === 0);
      }

      const offset = separate(explode);
      for (const [id, z] of Object.entries(offset)) node(id).position.z = z;
      const jack = smooth(.117, .594, explode);
      node("NearSkin").position.set(.947 * jack, 1.97 * jack, -.481 * jack);
      node("FarSkin").position.set(-1.47 * jack, -.567 * jack, -.481 * jack);
      node("Accessories").position.set(0, 1.868 * jack, -.565 * jack);
      const singleBlade = selected === "blade" && drawer;
      node("Inlet").visible = !exposed && !singleBlade;
      node("FanCase").visible = !exposed;
      node("NearSkin").visible = !cover && !exposed && !(near && (flow & 2));
      node("FarSkin").visible = !cover && !exposed;
      node("Accessories").visible = selected === "drive" || (!cover && !exposed && !(near && (flow & 2)));
      node("Bypass").visible = !inside;
      for (const component of jacket) {
        component.visible = shot !== "interior" && !(selected === "burner" && (drawer || frame.isolated));
      }
      node("Nozzle").visible = node("LowTurbine").visible = !cover;
      for (const id of ["Booster", "Compressor", "HighTurbine", "LowTurbine"]) {
        node(id + "TipBand").visible = !inside;
      }
      stand.visible = !cover;
      hall.visible = !cover;
      // Covered compressor drums cannot be seen from outside the closed annulus.
      const inspect = exposed || drawer || mode === "section" || mode === "photo" || explode > 0 || !!(flow & 2) || !!selected;
      for (const assembly of enclosed) assembly.visible = inspect;

      if (selected === "blade") {
        const x = Math.cos(fan), y = Math.sin(fan);
        blade.eye = [-.424*x - 1.25*y, 1.25*x - .424*y, 3.896 + offset.Fan];
        blade.target = [-.952*y, .952*x, 1.572 + offset.Fan];
      }
      if (shot === "interior") {
        const z = -.326 + 1.191 * Math.cos(frame.reduced ? 1.33 : time * Math.PI / 10);
        interior.eye = [1.107, .303, z];
        interior.target = [.395, .14, z - .343];
      }
      const isolatedBlade = selected === "blade" && frame.isolated;
      const openness = isolatedBlade ? 1 : frame.isolated || exposed || singleBlade ? .384 : .428*split;
      // Broaden the angular shutter when a slow display undersamples a row.
      const passage = frame.speed * Math.max(1, Math.min(5, (frame.interval ?? 0)*30));
      surface(selected === "blade" && (drawer || frame.isolated) ? 0 : passage, fan, openness);
      expose(passage);
      air(frame);
    },
  };
}

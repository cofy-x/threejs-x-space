import * as T from "three";
import type { Finish, Part, Study, Workshop } from "../../contract";
import finishes from "./finishes.json";
import calibre from "./train.json";
import { initialClock, movement, turn } from "./movement";
import { opening, shots } from "./photography";
import { opticalFinish } from "./optical";
import { ribbon } from "./springs";

type Surface = keyof typeof finishes;

const base: Record<Surface, Finish> = {
  Index: "gold", Rose: "rose", Case: "rose", Gilt: "gold", Gold: "gold", Frost: "gold",
  Mirror: "polished", Steel: "steel", Black: "iron", Blue: "blued",
  Geneva: "geneva", Indigo: "geneva", Pearl: "pearl", Enamel: "sunburst", Inlay: "ceramic",
  Corundum: "ruby", Cabochon: "sapphire", Crystal: "sapphire", Hide: "leather", Lining: "leather", Thread: "silk",
};

async function surfaces(workshop: Workshop, model: T.Group) {
  const loader = new T.TextureLoader();
  const maps = new Map<string, T.Texture>();
  const mapsReady = await Promise.allSettled(["Calf", "Cotes", "Pearls", "Rays", "Satin"].map(async name => {
    const url = new URL(`../../assets/tourbillon/${name.toLowerCase()}.webp`, import.meta.url);
    const map = await loader.loadAsync(url.href);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.flipY = false;
    // Undo the 16-bit UV packing. The sunburst covers the whole four-centimetre dial.
    map.repeat.setScalar(name === "Rays" ? 5 : 20);
    map.offset.setScalar(name === "Rays" ? -2.125 : -10);
    map.anisotropy = 4;
    maps.set(name, map);
  }));
  const failure = mapsReady.find(result => result.status === "rejected");
  if (failure) {
    for (const map of maps.values()) map.dispose();
    throw failure.reason;
  }
  const materials = new Map<Surface, T.MeshPhysicalMaterial>();
  const raw = new Set<T.Material>();
  model.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const name = node.material.name as Surface;
    if (!finishes[name]) throw new Error(`Missing OPUS III finish ${name}`);
    raw.add(node.material);
    const spec = finishes[name];
    const crystal = name === "Crystal";
    const contact = !!node.geometry.getAttribute("color");
    const material = workshop.material(base[name], {
      name, color: spec.color, metalness: spec.metalness, roughness: spec.roughness,
      clearcoat: "clearcoat" in spec ? spec.clearcoat : 0,
      clearcoatRoughness: "clearcoatRoughness" in spec ? spec.clearcoatRoughness : .105,
      vertexColors: contact,
      ...(crystal ? { opacity: .042, color: "#b9dbff", depthWrite: false, specularIntensity: 1 } : {}),
      ...(name === "Corundum" ? { opacity: .93, depthWrite: true } : {}),
      ...(name === "Cabochon" ? { opacity: .91, transparent: false, depthWrite: true } : {}),
    });
    if ("map" in spec) {
      const map = maps.get(spec.map);
      if (map) {
        material.bumpMap = material.roughnessMap = map;
        material.bumpScale = spec.height;
      }
    }
    if (name === "Crystal" || name === "Corundum") opticalFinish(material, name);
    if (crystal) node.userData.noPick = true;
    // Omit duplicate shadows from screw slots, dial print and minute bevels.
    if (["Black", "Inlay", "Index", "Thread"].includes(name)
      || (name === "Blue" && node.geometry.index.count < 6000)
      || (name === "Gold" && node.geometry.index.count < 3000)) {
      node.userData.noShadow = true;
      node.receiveShadow = true;
    }
    node.material = material;
    materials.set(name, material);
  });
  for (const item of raw) item.dispose();
  return materials;
}

const caseStyles = [
  [finishes.Rose.color, finishes.Case.color],
  ["#d6dae2", "#a8afba"],
  ["#edc783", "#cca367"],
] as const;
const enamels = [
  [finishes.Enamel.color, finishes.Indigo.color, finishes.Hide.color],
  ["#103832", "#22544b", "#192622"],
  ["#461628", "#642a39", "#301927"],
] as const;

// Earlier layers lift clear before the deeper pivots separate.
const layers: [string, number, number][] = [
  ["Crystal", 3.89, 0], ["Bezel", 3.13, .045], ["Caseback", -3.12, .025], ["RearCrystal", -3.72, 0],
  ["Dial", 1.76, .19], ["BackPlate", -2.55, .125], ["Bridges", 1.29, .235], ["Plate", .02, .31],
  ["Hour", 1.93, .135], ["Cannon", 2.29, .091], ["Motion", 1.96, .135],
  ["Third", -1.89, .29], ["Centre", -1.23, .33], ["Fixed", -.65, .39],
  ["Ratchet", .84, .4], ["Idler", .84, .4], ["Winding", .84, .4], ["Click", .84, .4], ["Leaf", .84, .4],
  ["Drum", .32, .44], ["Carriage", .45, .44], ["Reserve", 1.76, .19],
];

export async function build(workshop: Workshop): Promise<Study> {
  const model = await workshop.load(new URL("../../assets/tourbillon/time.glb", import.meta.url).href);
  const materials = await surfaces(workshop, model);
  const set = new T.Group();
  const item = (name: string) => {
    const obj = model.getObjectByName(name);
    if (!obj) throw new Error(`Missing watch pivot ${name}`);
    return obj;
  };
  const spring = ribbon(workshop.material("steel", { color: "#c0c4cb", roughness: .27 }),
    calibre.mainspring, workshop.quality === "performance" ? 625 : 1060);
  const hair = ribbon(workshop.material("blued", { color: "#3a639b", roughness: .2 }),
    calibre.hairspring, workshop.quality === "performance" ? 442 : 737);
  item("Drum").add(spring.mesh);
  item("Carriage").add(hair.mesh);
  const separate = layers.map(([name, z, start]) => ({ obj: item(name), z, start }));
  const parts: Part[] = [
    { id: "crown", name: "Crown & bevel pair", drag: "wind", shot: shots.crown,
      nodes: [item("Crown"), item("Winding"), item("Idler")],
      detail: "Drag the fluted crown. The conical pinion turns the drive through a right angle." },
    { id: "barrel", name: "Spring barrel", drag: "wind", shot: shots.barrel,
      nodes: [item("Drum"), item("Ratchet"), item("Click"), item("Leaf")],
      detail: "The ratchet holds the arbor. Six turns stored in the spring can turn the drum for 48 hours." },
    { id: "centre", name: "Centre wheel", drag: "crank", shot: shots.train,
      nodes: [item("Centre")],
      detail: "Eighty barrel teeth drive ten leaves. The centre wheel makes one turn an hour." },
    { id: "third", name: "Third wheel", drag: "crank", shot: shots.third,
      nodes: [item("Third")],
      detail: "The 75-tooth centre wheel drives this pinion. Its staff turns once every eight minutes." },
    { id: "carriage", name: "Flying cage", drag: "crank", shot: shots.macro,
      nodes: [item("Carriage"), item("Fixed")],
      detail: "Supported from below, the cage carries its seconds pointer around the register once a minute." },
    { id: "escape", name: "Lever escapement", drag: "crank", shot: shots.escapement,
      nodes: [item("Escape"), item("Fork")],
      detail: "Two ruby pallets alternate. Each unlock passes half a tooth of the 15-tooth escape wheel." },
    { id: "balance", name: "Balance & hairspring", drag: "crank", shot: shots.balance,
      nodes: [item("Balance"), hair.mesh],
      detail: "A blued spiral tightens and relaxes between its collet and its stud, four times per second." },
    { id: "hands", name: "Motion work", drag: "crank", shot: shots.hands,
      nodes: [item("Cannon"), item("Motion"), item("Hour")],
      detail: "The 12 to 36 and 10 to 40 reductions make the hour hand follow the minute hand at one twelfth speed." },
  ];
  const pivots = Object.keys(movement(0, 0)).map(key => {
    const name = key as keyof ReturnType<typeof movement>;
    return { name, obj: item(name) };
  });
  const crown = item("Crown");
  const reserve = item("Reserve");
  const abovePallets = [item("Balance"), hair.mesh, item("UpperCage")];
  let previousCase = -1, previousDial = -1;
  return {
    model, set, shots, opening, parts,
    options: [
      { id: "case", label: "Case", initial: 0, choices: ["Rose gold", "Platinum", "Yellow gold"] },
      { id: "dial", label: "Enamel", initial: 0, choices: ["Midnight", "Jade", "Garnet"] },
      { id: "clock", label: "Set time", initial: initialClock, min: 0, max: 86399, step: 1 },
    ],
    cut: { normal: [-.54, .077, -.84], offset: .155, range: 2.26 },
    update(frame) {
      const { options, explode, time } = frame;
      const pose = movement(time + (options.clock ?? initialClock), frame.turns);
      for (const { name, obj } of pivots) {
        if (name === "Crown") obj.rotation.x = pose[name];
        else obj.rotation.z = pose[name];
      }
      reserve.rotation.z = -2.09 + frame.reserve * 2.945;
      hair.update(calibre.hairspring.turns + pose.Balance / turn);
      spring.update(calibre.mainspring.turns + frame.reserve * calibre.reserveTurns);
      for (const { obj, z, start } of separate)
        obj.position.z = z * T.MathUtils.smoothstep(explode, start, 1);
      crown.position.x = T.MathUtils.smoothstep(explode, 0, .45) * 1.55;
      const open = frame.shot === "escapement" ||
        (frame.selected === "escape" && (frame.mode === "follow" || frame.mode === "macro"));
      for (const part of abovePallets) part.visible = !open;
      const metal = options.case ?? 0;
      const dial = options.dial ?? 0;
      if (metal !== previousCase) {
        const [rose, satin] = caseStyles[metal] ?? caseStyles[0];
        materials.get("Rose")?.color.set(rose);
        materials.get("Case")?.color.set(satin);
        previousCase = metal;
      }
      if (dial !== previousDial) {
        const [enamel, indigo, hide] = enamels[dial] ?? enamels[0];
        materials.get("Enamel")?.color.set(enamel);
        materials.get("Indigo")?.color.set(indigo);
        materials.get("Hide")?.color.set(hide);
        previousDial = dial;
      }
    },
    reading: frame => `${(48 * frame.reserve).toFixed(1)} h reserve  ·  28,800 beats/h`,
  };
}

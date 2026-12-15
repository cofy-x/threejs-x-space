import { type Group, MathUtils, Vector3 } from "three";
import type { Frame, Part, Study, Workshop } from "../../contract";
import { assembly } from "./assembly";
import d from "./dimensions.json" with { type: "json" };
import { belt, crankAngle, cycle, cylinders, shellReveal, slider, tooth, valveLift } from "./mechanics";
import { cylinderShot, floor, photography } from "./photography";

const { smoothstep } = MathUtils;
const mm = d.scale;
const cylinderAt = (frame: Frame) => cylinders[(frame.options.cylinder ?? 0) - 1];

export async function build(workshop: Workshop): Promise<Study> {
  const source = await workshop.load(new URL("../../assets/v12/pulse.glb", import.meta.url).href);
  const { model, set, layers, mount, get, bake, place, coat, dispose } = assembly(source, workshop);
  const lens = photography();
  const front = new Vector3();
  const rear = new Vector3();
  const induction = new Vector3();
  const frame = new Vector3();
  const sump = new Vector3();
  const crank = mount("Crank", layers.crank);
  const flywheel = mount("Flywheel", layers.flywheel, rear);
  mount("Pedestal", layers.stand);
  mount("Frame", layers.jacket, frame);
  mount("Tray", layers.jacket, sump);
  mount("Plumbing", layers.inlets, induction);
  for (const part of ["Belt", "Alternator", "Auxiliary", "Harness"]) mount(part, layers.wheel, front);
  const driven = Object.entries(d.accessoryDrive).map(([id, ratio]) => ({
    node: mount(id, layers.wheel, front), ratio,
  }));

  const banks = ["A", "B"].map((bank, index) => {
    const side = index === 0 ? 1 : -1;
    const cover = new Vector3();
    const outlet = new Vector3();
    const block = new Vector3();
    const head = new Vector3();
    const timing = new Vector3();
    const guides = new Vector3();
    const bearings = new Vector3();
    mount(`Jacket${bank}`, layers.jacket, block);
    mount(`TimingPlate${bank}`, layers.jacket, block);
    mount(`Head${bank}`, layers.jacket, head);
    mount(`Chest${bank}`, layers.jacket, head);
    mount(`Lid${bank}`, layers.lids, cover);
    mount(`Collector${bank}`, layers.outlets, outlet);
    mount(`Trumpets${bank}`, layers.inlets, induction);
    mount(`Band${bank}`, layers.belts, timing);
    const pinion = mount(`Pinion${bank}`, layers.belts, timing);
    const cams = ["I", "E"].map(kind => {
      mount(`Pulley${bank}${kind}`, layers.belts, timing);
      return mount(`Cam${bank}${kind}`, layers.cams, bearings, bank);
    });
    const teeth = Array.from({ length: d.beltTeeth }, (_, i) =>
      mount(`Tooth${bank}${String(i).padStart(3,"0")}`, layers.belts, timing));
    const axis = new Vector3(side * Math.sin(MathUtils.degToRad(d.halfBank)),
      Math.cos(MathUtils.degToRad(d.halfBank)), 0);
    function lift(out: Vector3, distance: number) {
      out.copy(axis).multiplyScalar(distance * mm);
    }
    return { bank, side, cover, outlet, block, head, timing, guides, bearings, pinion, cams, teeth, lift };
  });

  const sliders = cylinders.map(cylinder => {
    const { name } = cylinder;
    const bank = banks.find(item => item.bank === cylinder.bank);
    if (!bank) throw new Error(`Missing bank ${cylinder.bank}`);
    const rod = mount(`Rod${name}`, layers.links, undefined, name);
    const piston = mount(`Piston${name}`, layers.pistons, undefined, name);
    const valves = ["I0", "I1", "E0", "E1"].map(suffix => {
      const key = name + suffix;
      mount(`Lobe${key}`, layers.lobes, bank.bearings, name);
      mount(`Seat${key}`, layers.valves, bank.guides, name);
      return { intake: suffix.startsWith("I"), valve: get(`Valve${key}`), spring: get(`Spring${key}`) };
    });
    return { cylinder, rod, piston, valves };
  });
  bake();
  const stage = floor();
  set.add(stage);

  const parts: Part[] = [
    { id: "wheel", name: "Crank pulley", nodes: [layers.wheel], shot: lens.wheels, drag: "crank",
      detail: "Turn the lower pulley. The keyed nose shares its angle with all six crank throws." },
    { id: "crank", name: "Crankshaft", nodes: [layers.crank, layers.flywheel], shot: lens.crank, drag: "crank",
      detail: "Each journal carries two rods side by side. The counterweights pass between seven main bearings." },
    { id: "rods", name: "Connecting rods", nodes: [layers.links], shot: lens.pistons, drag: "crank",
      detail: "The beam leans as the big end travels around the journal. Its fixed length changes the piston’s speed." },
    { id: "pistons", name: "Pistons", nodes: [layers.pistons], shot: lens.pistons,
      detail: "Each crown reaches the top twice per cycle. The closed valves distinguish compression from overlap." },
    { id: "timing", name: "Timing belts", nodes: [layers.belts], shot: lens.timing, drag: "crank",
      detail: "A 20-tooth pinion on each drive advances both 40-tooth cam pulleys by half a turn per revolution." },
    { id: "cams", name: "Camshafts", nodes: [layers.cams, layers.lobes], shot: lens.macro, drag: "crank",
      detail: "Four camshafts set the timing. Each pair of polished lobes acts on two flat buckets." },
    { id: "valves", name: "Valve springs", nodes: [layers.valves], shot: lens.valves,
      detail: "The bucket presses the poppet open. The return spring closes it as the nose of the cam rolls away." },
    { id: "intake", name: "Bell mouths", nodes: [layers.inlets], shot: lens.intake,
      detail: "Each cylinder draws through a tuned runner, butterfly and spun inlet of its own." },
    { id: "lids", name: "Cam covers", nodes: [layers.lids], shot: lens.lids,
      detail: "Twin lacquered domes cover the intake and exhaust cams. The centre rail protects the ignition harness." },
    { id: "block", name: "Cylinder banks", nodes: [layers.jacket], shot: lens.jacket,
      detail: "Two banks sit sixty degrees apart, staggered along the crankshaft to share the journals." },
    { id: "headers", name: "Exhaust headers", nodes: [layers.outlets], shot: lens.headers,
      detail: "Each trio of primaries curves around the casting to meet a common collector." },
  ];

  const toothPose = { x: 0, y: 0, angle: 0 };
  function motion(time: number) {
    const angle = crankAngle(time);
    crank.rotation.z = flywheel.rotation.z = angle;
    for (const item of driven) item.node.rotation.z = angle * item.ratio;
    for (const bank of banks) {
      bank.pinion.rotation.z = angle - belt.beta;
      for (const cam of bank.cams) cam.rotation.z = angle / 2;
    }
    for (let i = 0; i < d.beltTeeth; i++) {
      tooth(i * belt.pitch + time * d.crankTeeth * belt.pitch, toothPose);
      for (const bank of banks) {
        const part = bank.teeth[i];
        if (!part) continue;
        part.position.x = toothPose.x * mm;
        part.position.y = toothPose.y * mm;
        part.rotation.z = toothPose.angle;
      }
    }
    for (const { cylinder, rod, piston, valves } of sliders) {
      const phase = angle - cylinder.firing;
      const pose = slider(phase);
      rod.position.x = pose.x * mm;
      rod.position.y = pose.y * mm;
      rod.rotation.z = pose.rodAngle;
      piston.position.y = pose.piston * mm;
      const intake = valveLift(phase, true);
      const exhaust = valveLift(phase, false);
      for (const item of valves) {
        const travel = item.intake ? intake : exhaust;
        item.valve.position.y = -travel * mm;
        item.spring.scale.y = 1 - travel / d.springLength;
      }
    }
  }

  function separate(value: number, intro: number) {
    const lid = smoothstep(value, 0, .37);
    const shell = smoothstep(value, .15, .67);
    const core = smoothstep(value, .47, 1);
    const raise = smoothstep(intro, .16, .36) * (1 - smoothstep(intro, .8, .96));
    for (const b of banks) {
      b.lift(b.cover, 136*lid + 80*shell + 145*core + 133*raise);
      b.lift(b.head, 74*shell + 80*core);
      b.lift(b.block, 67*core);
      b.lift(b.guides, 76*shell + 104*core);
      b.lift(b.bearings, 76*shell + 170*core);
      b.outlet.set(b.side * 250 * mm * shell, mm * 18 * shell, 0);
      b.timing.set(0, 0, mm * 152 * shell);
    }
    front.z = mm * (180*lid + 142*shell);
    rear.z = -mm * 192 * shell;
    induction.y = mm * (143*lid + 134*shell + 52*core);
    frame.y = -mm * 121 * core;
    sump.y = -mm * (130*shell + 132*core);
  }

  const tracing = .026;
  const reveal = {
    weight: 0,
    uncover() {
      layers.wheel.visible = layers.inlets.visible = layers.outlets.visible = false;
      coat(tracing);
    },
  };

  function inspect(state: Frame) {
    const { options, shot, mode, intro, selected } = state;
    const solo = cylinderAt(state);
    if (solo) lens.shots.cylinder = cylinderShot(solo);
    const focus = selected || shot;
    const move = intro < 1;
    const structural = mode === "section" || mode === "explode";
    const inside = ["crank","rods","pistons","valves"].includes(focus);
    const cams = focus === "cams" || focus === "macro";
    const cast = focus === "block";
    const open = !!solo || (!move && !structural && (inside || options.body === 1));
    const transparent = !structural && !open && options.body === 2;
    // Do not fade individual overlapping shells. The solid and uncovered views
    // need separate shadow maps and depth tests until the dissolve is complete.
    const fade = move && !structural && !open && !transparent ? shellReveal(intro) : 0;
    reveal.weight = fade < 1 ? fade : 0;
    const opacity = transparent ? .086 : fade === 1 ? tracing : 1;
    const showing = !open && opacity === 1;
    lens.shots.hero = !move && !structural && (open || transparent) ? lens.inspection : lens.hero;
    const internal = move || structural || !showing || cams || inside || !!selected;
    const selectedPart = selected ? parts.find(p => p.id === selected) : undefined;
    const visible = (branch: Group, active: boolean) => {
      branch.visible = active || !!selectedPart?.nodes.includes(branch);
    };
    visible(layers.wheel, showing && !cast);
    visible(layers.lids, !open && !cams && !cast);
    visible(layers.jacket, !open);
    visible(layers.outlets, showing && !cast);
    visible(layers.inlets, showing && !cast);
    visible(layers.stand, (showing || move) && !structural && state.explode < .025);
    stage.visible = layers.stand.visible;
    visible(layers.pistons, internal);
    visible(layers.links, internal);
    visible(layers.valves, internal);
    visible(layers.lobes, internal);
    visible(layers.belts, !solo);
    visible(layers.flywheel, !solo);
    place(solo?.name ?? "", opacity);
  }

  return {
    model, set, shots: lens.shots, opening: lens.opening, parts, reveal, dispose,
    options: [
      { id: "body", label: "Bodywork", initial: 0, choices: ["Complete", "Open", "Transparent"] },
      { id: "cylinder", label: "Cylinder", initial: 0, choices: ["All", ...cylinders.map(c => c.name)] },
    ],
    // Start at the exhaust valve seats so the bores, wrist pins and throws read together.
    cut: { normal: [-Math.sqrt(.75), .5, 0], offset: -.5*d.crankY + d.seatX*mm, range: 2.55 },
    update(state) {
      motion(state.time);
      separate(state.explode, state.intro);
      inspect(state);
    },
    reading(state) {
      const current = cylinderAt(state) ?? cylinders[0];
      if (!current) return "";
      const { angle, stroke } = cycle(crankAngle(state.time) - current.firing);
      return `${current.name} · ${stroke} · ${Math.floor(angle)}° / 720°`;
    },
  };
}

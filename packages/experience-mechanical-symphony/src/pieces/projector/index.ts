import { MathUtils, Vector3 } from "three";
import type { Part, Study, Workshop } from "../../contract";
import { assembly } from "./assembly";
import { booth } from "./booth";
import d from "./dimensions.json" with { type: "json" };
import { exposure, optics } from "./optics";
import { detail, opening, shots } from "./photography";
import { film, magazine } from "./print";
import { throwLight } from "./projection";
import { transport } from "./transport";

export async function build(workshop: Workshop): Promise<Study> {
  const source = await workshop.load(new URL("../../assets/projector/lantern.glb",import.meta.url).href);
  const { model,set,get,drive,actuate,split } = assembly(source,workshop);
  const illuminate = booth(set);
  const print = await magazine(workshop.quality, workshop.initial?.film);
  const stock = film(print);
  model.add(stock.strip);
  const project = throwLight(set,print,workshop.quality);

  const group = (...pivots: string[]) => pivots.map(get);
  const parts: Part[] = [
    { id: "switch", name: "Main switch", nodes: group("Switch","Switchboard"),
      shot: shots.switch, detail: "Throw the brass lever. The working light comes on before the motor turns." },
    { id: "meter", name: "Ammeter", nodes: group("Ammeter","Needle"),
      shot: detail.meter, detail: "The first deflection marks the motor load. The needle rises again when the lamp strikes." },
    { id: "wheel", name: "Handwheel", nodes: group("Handwheel","Motor"), drag: "crank",
      shot: detail.wheel, detail: "One turn advances one frame. Drag the handle slowly to watch the pin engage." },
    { id: "supply", name: "Supply reel", nodes: group("Supply","SupplyRoll"), drag: "crank",
      shot: shots.reel, detail: "The supply speeds up as the radius shrinks. Its outer wrap pays out at a steady speed." },
    { id: "feed", name: "Feed sprocket", nodes: group("Swivel","Feed","FeedShoe"),
      shot: detail.feed, detail: "The feed runs continuously. Its loop stores slack while the gate holds a frame still." },
    { id: "print", name: "Positive print", nodes: [stock.strip],
      shot: shots.gate, detail: "Four perforations on each edge span a frame. The picture enters the gate upside down." },
    { id: "gate", name: "Film gate", nodes: group("Gate"),
      shot: shots.gate, detail: "Two rails keep the print flat. The aperture masks the picture to the screen." },
    { id: "geneva", name: "Maltese cross", nodes: group("Driver","Cross","Intermittent","GateShoe"), drag: "crank",
      shot: shots.macro, detail: "A pin enters a slot for a quarter turn. The locking crescent holds the cross through the other three quarters." },
    { id: "shutter", name: "Twin shutter", nodes: group("Shutter"), drag: "crank",
      shot: shots.shutter, detail: "One blade hides the pull-down. The other interrupts the registered image a second time." },
    { id: "return", name: "Holdback drive", nodes: group("Belts","Diverter","Holdback","ExitShoe","ShoeBrackets"),
      shot: shots.drive, detail: "The return loop takes up the burst of film below the gate. A belt keeps both continuous sprockets in step." },
    { id: "takeup", name: "Take-up reel", nodes: group("Guide","Clutch","Takeup","TakeupRoll"),
      shot: detail.spool, detail: "A slipping clutch takes up film at the lower spindle. The growing roll needs fewer turns per metre." },
    { id: "lamp", name: "Lamphouse", nodes: group("Hood","Controls"),
      shot: detail.hood, detail: "The iron shell shields the arc. Air escapes through the chimney above the reflector." },
    { id: "mirror", name: "Condenser", nodes: group("Condenser"),
      shot: detail.mirror, detail: "The silvered bowl returns light from behind the source. The condenser directs it through the gate." },
    { id: "iris", name: "Iris diaphragm", nodes: group("Aperture"),
      shot: shots.iris, detail: "Ten overlapping leaves pivot together. Closing the stop reduces the light and narrows the blur circle." },
    { id: "objective", name: "Objective", nodes: group("Prime","Focus","Cell","Zoom"),
      shot: detail.head, detail: "The front sleeve changes the angle of the beam. The brass helicoid sets the distance in focus." },
    { id: "casting", name: "Cast frame", nodes: group("Casting","Door","Yokes","Pedestal"),
      shot: shots.profile, detail: "The machined cheeks carry the spindle bearings. Both arms bolt to the iron movement." },
  ];
  const door = get("Door");
  const room = get("Booth");
  const flank = group("Hood","Controls","Switchboard","Switch","Ammeter","Needle");
  const port = get("Port"), wall = get("Wall"), counter = get("Desk"), tins = get("Tins");
  const objective = get("Objective");
  const aim = new Vector3();
  let message = "";
  let hideSet = false;
  let hasPicture = false;

  return {
    model,set,parts,shots,opening,openingEnd: "screen",
    options: [
      { id: "film", label: "Print", initial: 0, choices: ["Turbofan","V12","Tourbillon","Hummingbird"] },
      { id: "lamp", label: "Projection lamp", initial: 1, choices: ["Off","On"] },
      { id: "focal", label: "Focal length", initial: 50, min: 38, max: 70, step: 1, unit: "mm" },
      { id: "focus", label: "Focus distance", initial: 3.62, min: 1.4, max: 7.2, step: .02, unit: "m" },
      { id: "iris", label: "Aperture · f/", initial: 2.8, min: 2, max: 8, step: .1 },
      { id: "body", label: "Inspection cover", initial: 0, choices: ["Fitted","Removed","Shell off"] },
    ],
    cut: { normal: [.009,0,-1], offset: .148, range: .91 },
    update(frame) {
      const { options, time, shot, intro, explode, mode, selected } = frame;
      print.mount(options.film ?? 0);
      const path = transport(time*d.fps);
      const lens = optics(options);
      const lamp = exposure(frame,path,lens);
      drive(path);
      stock.update(path);
      split(explode);
      actuate(lens,lamp,time,1-MathUtils.smoothstep(explode,.1,.5));
      illuminate(lamp.luminance);
      project(frame,lens,lamp);
      const inspect = (mode==="follow" || mode==="macro") && selected ? selected : shot;
      hasPicture = !frame.isolated && (inspect==="screen" || (intro>.75 && intro<1));
      const shutter = inspect==="shutter";
      const gate = inspect==="gate" || inspect==="print";
      const iris = inspect==="iris";
      const covers = options.body ?? 0;
      const open = coverOff(inspect) || (intro>.425 && intro<.71) || mode==="crank";
      door.visible = !(covers || gate || shutter || open);
      for (const part of flank) part.visible = covers<2 && !shutter && inspect!=="mirror";
      get("Condenser").visible = !shutter;
      get("Casting").visible = covers<2 && !shutter;
      objective.visible = !gate;
      get("Zoom").visible = !iris;
      hideSet = shutter || iris || mode==="explode" || mode==="section";
      const position = lamp.still ? "Registered" : path.drive.phase<.25 ? "Pull-down" : "Dwell";
      message = `${position} · ${path.supply.radius.toFixed(1)} → ${path.takeup.radius.toFixed(1)} mm`;
    },
    beforeRender(camera) {
      const { x,y,z } = camera.position;
      // In the auditorium the machine is behind the camera. Exclude the
      // entire bench from the key shadow pass until it comes back into view.
      camera.getWorldDirection(aim);
      model.visible = !(x>3.25 && aim.x>.84);
      // Keep the selected image plane when studio presets remove the booth.
      room.visible = set.visible && !hideSet;
      if (hasPicture) set.visible = true;
      wall.visible = z > -4.73;
      port.visible = x < 6.42;
      counter.visible = y > d.floor*d.scale;
      tins.visible = counter.visible;
    },
    reading: () => message,
    ready: print.ready,
    get revision() { return print.revision; },
    dispose: print.dispose,
  };
}

function coverOff(inspection: string) {
  return inspection==="geneva" || inspection==="macro" || inspection==="feed";
}

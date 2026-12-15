import type { Object3D } from "three";
import type { Part, Shot, Study } from "../../contract";
import { weftPoint } from "./silk";
import { course, drape, gate, radius, wrap, type Pose } from "./motion";
import d from "./dimensions.json" with { type: "json" };

const center = d.warp - radius * .5 - course * (48 + 20 - d.bias + 96) + drape;
const hero: Shot = {
  eye: [-6.923, 2.341, 14.273], target: [-.137, -.134, .196], lens: 51, aperture: .467,
  portrait: { eye: [-11.63, 3.321, 20.896], target: [-.169, -.061, .1], lens: 43, aperture: .386 },
};
const fabric: Shot = {
  eye: [-.117, center + .146, 4.698], target: [0, center, 1.084], lens: 62, aperture: .216,
  portrait: { eye: [-1.428, center + .246, 7.435], target: [-.052, center, 1.084], lens: 32, aperture: .327 },
};
const macro: Shot = {
  eye: [-.192, -.899, 1.392], target: [.016, -1.082, 1.084], lens: 74, aperture: .246, roll: -.321,
  portrait: { eye: [-.211, -.895, 1.411], target: [.011, -1.081, 1.084], lens: 65, aperture: .225, roll: -.233 },
};
const cards: Shot = {
  eye: [-4.646, 1.624, 1.079], target: [-1.934, 1.352, -.202], lens: 61, aperture: .347,
  portrait: { eye: [-5.745, 1.885, 1.316], target: [-1.974, 1.234, -.228], lens: 43, aperture: .31 },
};
const hooks: Shot = {
  eye: [-1.862, 2.76, 2.993], target: [-.075, 1.628, -.285], lens: 69, aperture: .347,
};
const shuttle: Shot = {
  eye: [-.617, 1.013, 3.63], target: [0, -.312, .466], lens: 46, aperture: .289,
};
const warp: Shot = {
  eye: [.038, -.994, 1.413], target: [-.078, -1.157, 1.084], lens: 77, aperture: .164, roll: .138,
};
const weft: Shot = {
  eye: [.149, -1.132, 1.419], target: weftPoint, lens: 76, aperture: .179, roll: -.132,
};
const wheel: Shot = {
  eye: [-5.532, .016, 1.225], target: [-1.959, -.284, -.195], lens: 57, aperture: .29,
};
const beams: Shot = {
  eye: [4.8, -.681, -4.482], target: [.15, -1.025, -1.036], lens: 49, aperture: .337,
};
const winding: Shot = {
  eye: [-2.734, -1.194, 3.648], target: [-1.02, -1.857, 1.012], lens: 71, aperture: .312,
};
const reader: Shot = {
  eye: [-1.161, 2.25, 1.334], target: [-.473, 1.762, -.094], lens: 79, aperture: .184,
};

export function photography(node: (name: string) => Object3D) {
  const shots: Study["shots"] = {
    hero, fabric: { ...fabric }, macro, shuttle, cards, hooks, wheel, beams,
    cover: {
      eye: [-1.69, -.706, 4.428], target: [-.297, -1.126, 1.084], lens: 54, aperture: .449,
      portrait: { eye: [-1.429, .617, 6.417], target: [-.109, -.523, .709], lens: 26, aperture: .348 },
    },
    section: { eye: [10.64, 2.128, 7.454], target: [-.435, -.027, -.103], lens: 44, aperture: .123 },
    explode: { eye: [-9.671, 4.867, 16.472], target: [-.563, .436, .051], lens: 53, aperture: .116 },
  };
  const opening = [
    { ...cards, at: 0 },
    { ...hooks, at: .218 },
    { eye: [-2.343, 1.486, 4.362], target: [-.437, .423, -.021], lens: 54, aperture: .481, at: .373 },
    { ...shuttle, at: .491 },
    { eye: [-1.048, -.161, 2.763], target: [-.306, -.732, .874], lens: 54, aperture: .279, at: .596 },
    { ...fabric, at: .731 },
    { ...hero, at: 1 },
  ] satisfies Study["opening"];
  function part(id: string, name: string, detail: string, shot: Shot, ...names: string[]): Part {
    return { id, name, detail, nodes: names.map(node), shot, drag: id === "crank" ? "crank" : undefined };
  }
  const boat: Shot = { ...shuttle };
  const solo: Shot = { ...shuttle };
  const parts = [
    part("crank", "Handwheel", "One revolution drives one pick. The two equal pulleys keep the lifting cam in time with the reed.",
      wheel, "Crank", "Pitman", "LeatherDrive", "Tappet"),
    part("cards", "Laced cards", "One card carries 192 decisions. A quarter turn presents the next record after the carriage withdraws.",
      cards, "LacedCards", "CardRack"),
    part("reader", "Card cylinder", "A solid patch pushes the needle aside. A perforation leaves its hook in the path of the rising knife.",
      reader, "Carriage", "CarriageWays", "NeedleArray", "NeedleEyeArray"),
    part("hooks", "Hooks and knives", "Eight blades lift selected steel crooks. The rejected hooks remain clear of the rising frame.",
      hooks, "HookArray", "Griffe", "Selector"),
    part("harness", "Harness", "Cords fan out through the comber board. Each weighted eye returns as its lifting hook descends.",
      { eye: [-1.769, .915, 3.223], target: [0, .525, -.273], lens: 55, aperture: .317 },
      "NeckArray", "HeddleArray", "LingoArray"),
    part("beams", "Warp beam", "The back rest turns the warp into a level sheet. Friction weights keep the supply taut.",
      beams, "WarpBeam", "Whip", "WhipCover", "BrakeAndTension"),
    part("warp", "Single warp end", "The copper trace follows one end from its moving eye to the cloth. Isolate to inspect the crimp.",
      warp, "FreeWarp", "WovenWarp"),
    part("shuttle", "Flying shuttle", "The pirn pays out silk as the shuttle crosses the opening between the two layers of warp.",
      boat, "Shuttle"),
    part("reed", "Beater and reed", "Two connecting rods swing the sley. Its 193 dents pack the new pick against the fell.",
      { eye: [2.866, .536, 2.431], target: [.256, -.214, .418], lens: 54, aperture: .291 }, "Sword"),
    part("weft", "Single weft pick", "One traced pick crosses the vertical ends. The cards decide which ends pass over it.",
      weft, "WovenWeft"),
    part("winding", "Cloth beam", "A 96-tooth ratchet indexes the take-up roll. One tooth advances a single pick.",
      winding, "Breast", "ClothBeam", "Pawl", "PawlLever"),
    part("silk", "Brocade", "A complete panel takes 96 picks. The raised ends carry dye while the ground weft binds the floats.",
      fabric, "Brocade"),
    part("frame", "Walnut frame", "Keyed rails, pierced shoulders and through-tenons hold the shedding head clear of the swinging sley.",
      hero, "Timber"),
  ];
  for (const part of parts) {
    if (part.id === "shuttle") {
      part.tracking = true;
      part.isolatedShot = solo;
    }
    if (part.id === "warp") part.isolatedShot = {
      eye: [.071, -1.043, 1.23], target: [-.078, -1.167, 1.084], lens: 84, roll: .444, aperture: .113,
      portrait: { eye: [.094, -1.053, 1.252], target: [-.078, -1.167, 1.084], lens: 77, roll: .238, aperture: .123 },
    } satisfies Shot;
    if (part.id === "weft") part.isolatedShot = {
      eye: [-.195, -1.166, 1.267], target: [-.091, weftPoint[1] - .0055, 1.084], lens: 83, roll: -.383, aperture: .11,
      portrait: { eye: [-.24, -1.151, 1.271], target: [-.091, weftPoint[1] - .0055, 1.084], lens: 74, roll: .837, aperture: .123 },
    } satisfies Shot;
  }
  function track(p: Pose) {
    const panel = shots.fabric;
    if (panel) {
      const delta = wrap(p.travel - 20 + 48, 96) - 48;
      const shift = Math.max(-.118, Math.min(.231, -course * delta));
      const y = center + shift * (1 - gate(Math.abs(delta), 36, 48));
      panel.eye = [-.117, y + .146, 4.698];
      panel.target = [0, y, 1.084];
    }
    boat.eye = [p.shuttle * .892, .434, p.shuttleZ + .506];
    boat.target = [p.shuttle, p.shuttleY, p.shuttleZ];
    boat.lens = 61;
    boat.aperture = .153;
    solo.target = boat.target;
    solo.eye = [p.shuttle - .248, p.shuttleY + .334, p.shuttleZ + .526];
    solo.lens = 57;
    solo.aperture = .132;
    solo.portrait = { eye: [p.shuttle - .353, .088, p.shuttleZ + .67], target: boat.target, lens: 42, roll: .942, aperture: .116 };
  }
  return { views: { shots, opening, parts }, track };
}

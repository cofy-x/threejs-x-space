import type { Part, Point, Shot, Study } from "../../contract";
import type { Object3D } from "three";

function camera(eye: Point, target: Point, lens: number, aperture = 0, portrait?: Shot): Shot {
  return { eye, target, lens, aperture, portrait };
}

export function photography() {
  const hero = camera([9.65, .61, 9.51], [0, -.215, .664], 54, .43,
    camera([5.7, 1.26, 10.65], [0, -.33, 1.15], 23, .58));
  const cover = camera([-1.62, .53, 5.39], [-.44, .045, 1.86], 63, .25,
    camera([-.37, .44, 5.86], [-.139, -.45, 1.91], 37, .22));
  const macro = camera([-.65, .57, 2.95], [-.29, .75, 1.725], 86, .26,
    camera([-.65, .57, 2.95], [-.298, .75, 1.74], 59, .21));
  const section = camera([12.36, 1.87, 1.75], [0, -.225, .105], 54, .06,
    camera([7.69, 2.61, 6.69], [0, -.327, .493], 16.4, .07));
  const explode = camera([16.25, 4.52, 4.36], [0, .692, .516], 49, .02,
    camera([7.57, 5.37, 11.9], [0, .487, 1.226], 14.42, .105));
  const intake = camera([0, .075, 11.421], [0, -.158, 1.79], 45, .25,
    camera([0, .09, 10], [0, -.32, 2], 21, .32));
  const exhaust = camera([8.4, 2.3, -8.2], [0, -.25, 0], 44, .4,
    camera([6.84, 2.78, -8.12], [0, -.282, -.16], 17.1, .32));
  const interior = camera([1.047, .32, 1.01], [.376, .14, .043], 29, .316);
  const service = camera([11.7, 1.31, 6.88], [0, .155, .652], 47, .271,
    camera([8.84, 2.97, 6.94], [0, .104, .352], 17.26, .29));
  const detail = camera([-.541, .726, 2.715], [-.239, .773, 1.788], 121, .32);
  const shots: Study["shots"] = { hero, macro, section, explode, cover, intake, exhaust, interior, service };
  const opening = [
    { ...detail, at: 0 },
    { ...macro, at: .23 },
    { ...cover, at: .53 },
    { ...camera([.545, .38, 8.44], [-.07, -.03, 1.689], 47, .36,
      camera([.343, .32, 8.86], [0, -.211, 1.72], 28, .45)), at: .77 },
    { ...hero, at: 1 },
  ];
  return { shots, opening, interior };
}

export function transmission(node: (id: string) => Object3D) {
  const blade = camera([-.424, 1.25, 3.896], [0, .952, 1.572], 38, .16);
  const parts: Part[] = [
    {
      id: "fan", name: "Fan wheel", drag: "crank",
      detail: "The inner shaft carries the spinner and eighteen swept blades. Turn the nose to move both spools.",
      nodes: [node("Fan")], shot: camera([-1.633, .25, 6.71], [-.1, 0, 1.826], 36, .26),
    },
    {
      id: "blade", name: "Single blade", drag: "crank", tracking: true,
      detail: "Follow a wide chord from its root platform to the hooked tip. A polished strip protects the leading edge.",
      nodes: [node("Blade")], shot: blade,
    },
    {
      id: "bypass", name: "Bypass duct",
      detail: "Fixed guide vanes turn the outer stream toward the rear. The inner stream enters the booster.",
      nodes: [node("Bypass")], shot: camera([3.24, .61, -.442], [.811, .302, .882], 41, .22),
    },
    {
      id: "booster", name: "Booster", drag: "crank",
      detail: "Three slow rotor rows deliver air to the fast compressor. Each blade row faces a stationary vane row.",
      nodes: [node("Booster")], shot: camera([2.034, .46, .42], [.384, .118, .843], 52, .21),
    },
    {
      id: "compressor", name: "Compressor", drag: "crank",
      detail: "Eight drums on the outer shaft compress the inner stream in a narrowing annulus.",
      nodes: [node("Compressor"), node("HighShaft")], shot: camera([2.09, .52, -.475], [.361, .204, .139], 48, .22),
    },
    {
      id: "burner", name: "Combustor",
      detail: "The outer jacket lifts away to reveal fourteen swirl cups feeding a single annular liner.",
      nodes: [node("Burner")], shot: camera([1.932, .523, -.096], [.459, .16, -.59], 51, .207),
    },
    {
      id: "high", name: "High turbine", drag: "crank",
      detail: "Two rows take energy from the hot stream and return it to the high-pressure compressor.",
      nodes: [node("HighTurbine")], shot: camera([1.565, .54, -.56], [.472, .22, -.993], 54, .29),
    },
    {
      id: "low", name: "Low turbine", drag: "crank",
      detail: "Five expanding rows drive the inner shaft, which turns the booster and fan together.",
      nodes: [node("LowTurbine"), node("LowShaft")], shot: camera([2.357, .571, -1.04], [.478, .18, -1.579], 43, .21),
    },
    {
      id: "nozzle", name: "Exhaust",
      detail: "A ring of segmented heat shields surrounds the stationary tail cone and the final support struts.",
      nodes: [node("Nozzle")], shot: camera([1.51, .45, -4.662], [.261, -.016, -2.285], 38, .247),
    },
    {
      id: "drive", name: "Accessory drive",
      detail: "A cast pump housing, service harness and lines sit outside the hot section.",
      nodes: [node("Accessories")], shot: camera([3.345, -.867, -2.072], [.826, -.328, -1.268], 52, .29),
    },
    {
      id: "case", name: "Nacelle",
      detail: "A rolled inlet and split fairings enclose the outer air passage. Open the cowl for service.",
      nodes: ["FanCase", "Inlet", "NearCowl", "FarCowl"].map(node),
      shot: camera([5.25, .521, 5.21], [.683, -.078, 1.352], 43, .212),
    },
  ];
  return { parts, blade };
}

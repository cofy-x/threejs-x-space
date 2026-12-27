import type { World } from "./world";
import { frontage, lettering } from "./street/frame";
import { building, fittings, type Section } from "./street/houses";
import { notices, paper, vine } from "./street/patina";
import { market } from "./street/market";
import { eave } from "./street/roofs";
import { services } from "./street/services";
import { stores } from "./street/stores";
import { trees } from "./street/trees";

type Lot = [end: number, height: number, style: Section, id: number, recess?: number];

// Lots share corners, but not the same width, setback or roof height.
// Main lane, cross lane, then a dogleg into the sheltered gate apron.
export function street(w: World) {
  const set = fittings();
  const west = Math.PI * 0.5;
  const east = -west;
  function row(axis: number, start: number, yaw: number, lots: Lot[]) {
    for (const [end, height, style, id, recess = 0] of lots) {
      const centre = 0.5 * (start + end);
      const front =
        Math.abs(yaw) === west
          ? frontage(w, axis - recess * Math.sin(yaw), centre, yaw)
          : frontage(w, centre, axis - recess * Math.cos(yaw), yaw);
      building(front, set, Math.abs(end - start), height, style, id);
      start = end;
    }
  }
  row(-2.32, 6.1, west, [
    [1.1, 2.75, "workshop", 1],
    [-3.03, 2.56, "gate", 3],
    [-8.88, 2.35, "wall", 5, 0.076],
    [-12.96, 2.92, "house", 9],
    [-17.17, 2.42, "gate", 7, 0.083],
    [-23.06, 2.62, "blank", 11],
    [-28.88, 2.34, "wall", 13],
    [-33.16, 2.62, "gate", 15],
    [-41.39, 3.16, "workshop", 17, 0.07],
    [-45.93, 2.59, "gate", 19],
    [-52.62, 2.39, "wall", 21, 0.119],
    [-57.38, 2.98, "house", 25],
    [-60.64, 2.39, "wall", 27],
  ]);
  row(2.32, 6.1, east, [
    [1.38, 2.43, "gate", 2],
    [-5.47, 2.6, "wall", 4],
    [-10.03, 2.52, "gate", 10, 0.085],
    [-15.66, 3.09, "workshop", 6],
    [-19.68, 2.42, "gate", 8],
    [-27.13, 2.31, "wall", 12, 0.074],
    [-32.64, 2.94, "house", 14],
    [-37.07, 2.56, "gate", 16, 0.12],
    [-43.33, 2.78, "blank", 18],
    [-49.86, 2.37, "wall", 20],
    [-54.22, 2.53, "gate", 22],
    [-60.71, 3.01, "house", 24],
  ]);
  row(6.12, -4, Math.PI, [[4, 2.67, "workshop", 34]]);
  row(-2.32, -65.78, west, [[-70.02, 2.38, "wall", 29]]);
  row(2.32, -63.31, east, [[-70.02, 3.16, "blank", 30]]);
  row(-60.7, 2.32, Math.PI, [
    [7.38, 2.75, "blank", 38],
    [11.82, 2.48, "gate", 36, 0.06],
    [18.74, 2.34, "wall", 34],
    [25.24, 3.08, "workshop", 32],
  ]);
  row(-63.31, 2.32, 0, [
    [8.02, 2.84, "house", 39],
    [13.01, 2.38, "wall", 37],
    [17.4, 2.46, "gate", 35],
    [22.8, 2.42, "wall", 33, 0.061],
  ]);
  row(22.8, -63.31, west, [
    [-68.61, 2.74, "blank", 27],
    [-72.77, 2.51, "gate", 25, 0.11],
    [-80, 2.46, "wall", 29],
  ]);
  row(25.22, -60.7, east, [
    [-67.22, 2.31, "wall", 30],
    [-71.82, 2.51, "gate", 28],
    [-76.67, 2.94, "house", 25, 0.075],
    [-80, 2.46, "wall", 24],
  ]);
  for (const s of [-1, 1]) {
    const f = frontage(w, 24 + s * 2.59, -82, -west * s);
    f.box(0, 1.36, -0.168, 4.38, 2.72, 0.336, w.mat("brick", 0x756f68));
    f.box(0, 0.22, 0.028, 4.32, 0.44, 0.121, w.mat("stone", 0x56504a));
    f.box(0, 2.662, 0.015, 4.31, 0.092, 0.177, w.mat("brick", 0x726f6a));
    eave(f, 4.16, 2.74, 0.362, 0.192, 0.327);
    const end = frontage(w, 24 + s * 1.95, -80, Math.PI);
    end.box(0, 1.235, 0.118, 1.5, 2.47, 0.25, w.mat("brick", 0x7c7b75));
    eave(end, 1.57, 2.49, 0.329, 0.265, 0.353);
  }
  const sign = lettering("东四四条", "#214152", "#e0dfce");
  w.box([2.25, 2.189, -59.79], [0.76, 0.218, 0.058], sign, east);
  w.box([4.48, 2.276, -63.22], [0.76, 0.218, 0.058], sign);

  stores(frontage(w, -2.32, -3.69, west), "pots");
  stores(frontage(w, 2.32, -1.86, east), "wood");
  stores(frontage(w, -2.32, -6.37, west), "cabbage");
  stores(frontage(w, 2.32, -11.43, east), "coal");
  stores(frontage(w, -2.32, -12.03, west), "laundry");
  stores(frontage(w, -2.32, -18.94, west), "basket");
  stores(frontage(w, 2.32, -21.46, east), "cabbage");
  stores(frontage(w, -2.32, -28.09, west), "wood");
  stores(frontage(w, 2.32, -31.69, east), "pots");
  stores(frontage(w, -2.32, -36.13, west), "coal");
  stores(frontage(w, 2.32, -39.46, east), "basket");
  stores(frontage(w, 2.32, -46.51, east), "wood");
  stores(frontage(w, -2.32, -51.46, west), "pots");
  stores(frontage(w, 2.32, -56.51, east), "laundry");
  stores(frontage(w, -2.32, -66.75, west), "cabbage");
  stores(frontage(w, 6.09, -63.31, 0), "pots");
  stores(frontage(w, 12.91, -60.7, Math.PI), "coal");
  stores(frontage(w, 20.61, -63.31, 0), "basket");
  stores(frontage(w, 22.8, -66.68, west), "wood");
  stores(frontage(w, 25.22, -72.35, east), "pots");
  stores(frontage(w, 22.8, -76.18, west), "pots");
  stores(frontage(w, 26.59, -81.17, east), "wood");
  const circular = paper(true);
  notices(frontage(w, 2.32, -4.06, east), circular);
  notices(frontage(w, -2.32, -48.92, west), circular);
  notices(frontage(w, 12.64, -63.31, 0), circular);
  vine(frontage(w, 2.32, -3.61, east), 2.365, 913);
  vine(frontage(w, -2.32, -24.76, west), 2.162, 917);
  vine(frontage(w, 2.32, -46.93, east), 2.238, 919);
  vine(frontage(w, 18.71, -60.7, Math.PI), 2.067, 921);
  vine(frontage(w, 25.22, -65.68, east), 2.092, 923);
  vine(frontage(w, 22.8, -77.08, west), 2.296, 925);
  const stove = market(w);
  services(w);
  const sway = trees(w);
  return (time: number) => {
    sway(time);
    stove(time);
  };
}

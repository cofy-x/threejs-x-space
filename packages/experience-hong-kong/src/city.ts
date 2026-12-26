import type { Scene } from "three";
import { facade, level, type Source } from "./layout";
import { Face, Street, half, iron } from "./city/frame";
import { blade, shop, tower } from "./city/block";
import { alley } from "./city/alley";
import { roadside } from "./city/roadside";
import { cafe, residents } from "./city/life";

type Lot = [end: number, id: number, sign?: "tall" | "wide" | "shut", height?: number, span?: number];

const west: Lot[] = [
  [-19, 14, "shut"],
  [-11, 11, "wide"],
  [-4, 7, "shut"],
  [6, 0, "wide", 4.54, 5.61],
  [13.5, 3, "tall", 4.02, 5.28],
  [20.8, 9, "wide", 5.12, 5.43],
  [30, 6, "wide", 4.21, 4.12],
  [40.8, 5, "tall", 3.84, 6.58],
  [51, 11, "shut"],
  [59, 13, "tall", 5.11, 5.88],
  [66, 4, "wide", 4.69, 4.67],
  [76, 10, "wide", 5.4, 5.49],
  [84, 9, "shut"],
  [92, 14, "tall"],
  [100, 12, "shut"],
];
const east: Lot[] = [
  [-17, 6, "tall"],
  [-10, 5, "shut"],
  [-2, 12, "wide"],
  [4, 14, "shut"],
  [12.6, 1, "wide", 4.56, 4.86],
  [19.6, 2, "tall", 4.42, 6.45],
  [29, 8, "wide", 5.91, 6.21],
  [36, 4, "shut"],
  [44, 12, "wide", 4.42, 5.18],
  [51, 14, "tall", 4.61, 6.05],
  [60, 7, "shut"],
  [67, 15, "wide", 4.68, 6.24],
  [76, 3, "tall", 4.09, 5.55],
  [82, 11, "shut"],
  [90, 7, "wide"],
  [100, 1, "shut"],
];
const sideStreets = [
  [110, 204],
  [214, 290],
  [300, 358],
] as const;

function district(w: Street, side: number) {
  let start = -28;
  let districtIndex = side === 1 ? 1 : 11;
  function lot([end, id, kind, bottom = 4.12 + w.random() * 1.55, span = 4.45 + w.random() * 1.85]: Lot) {
    const center = (start + end) / 2;
    const width = end - start;
    const face = new Face(w, -side * facade, center, side * half);
    const narrow = side === 1 && center > 22 && center < 42;
    tower(face, width, narrow ? 5.8 : 8.9, districtIndex++);
    if (center === 1 && side === 1) cafe(face);
    else shop(face, width, id, kind === "shut");
    if (kind === "tall" || kind === "wide") {
      const u = center === 1 ? 3.72 : side * (w.random() - 0.53) * width * 0.46;
      blade(face, u, id, kind === "tall", bottom, span);
      if (id === 8 || id === 1 || id === 15) blade(face, -side * 0.365 * width, id, true, 6.78, 5.51);
    }
    if (kind !== "shut" && id % 5 === 1) {
      face.label(-width * 0.5 + 0.49, 1.54, 0.235, 0.423, 0.62, 38, 0.99);
      face.box(-width * 0.5 + 0.49, 1.54, 0.164, 0.481, 0.66, 0.126, iron);
    }
    start = end;
    if (side === 1 && (end === 20.8 || end === 40.8)) start = end + 2.4;
  }
  for (const parcel of side === 1 ? west : east) lot(parcel);
  for (const [a, b] of sideStreets) {
    start = a;
    while (start < b) {
      const end = b - start < 15 ? b : start + 7.55 + w.random() * 3.77;
      const status = w.random();
      lot([end, Math.floor(w.random() * 16), status < 0.37 ? "shut" : status < 0.68 ? "wide" : "tall"]);
    }
  }
}

export function createCity(scene: Scene, source: Source) {
  const w = new Street(scene, source);
  district(w, 1);
  district(w, -1);
  alley(w);
  roadside(w);
  residents(w);
  // A narrow service crossing closes the street uphill.
  const end = new Face(w, 0, -28, Math.PI, level(-28));
  tower(end, 20, 8, 4);
  shop(end, 20, 6, false);
  return w.finish();
}

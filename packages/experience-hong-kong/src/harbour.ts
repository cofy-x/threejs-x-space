import * as T from "three";
import { createBay } from "./harbour/bay";
import { surfaces } from "./harbour/geometry";
import { labelMaker } from "./harbour/labels";
import { createQuay } from "./harbour/quay";
import { createTraffic } from "./harbour/traffic";
import { createCrossing } from "./harbour/tram";
import type { Source } from "./layout";

interface State {
  time: number;
  s: number;
  x: number;
  cabS: number;
  cabX: number;
  signal: number;
}

export function createHarbour(scene: T.Scene, source: Source) {
  const mat = surfaces(),
    label = labelMaker();
  const bay = createBay(scene, mat);
  const crossing = new T.Group();
  scene.add(crossing);
  const quay = createQuay(scene, mat, label, source);
  const tram = createCrossing(crossing, mat, label);
  const traffic = createTraffic(scene, mat, label);
  return ({ time, s, x, cabS, signal }: State) => {
    bay(time, s, cabS, signal);
    crossing.visible = s > 205;
    quay.visible = s > 196;
    tram(signal, time);
    return traffic(time, s, x, cabS, signal);
  };
}

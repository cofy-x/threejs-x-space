import { floorAt } from "./route";
import type { Face } from "./world";

export function frontages() {
  const faces: Face[] = [];
  // Local +Z always points from the building into the lane.
  function facade(
    id: string,
    kind: Face["kind"],
    yaw: number,
    line: number,
    start: number,
    end: number,
    height: number,
  ) {
    const mid = (start + end) / 2;
    const x = Math.abs(yaw) === 1 ? line : mid;
    const z = Math.abs(yaw) === 1 ? mid : line;
    const y = floorAt(x, z);
    faces.push({ id, kind, yaw: (yaw * Math.PI) / 2, x, z, y, width: end - start, height });
  }
  facade("uphill", "house", 2, 52, -5.23, -2.77, 14);
  facade("entry", "house", 1, -5.23, 47, 52, 16);
  facade("roots", "stone", 1, -5.23, 39, 47, 4.5);
  facade("post", "house", 1, -5.23, 31.5, 39, 15);
  facade("east", "house", -1, -2.77, 43.5, 52, 13.4);
  facade("noodles", "shop", -1, -1.55, 38.5, 43.5, 11.6);
  facade("shutters", "house", -1, -2.77, 34.5, 38.5, 15);
  facade("cross", "house", 0, 31.5, -5.23, 1.62, 12);
  facade("opposite", "house", 2, 34.5, -2.77, 4.38, 13);
  facade("long", "stone", 1, 1.62, 20, 31.5, 6.4);
  facade("gallery", "house", -1, 4.38, 26.5, 34.5, 16);
  facade("blue", "house", -1, 4.38, 20, 26.5, 10.5);
  facade("court", "house", -1, 5, 16, 20, 12);
  facade("garden", "stone", 2, 20, -3.8, 1.62, 4.7);
  facade("kiosk", "house", 2, 20, -8, -3.8, 10);
  facade("west", "stone", 1, -8, 16, 20, 5.4);
  facade("brick", "house", 0, 16, -4.94, 0.4, 14);
  facade("arcade", "house", 0, 16, 0.4, 5, 11);
  facade("fern", "stone", 1, -7.06, 7.8, 16, 5.9);
  facade("passage", "house", 1, -7.06, 1.55, 7.8, 12);
  facade("iron", "house", -1, -4.94, 9.5, 16, 11);
  facade("stairs", "house", -1, -4.94, 3.45, 9.5, 13);
  facade("tunnel", "house", 2, 3.45, -4.94, 1, 12.5);
  facade("turn", "stone", 0, 1.55, -7.06, -1, 4.7);
  facade("end", "stone", -1, 1, 0, 3.45, 6.1);
  facade("terrace", "house", 2, 0, 1, 8, 10.9);
  facade("parapet", "stone", 2, 0, -8, -1, 5.32);
  return faces;
}

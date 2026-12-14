import { facade, lots, slope } from "../architecture/lots";
import type { Parts } from "./parts";

function condenser(parts: Parts, raised: boolean, shell: number) {
  const rust = 0x826c53;
  const duct = 0xbdb5a5;
  const foot = raised ? 0.034 : 0.1;
  for (const x of [-0.268, 0.268]) {
    if (raised) {
      parts.box(0x615950, [x, 0.017, 0.222], [0.05, 0.034, 0.491], "steel");
      parts.box(0x787166, [x, 0.184, 0.02], [0.05, 0.869, 0.079], "steel");
      parts.rod(0x8e8471, [x, -0.205, 0.031], [x, 0, 0.334], 0.021, "steel", 4);
    } else {
      parts.box(0xa19988, [x, 0.049, 0.251], [0.108, 0.1, 0.405], "matte");
    }
    parts.box(0x594d3d, [x, foot + 0.01, 0.247], [0.094, 0.03, 0.325], "matte");
  }
  const y = foot + 0.295;
  parts.box(shell, [0, y, 0.247], [0.803, 0.54, 0.306]);
  parts.box(0xc9c5b8, [0, y + 0.266, 0.247], [0.816, 0.024, 0.318]);
  parts.box(0x8d8b7a, [0, y - 0.26, 0.247], [0.815, 0.031, 0.319]);
  parts.box(0x887f75, [0.168, y, 0.4], [0.008, 0.512, 0.004]);
  parts.decal("fan", [-0.116, y + 0.001, 0.404], 0.499, 0.499);
  parts.ring(0xcac8bc, [-0.116, y + 0.001, 0.41], 0.239, 0.009, "paint");
  parts.rod(0xc7c1b2, [-0.116, y, 0.396], [-0.116, y, 0.422], 0.041, "paint", 12);
  parts.decal("panel", [0.285, y + 0.155, 0.402], 0.149, 0.075);
  parts.decal("vents", [-0.404, y, 0.245], 0.213, 0.419, [0, -Math.PI / 2, 0]);
  parts.decal("vents", [0.404, y, 0.246], 0.192, 0.357, [0, Math.PI / 2, 0]);
  for (const dy of [-0.225, 0.228]) {
    for (const x of [-0.365, 0.193, 0.369]) {
      parts.rod(rust, [x, y + dy, 0.398], [x, y + dy, 0.406], 0.008, "steel");
    }
  }
  parts.box(0x918678, [0.42, y - 0.052, 0.171], [0.05, 0.222, 0.106]);
  parts.tube(
    duct,
    [
      [0.424, y - 0.063, 0.163],
      [0.467, y - 0.082, 0.143],
      [0.498, y - 0.025, 0.082],
      [0.499, y + 0.383, 0.051],
      [0.498, y + 0.55, 0.04],
      [0.498, y + 0.583, -0.04],
    ],
    0.033,
    "matte",
    15,
    7
  );
  parts.box(0x927761, [0.499, y + 0.275, 0.046], [0.082, 0.021, 0.097], "steel");
  parts.tube(
    0x948974,
    [
      [0.313, foot + 0.092, 0.143],
      [0.365, foot + 0.085, 0.049],
      [0.372, foot - 0.016, 0.04],
      [0.366, foot - 0.027, -0.045],
    ],
    0.014
  );
}

export function condensers(parts: Parts) {
  for (const [i, lot] of lots.entries()) {
    const z = lot.service;
    if (z < -39 || z > 20 || i % 5 === 3) continue;
    const raised = lot.fence !== "low" && lot.fence !== "bars";
    const y = !raised ? 0.08 : i % 3 === 0 ? 3.5 : 2.34;
    parts.at(facade(lot, z), y, z, Math.atan(slope(lot)) - (lot.side * Math.PI) / 2);
    condenser(parts, raised, i % 2 ? 0xe1dccb : 0xc5c3b8);
  }
}

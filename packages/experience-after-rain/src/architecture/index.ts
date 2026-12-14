import { lane, type World } from "../world";
import { finishes } from "./finishes";
import { buildFrontage, drains } from "./frontages";
import { Frame } from "./geometry";
import { behindHouses, buildHouse, crossStreet } from "./houses";
import { lots } from "./lots";

export function buildArchitecture(world: World) {
  const materials = finishes(world);
  const street = new Frame(world);
  for (const [from, to] of [
    [-66, -39],
    [-39, -15],
    [-15, 6],
    [6, 34],
  ] as const) {
    if (from === -66) crossStreet(street.at(lane(from), 0, from));
    if (to === 34) crossStreet(street.at(lane(to), 0, to, Math.PI));
    drains(street, from, to);
    street.quad("concrete", 0x48443c, [
      [-27, -0.15, to],
      [27, -0.15, to],
      [27, -0.15, from],
      [-27, -0.15, from],
    ]);
    lots.forEach((lot, id) => {
      const z = (lot.from + lot.to) * 0.5;
      if (z < from || z >= to) return;
      const detail = z >= -38 && z <= 21;
      buildFrontage(street, lot, id, detail);
      buildHouse(street, lot, id, detail);
      const back = street.at(lane(z) + lot.side * 13.57, 0, z, (-lot.side * Math.PI) / 2);
      behindHouses(back, lot.to - lot.from, id);
    });
    street.finish(materials);
  }
}

import type { World } from "./world";
import { bicycle } from "./props/bicycle";
import { car } from "./props/car";
import { condensers } from "./props/condensers";
import { overhead } from "./props/lines";
import { Parts } from "./props/parts";
import { planting } from "./props/planting";

export function buildProps(world: World) {
  const parts = new Parts();
  overhead(parts, world);
  condensers(parts);
  car(parts, world);
  bicycle(parts);
  planting(parts);
  parts.mount(world);
}

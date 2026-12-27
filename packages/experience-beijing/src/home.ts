import type { World } from "./world";
import { courtyard } from "./home/court";
import { doors } from "./home/doors";
import { room } from "./home/room";

export function home(w: World) {
  courtyard(w);
  const leaves = doors(w);
  const household = room(w);
  return {
    update(dt: number, gate: number, door: number, curtain: number, time: number) {
      leaves(dt, gate, door, curtain);
      household(time);
    },
  };
}

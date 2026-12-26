import type { World } from "./world";
import { gust, surface } from "./wind/material";
import { cotton as weave } from "./wind/atlas";
import { laundry } from "./wind/lines";
import { sheets } from "./wind/sheets";
import { planting } from "./wind/trees";

export { gust };

export function buildWind(w: World) {
  const air = { value: [0, 0] };
  const cotton = surface(air, "cotton", weave());
  const step = sheets(w, cotton);
  laundry(w, cotton);
  planting(w, air);
  return (time: number, dt: number, event: number, x: number, z: number) => {
    air.value[0] = time;
    air.value[1] = gust(time, event);
    if (Math.abs(z + 54) < 22 && Math.abs(x) < 10) step(time, dt, event);
  };
}

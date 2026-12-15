import type { Quality } from "../contract";
import { clamp } from "../motion";

export interface Budget {
  scale: number;
  economy: boolean;
  interval: number;
}

// A long frame during compilation or a tab change is not a sustained load.
// React quickly to a series of misses. Demand a longer run of inexpensive
// frames before reallocating larger color, depth and multisample targets.
export function adaptiveBudget(quality: Quality) {
  const high = quality === "high", fast = quality === "performance";
  let scale = 1, count = 0, total = 0, interval = 1/60;
  return (dt: number, width: number, height: number, density: number, moving: boolean, automatic: boolean): Budget => {
    const limit = high ? 4_500_000 : fast ? 1_140_000 : 2_650_000;
    const best = Math.min(high ? 2 : fast ? 1.1 : 1.6, density, Math.sqrt(limit/(width*height)));
    if (moving && dt>0 && dt<.5) {
      interval += (clamp(dt,1/144,.18)-interval)*.115;
      total += Math.min(.18,dt);
      count++;
      if (count>=48 || (count>=7 && total>.74)) {
        const average = total / count;
        const floor = high && !automatic ? .86 : fast ? .57 : .67;
        if (average>.041) scale = Math.max(floor,scale-(average>.074 ? .19 : .105));
        else if (average<.019) scale = Math.min(1,scale+.065);
        count = total = 0;
      }
    }
    return {
      scale: best * (moving ? scale : 1),
      economy: moving && automatic && scale < .85,
      interval: moving ? interval : 0,
    };
  };
}

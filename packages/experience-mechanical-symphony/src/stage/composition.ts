import { clamp } from "../motion";

// Move the optical axis toward the free space beside the controls. A full
// photograph always uses the original, centered 24 mm gate.
export interface Composition {
  x: number;
  y: number;
  scale: number;
}

export const centered: Composition = { x: 0, y: 0, scale: 1 };

interface Space {
  width: number;
  height: number;
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export function compose(rect: Space, photo: boolean): Composition {
  const { width, height, top, left, right, bottom } = rect;
  const portrait = width < height;
  const x = (left+right)/width-1;
  const y = 1-(top+bottom)/height;
  const ratio = portrait ? 9/16 : 16/9;
  const w = Math.max(1,right-left), h = Math.max(1,bottom-top);
  const gate = Math.min(h,w/ratio);
  const scale = photo ? gate/height : portrait
    ? Math.min(.9,h/height*2.04) : clamp(w/width*1.17,.51,.94);
  return { x, y, scale };
}

export function easeComposition(position: Composition, target: Composition, dt: number, instant: boolean) {
  const fraction = instant ? 1 : 1-Math.exp(-Math.min(dt,.15)*11);
  const delta = Math.abs(target.scale-position.scale) + Math.abs(target.x-position.x) + Math.abs(target.y-position.y);
  if (delta < .00025) Object.assign(position,target);
  else {
    position.scale += (target.scale-position.scale)*fraction;
    position.x += (target.x-position.x)*fraction;
    position.y += (target.y-position.y)*fraction;
  }
  return delta>0;
}

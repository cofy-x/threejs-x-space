import d from "./dimensions.json" with { type: "json" };
import type { Frame } from "../../contract";
import type { Path } from "./transport";

const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));
function smooth(value: number, lo: number, hi: number) {
  const k = clamp((value-lo)/(hi-lo),0,1);
  return k*k*(3-2*k);
}

/** Thin-lens approximation, all distances in millimetres. The aperture stop
 * and focus helicoid have their own controls and don't change the film rate. */
export function optics(options: Frame["options"]) {
  const focal = clamp(options.focal ?? 50,38,70);
  const focus = clamp(options.focus ?? 3.62,1.4,7.2)*1000;
  const stop = clamp(options.iris ?? 2.8,2,8);
  const aperture = focal / stop;
  const blade = Math.acos(aperture/56);
  const barrel = .4*(focal-50);
  const start = d.lens + barrel;
  const distance = d.screen-start;
  const helicoid = focal*focal*(1/(focus-focal)-1/(distance-focal));
  const width = d.gateWidth*(distance/focal-1);
  const circle = aperture*Math.abs(distance/focus-1);
  return { blade, stop, barrel, width, helicoid, start, blur: circle/width, height: width*9/16 };
}

export type Lens = ReturnType<typeof optics>;

/** The two blade interruptions are both visible in slow motion. At cinema
 * speed expose the registered image over the viewing interval, avoiding a
 * 48 Hz strobe on displays that refresh independently of the film clock. */
export function exposure(frame: Frame, path: Path, lens: Lens) {
  const { options, intro, speed, playing } = frame;
  const { drive } = path;
  const switchThrow = smooth(intro,.045,.088);
  const pilot = smooth(intro,.081,.117);
  const arc = (options.lamp ?? 1) * smooth(intro,.24,.32);
  const still = !playing && Math.abs(drive.slot - Math.round(drive.slot)) < 1e-6;
  const persistence = still || frame.reduced ? 1 : smooth(Math.abs(speed),.025,.21);
  const transmission = 1-(1-drive.transmission)*(1-persistence)*.96;
  const luminance = arc*transmission*(2.8/lens.stop)**1.53;
  const index = drive.whole + (drive.progress > .5 ? 1 : 0);
  return { switchThrow, pilot, arc, luminance, index, still };
}

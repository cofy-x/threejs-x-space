import type { Frame, Shot, Point, Piece } from "./contract";
import { clamp, smooth, type Cue } from "./motion";

// Move the entire strip light in sympathy with the shot. A travelling
// highlight crosses the physical bevels on both sides of a cut.
export function concertLight(cue: Cue, time: number) {
  const t = clamp((time-cue.start)/(cue.end-cue.start));
  const travel = (smooth(t) - .5) * Math.sign(cue.sweep) * .34;
  return travel + .035 * Math.sin(Math.PI*time/2);
}

export function concert(cue: Cue, frame: Frame, hold?: Piece) {
  const piece = hold ?? cue.piece;
  // Start the watch wound and rewind the music box between its appearances.
  // The cylinder and the comb never leave the continuous music clock.
  if (piece === "tourbillon") frame.reserve = .88 - frame.time / (48*3600);
  if (piece === "hummingbird") {
    const lastWind = frame.time >= 98 ? 98 : frame.time >= 80 ? 80 : 48;
    frame.reserve = clamp(1 - (frame.time - lastWind) / 48);
  }
  if (piece === "turbofan") frame.options = { ...frame.options, casing: 0, flow: 0 };
  // Keep the screen lit and in focus even after a visitor turned off the
  // lamp in the separate projector study. Its chosen settings are preserved.
  if (piece === "projector") frame.options = { film: 3 };
  if (piece === "tourbillon" && frame.options.clock !== undefined) {
    frame.options = { ...frame.options, clock: Math.floor(frame.options.clock) };
  }
  if (piece === "v12") frame.options = { ...frame.options, body: 0, cylinder: 0 };
  if (hold) {
    if (frame.shot === "section") frame.mode = "section";
    return;
  }
  const { start, end, sweep, push } = cue;
  const fraction = clamp((frame.time-start)/(end-start));
  const t = smooth(fraction)*.57 + fraction*.43;
  frame.shot = cue.shot;
  frame.mode = cue.shot === "section" ? "section" : "run";
  if (frame.reduced) return;
  function move(s: Shot): Shot {
    const [x,y,z] = s.eye;
    const [u,v,w] = s.target;
    const a = sweep*(t-.5);
    const sin = Math.sin(a), cos = Math.cos(a);
    const radius = 1 - push*(t-.5);
    const eye: Point = [
      u+radius*((x-u)*cos+(z-w)*sin),
      v+(y-v)*radius + (.5-t)*.025*(z-w),
      w+radius*((z-w)*cos-(x-u)*sin),
    ];
    return {
      ...s, eye, focus: s.focus ? radius*s.focus : undefined,
      portrait: s.portrait ? move(s.portrait) : undefined,
    };
  }
  // Internal lenses follow moving shafts. Read the preset after study.update.
  return move;
}

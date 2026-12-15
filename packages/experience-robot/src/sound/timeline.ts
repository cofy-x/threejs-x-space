import type { Sequence } from "../state/sequence";

type Span = [from: number, to: number];

// A seek establishes a baseline. A live tick can cross the end of a ping-pong
// loop in either direction. Each half uses the same open start as crossed().
export function motion(previous: Sequence | null, next: Sequence, continuous: boolean): Span[] | null {
  if (
    !continuous ||
    !previous?.playing ||
    previous.machine !== next.machine ||
    previous.speed !== next.speed
  )
    return null;

  const { direction, t } = previous;
  if (next.direction !== direction) {
    if (!next.loop) return null;
    const end = direction === 1 ? 1 : 0;
    return [
      [t, end],
      [end, next.t],
    ];
  }
  if ((next.t - t) * direction < 0) return null;
  return t === next.t ? [] : [[t, next.t]];
}

function ramp(a: number, b: number, t: number) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

// Derivative of the integrated rotation curve on SERAPH's two Blender hubs.
export function rotorSpeed(t: number) {
  return ramp(0.002, 0.117, t) - ramp(0.749, 0.987, t);
}

export function driveLoad({ machine, t }: Pick<Sequence, "machine" | "t">) {
  const travel = ramp(0.008, 0.088, t) * (1 - ramp(0.934, 0.999, t));
  const lift = ramp(0.176, 0.407, t) * (1 - ramp(0.566, 0.728, t));
  switch (machine) {
    case "vortex":
      return travel * (0.62 + 0.27 * lift + 0.11 * Math.cos(51 * t));
    case "titan":
      return travel * (0.46 + 0.48 * lift + 0.06 * Math.cos(30 * t));
    case "seraph":
      return rotorSpeed(t);
    case "onyx": {
      // Briefly unload on each planted pad during the four-beat walk.
      const reach = 0.57 + 0.26 * lift + 0.13 * Math.sin(58 * t);
      const step = 0.49 - 0.29 * Math.cos(((t - 0.747) * 2 * Math.PI) / 0.0765);
      return travel * (reach + (step - reach) * ramp(0.615, 0.698, t));
    }
  }
}

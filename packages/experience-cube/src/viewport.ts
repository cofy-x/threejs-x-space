export const CAPTURE_EDGE = 3840;

/** Map the current CSS aspect ratio to a PNG, independently of preview quality. */
export function captureSize(width: number, height: number): [number, number] {
  const ratio = CAPTURE_EDGE / Math.max(width, height);
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))];
}

/** Keep the motion budget across pauses, but restore full detail for stills. */
export function createRenderScale(mobile: boolean) {
  const pixels = mobile ? 1_100_000 : 3_200_000;
  const maxDpr = mobile ? 1.8 : 2;
  let motionScale = 1;
  let slowFrames = 0;
  let fastFrames = 0;

  return (width: number, height: number, dpr: number, moving: boolean, delta = 0) => {
    if (moving && delta > 0) {
      const cost = delta > 0.1 ? 6 : delta > 0.035 ? 1 : -1;
      slowFrames = Math.max(0, slowFrames + cost);
      fastFrames = delta < 0.02 ? fastFrames + 1 : 0;
      if (slowFrames >= 24) {
        motionScale = Math.max(mobile ? 0.62 : 0.66, motionScale - 0.14);
        slowFrames = 0;
      } else if (fastFrames >= 100) {
        motionScale = Math.min(1, motionScale + 0.14);
        fastFrames = 0;
      }
    }
    const full = Math.min(maxDpr, dpr, Math.sqrt(pixels / (width * height)));
    return moving ? full * motionScale : full;
  };
}

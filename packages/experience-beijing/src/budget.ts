/** Keep the measured scale equal to the scale submitted to WebGL.
 * Require sustained headroom before increasing resolution. */
export class RenderBudget {
  scale = 1;
  private expensive = 0;
  private spare = 0;
  compact = false;
  private slow = 0;
  private fast = 0;

  reset() {
    this.expensive = this.spare = 0;
    this.slow = this.fast = 0;
    this.compact = false;
    this.scale = 1;
  }

  measure(ms: number, pixels: number, scale: number) {
    // A large map can saturate the GPU even with few screen pixels.
    // Avoid reallocating on a single compile or a brief pause.
    this.expensive = scale <= 0.75 && ms > 54 ? this.expensive + 1 : 0;
    this.spare = scale === 1 && ms <= 21 ? this.spare + 1 : 0;
    if (this.expensive >= 6) this.compact = true;
    if (this.spare >= 180) this.compact = false;
    if (scale !== this.scale) return;
    if (ms > 40) {
      this.fast = 0;
      if (++this.slow < 3 && ms < 96) return;
      const floor = Math.min(1, Math.max(0.5, Math.sqrt(152_000 / pixels)));
      const target = scale * Math.sqrt(32 / ms);
      this.scale = Math.min(this.scale, Math.max(floor, Math.round(target * 8) / 8));
      this.slow = 0;
    } else {
      this.slow = 0;
      if (ms > 21 || scale === 1) this.fast = 0;
      else if (++this.fast >= 90) {
        this.scale = Math.min(1, (Math.floor(this.scale * 8) + 1) / 8);
        this.fast = 0;
      }
    }
  }
}

export function viewport(width: number, height: number, dpr: number, touch: boolean) {
  const budget = touch ? 920_000 : 2_073_600;
  const ratio = Math.min(dpr, touch ? 1.65 : 1.45, Math.sqrt(budget / (width * height)));
  const aspect = width / height;
  return {
    aspect,
    fov: Math.min(91, Math.max(60, 70 + (1.45 - aspect) * 18)),
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

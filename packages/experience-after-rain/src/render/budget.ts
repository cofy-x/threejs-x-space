/** Preserve detail while standing. During a walk, favour stable frame times
 * over exact pixel density. Quantization and hysteresis limit reallocations. */
export class RenderBudget {
  scale = 1;
  private slow = 0;
  private fast = 0;

  reset() {
    this.slow = this.fast = 0;
    this.scale = 1;
  }

  measure(ms: number, pixels: number, scale: number) {
    // A single late refresh can just be the browser scheduling another tab.
    if (ms > 40) {
      this.fast = 0;
      if (++this.slow < 2 && ms < 96) return;
      const floor = Math.min(0.84, Math.max(0.34, Math.sqrt(162_000 / pixels)));
      const target = scale * Math.sqrt(31 / ms);
      this.scale = Math.min(this.scale, Math.max(floor, Math.round(target * 8) / 8));
      this.slow = 0;
    } else {
      this.slow = 0;
      if (ms > 20 || this.scale === 1 || scale !== this.scale) {
        this.fast = 0;
      } else if (++this.fast >= 120) {
        // Try the next level only after a sustained period of headroom.
        this.scale = Math.min(1, Math.floor(this.scale * 8 + 1.001) / 8);
        this.fast = 0;
      }
    }
  }
}

export function viewport(width: number, height: number, dpr: number, touch: boolean) {
  const budget = touch ? 920_000 : 2_200_000;
  const ratio = Math.min(dpr, touch ? 1.65 : 1.45, Math.sqrt(budget / (width * height)));
  const aspect = width / height;
  return {
    aspect,
    fov: Math.min(91, Math.max(60, 76 + (1.45 - aspect) * 18)),
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

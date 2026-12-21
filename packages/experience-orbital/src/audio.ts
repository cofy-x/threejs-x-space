// Original, opt-in instrument sonification and slow harmonic score.
export class Radio {
  context?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  enabled = false;
  toggle() {
    if (!this.context) {
      const ctx = (this.context = new AudioContext());
      const main = (this.master = ctx.createGain());
      main.gain.value = 0;
      main.connect(ctx.destination);
      const music = (this.music = ctx.createGain());
      music.gain.value = 0.018;
      music.connect(main);
      for (const hz of [55, 82.41, 110, 164.81, 220.4, 329.63]) {
        const voice = ctx.createOscillator();
        voice.frequency.value = hz;
        const level = ctx.createGain();
        level.gain.value = 0.13;
        const modulator = ctx.createOscillator();
        modulator.frequency.value = 0.04 + hz / 8200;
        const depth = ctx.createGain();
        depth.gain.value = 0.1;
        modulator.connect(depth).connect(level.gain);
        voice.connect(level).connect(music);
        modulator.start();
        voice.start();
      }
    }
    this.enabled = !this.enabled;
    void this.context.resume();
    this.master?.gain.setTargetAtTime(this.enabled ? 0.47 : 0, this.context.currentTime, 0.03);
    this.cue("link");
  }
  approach(amount: number) {
    if (this.music && this.context)
      this.music.gain.setTargetAtTime(0.028 + 0.17 * amount, this.context.currentTime, 1.8);
  }
  cue(name: string) {
    const ctx = this.context;
    const master = this.master;
    if (!this.enabled || !ctx || !master) return;
    const notes =
      name === "complete"
        ? [330, 493.88, 659.25, 740, 987.77, 659.25]
        : name === "launch"
          ? [73.42, 110, 146.83]
          : name === "flyby"
            ? [659, 988, 1318]
            : [880, 1320];
    notes.forEach((hz, i) => {
      const voice = ctx.createOscillator(),
        level = ctx.createGain();
      const start = ctx.currentTime + i * (name === "complete" ? 0.48 : 0.14);
      voice.frequency.value = hz;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(hz < 200 ? 0.18 : 0.063, start + 0.026);
      level.gain.exponentialRampToValueAtTime(0.00001, start + (name === "complete" ? 2.9 : 1.4));
      voice.connect(level).connect(master);
      voice.start(start);
      voice.stop(start + 3);
    });
  }
  dispose() {
    void this.context?.close();
  }
}

import { crossed } from "../state/cues";
import { clamp01, machines, type Sequence } from "../state/sequence";
import { drive } from "./drive";
import { strike } from "./events";
import { Mixer, Stage } from "./stage";
import { motion } from "./timeline";

export class HangarSound {
  private context: AudioContext | null = null;
  private mixer: Mixer | null = null;
  private stage: Stage | null = null;
  private steer: ReturnType<typeof drive> | null = null;
  private previous: Sequence | null = null;
  private volume = 0.65;
  private disposed = false;

  async setEnabled(enabled: boolean): Promise<void> {
    if (!enabled || this.disposed) {
      this.stop();
      const context = this.context;
      this.context = null;
      this.mixer = null;
      if (context && context.state !== "closed") await context.close();
      return;
    }

    const context = (this.context ??= new AudioContext({ latencyHint: "interactive" }));
    try {
      await context.resume();
      // The user may have muted or closed the page while permission was pending.
      if (context === this.context) this.mixer ??= new Mixer(context, this.volume);
    } catch (error) {
      if (context !== this.context) return;
      await this.setEnabled(false);
      throw error;
    }
  }

  setVolume(amount: number) {
    this.volume = clamp01(amount);
    if (this.mixer)
      this.mixer.volume.gain.setTargetAtTime(this.volume, this.mixer.context.currentTime, 0.008);
    if (!this.volume) this.stop();
  }

  private stop() {
    if (this.stage) this.stage.cut(this.stage.context.currentTime);
    this.stage = null;
    this.steer = null;
  }

  sample(sequence: Sequence, continuous: boolean) {
    const intervals = motion(this.previous, sequence, continuous);
    this.previous = sequence;
    if (!intervals || this.context?.state !== "running") {
      this.stop();
      return;
    }
    if (!this.mixer || !this.volume) return;

    const { machine, t, playing, speed } = sequence;
    const now = this.context.currentTime;
    if (!this.stage) {
      this.stage = new Stage(this.mixer, machine, now);
      this.steer = drive(this.stage, now);
    }
    this.steer?.(t, speed, now);
    let delay = 0;
    for (const [a, b] of intervals) {
      const events = crossed(machine, a, b);
      // Separate multiple hits within a slow frame, preserving their order.
      const seconds = Math.min(0.07, (Math.abs(b - a) * machines[machine].seconds) / speed);
      for (const cue of events) {
        const fraction = events.length > 1 ? (cue[0] - a) / (b - a) : 0;
        strike(this.stage, cue, b < a, speed, now + delay + fraction * seconds);
      }
      delay += seconds;
    }
    if (!playing) this.stage.finish(now);
  }

  dispose() {
    this.disposed = true;
    void this.setEnabled(false);
  }
}

import type { Piece } from "../contract";
import { duration, type Transport } from "../motion";
import { orchestra } from "./voices";

export class Sound {
  context?: AudioContext;
  instruments?: ReturnType<typeof orchestra>;
  levels = [1,1,1,1,1,1];
  muted = [false,false,false,false,false,false];
  solo = -1;
  volume = .68;
  bearing = 0;
  enabled = false;
  private end = -Infinity;
  private lastTick = -Infinity;
  private running = false;
  private origin = 0;

  get now() {
    return this.enabled && this.context ? this.context.currentTime+this.origin : performance.now()/1000;
  }

  get stamp() {
    return this.context?.currentTime ?? 0;
  }

  async toggle() {
    if (this.enabled) {
      this.stop();
      this.enabled = false;
      this.level();
      await this.context?.suspend();
    } else {
      const ctx = this.context ??= new AudioContext();
      // On a machine without an audio output, resume can remain pending
      // indefinitely. Keep the clock on performance.now and allow a retry.
      let alarm: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([ctx.resume(),new Promise<never>((_,reject)=>{
          alarm = setTimeout(()=>reject(new Error("No audio output")),4000);
        })]);
        if (ctx !== this.context) return;
        this.instruments ??= orchestra(ctx);
        this.origin = performance.now()/1000-ctx.currentTime;
        this.enabled = true;
        this.level();
      } catch (error) {
        if (ctx !== this.context) return;
        this.dispose();
        throw error;
      } finally {
        clearTimeout(alarm);
      }
    }
  }

  level() {
    const now = this.context?.currentTime ?? 0;
    const gain = this.instruments?.gain.gain;
    gain?.cancelScheduledValues(now);
    gain?.setTargetAtTime(this.enabled ? this.volume : 0,now,.024);
  }

  stop() {
    if (this.running || this.enabled) this.instruments?.stop();
    this.end = this.lastTick = -Infinity;
    this.running = false;
  }

  retime(current: number) {
    if (!this.enabled || !this.running) return;
    this.instruments?.cancelFuture();
    this.end = current;
    this.lastTick = -Infinity;
  }

  update(t: Transport, pattern: readonly number[], proximity: number, previous: number, offset: number) {
    const sound = this.instruments;
    if (!this.enabled || !sound) return;
    const now = this.stamp;
    if (now-this.lastTick < .018) return;
    this.lastTick = now;
    const mix = this.levels.map((level,i)=>this.muted[i]?0:level);
    sound.mix(t.chapter,now,mix,this.solo,proximity,this.bearing);
    if (!t.playing || t.speed<.0001) {
      if (this.running) this.stop();
      return;
    }
    const time = t.time + offset;
    const attack = !this.running;
    if (attack) this.end = previous + offset;
    this.running = true;
    // Pre-score the next passage on the audio thread. A first draw of a new
    // instrument can stall the UI for longer than a beat. Forecast the motor
    // in short intervals to preserve the phase through a change of tempo.
    const concert = t.chapter === "finale";
    const steady = Math.abs(t.speed-t.rate)<.001;
    const horizon = concert ? 3.5 : steady ? .32 : .107;
    const limit = t.barrel ? time + t.reserve*t.barrel.capacity : concert ? duration : Infinity;
    const earliest = time-(attack ? .15 : .018)*t.speed;
    const slice = .05;
    for (let i=0, left=time; i*slice<horizon && left<limit; i++) {
      const from = i*slice, to = Math.min((i+1)*slice,horizon);
      const right = time+t.predict(to);
      const start = Math.max(this.end,i ? left : earliest);
      const end = Math.min(right,limit);
      if (end>start && right>left) {
        const speed = (right-left)/(to-from);
        const clock = now+.008+from+(start-left)/speed;
        sound.schedule(t.chapter,start,end,Math.max(0,clock),speed,pattern);
        this.end = end;
      }
      left = right;
    }
  }

  turn(piece: Piece, start: number, end: number, pattern: readonly number[], winding: boolean) {
    if (!this.enabled || !this.instruments) return;
    if (winding) {
      const clicks = Math.min(7, Math.floor(end*12)-Math.floor(start*12));
      for (let i=0; i<clicks; i++) {
        this.instruments.burst(piece,"winding",this.stamp+i*.033,.54,i%2 ? .95 : 1);
      }
    } else if (end>start) {
      // Crossing a detent emits one new contact. Starting on it is silent.
      const from = Math.max(start,end-.25);
      this.instruments.schedule(piece,from+1e-6,end+1e-6,this.stamp,Math.max(.2,(end-from)*14),pattern,true);
    }
  }

  dispose() {
    this.stop();
    void this.context?.close();
    this.context = undefined;
    this.instruments = undefined;
    this.enabled = false;
  }
}

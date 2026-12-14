import type { Cue, Journey } from "./journey";
import { DRAW_X, TURN_X, SPAN, LIFT_X, LIFT_Z, TOWER, type XYZ } from "./art/layout";

type Position = XYZ | undefined;
const water: XYZ = [11.33, .76, 4.22];
const mill: XYZ = [15.29, 3.7, -.4];
const engine: XYZ = [11, 1, -4.5];
const frequencies = [523.25, 659.25, 783.99, 987.77, 1174.66];

// Everything here is synthesized after an explicit gesture. Distance and
// pan follow the courier rather than the camera's changes of focal length.
export class Soundscape {
  private ctx: AudioContext;
  private master: GainNode;
  private effects: GainNode;
  private air: AudioBuffer;
  private interval: ReturnType<typeof setInterval>;
  private disposed = false;
  private pulse = 0;
  private boot = 0;

  constructor(private j: Journey) {
    const ctx = this.ctx = new AudioContext();
    this.master = ctx.createGain();
    this.master.gain.value = .66;
    this.effects = ctx.createGain();
    this.effects.connect(this.master);
    const limiter = ctx.createDynamicsCompressor();
    this.master.connect(limiter).connect(ctx.destination);
    this.air = ctx.createBuffer(1,ctx.sampleRate * 4,ctx.sampleRate);
    const pcm = this.air.getChannelData(0);
    for (let i=0;i<pcm.length;i++) pcm[i] = Math.random() * 2 - 1;

    const wind = this.bed(389, .11, "lowpass");
    const waterfall = this.bed(1650, 0, "bandpass");
    const hum = this.bed(98, .047, "lowpass");
    this.interval = setInterval(() => {
      if (ctx.state !== "running") return;
      const t = ctx.currentTime, k = ++this.pulse;
      wind.gain.setTargetAtTime(.085 + .022 * Math.sin(t*.41) + .019 * Math.sin(t*1.2), t, .55);
      waterfall.gain.setTargetAtTime(.15 * this.level(water), t, .37);
      hum.gain.setTargetAtTime(.05 * this.level(mill), t, .43);
      if (k % 6 === 0) {
        this.tone(152,92,.64,.037,.032,"sine",0,mill);
        this.noise(722,.67,.043,0,mill);
      }
      if (k % 37 === 4) {
        const p: XYZ = [7+Math.sin(t)*10, 3, Math.cos(t)*7];
        this.tone(1872,2882,.15,.03,.027,"sine",0,p);
        this.tone(2153,1644,.16,.019,.022,"sine",.148,p);
        this.tone(2083,2390,.113,.017,.017,"sine",.314,p);
      }
      if (k % 29 === 13) {
        const note = frequencies[Math.floor(Math.random()*5)] ?? 988;
        this.bell(note,.028,0,[-2.4,3,-4.5]);
        this.bell(note * 1.498,.02,.25,[-2.4,3,-4.5]);
      }
    },375);
  }
  async start() {
    await this.ctx.resume();
    if (this.disposed) return;
    this.j.cue = this.play;
    this.bell(659,.071);
    this.bell(988,.048,.16);
  }
  freeze(paused: boolean) {
    if (this.ctx.state === "closed") return;
    void (paused ? this.ctx.suspend() : this.ctx.resume()).catch(() => undefined);
  }
  // Leave the wind and water running, but fade any queued machine or
  // ship sounds when the player skips, replays or restores a checkpoint.
  clearCues() {
    if (this.disposed) return;
    const bus = this.effects;
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, .009);
    this.effects = this.ctx.createGain();
    this.effects.connect(this.master);
    setTimeout(() => bus.disconnect(), 75);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    clearInterval(this.interval);
    if (this.j.cue === this.play) this.j.cue = () => undefined;
    this.master.disconnect();
    void this.ctx.close().catch(() => undefined);
  }

  private bed(hz: number, volume: number, type: BiquadFilterType) {
    const ctx = this.ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this.air;
    noise.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = .7;
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start(0,Math.random()*3);
    return gain;
  }
  private level(p: Position) {
    if (!p) return 1;
    const [x,y,z] = this.j.position;
    const d = Math.hypot(p[0]-x,p[1]-y,p[2]-z);
    return 1 / (1 + .04 * d * d);
  }
  private shape(volume: number, at: number, attack: number, length: number, p: Position) {
    const g = this.ctx.createGain();
    const peak = Math.max(.0002,volume * this.level(p));
    g.gain.setValueAtTime(.00001,at);
    g.gain.linearRampToValueAtTime(peak,at + attack);
    g.gain.exponentialRampToValueAtTime(.00001,at + length);
    if (p) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = Math.tanh(((p[0]-this.j.position[0])*.8+(p[2]-this.j.position[2])*.52) / 6);
      g.connect(pan).connect(this.effects);
    } else g.connect(this.effects);
    return g;
  }
  private tone(hz: number, end: number, length: number, volume: number, attack = .005,
               type: OscillatorType = "sine", delay = 0, p?: XYZ) {
    const ctx = this.ctx, at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz,at);
    osc.frequency.exponentialRampToValueAtTime(end,at + length);
    const gain = this.shape(volume,at,attack,length,p);
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + length + .035);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }
  private noise(hz: number, length: number, volume: number, delay = 0, p?: XYZ) {
    const ctx = this.ctx, at = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.air;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = hz;
    filter.type = "bandpass";
    filter.Q.value = .83;
    const gain = this.shape(volume,at,.004,length,p);
    src.connect(filter).connect(gain);
    src.start(at,Math.random() * 2,length);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  private bell(hz: number, level: number, delay = 0, p?: XYZ) {
    for (const k of [1, 2.003, 2.72, 4.03]) {
      this.tone(hz*k,hz*k*.997,2.21/k,level/(k*k),.009,"sine",delay,p);
    }
  }
  private tick(delay: number, pitch: number, level = .1, p?: XYZ) {
    this.noise(3600,.077,level*.61,delay,p);
    this.tone(pitch,pitch*.65,.101,level,.002,"triangle",delay,p);
    this.tone(pitch*2.18,pitch*2.14,.13,level*.23,.006,"sine",delay+.025,p);
  }
  private play = (sound: Cue) => {
    if (this.ctx.state !== "running") return;
    const [x,,z] = this.j.position;
    switch (sound) {
      case "step": {
        const deck = x > DRAW_X && x < DRAW_X + SPAN;
        const steel = (x > TURN_X && x < TURN_X + SPAN) || Math.hypot(x-LIFT_X,z-LIFT_Z) < 1.24;
        const pitch = (1 + (this.boot++ % 2) * .15) * (deck ? 181 : steel ? 499 : 264);
        this.noise(deck ? 497 : steel ? 2610 : 1310, .106, .052);
        this.tone(pitch,pitch*.46,deck ? .17 : .093,.051,.004,"sine");
        if (steel) this.bell(pitch,.012);
        this.tick(.035,1138,.013);
        return;
      }
      case "stamp":
        [659,830,988].forEach((n,i) => this.bell(n,.059,i*.107));
        return;
      case "pick": case "take-lift": case "take-turn": case "take-bridge":
        this.tick(.12,529,.089);
        this.tone(139,516,.9,.056,.12,"sine",.22);
        for (let i=0;i<8;i++) this.tick(.41 + i*.072,911+i*36,.024);
        this.tick(.98,304,.07);
        if (sound !== "take-bridge" || this.j.game.bridgeLocked) return;
        break;
      case "ride":
        this.tone(69,128,2.34,.133,.345,"triangle",0,engine);
        this.noise(340,1.87,.145,.22,engine);
        for (let i=0;i<29;i++) this.tick(.17+i*.069,297+(i%3)*89,.039,engine);
        return;
      case "rotate":
        this.tick(.145,514);
        this.tone(117,74,1.41,.12,.28,"triangle",.31);
        for (let i=0;i<19;i++) this.tick(.37 + i**1.34 * .021,746 - i*14,.048);
        return;
      case "lock-turn": case "lock-bridge":
        this.tick(.28,756);
        this.noise(775,.62,.155,.31);
        this.tick(.86,220,.19);
        return;
      case "insert-bridge": break;
      case "latch":
        this.tick(0,126,.16);
        this.bell(784,.054,.18);
        return;
      case "seat":
        this.tick(0,303,.185);
        this.tone(113,55,1.34,.205,.051,"sine");
        this.bell(392,.09,.122);
        return;
      case "arrive":
        for(let i=0;i<8;i++) this.bell(293.67*2**(i/7),.04,.38+i*.55,TOWER);
        return;
      case "beacon":
        [196,293.66,392,493.88,659.25].forEach((note,i) => this.bell(note,.113,i*.135,TOWER));
        return;
      case "answer":
        for (const note of [98,146.83,196,246.94,294]) {
          this.tone(note*.96,note,4.61,9/note,.55,"triangle",0);
          this.tone(note,note*.974,2.97,5/note,.29,"sine",.86);
        }
        return;
      default: this.tick(.24,471,.07); return;
    }
    const delay = sound === "take-bridge" ? .66 : 1.79;
    this.noise(294,1.52,.17,delay);
    for (let i=0;i<19;i++) this.tick(delay + i*.075,203 + (i%4)*67,.052,[3.27,.53,-.64]);
    this.tone(86,42,1.75,.142,.124,"triangle",delay);
  };
}

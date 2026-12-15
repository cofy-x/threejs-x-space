import { MathUtils, Vector3, Vector4, type Object3D } from "three";
import { cues, type Vent } from "../state/cues.ts";
import { leadIn, machines, type Machine, type Sequence } from "../state/sequence.ts";
import type { Rig } from "./rig";

export interface EventSource {
  at: number;
  centre: Vector3;
  type: Vent;
  power: number;
}

export class Events {
  readonly sources: EventSource[] = [];
  readonly jets = [new Vector3(), new Vector3()];
  private readonly rotors: Object3D[] = [];
  readonly rings = Array.from({ length: 4 }, () => new Vector4());
  readonly duration: number;
  readonly id: Machine;
  shake = 0;
  wash = 0;
  swing = 0;
  seconds = 0;

  constructor(rig: Rig, id: Machine) {
    this.id = id;
    this.duration = machines[id].seconds;
    // A splash remains at the actual contact, even after that foot lifts.
    for (const [t, , power, type, ...names] of cues[id]) {
      if (!type) continue;
      if (type === "wash") {
        this.rotors.push(...names.map((name) => rig.node(name)));
        continue;
      }
      rig.pose(t, 0);
      for (const name of names) {
        const centre = rig.node(name).getWorldPosition(new Vector3());
        if (type !== "steam") centre.y = 0.012;
        this.sources.push({ at: t * this.duration, type, centre, power });
      }
    }
    rig.pose(0, 0);
  }

  update({ t, reel }: Pick<Sequence, "t" | "reel">, enabled: boolean) {
    // The showreel camera rolls before the first key and after the last.
    // Let drips, vapour, contact waves and the hoist finish their motion.
    // Outside the reel an inspection frame is always a pure function of t.
    const s = (this.seconds = reel === null ? t * this.duration : reel - leadIn);
    let shake = 0;
    let sway = 0;
    for (const [at, sound, power] of cues[this.id]) {
      if (sound !== "impact" && sound !== "contact") continue;
      const age = s - at * this.duration;
      // The 4.3 m sling has a much longer natural period than the dolly.
      if (age >= 0) sway += Math.exp(-0.66 * age) * power * Math.sin(1.51 * age);
      if (age >= 0 && age < 0.41) shake += Math.exp(-11 * age) * power * Math.sin(61 * age);
    }
    this.shake = enabled ? shake : 0;
    this.swing = enabled ? 0.021 * sway : 0;
    this.wash =
      enabled && this.rotors.length
        ? MathUtils.smoothstep(t, 0.004, 0.13) * (1 - MathUtils.smoothstep(t, 0.24, 0.82))
        : 0;
    if (this.wash) {
      for (const [i, jet] of this.jets.entries()) this.rotors[i]?.getWorldPosition(jet);
    }
    let index = 0;
    for (const ring of this.rings) ring.set(0, 0, 0, 0);
    if (!enabled) return;
    for (const { at, type, centre, power } of this.sources) {
      const age = s - at;
      if (type === "spray" && age >= 0 && age < 1.31) {
        this.rings[index++ % this.rings.length]?.set(centre.x, centre.z, age, power);
      }
    }
  }
}

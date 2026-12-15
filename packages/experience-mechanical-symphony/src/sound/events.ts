import type { Chapter, Piece } from "../contract";
import { notesAt, wrap } from "../motion";

// A D major ground bass colors the resonant stroke. Retune its body tone,
// preserving the six actual journal releases per second.
const ground = [0,0,-3,4,-5,-5,0,7,0,-3,-5,0,5,-5,-3,-5];

export interface Contact {
  at: number;
  piece: Piece;
  sample: string;
  level: number;
  pitch: number;
  pan?: number;
}

// Half-open event windows avoid a double strike at the shared edge of two scheduler ticks.
export function contacts(chapter: Chapter, from: number, to: number, pattern: readonly number[], emit: (note: Contact) => void) {
  const active = (id: Piece) => chapter === id || chapter === "finale";
  function train(piece: Piece, hz: number, delay: number, play: (tick: number, at: number) => void) {
    if (!active(piece)) return;
    const begin = Math.ceil((from-delay)*hz - 1.e-8);
    const end = Math.ceil((to-delay)*hz - 1.e-8);
    for (let tick=begin; tick<end; tick++) play(tick, tick/hz+delay);
  }
  train("v12",6,0,(tick,at) => {
    const beat = wrap(tick,12);
    const level = beat === 0 ? .98 : beat % 3 === 0 ? .76 : beat%2 ? .36 : .53;
    const bar = wrap(Math.floor(at/2),ground.length);
    const tone = chapter === "finale" ? 2**((ground[bar] ?? 0)/12) : 1;
    const accent = chapter === "finale" && beat === 9 && bar%4 === 3;
    emit({ at, piece: "v12", sample: "stroke", pan: beat%2 ? -.108 : .108, level: accent ? .94 : level, pitch: tone*(1+.012*Math.sin(tick*1.0472)) });
  });
  train("tourbillon",8,0,(tick,at) => {
    emit({ at, piece: "tourbillon", sample: "pallet", level: tick%4 ? .36 : .72, pitch: tick%2 ? .89 : 1.06 });
  });
  train("projector",24,0,(tick,at) => {
    emit({ at, piece: "projector", sample: "gate", level: tick%6 ? .19 : .51, pitch: tick%2 ? .96 : 1.04 });
  });
  train("loom",2,.375,(tick,at) => {
    emit({ at, piece: "loom", sample: "batten", level: tick%2 ? .67 : .86, pitch: tick%2 ? 1.05 : .94 });
  });
  train("loom",2,.14,(tick,at) => {
    emit({ at, piece: "loom", sample: "shuttle", pan: tick%2 ? .48 : -.48, level: tick%2 ? .66 : .53, pitch: tick%2 ? .94 : 1.03 });
  });
  train("hummingbird",4,0,(tick,at) => {
    const mask = notesAt(pattern,tick);
    for (let i=0; i<8; i++) if (mask & (1<<i)) {
      emit({ at, piece: "hummingbird", sample: `tongue-${i}`, pan: (i-3.5)*.056, level: tick%4 ? .76 : 1, pitch: 1 });
    }
  });
}

// Cues use wall seconds within each opening. Retain the original pauses
// and changes in tempo, including the slow stroke through the cylinder bank.
const lines = {
  turbofan: [
    [0, "Quiet air over a titanium blade."],
    [3.4, "The blades form a ring around a spiral."],
    [6.38, "The fan turns. A low rush of air swells."],
  ],
  v12: [
    [0, "A low pulse alternates between two banks."],
    [3.5, "A red cover lifts above the camshaft."],
    [7.7, "The pulses slow as a piston turns back."],
    [11.1, "The crank gathers speed again."],
  ],
  tourbillon: [
    [0, "A quick tick over a ruby bearing."],
    [3.85, "Blue steel and gold slide into focus."],
    [7.1, "The hairspring opens and closes."],
    [10.3, "Eight ticks a second as the dial appears."],
  ],
  projector: [
    [0, "A brass switch clicks into place."],
    [1.7, "The motor spins up. The gate chatters."],
    [5.35, "The film runs from reel to reel."],
    [8.8, "Light passes through the shutter."],
    [11.55, "The fan flickers on the cinema screen."],
  ],
  loom: [
    [0, "Wood strikes twice a second under the cards."],
    [3.3, "The shuttle hisses from side to side."],
    [7.45, "Gold thread draws a bird beside a flower."],
    [10.35, "The batten keeps time across the loom."],
  ],
  hummingbird: [
    [0, "A bright tune rises from the gear train."],
    [2.6, "Pins on the drum pluck a metal comb."],
    [5.6, "Above the tune, a blue wing unfolds."],
    [8.45, "The bird rises. The flower opens."],
    [10.95, "Its bill touches the flower."],
    [13.2, "A wing sweeps past as the notes fade."],
  ],
};

function timecode(t) {
  return new Date(Math.round(t*1000)).toISOString().slice(11,23);
}

export function openingCaptions(order, selected) {
  const text = ["WEBVTT\n"];
  for (const { piece,start,end } of order.cues) {
    if (selected && piece!==selected) continue;
    const origin = selected ? 0 : start;
    const marks = lines[piece];
    for (const [i,[at,line]] of marks.entries()) {
      const until = marks[i+1]?.[0] ?? end-start;
      text.push(timecode(origin+at)+" --> "+timecode(origin+until)+"\n"+line+"\n");
    }
  }
  return text.join("\n");
}

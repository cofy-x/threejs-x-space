import "./register.mjs";

const { pieces } = await import("../src/contract.ts");
const { catalog } = await import("../src/catalog.ts");
const { cues: concert, duration: length } = await import("../src/motion.ts");

// The concert and overture. The latter keeps each entrance intact,
// with the exact hold and speed curve of Replay opening in the gallery.
export function printOrder(openings) {
  let span = 0;
  const cues = openings ? pieces.map(piece=>{
    const start = span;
    span += catalog[piece].opening;
    return { piece, shot:"hero", start, end:span };
  }) : concert;
  const chapters = [];
  for (const cue of cues) {
    if ((!openings && cue.start>=76) || chapters.at(-1)?.id===cue.piece) continue;
    const { numeral,title } = catalog[cue.piece];
    chapters.push({ id:cue.piece, time:cue.start, title:numeral+" · "+title });
  }
  if (!openings) chapters.push({ time:76,title:"Return" },{ time:98,title:"Tutti" },{ time:108,title:"Coda" });
  return {
    cues, chapters, duration: openings ? span : length,
    title: openings ? "OPUS — Six openings" : "OPUS — Mechanical Symphony",
    name: openings ? "OPUS-Overture" : "OPUS",
  };
}

export async function selectedPrint() {
  const openings = process.env.OPUS_OPENINGS==="1";
  const fixed = process.env.OPUS_LOCKED==="1";
  if (openings && fixed) throw Error("Select one print at a time.");
  const order = fixed ? (await import("./fixed-camera.mjs")).fixedOrder() : printOrder(openings);
  return { openings, fixed, order };
}

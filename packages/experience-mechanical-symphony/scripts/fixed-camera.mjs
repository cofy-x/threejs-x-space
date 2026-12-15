import "./register.mjs";
const { catalog } = await import("../src/catalog.ts");
const { pieces } = await import("../src/contract.ts");
const { smooth, spring } = await import("../src/motion.ts");

// Three locked views per study. Seconds in the first column are mechanical
// seconds per screen second. Give the intermittent drive eight times as long
// and let the bird complete a second 16-second turn of the music drum.
const views = {
  turbofan:    [.5,   "intake",     "macro"],
  v12:         [.5,   "pistons",    "macro"],
  tourbillon:  [.5,   "train",      "escapement"],
  projector:   [.125, "macro",      "gate"],
  loom:        [.5,   "cards",      "shuttle"],
  hummingbird: [1,    "drum",       "hero"],
};

// Trim exposure once per setup. The still meter stays off while parts enter
// or leave the picture. Leave headroom for the raised wing and the cowl.
const exposure = {
  v12: { explode:.22 },
  tourbillon: { escapement:.18 },
  projector: { macro:.2, explode:.45, gate:.42 },
  loom: { cards:-.18 },
};
const lenses = {
  turbofan: { explode:47 },
  hummingbird: { explode:50, hero:61 },
};

export function fixedOrder() {
  const cues = [], chapters = [];
  let span = 0;
  for (const piece of pieces) {
    const origin = span;
    const { numeral,title } = catalog[piece];
    chapters.push({ id:piece,time:span,title:numeral+" · "+title });
    const [speed, first, last] = views[piece];
    const life = piece==="hummingbird";
    for (const [shot,seconds] of [[first,life?8:4],["explode",8],[last,life?16:4]]) {
      cues.push({ piece,shot,speed,origin,start:span,end:span+seconds });
      span+=seconds;
    }
  }
  return { title:"OPUS — The working parts",name:"OPUS-Mechanisms",duration:span,cues,chapters };
}

export function fixedPose(cue,frame,fps) {
  const {piece,shot,start,speed,origin} = cue;
  const time = (frame-origin*fps)*speed/fps;
  const end = (frame+1-origin*fps)*speed/fps;
  const at = (frame+.5)/fps-start;
  const opening = shot==="explode";
  const split = opening ? smooth(at/3)*smooth((8-at)/3) : 0;
  const reserve = spring[piece] ? 1-time/spring[piece].capacity : 1;
  return {
    shot, time, end, speed, reserve, playing:true, effects:false,
    mode:opening?"explode":"run", explode:split,
    view:{ auto:false, ev:exposure[piece]?.[shot] ?? 0, iris:0, lens:lenses[piece]?.[shot] ?? 0 },
  };
}

// Adjacent captions share their boundary. The assembly shot has a three
// second opening, a two second dwell and a three second return.
export function fixedCaptions({cues}) {
  const text = {
    turbofan: ["Low air hums behind the spinner.", "The engine opens along the shafts.",
      "The cowls swing shut.", "Light crosses the turning blades."],
    v12: ["Pistons take turns above the crank.", "The covers lift from both banks.",
      "The two banks close over the pistons.", "The lobes press the valve springs."],
    tourbillon: ["A quiet tick travels through the train.", "The case lifts clear of the movement.",
      "The bridges settle into place.", "The fork checks the escape wheel."],
    projector: ["The cross takes a quarter turn and stops.", "The lens comes apart along its axis.",
      "The rings slide home.", "The film stops at the gate for each frame."],
    loom: ["A row of holes selects the warp.", "The lifting gear rises above the frame.",
      "The wood closes around the warp.", "The shuttle crosses before the reed strikes."],
    hummingbird: ["Metal pins pluck the comb.", "The flower and bird lift away from the drum.",
      "The case closes around the train.", "A new turn of the drum begins."],
  };
  const marks = [];
  for (const {piece,start,shot,origin} of cues) {
    const lines = text[piece];
    if (start===origin) marks.push([start,lines[0]]);
    else if (shot==="explode") marks.push([start,lines[1]],[start+5,lines[2]]);
    else {
      marks.push([start,lines[3]]);
      if (piece==="hummingbird") marks.push([start+5,"The wings open and the body rises."],
        [start+10,"The bill touches the heart of the flower."],[start+12.5,"The bird returns to its perch."]);
    }
  }
  const stamp = t=>new Date(t*1000).toISOString().slice(11,23);
  return "WEBVTT\n\n"+marks.map(([t,line],i)=>
    stamp(t)+" --> "+stamp(marks[i+1]?.[0] ?? cues.at(-1).end)+"\n"+line+"\n"
  ).join("\n");
}

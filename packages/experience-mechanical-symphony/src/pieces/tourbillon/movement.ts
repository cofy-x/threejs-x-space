import calibre from "./train.json" with { type: "json" };

export const turn = Math.PI * 2;
export const initialClock = 10 * 3600 + 9 * 60 + 31;

const { pairs, bevel, escapement, reserveTurns } = calibre;

function ratio(pair: (string | number)[]) {
  return -Number(pair[2]) / Number(pair[3]);
}

const cageRatio = ratio(pairs.centre) * ratio(pairs.third);
const escapeRatio = -ratio(pairs.sun);
const beatsPerSecond = cageRatio * escapeRatio * escapement.toothCount * 2 / 3600;
const windRatio = Number(bevel[0]) / Number(bevel[1]);

export const reserveDuration = -3600 * ratio(pairs.barrel) * reserveTurns;
export const turnsToWind = reserveTurns / (windRatio * ratio(pairs.wind) * ratio(pairs.click));

/** A short lift followed by a long lock. Each beat passes half an escape tooth. */
export function movement(seconds: number, turns: number) {
  const phase = seconds * beatsPerSecond;
  const beat = Math.floor(phase);
  const swing = beat % 2 === 0 ? 1 : -1;
  const lift = Math.min(1, (phase - beat) / escapement.liftFraction);
  const released = lift * lift * (3 - 2 * lift);
  const centre = -turn * ((beat + released) / beatsPerSecond) / 3600;
  const carriage = centre * cageRatio;
  const motion = centre * ratio(pairs.cannon);
  const winding = turn * turns * windRatio;
  const idler = winding * ratio(pairs.wind);
  const ratchet = idler * ratio(pairs.click);
  // The pawl climbs the advancing flank and drops into the next valley.
  // Its slope follows the actual cycloidal profile and the offset pivot.
  const click = ratchet / turn * Number(pairs.click[3]) + calibre.ratchetPhase;
  const contact = click - Math.floor(click);
  const drop = Math.max(0, Math.min(1, (contact - .297) / .034));
  const pawl = Math.min(Math.max(.076 - .212 * contact, -.125),
    -.125 + .135 * drop * drop * (3 - 2 * drop));
  return {
    Drum: centre / ratio(pairs.barrel),
    Centre: centre,
    Third: centre * ratio(pairs.centre),
    Carriage: carriage,
    // In the cage's rotating coordinates the stationary sun recedes by one turn.
    Escape: carriage * escapeRatio,
    Fork: escapement.forkLimit * (2 * released - 1) * swing,
    Balance: -escapement.amplitude * Math.sin(Math.PI * ((phase % 2) - escapement.liftFraction / 2)),
    Cannon: centre,
    Motion: motion,
    Hour: motion * ratio(pairs.hour),
    Crown: -turn * turns,
    Winding: winding,
    Idler: idler,
    Ratchet: ratchet,
    Click: pawl,
    Leaf: pawl * .17,
  };
}

/**
 * A ribbon pinned to an inner collet and an outer stud. Changing the turn count
 * redistributes the pitch towards one end so the integral of r dθ stays fixed.
 */
export function springPoint(
  spring: typeof calibre.hairspring,
  turns: number,
  s: number,
) {
  const width = spring.outer - spring.inner;
  const shift = 6 * (spring.integral / turns - spring.inner - width / 2);
  const radius = spring.inner + s * (width + shift * (1 - s));
  const angle = spring.angle + turn * turns * (1 - s);
  return { radius, angle };
}

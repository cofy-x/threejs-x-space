import { invertMoves, makeScramble } from "./cube-state";
import { cueAt, duration, MOVE_SECONDS } from "./timeline";

function sequence(seed: number) {
  const scramble = makeScramble(seed, 18);
  return { scramble, solution: invertMoves(scramble) };
}

// The renderer owns the high-frequency clock. React reads a snapshot when a
// control changes or the progress indicator needs to advance.
export function createPlayback(reduced: boolean) {
  let seed = 14539;
  let moves = sequence(seed);
  let time = 0;
  let phase: "resting" | "playing" | "paused" = "resting";
  let idleTime = 0;
  const total = duration(moves.solution.length);

  function seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    time = Math.min(total, Math.max(0, seconds));
    idleTime = 0;
    phase = "paused";
  }
  function replay() {
    seek(0);
    phase = "playing";
  }
  function step(direction: 1 | -1) {
    const count = moves.solution.length;
    const { index } = cueAt(time, count);
    if (direction === 1) {
      if (index < count) seek((index + 1) * MOVE_SECONDS);
    } else if (time > 0) {
      const atStart = Math.abs(time - index * MOVE_SECONDS) < 1e-7;
      seek((index - Number(atStart)) * MOVE_SECONDS);
    }
  }

  const player = {
    reduced,
    speed: 1,
    get time() {
      return time;
    },
    get playing() {
      return phase === "playing";
    },
    get moving() {
      return player.playing || (phase === "resting" && !player.reduced);
    },
    get ambient() {
      return player.reduced ? 0 : time + idleTime;
    },
    get moves() {
      return moves;
    },
    snapshot() {
      return { ...moves, total, time, playing: player.playing, speed: player.speed };
    },
    seek,
    replay,
    step,
    toggle() {
      if (time >= total) return replay();
      phase = player.playing ? "paused" : "playing";
    },
    pause() {
      if (player.playing) phase = "paused";
    },
    shuffle() {
      moves = sequence(++seed);
      seek(0);
      phase = "resting";
    },
    advance(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      if (phase === "resting" && !player.reduced) idleTime += dt;
      if (!player.playing) return;
      time = Math.min(total, time + dt * player.speed);
      if (time === total) phase = "resting";
    },
  };
  return player;
}

export type Playback = ReturnType<typeof createPlayback>;
export type PlaybackSnapshot = ReturnType<Playback["snapshot"]>;

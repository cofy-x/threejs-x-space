import { Euler, Quaternion, Vector3 } from "three";
import type { Move } from "./cube-state";

export const MOVE_SECONDS = 2.8;
export const INSPECTION_SECONDS = 4.6;
export const AXES = {
  x: new Vector3(1, 0, 0),
  y: new Vector3(0, 1, 0),
  z: new Vector3(0, 0, 1),
};

export function ease(from: number, to: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export const duration = (moves: number) => moves * MOVE_SECONDS + INSPECTION_SECONDS;

// Treat the boundary as a single shared pose even after decimal timeline input.
export function cueAt(seconds: number, moves: number) {
  const progress = Math.max(0, seconds) / MOVE_SECONDS;
  const index = Math.min(moves, Math.floor(progress + 1e-8));
  const fraction = index < moves ? Math.max(0, progress - index) : 0;
  const turn = ease(0.33, 0.73, fraction);
  const effort = ease(0.16, 0.33, fraction) * (1 - ease(0.73, 0.9, fraction));
  const inspection = Math.min(
    1,
    Math.max(0, (seconds - moves * MOVE_SECONDS) / INSPECTION_SECONDS),
  );
  const completed = turn === 1 ? index + 1 : index;
  return { index, fraction, turn, effort, inspection, completed };
}

export function createPose() {
  const cubePosition = new Vector3();
  const cubeRotation = new Quaternion();
  const layerRotation = new Quaternion();
  const attitude = new Euler();
  const gaze = new Vector3();
  const focus = new Vector3();
  const pose = {
    ...cueAt(0, 0),
    move: undefined as Move | undefined,
    ambient: 0,
    cubePosition,
    cubeRotation,
    layerRotation,
    gaze,
  };

  function sample(solution: readonly Move[], seconds: number, ambient: number) {
    const cue = cueAt(seconds, solution.length);
    const { index, fraction, turn, effort, inspection } = cue;
    const move = solution[index];
    const look = ease(0.09, 0.5, inspection) * (1 - ease(0.66, 1, inspection));
    const torque = move ? Math.sign(move.turns) * effort * Math.sin(2 * Math.PI * turn) : 0;
    const pressure = effort * (index % 2 === 0 ? 1 : -1);
    cubePosition.set(
      0.34 - pressure * 0.012 + torque * 0.012,
      0.74 + 0.085 * effort + 0.06 * look,
      1.37 + 0.018 * effort - 0.032 * look,
    );
    cubeRotation.setFromEuler(
      attitude.set(
        0.2 + torque * 0.024 + look * 0.021,
        0.045 + pressure * 0.018 - torque * 0.017 + look * 0.5,
        -0.115 - torque * 0.022 + look * 0.1,
      ),
    );
    layerRotation.identity();
    if (move) layerRotation.setFromAxisAngle(AXES[move.axis], move.turns * Math.PI * 0.5 * turn);

    // A quick glance picks out an off-center tile before contact. Track
    // that tile as it rotates, then let the eyes return to the whole cube.
    const attention = ease(0.01, 0.11, fraction) * (1 - ease(0.79, 0.96, fraction));
    const glance = ease(0.86, 0.99, Math.sin(ambient * 1.1 - 1.6));
    gaze.set(0.12 - 0.34 * glance, 0.13 - 0.15 * glance, 0.04);
    if (move) {
      focus.copy(AXES[move.axis]).multiplyScalar(0.37 * move.layer);
      const across = move.axis === "x" ? "z" : "x";
      focus[across] = move.layer * 0.183;
      focus.applyQuaternion(layerRotation);
      gaze.lerp(focus, attention);
    }
    gaze.applyQuaternion(cubeRotation).add(cubePosition);
    Object.assign(pose, cue, { move, ambient });
    return pose;
  }
  return sample;
}

export type Pose = ReturnType<ReturnType<typeof createPose>>;

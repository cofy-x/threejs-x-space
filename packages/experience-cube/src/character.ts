import { type Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { ease, type Pose } from "./timeline";
import { createCornea, createSkin } from "./skin";

function part(root: Group, name: string) {
  const result = root.getObjectByName(name);
  if (!(result instanceof Mesh) || !(result.material instanceof MeshStandardMaterial)) {
    throw new Error(`Missing Octo mesh or material for ${name}`);
  }
  return result;
}

export function createCharacter(source: Group) {
  // The scene loader owns the geometry and baked maps. Each instance has
  // separate pose state, including shape weights and eye pivots.
  const root = source.clone(true);
  const mantle = root.getObjectByName("OctoMantle");
  if (!mantle) throw new Error("Missing Octo mantle");
  const incline = mantle.rotation;
  const body = part(root, "OctoSkin");
  const inhale = body.morphTargetDictionary?.Inhale;
  const focus = body.morphTargetDictionary?.Focus;
  const weights = body.morphTargetInfluences;
  if (!weights || inhale === undefined || focus === undefined) {
    throw new Error("Octo needs Inhale and Focus shape keys");
  }
  const skin = createSkin(body.material);
  body.material = skin.material;
  body.castShadow = body.receiveShadow = true;
  const cornea = createCornea(part(root, "EyeLeftCornea").material);
  const eyes = ["EyeLeft", "EyeRight"].map((name, index) => {
    const pivot = root.getObjectByName(name);
    if (!pivot) throw new Error(`Missing Octo eye pivot for ${name}`);
    const globe = part(root, name + "Cornea");
    globe.material = cornea.material;
    globe.receiveShadow = true;
    return {
      pivot,
      rest: pivot.quaternion.clone(),
      side: index ? 1 : -1,
    };
  });

  const eyeRotation = new Quaternion();
  const vertical = new Vector3(0, 1, 0);
  const horizontal = new Vector3(1, 0, 0);
  const sight = new Vector3();

  const update = ({ ambient, gaze, effort, fraction, inspection, move, turn }: Pose) => {
    const cycle = 1.37 * ambient + 0.25 * Math.sin(ambient * 0.61);
    const breath = 0.51 + 0.412 * Math.sin(cycle) - 0.078 * Math.sin(2 * cycle);
    // Octo studies the next face before the arm makes contact, then
    // follows the moving strip. A slower double take ends the solve.
    const study = ease(0.01, 0.17, fraction) * (1 - ease(0.23, 0.41, fraction));
    const check = ease(0, 0.3, inspection) * (1 - ease(0.37, 0.6, inspection));
    const nod = ease(0.57, 0.66, inspection) * (1 - ease(0.66, 0.81, inspection));
    const settle = ease(0.69, 0.94, inspection);
    const follow = move ? move.layer * (move.axis === "x" ? -1 : 1) * study : 0;
    // Lean into the turn, then ease back as the grip opens.
    const lean = move ? Math.sign(move.turns) * Math.sin(Math.PI * turn) : 0;
    const curiosity = ease(0.37, 0.97, Math.sin(ambient * 0.83 - 0.6)) * (1 - inspection);
    weights[inhale] = breath * (1 - 0.19 * effort);
    weights[focus] =
      0.065 + 0.045 * Math.sin(cycle * 0.57) + 0.27 * study + 0.108 * effort + 0.41 * nod;
    incline.set(
      0.013 * Math.sin(cycle - 0.7) + 0.051 * study + 0.021 * effort + 0.078 * nod - 0.046 * settle,
      0.019 * Math.sin(ambient * 0.74) + (gaze.x - 0.34) * 0.083 - 0.072 * check + 0.04 * lean,
      0.047 - 0.052 * curiosity + 0.064 * follow - 0.118 * check - 0.076 * settle,
    );
    skin.update(ambient, effort);
    cornea.update(ambient, effort);

    // The timeline supplies an anticipatory target. Bound rotation in the
    // orbital aperture and keep the pupil level while tracking each layer.
    for (const { pivot, side, rest } of eyes) {
      pivot.getWorldPosition(sight);
      sight.subVectors(gaze, sight);
      const yaw = Math.atan2(sight.x, sight.z);
      const pitch = Math.atan2(-sight.y, Math.hypot(sight.x, sight.z));
      const pan = 0.269 * yaw - 0.064 - 0.238 * side - 0.203 * settle;
      const tilt = 0.39 * pitch + 0.119 + 0.03 * side - 0.334 * settle;
      pivot.quaternion
        .copy(rest)
        .multiply(eyeRotation.setFromAxisAngle(vertical, pan))
        .multiply(eyeRotation.setFromAxisAngle(horizontal, tilt));
    }
  };

  return {
    root,
    armMaterial: skin.material,
    update,
    dispose() {
      skin.material.dispose();
      cornea.material.dispose();
    },
  };
}

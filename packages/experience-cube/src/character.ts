import { type Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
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

  const turn = new Quaternion();
  const vertical = new Vector3(0, 1, 0);
  const horizontal = new Vector3(1, 0, 0);
  const sight = new Vector3();

  const update = (seconds: number, gaze: Vector3, effort: number) => {
    const cycle = 1.37 * seconds + 0.25 * Math.sin(seconds * 0.61);
    const breath = 0.51 + 0.412 * Math.sin(cycle) - 0.078 * Math.sin(2 * cycle);
    weights[inhale] = breath * (1 - 0.19 * effort);
    weights[focus] = 0.14 + 0.11 * Math.sin(cycle * 0.57) + 0.62 * effort;
    // Keep the collar planted while the head inclines towards the puzzle.
    incline.set(
      0.009 * Math.sin(cycle - 0.7) + 0.034 * effort,
      0.014 * Math.sin(seconds * 0.74) + (gaze.x - 0.34) * 0.04,
      -0.012 * Math.sin(seconds * 0.52) + 0.009 * effort,
    );
    skin.update(seconds, effort);
    cornea.update(seconds, effort);

    // The timeline supplies an anticipatory target. Bound rotation in the
    // orbital aperture and keep the pupil level while tracking each layer.
    for (const { pivot, side, rest } of eyes) {
      pivot.getWorldPosition(sight);
      sight.subVectors(gaze, sight);
      const yaw = Math.atan2(sight.x, sight.z);
      const pitch = Math.atan2(-sight.y, Math.hypot(sight.x, sight.z));
      const pan = 0.225 * yaw - 0.043 * side;
      const tilt = 0.316 * pitch - 0.016;
      pivot.quaternion
        .copy(rest)
        .multiply(turn.setFromAxisAngle(vertical, pan))
        .multiply(turn.setFromAxisAngle(horizontal, tilt));
    }
  };

  return {
    root,
    armMaterial: skin.armMaterial,
    update,
    dispose() {
      skin.material.dispose();
      skin.armMaterial.dispose();
      cornea.material.dispose();
    },
  };
}

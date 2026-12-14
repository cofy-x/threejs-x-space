import assert from "node:assert/strict";
import { Group, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { INITIAL } from "../src/game.ts";
import { LEVEL, place } from "../src/art/layout.ts";
import { director, View } from "../src/render/camera.ts";

// Cast into the assembled scenery from both resting shots. The free orbit
// deliberately lets a photographer put objects between Pip and the lens.
export function checkSightlines({ root, update }, state, heights) {
  const game = { ...INITIAL, phase: "playing", bridgeLocked: true, core: "carried", ...state };
  const position = place(game.player, game.liftHigh);
  const actor = new Group();
  actor.position.fromArray(position);
  const subject = { game, position, heading: 0, speed: 0 };
  const liftY = game.liftHigh ? LEVEL[2] : LEVEL[1];
  for (const aspect of [16 / 9, 390 / 844]) {
    for (const photo of [false, true]) {
      const camera = new PerspectiveCamera(42, aspect, .08, 240);
      const view = new View();
      view.photo = photo;
      director()(camera, subject, view, 1 / 60);
      update({ game, actor, camera, liftY, time: 2, dt: 1 / 60, motion: null, finale: -1, dusk: .32, reduced: false });
      root.updateMatrixWorld(true);
      const meshes = [];
      root.traverseVisible((part) => {
        if (part.isMesh && !part.material.transparent) meshes.push(part);
      });
      assert.ok(meshes.length > 0);
      for (const height of heights) {
        const direction = new Vector3(...position);
        direction.y += height;
        direction.sub(camera.position);
        const far = direction.length() - .16;
        const ray = new Raycaster(camera.position, direction.normalize(), 0, far);
        const hit = ray.intersectObjects(meshes, false)[0];
        assert.ok(!hit, `${hit?.object.name} obscures Pip at ${game.player}, height ${height}, aspect ${aspect}, photo ${photo}`);
      }
    }
  }
}

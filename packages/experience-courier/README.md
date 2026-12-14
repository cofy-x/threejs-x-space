# Clockwork Courier

The storm has passed, the lighthouse is dark and a mailship is still out there. Guide Pip, the little clockwork post carrier, across four floating islands with the last piece of daylight.

**Experience 05** opens at `/experiences/courier` in the development portal. The production route is `/threejs-x-space/experiences/courier`. Run `pnpm --filter @threejs-x-space/portal dev` from the workspace root after installing the workspace dependencies. The checked-in models, weather volumes and light bakes are ready to use. Play requires WebGL 2.

## The delivery

Press **Begin Delivery** or Enter at any point during the opening camera move. A red marker points to the next stop. Tap it to walk there, or explore the stone paths and wooden decks yourself. There is no countdown, penalty for detours or cost for returning to a checkpoint.

| Control | Effect |
| --- | --- |
| WASD, arrows or the touch pad | Walk one step or hold to keep moving. The directions stay fixed relative to the islands. |
| Click or tap a path or stamp | Walk the shortest open route. A new destination replaces the rest of the route. |
| E or the highlighted action | Pick up the core, power a socket, pull a lever or use a machine. Tapping a nearby fitting also works. |
| Q or the second action | Take back the core or ride the lift down when that choice is available. |
| M or the map button | See the whole route. Drag to orbit, pinch or scroll to zoom, then use **Follow Pip** to return. |
| P or **Photo mode** in the pause menu | Hide the interface and stop the delivery clock. Drag and zoom to frame a photograph. Press 0 to reset the lens. Tap, press P or press Esc to leave. During a close-up or the ending, the action freezes at the current frame. The camera button is also available on the receipt. |
| Esc or the pause button | Close the map, pause or resume. The pause menu also offers graphics, motion, checkpoint and restart controls. |
| F or the full-screen button | Toggle full screen in browsers that support it. |
| Stamp counter | Open the souvenir album. Closing it resumes the journey. |

Sound starts only when you enable it. The wind, chimes, footfalls, winch, lift, gears and ship's horn are synthesized locally. Every step of the puzzle has visual feedback. The initial motion setting follows the operating system. **Reduce motion** still shows the essential moves and transfers, holds the weather still and goes straight to the receipt on delivery.

<details>
<summary>Route and mechanism spoilers</summary>

1. **Sky Post Office.** Take the core from under its glass bell. Power the drawbridge, cross to the Wind Garden, pull the far lever and walk back to collect the core. Removing it early winds the bridge up again.
2. **Wind Garden.** Power the lift. Stand on the round platform to ride it. Take the core at the top. The lift holds its height and can be powered again for a visit downstairs.
3. **Clockwork Observatory.** Power the turnbridge and move it two notches from its parked position. Cross the aligned deck, lock it on the far bank and go back for the core. Disconnecting an unlocked bridge parks the span. Reconnecting restores its selected notch.
4. **Lighthouse.** Carry the core back across the secured bridge and insert it at the tower door. Watch for the ship's signal and Pip's reply. Skip with the on-screen control, Space or Esc. The receipt offers a replay and a new delivery.

The three optional stamps are **First Dispatch**, **Windflower** and **North Star**. All three remain collectible until the last handoff. Returning to a checkpoint keeps the stamps and restores the route, courier and cargo together. A new delivery clears the current run.

</details>

The receipt shows playing time, steps and stamps. The best result ranks stamp count first, then time. Only that record persists in `clockwork-courier.best.v1`. Play also works with storage disabled.

## How it works

- [Rules](src/game.ts) own the two logical heights, legal moves, breadth-first search, single core location, locks and four recovery points. [Journey](src/journey.ts) stages a permitted action, holds off further input during the mechanism's travel and commits the result once. A pause freezes the pending action.
- [Layout](src/art/layout.ts) maps those cells to four different elevations. [Picking](src/render/picking.ts), the moving mechanisms and the courier use the same landing coordinates. The two long sloping spans preserve the original step count.
- [React Three Fiber](src/scene.tsx) owns the canvas and frame loop. [The world](src/world.ts) loads the three Blender exports, assembles the [yards](src/art/islands.ts) and [machines](src/art/machines.ts), and advances [Pip's joints](src/art/pip.ts) and the single moving cargo object.
- [Camera direction](src/render/camera.ts) covers the arrival, follow view, handoffs, map, photo mode and 18-second ending. The [lighting and film pipeline](src/render/film.ts) combines baked diffuse transport, dynamic lights, volumetric clouds, contact shading, exposure and lens effects.
- [Interface](src/index.tsx) handles keyboard and touch input, focus changes, retries, optional storage and [sound](src/sound.ts). A WebGL context loss pauses active play. **Try again** can rebuild the set and resume the delivery.

**Adaptive** adjusts internal resolution, shadow detail, distant activity, cloud sampling and post-processing. **High detail** favors close-ups and **Performance** reduces the work per frame. The courier and all interactive parts stay present at every setting. The [Portal cover](../../apps/portal/public/clockwork-courier.webp) is a single photograph taken in the running game.

## Rebuild and review

- [Art direction and scale](docs/art-direction.md)
- [Complete remaster request in English](docs/remaster-prompt.md)
- [Asset register, distribution and typeface licenses](ASSETS.md)
- [Blender sources, exports and texture bakes](docs/blender/README.md)
- [Original reconstruction guide](docs/recreating-the-game.md) and [original recreation prompt](docs/recreation-prompt.md) preserve the first version's workflow.

Run the checks from the workspace root.

```sh
pnpm --filter @threejs-x-space/experience-courier test
pnpm build
pnpm lint
pnpm typecheck
```

The tests cover reachable puzzle states, a complete delivery, interrupted actions, sloped foot contacts, gear and cable travel, the single cargo handoff and scenery clearance. For a visual review, also complete the route in a browser on desktop and at 390 × 844. Try both unlocked crossings, a return trip on the lift, the secondary action, every checkpoint, alternate camera modes, an interrupted load, reduced motion and a replay. Check the [production base path](../../README.md) and the Portal cover separately.

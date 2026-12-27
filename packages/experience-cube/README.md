# 06 · Octo's Cube

Octo has found a puzzle on the reef. Watch the eyes pick out a tile, then slow down the turn to see how one arm twists the layer while another cradles the cube.

[Original request in English](docs/original-prompt.md) · [Asset sources and licenses](ASSETS.md) · [Blender authoring](docs/blender/README.md) · [Building the reef](docs/reef.md)

[![An octopus turning the upper layer under shafts of sunlight](../../apps/portal/public/octos-cube.webp)](https://cofy-x.github.io/threejs-x-space/experiences/cube)

## Experience brief

This little underwater short is about curiosity. The [original brief](docs/original-prompt.md) inspired the reef and the grip mechanics. The character has since taken a more stylized direction. A round coral mantle, five pale freckles and wide amber eyes make Octo recognizable even in the Portal preview.

Habitat frames the eyes and the cube against open water. The four resting arms stay low, leaving a gap between the raised wrist and the face. On phones the camera moves toward the front to fit the gesture in the narrower frame. Macro brings the contact patches into view. Cinematic crosses the reef as the solve progresses.

Octo breathes and studies the scrambled cube until you press Play. The head tilts as the eyes follow a tile through the turn. At the end Octo lifts the puzzle for a last look, touches it, nods and looks up.

## Explore

Run `pnpm dev` at the repository root and open [the local experience](http://localhost:5173/experiences/cube). The production route is `/threejs-x-space/experiences/cube`. Blender and Python are only needed to rebuild the assets.

| Control | Action | Keyboard |
| --- | --- | --- |
| Play or pause | Start the current solve or hold the exact pose | Space |
| Previous and next | Return to the start of a turn or step to the next one | Left and right arrows |
| Timeline | Drag or tap to pause at any point, including mid-turn | Home and End jump to the ends |
| Playback speed | Choose 0.25×, 0.5×, 1×, 1.5× or 2× | Tab to the menu and activate a speed |
| Replay | Play the same scramble from the beginning | Home, then Space |
| Shuffle | Prepare a fresh, repeatable 18-move scramble | Activate New scramble |
| Moves | Inspect the net, read the notation or choose any move to jump to its start | Escape closes the panel |
| Habitat, Macro, Cinematic | Return to the den, inspect a grip or follow the camera through the solve | 1, 2, 3 |
| Free observation | Drag to orbit, then use the wheel or pinch to zoom | A, D, W, S and + or − |
| Reset camera | Return to the Habitat composition | R |
| Full screen | Use the browser's full-screen API where available | F |
| 4K | Download a clean PNG at the current aspect ratio with a 3840-pixel long edge | Activate Save 4K image |

Space activates a focused button or disclosure. On the timeline, arrow keys adjust the range directly and Space still toggles playback. Once the final inspection begins, Next stops advancing. Use End to jump to the resting pose.

Idle controls fade and return on movement, touch or keyboard input. A hidden tab pauses playback. Reduced motion suppresses idle animation and drift, cuts directly between lenses and holds a fixed Cinematic viewpoint while keeping the requested puzzle movements available.

## How a turn works

- [Cube state](src/cube-state.ts) applies legal moves to 27 cubies. The opening seed is `14539`. Shuffle advances the seed. The solution reverses the known scramble and inverts each move. An arbitrary cube supplied from outside would need a separate solver.
- [Playback](src/playback.ts) keeps the solve time, speed and scramble together for the controls, scene and image export. Idle motion has a separate clock. Pause freezes both clocks during a solve. Seeking and replaying reset the idle offset.
- [Timeline](src/timeline.ts) samples a 2.8-second stroke at any time. The first third establishes the grip. From 33% to 73% the layer and pads rotate together. The remaining time releases the grip. The final inspection takes 4.6 seconds, for a 55-second sequence at 1×.
- [Puzzle](src/puzzle.ts) caches exact snapshots. The selected nine blocks and their labels rotate from one snapshot to the next. The [net](src/cube-net.tsx) changes when the turn reaches its endpoint. The renderer can seek backwards without accumulating transforms.
- [Arm rig](src/arm-rig.ts) assigns four arms to the seabed and four to the cube. A rotating six-sucker patch and the braces use the cube's current frame. The shafts bend around the stationary block and the swept layer. The raised wrist moves outward during bottom turns and the final inspection to clear the eye. Arc-length redistribution, volume compensation and parallel transport keep bends and wrist rolls continuous.
- [Arm surfaces](src/tentacles.ts) join the web to the sculpt and place 330 instanced suckers along the ventral channels. The two rows flatten progressively during attachment. Contact comes from geometric constraints and authored paths. Soft tissue, collision response and the displaced sand are approximations.

## Image formation

[Scene setup](src/scene.ts) loads local assets and renders a linear, half-float scene on WebGL 2 devices with floating-point color attachments. A [radiance probe](src/optics/light.ts) captures the lit den around the animal before the moving subjects enter. Its prefiltered rough reflections, warm sand irradiance, baked rock occlusion and short-range screen-space bounce approximate indirect lighting. The probe stays fixed during playback. A local warm fill approximates the pool of light reflected by the sand in front of the cube.

[Caustics](src/optics/caustics.ts) refract sunlight through a moving wave field above a roughly five-meter water column. Projected ray density modulates the directional light on each surface before its physical material and shadow response. [Soft sun shadows and a moving height field](src/optics/shadows.ts) ground the arms on the sand. The cube also blocks some of the fill reaching the seabed. The labels account for the nearby grip blocking indirect light.

[Water transport](src/optics/volume.ts) samples light visibility through the shadow map, integrates shafts and attenuates color along the view ray. [The lens](src/optics/lens.ts) uses depth-dependent blur, a GPU exposure meter, filmic tone mapping and restrained grain and dispersion. [Suspended particles](src/optics/particles.ts) react to the current turn. The [camera](src/camera.ts) limits the orbit around the animal, raises the housing over nearby rocks and eases toward a requested preset.

## Runtime and review

The [Portal preview](../../apps/portal/src/components/cube-preview.tsx) loads one WebP. The scene loads on entry to the route. The [resolution controller](src/viewport.ts) caps drawing-buffer area at 3.2 megapixels on desktop and 1.1 megapixels on small or touch screens. Sustained slow frames reduce resolution, and pausing restores the preferred detail. Small screens and coarse pointers use the lighter shelf, fewer arm and sucker polygons, a smaller shadow map and fewer optical samples.

On desktop, the [render targets](src/optics/post.ts) use up to four samples per pixel when both color and depth support them. HDR remains available without multisampling. Devices without float color attachments use an eight-bit path with hemisphere fill. A missing model, lost WebGL context or shader failure shows a retry action. You can still exit full screen during recovery. Retrying keeps the scramble, time and speed and returns the camera to Habitat.

The 4K export samples the current pose, renders at the requested size and restores the previous buffer. If a device cannot allocate the full drawing buffer, the player reports the failed export. Device memory and texture limits still apply.

Run the checks from the repository root.

```sh
pnpm --filter @threejs-x-space/experience-cube test
pnpm build
pnpm lint
pnpm typecheck
```

To review the production base path, run `pnpm --filter @threejs-x-space/portal preview --base /threejs-x-space/` after building. Open experiment 06 from the Portal. Check a full solve, a reverse seek, the solution net, a new scramble and an export. On desktop and at 390 × 844, check the opening silhouette, the upper turn near 1.58 seconds, the front turn near 7 seconds, a lower handoff and the final inspection. Also test a slow turn, a free orbit and a return to the preset.

For display changes, pause mid-turn and switch pixel density without resizing the window. Check that the drawing buffer follows the new density up to the area cap. Rotate a phone and export immediately. The PNG should follow the new orientation and the live view should return to its normal resolution.

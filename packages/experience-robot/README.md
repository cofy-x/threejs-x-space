# ASTER — HANGAR 04

**Transformable Machines** · Experience 04 · `/experiences/robot`

A coastal test hangar after the rain. Start with Vortex, pick its front wheel and watch the same centre lock travel to the shoulder. Stop midway through the lift. Orbit underneath the car, step the mechanism back a frame, then follow the wheel home.

[Start the portal](../../README.md#getting-started) and open [Hangar 04 locally](http://localhost:5173/experiences/robot). The production route retains the `/threejs-x-space/` prefix. A WebGL 2 browser with hardware acceleration is recommended.

[English remaster brief](docs/remaster-prompt.md) · [Design study](docs/direction.md) · [Blender sources and rebuild guide](docs/blender/README.md) · [Asset provenance](ASSETS.md) · [Sound](docs/sound.md) · [Measurements](docs/performance.md)

## Four deployments

| Machine and part map | Vehicle | Deployed height | Run | Where to look |
| --- | --- | ---: | ---: | --- |
| [VX–01 Vortex](docs/blender/vortex.md) | Endurance coupe | 5.03 m | 9 s | Air jacks take the load while the rear diffuser rolls under the chassis. The headlamp cassettes settle across the chest. |
| [TT–02 Titan](docs/blender/titan.md) | Eight-wheel hauler | 8.33 m | 12 s | Stabilizers hold the forward end while paired rams raise the spine. The transport deck folds behind the cab. |
| [SR–03 Seraph](docs/blender/seraph.md) | Twin-duct VTOL | 8.02 m | 10 s | Two counter-rotating fans hold the aircraft up as the wing vanes open. The canopy travels to the chest. |
| [OX–04 Onyx](docs/blender/onyx.md) | Long-wheelbase bike | 1.61 m | 10 s | The wheel halves ride on the shoulders and hips of a mechanical panther. Watch the ribs flex as four paws plant in turn. |

Heights measure the last frame, including antennas, wing tips or ears. Each machine has one hierarchy and one continuous `Deploy` clip. Its initial, intermediate and final forms share the same geometry and pivots.

## At the controls

- **Transform** starts the motion. Pause anywhere, press **Revert** at the far end or change direction in the middle. Drag the timeline, tap a phase mark or step one authored frame. The clock shows seconds and frames at 30 frames per second. Speeds run from 0.1× to 2×. Loop alternates direction at the endpoints.
- **Machines** opens from the information icon or the current machine's thumbnail. Choose another thumbnail for a direct change. The vehicle and deployed views in the catalogue are renders of the same assemblies.
- **Camera** offers a continuous cinematic move, Orbit, eight fixed Engineering views and a set of Macro stops specific to each machine. Use Engineering for a full deployment without cuts, lens effects or particles. Drag to take over at any time. Scroll or pinch to zoom. Pan with the right mouse button or two fingers.
- **Parts** separates the bodywork, subframes, actuators, skeleton and control modules in stages. The slider works at any pose. Tap a component or choose it from the list. When it moves away from its assembled position, a dashed guide connects its orange centre to a white ring at the original position. Close the drawer to keep the outline and play. Enable **Follow with camera** to follow the selected assembly through both directions.
- **Show travel path** traces the selected part from the vehicle (circle) to the deployed machine (diamond). The solid line runs to its current seat. The dashed line shows the rest of the route. Try the left front wheel in Engineering mode, then separate the panels. The seat stays on the assembled route as the wheel moves out for inspection.
- **Studio** pairs five finishes with three lighting setups. **Photo** pauses the clip and opens a 16∶9 crop. Reframe, change focal length, aperture and exposure, and tap the machine to focus. Save a 3840 × 2160 PNG without the controls. Closing Photo returns to the previous viewpoint.
- **Showreel** presents all four deployments in 54 seconds of scene time. The next machine loads in the background. Drag to take over the shot or exit to free observation. Slow rendering or a network wait can extend wall time.
- **Settings** controls rendering quality, lens effects, reduced motion and volume. Sound starts muted. The speaker button activates the synthesizer. System reduced motion starts in Engineering. Hiding the tab pauses playback.

| Shortcut | Action |
| --- | --- |
| Space | Play or pause, or activate the focused button |
| ← / → | Step backward or forward outside form fields |
| R | Change playback direction |
| 1–4 | Select Vortex, Titan, Seraph or Onyx |
| H | Hide or restore the controls. A tap also restores them. |
| Escape | Restore the interface, leave the reel or close the current drawer |

## Implementation

[Transport](src/state/sequence.ts) maps elapsed seconds and commands to a normalized position. The [director](src/state/director.ts) coordinates the camera, selected part, loading state and sound. [The rig](src/render/rig.ts) interpolates local positions and unit quaternions at that position. The exploded offsets are evaluated separately in the parent frames. Picking uses the original hierarchy while [the renderer](src/render/machine.ts) batches the visible copies.

The [path overlay](src/components/travel.tsx) uses the centre of the selected casting's local bounds, or its pivot for a link without a mesh. It samples only that ancestor chain at 60 Hz in cradle space. Each draw reprojects the path with the current camera and floor lift. The current marker uses the exact live transform, including between samples. Photo exports omit the overlay.

[React Three Fiber](src/components/viewport.tsx) owns the WebGL context and frame callbacks. [The stage](src/render/stage.ts) loads the bay and the selected rig, precompiles the materials, renders contact and reflection passes and sends a linear image to the [lens pipeline](src/render/pipeline.ts). The [finish shader](src/render/metal.ts) combines the bay panorama, baked indirect irradiance, local lighting, machining and wear. [Floor ripples](src/render/floor.ts), [spray](src/render/condensation.ts) and [mechanical sound](src/sound/) share the [cue sheet](src/state/cues.ts).

An idle frame stays on screen without repeating the draw passes. The quality budget changes with screen size, available render targets and playback cost. A graphics interruption opens the recovery controls. **Reload hangar** restores the paused inspection state and leaves sound off.

## Check a change

Use Node.js 24 for the TypeScript tests and asset tools. From the repository root run the package tests and the [repository checks](../../AGENTS.md#validation).

```sh
pnpm --filter @threejs-x-space/experience-robot test
pnpm build
pnpm lint
pnpm typecheck
```

The [Blender guide](docs/blender/README.md#review-before-replacing-assets) includes the saved-scene checks and the 120 Hz comparison of decoded surfaces. Follow the [browser checklist](../../.x/design.md#review-checklist) on desktop, a 390 × 844 portrait viewport and landscape. Check a wheel handoff, a complete fixed shot, reverse seeks, picking during separation, a lens export and a return to the portal under the production base path.

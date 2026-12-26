# Suzhou — Rain at Six

Walk through a narrow residential lane in the plum rains, cross an old stone bridge and follow a sculling boat through the arch.

## Experience brief

Start still, at eye level between damp plaster walls. Let the lane frame the first glimpse of water. Walking brings the opening breakfast shop into earshot and raises the view over the parapet. The focal point is a boat breaking the reflected roofline in the canal. The walk can pause here in silence or with optional spatial sound. Keep the channel centered in portrait, use the sides of wider frames for eaves and willow branches, and leave the center clear of controls. Support touch, keyboard, an interruptible guided walk and reduced sway. Keep reflection cost and rendering resolution adjustable on slower displays.

## Open the walk

Run these commands from the workspace root. Use pnpm 11.5.1 and a current Node.js release with TypeScript stripping for the tests.

```sh
pnpm install --frozen-lockfile
pnpm --filter @threejs-x-space/portal dev
```

Select **09** in the gallery or visit [Suzhou on the default development port](http://localhost:5173/experiences/suzhou). The production route is `/threejs-x-space/experiences/suzhou`. The portal loads a [still from the west landing](../../apps/portal/public/suzhou.webp) before opening the scene. WebGL 2 with floating-point render targets is required.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | W A S D, hold Shift to speed up | Left stick |
| Look around | Drag or use arrow keys | Drag the view |
| Start or stop Auto walk | Space or play button | Play button |
| Pause or resume the whole scene | P or settings | Settings, then Resume |
| Return to the lane | R or reset arrow | Reset arrow |
| Hide or show controls | H or eye button | Eye button |
| Listen | Speaker, then adjust volume in settings | Same |
| Change the view | Fullscreen button if supported | Same |

Sound, umbrella and lens droplets start off. Enable the umbrella or droplets independently in settings. **Reduce motion** follows the system preference on entry, removes walking sway and skips incidental glances. The guided turn at the bridge remains. Movement or looking around hands control back immediately. Starting Auto walk again finds a clear route around the parapets. At the west landing it heads home.

## Walking the route

The street is a composite inspired by residential Suzhou. [Suzhou's account of Pingjiang Road](https://dfzb.suzhou.gov.cn/dfzb/szdq/202109/c4b0ffee88744ab3a80a643f25fca382.shtml) informed the road width, water steps and mooring stones. A dogleg in the 1.94 m lane hides the canal. The breakfast shop is to the right on the east bank. Watch the distant arch through the willow, climb 18 risers to the crest and turn with the stern as it passes below. Descend past the well to the last dry tread to look back through the arch.

The [route](src/walk.ts) measures 100.16 m in plan. Y is up, the water is at zero and the eye is 1.62 m above the walking surface. The main crossing is centered at the origin, with the boat traveling along +Z. Moving north past Z = 11 starts the first approach. After that the boat keeps going even if the walker stops. It repeats beyond the bends roughly every 136 seconds. Reset restarts the event. Only the public paths, bridge and landings are walkable.

| Auto walk time | View |
| --- | --- |
| 00–15 s | Courtyard gate, eaves and wet slate |
| 16–37 s | The first glimpse of the canal and the breakfast shop |
| 38–58 s | Tree roots, bridge foot and stairs |
| 59–84 s | Waiting on the crest as the vessel draws near |
| 85–103 s | The canopy passes out of sight, then the view follows the wake |
| 104–135 s | Descent and a view back from the water |

## Source and studies

- [Full creative brief translated into English](docs/original-prompt.md)
- [Building references, timber frames, roofs, wet walls and domestic objects](docs/homes.md)
- [Bridges, banks, planting, construction dimensions and tests](docs/banks.md)
- [Boat photographs and motion study, articulation, crossing clearance and water model](docs/water.md)
- [HDR lighting, surfaces, rain, audio and asset generation](docs/rendering.md)
- [Browser review, performance and camera reproduction](docs/review.md)

[The scene builder](src/scene.ts) assembles the seeded geometry and registers animation callbacks. [The runtime](src/runtime.ts) owns the WebGL context, two planar reflections, the render budget and cleanup. [The React component](src/index.tsx) provides the controls. Everything needed to run is in this workspace. Geometry, surface maps, audio and the gallery still were made for this experience. No reference photos or video, external model files or remote media players are included.

## Checks

```sh
pnpm --filter @threejs-x-space/experience-suzhou test
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/portal preview
```

Open [the production route](http://localhost:4173/threejs-x-space/experiences/suzhou) on the default preview port. Verify manual takeover on the stairs, sound under the bridge, the return trip, portrait and landscape settings, pause and the transition back to the portal.

# Chongqing — River Steps

Descend through the old lanes of Yuzhong after a summer storm and discover the Yangtze from a neighborhood terrace.

## Experience brief

A short walk from shadow to open air should make the size of the city a surprise. Start at eye height with a warm noodle shop ahead. Walking down the wet steps brings the shop, tree roots and cables into reach. The last wall hides a bridge, evening clouds and a river of reflected light until the walker turns the corner. Stop at the rail or retrace the route. Wide screens keep the edges framed by trees and housing. On phones the path and bridge stay central, with thumb controls clear of the sightline. Provide an interruptible automatic walk, keyboard input, optional sound, reduced camera motion and a resolution budget for slower devices.

## Walk

From the repository root, use Node 22.6 or later and pnpm 11.5.1.

```sh
pnpm install
pnpm --filter @threejs-x-space/portal dev
```

Open [Chongqing in the local portal](http://localhost:5173/experiences/chongqing). The production route is `/threejs-x-space/experiences/chongqing`. WebGL 2, half-float render targets and an accelerated GPU are recommended. All runtime assets ship with the project.

| Action | Desktop | Touch |
| --- | --- | --- |
| Descend automatically or pause | Space or Auto walk | Auto walk |
| Walk and sidestep | W A S D, hold Shift for a brisk pace | Left thumbstick |
| Look around | Drag or use the arrow keys | Drag the view |
| Return to the start | R or Reset view | Reset view |
| Hide or show controls | H or the eye icon | Eye icon |
| Enable or mute sound | Speaker icon | Speaker icon |
| Fullscreen when supported | Expand, then Esc to leave | Expand or shrink |

Looking around during Auto walk releases the steering. Moving manually takes control of the walk. At the rail, Auto walk heads back uphill. Hiding the controls leaves a small eye button and keeps the stick active in its usual position. Reduced motion suppresses sway, incidental glances and animated scenery. Sound starts only on request.

## How the walk fits together

- The [route](src/route.ts) connects seven flights of 34 cm treads and 15.5 cm risers. The centerline measures 79.19 m with 10.85 m of descent. [Auto walk](src/walk.ts) rounds the corners, covering about 76 m in a minute. The eye rests 1.62 m above the paving. A footprint test checks the walkable rectangles and circular obstacles, with a separate vertical filter for stair movement.
- The [layout](src/layout.ts) gives each building a local frame. [Architectural shells](src/alley.ts), [residential details](src/street/index.ts) and [planting](docs/foliage.md) share this plan. The noodle shop has a shallow, furnished interior. Apartments use painted interiors behind modeled frames, security bars and balconies. The walk stays outdoors.
- The [last wall](src/alley.ts) faces a covered passage 1.9 m wide. A perpendicular gap leads down four more steps to the terrace. The same perspective camera sees the lane and the [river, bridge and skyline](docs/river.md). The render loop prepares the city on the opening frame, then skips it while the buildings hide it. There is no scene transition.
- [Lighting and asset authoring](docs/rendering.md) covers the original maps, sky, audio, two-bounce light bake, reflections and display pipeline. The runtime generates the remaining geometry in Three.js. No Blender files, downloaded photographs, remote fonts or external audio services are needed at runtime.
- The [original creative prompt](docs/original-prompt.md) is preserved in English. The project is an artistic composition of Chongqing neighborhoods. It does not reproduce a surveyed route or a single photographic viewpoint.

## Reference study

[Shibati at night](https://www.ichongqing.info/tourism/attractions/18-steps/) shows how the tree canopy divides the light into pools along the stairs. [This rainy descent](https://solotrip60.hateblo.jp/entry/2025/04/16/205205) informed the dark reflections and the difference between local amber lamps and cooler distant light. The [Mountain City Trail](https://meetchongqing.com/chongqing-mountain-city-trail/) and [walking footage cover](https://www.youtube.com/watch?v=oD-aurwExRc) informed the eye-level framing, mixed floor heights and alternating flights and landings. See the linked planting and river notes for the masonry roots, skyline and bridge studies. Reference media are excluded from the distribution.

## Validation

```sh
pnpm --filter @threejs-x-space/experience-chongqing test
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/portal preview
```

Open the [production preview](http://localhost:4173/threejs-x-space/experiences/chongqing) on desktop and at 390 × 844. Check the opening view, wall roots, downhill handrail and shop. Walk beside both walls of the last passage. From five meters back the bridge should be hidden. At the turn it appears in a sliver, then the towers clear the corner as the polished terrace catches the sky. Check the roofline looking down, the cloud edges looking up, and the entry from the railing looking back. Repeat the walk in reverse and test manual takeover, reset, sound, reduced motion and an unsupported WebGL context.

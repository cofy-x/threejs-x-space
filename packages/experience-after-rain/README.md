# After Rain

Walk home at dusk through a narrow Japanese residential lane while the last light catches in the puddles.

[Original prompt (English translation)](docs/original-prompt.md)

## Experience brief

A quiet, unhurried walk should feel like holding a wide-angle camera at eye height. The opening view follows the glints of streetlights down to a pair of headlights under a bank of sunset clouds. The street is visible before the first input. Walking changes the reflections, brings a slight footfall and fades the instructions. The camera adapts to shade as the viewer turns.

Desktop framing keeps the gate, lantern and nearest planters on the edges of the image. On narrow screens the center stays open from the clouds to the wet road. Keep movement within thumb reach and support keyboard-only use, reduced motion and a return to the starting view. The portal uses a separate still image. The walk caps render resolution and adapts it during movement.

## Run

From the repository root, install the workspace dependencies and start the portal.

```sh
pnpm install
pnpm --filter @threejs-x-space/portal dev
```

Open [After Rain on the local server](http://localhost:5173/experiences/after-rain). The production route is `/threejs-x-space/experiences/after-rain`. The experience needs WebGL 2 with renderable half-float color buffers. A hardware-accelerated browser is recommended. All required scene assets ship in the package.

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Walk or sidestep | W, A, S, D | Left thumbstick |
| Walk faster | Hold Shift while moving | — |
| Look around | Drag on the street or use the arrow keys | Drag outside the thumbstick |
| Start or pause an automatic walk | Space or Auto walk | Auto walk |
| Return to the opening view | R or Reset view | Reset view |
| Fill the display, where supported | Fullscreen, then Esc to leave | Fullscreen |

Automatic walking follows the bend. A look gesture releases the camera while travel continues. Manual movement takes over immediately. Walking stops at either end, and the next automatic walk heads back into the lane. Leaving the window stops movement. Reduced motion disables footfall, camera steering and time-varying grain and ripples.

## Scene and rendering

- [The street](src/scene.ts) uses metres, with Y up and the car towards negative Z. The walk spans 41 m on a 4.13 m wide asphalt strip. The camera sits at 1.57 m. [Walker](src/walk.ts) keeps the physical position independent of the camera sway and leaves clearance for the kerbs and planters.
- [Parcel boundaries](src/architecture/lots.ts) determine the placement of 22 homes. Local frames align stepped foundations, tiled roofs, cladding, signs, gates and drainage channels with the bend. [Street fittings](src/props.ts) include a city bicycle, condensers, a parked car, utility hardware, several kinds of potted plants and small fallen leaves. [Garden trees](src/garden.ts) combine tapered branches with bent, alpha-tested sprays of needles or leaves.
- [Diffuse light](src/render/lighting.ts) comes from a directional volume traced with two indirect bounces. A denser surface bake resolves contact shadows on the asphalt and drain covers. Ten [reflection probes](src/render/reflections.ts) approximate parallax on glass and polished surfaces. The sky shader shades preintegrated volumetric clouds. The time of day, geometry and lamps are fixed.
- [The road](src/render/road.ts) uses a reflected camera, filtered according to roughness, with moving highlights, surface relief and occasional drip rings. Only the road has a live planar reflection. The [camera](src/render/camera.ts) meters linear HDR luminance, adapts exposure over time, adds contact shading, scattered light, slight lens distortion and grain, then outputs a tone-mapped image for ordinary displays.
- [The runtime](src/runtime.ts) keeps at most one GPU frame outstanding, caps the resting image around 2.2 megapixels on desktop and 0.92 megapixels on touch devices, and reduces resolution during slow frames. On slower devices it caches the standing view after exposure settles. Screen-space details and reflections from off-screen geometry can differ near the edge of the image.

## Editing and checks

See [surface authoring](SURFACES.md) for the original 17 material maps and [lighting authoring](LIGHTING.md) for the other four textures and when to rebuild them. All geometry is generated in Three.js. The source, procedural art, lighting data and portal preview are original work under the [repository license](../../LICENSE).

The visual study included [Ogikubo streets](https://sanpoo.jp/article/ogikubo-sanpo/), [a rain-wet alley](https://ameblo.jp/usalica18/entry-12492038827.html), [residential drainage](https://www.yamatotsurezure.com/entry/wakatsuki), [utility poles](https://unsplash.com/photos/gray-concrete-electric-posts-during-daytime-pBXRbUHZC54) and [evening cumulus](https://weathernews.jp/s/curation/detail.html?cuid=202508140126). These photographs are references only. The package does not redistribute them.

Use Node 22.6 or newer for the focused TypeScript tests. Run the [repository checks](../../AGENTS.md#validation) as well.

```sh
pnpm --filter @threejs-x-space/experience-after-rain test
```

For a visual check, walk past the left gate and bicycle, tilt up towards the power lines, then look down towards the iron cover. Continue to the headlights and turn back. Check the changing reflections, the speed of exposure recovery, wire continuity and contact with the drain covers. Repeat with touch controls at 390 × 844 and check the portal preview, pause, reset, unsupported graphics message and production base path.

# Shanghai — The Long Summer

## Experience brief

Walk out of a shaded gateway into a Shanghai residential lane at half past five in the summer of 1996. Moving between sun and shade brings ordinary sounds and household objects into focus. The walk begins at rest. Its central moment is a moving bicycle shadow on wind-filled cotton before a father comes home. On wide screens, the gate and tree frame a deep view down the lane. Keep the sheets and their shadows in the portrait sightline, above the thumb controls. Offer an interruptible walk, opt-in sound, reduced motion and a lower rendering budget on mobile.

## Take the walk

Use Node 24 and pnpm 11.5.1. Run these commands at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter @threejs-x-space/portal dev
```

Open [the development route](http://localhost:5173/experiences/shanghai) with WebGL 2 and floating-point color attachments. Select **Ambient sound** and **Auto walk** for a first visit. The automatic route takes about 90 seconds and ends seated. It covers a 94.8 m series of waypoints and rounds corners. Walk or drag at any time to take over. To see the shadow from the opposite side, go around the right support and turn back.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | W A S D, Shift for a faster pace | Left stick |
| Look | Drag or use the arrow keys | Drag outside the stick |
| Automatic walk | Space or the play control | Play control |
| Use the nearby object | E or select its prompt | Tap its prompt |
| Reset, pause, hide controls | R, P, H | Reset, settings, eye |
| Volume and reduced motion | Walk settings | Walk settings |

Ring the bell on the right after leaving the gate. The last group of furniture has a fan with two speeds, a radio and a chair. Stand up by using the prompt or moving. After the homecoming, walk beyond the next block and return to the square to replay it. Starting Auto walk from the chair returns to the entrance.

Sound starts muted. A local Chinese browser voice is needed for the short family exchange, kitchen speech and weather report. The performance, opening window, bell and ambient mix work without speech. No speech is sent to a remote service. Devices differ in voice availability, accent, timing and pitch.

## Build and export

```sh
pnpm --filter @threejs-x-space/experience-shanghai test
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/portal preview --port 4196
```

The [production preview](http://localhost:4196/threejs-x-space/experiences/shanghai) uses the GitHub Pages prefix. The Portal card uses a single [rendered still](../../apps/portal/public/shanghai.webp). The full module loads on entry. To make a self-contained offline copy, run the following from the repository root after installing dependencies.

```sh
node packages/experience-shanghai/scripts/standalone.mjs /tmp/Shanghai-1996.html
```

Open the resulting file in a browser. The [exporter](scripts/standalone.mjs) bundles the same React component, Three.js, the audio bed, textures and license notices. Keep exports outside the source tree.

## Editing guide

| Area | Files and notes |
| --- | --- |
| Creative direction | [Complete English translation of the original commission](docs/original-prompt.md) |
| Architecture, history, household interiors, lettering and map generation | [Houses and surfaces](docs/homes.md) |
| Fabric constraints, wind, directional transmission and trees | [Wind, cotton and plane trees](docs/wind.md) |
| Father, roadster, hand targets, furniture, fan and timeline | [The return home](docs/life.md) |
| HDR, path tracing, reflections, sky, audio and asset builds | [Rendering and sound](docs/rendering.md) |
| Browser review, measured costs, camera list, film and audio export | [Validation and capture](docs/review.md) |
| React and WebGL lifetime | [Interface](src/index.tsx), [runtime](src/runtime.ts), [world builder](src/world.ts), [scene](src/scene.ts) |
| Movement and contact | [Lane spans](src/layout.ts), [walker](src/walk.ts), [input](src/input.ts) |

This is an imagined inhabited block, assembled from several reference studies. The period objects, houses and articulated figure have editable procedural sources. There are no imported character models or Blender files. The figure starts on foot. Its face and fingers are simplified. The interiors seen through the open doors have depth, while most closed houses have exterior detail only. The fixed afternoon light, approximate material scattering and limited cloth contact are deliberate tradeoffs. The July calendar and lane notices are fictional printed props.

The package adds no license restrictions to the [MIT project](../../LICENSE). Credits for rasterized type appear in the house notes. The photographic and film references are linked for study only. The [sound notes](docs/rendering.md#sound) credit the generated insect bed.

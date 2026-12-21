# ORBITAL — The Grand Tour

Experiment 02 puts you behind the camera on ASTRA-02. Cross the cloud systems of Pelagos, swing past the canyons of Nyx and catch the spacecraft in silhouette against Helios. Each encounter adds a photograph to your mission archive.

## Run locally

Use the [repository setup](../../README.md#getting-started) and run these commands from the repository root.

```sh
pnpm install
pnpm --filter @threejs-x-space/portal dev --host 127.0.0.1
```

Open [the experience](http://127.0.0.1:5173/experiences/orbital) on the default port. For a production check, run `pnpm build` and `pnpm --filter @threejs-x-space/portal preview --host 127.0.0.1 --port 4192`, then open [the prefixed route](http://127.0.0.1:4192/threejs-x-space/experiences/orbital). The Portal uses a [WebP still](../../apps/portal/src/components/orbital-cover.webp) captured in Photo Mode. The scene loads when you enter the experience.

## Fly the mission

**Launch expedition** follows the guided trajectory. The camera slows down at the three encounters. Pause, resume or switch cameras at any time. **Skip flight** runs the remaining simulation steps, stopping to photograph each encounter. The first successful visit to each world earns points. Three consecutive discoveries award 900, 1,800 and 2,700 points, plus 3,000 for completing the mission.

**Aim manually** opens the System map. Pull the marked probe back and release to launch in the opposite direction. The length of the pull sets the initial speed. The preview shows the closest approach, expected flybys and possible impact or escape. A flyby can still be followed by an escape. A short pull, cancelled gesture or second touch cancels the launch.

**Gravity Lens** adds a blue velocity vector, gold acceleration vector, flyby zones and a dashed straight path without gravity. The vectors are schematic. The moon and asteroid belt are decorative. The three fixed gravity sources use game units and softened acceleration. Deflection here does not model the energy exchange with a moving planet.

**Try again** after a crash or escape keeps previous observations, flight paths and points. The next launch starts a new combo. **Reset** and **Fly Again** clear the whole mission. Records live in memory for the current visit. Download the report before leaving the experience or reloading the page.

## Find a shot

The sky, the limb of the nearest world and the probe occupy most of the screen. Flight controls fade when idle. Portrait mode has its own framing and a low launch control. Drag empty space to orbit, scroll or pinch to zoom, and Shift-drag or right-drag to pan. **Recenter** restores the current view.

| Camera | What to look for |
| --- | --- |
| System map | The whole system, flight path, launch point and predictions. |
| Chase | An offset view following the velocity frame. The camera checks its sightline to the probe against the planets. |
| Cinematic | A close view of the arrays, three encounter shots, then the last downlink and a pullback over the flight path. |
| Observatory | Choose a world or ASTRA-02. The mission or replay waits at its current sample until you exit. |

For first light over the ocean, select **Pelagos → Sunrise** and play or scrub the sunrise. This is a separate composition. The opening portrait and sunrise position the craft for the shot, and Sunrise reduces the star's apparent size to let it clear the limb. Neither changes the launch coordinates or earns an observation. In the Observatory you can also turn off clouds, rotate Nyx, inspect the Helios activity map, fold the arrays or change the sunlight on ASTRA-02. Select a panel, engine, camera or dish to identify it.

**Photo Mode** freezes flight, observation or replay. Orbit, pan, zoom, and adjust focal length, roll, exposure, bloom, flare and stars. The grid stays on screen only. The track and labels are optional. PNG export keeps the scene aspect ratio with a maximum long edge of 3,840 pixels. Texture and renderbuffer limits and a pixel budget can lower that resolution, especially on touch devices. The renderer restores the original drawing buffer afterward.

Use **H** to hide or restore controls. Tap to reveal them, or press **Escape** to leave the current view. Sound starts muted. **Enable sound** turns on the [original Web Audio score](src/audio.ts) and instrument tones. Reduced motion starts guided flight and replay on the map, reduces ambient animation and leaves sunrise playback under manual control.

## Mission record

The [integrator](src/space-config.ts) advances both the prediction and the flight in 1/120-second steps. The forecast checks 16 seconds and samples every sixth step for the line, plus the terminal point. [Mission](src/mission.ts) records every step of every flight, including the probe's position, velocity, attitude, time and score.

Each flyby stops the integrator at the scoring sample so [the renderer](src/film.tsx) can take a 1280 × 800 photograph with its own camera. The observation stores that camera and the flight number. Closest approach tracks distance from the probe center to the surface through the end of that attempt. The forecast's collision margin additionally subtracts the 0.16-unit probe clearance.

The third discovery freezes scoring. An 11-second downlink plays once and can be skipped. The [archive](src/archive.tsx) stops the render loop and shows the three images in acquisition order. Each attempt has its own stroke on the map. **Download Mission Report** produces a 3360 × 2100 PNG. **Replay Mission** reads the recorded samples with a separate cursor. Scrub, jump to an event, switch attempts, change cameras or replay at 0.1× to 4× simulated time. Exiting replay restores the archive or failure screen.

## Rendering and assets

- [Pelagos](src/pelagos.tsx) layers ocean glint, moving clouds and shadows, night lights, a thin atmospheric limb and polar auroras. It selects the 4K day and night maps on larger supported displays. Clouds use layered shells and procedural detail.
- [Nyx](src/nyx.tsx) combines Viking imagery with independent MOLA terrain. The [relief generator](scripts/build-relief.py) packs elevation and surface normals. [Helios](src/helios.tsx) interprets SDO observations with animated granulation, magnetic loops and a corona. The colors and solar activity are artistic interpretations.
- [ASTRA-02](src/spacecraft.tsx) uses a local 48,606-triangle GLB. The [Blender guide](docs/blender/README.md) covers the editable scene, articulated joints, Python generator and export checks. Blender is only needed for authoring.
- The [scene](src/orbital-scene.tsx) combines directional light, reflected planetary color and self-shadowing. [Sky visibility](src/sky.ts) attenuates direct light and flare. The film pass uses a half-float target where available, an 8-bit fallback, mipmapped bloom and tone mapping. Pixel ratio, material detail and multisampling adjust to the display and frame cost.
- The [director](src/director.ts) and mission survive a WebGL context loss. The scene recreates GPU resources on restoration. [Pointer controls](src/gestures.ts) distinguish camera gestures from launch gestures. [Trajectory rendering](src/trajectories.tsx) uses the forecast and recorded samples directly.

See the [asset credits and reproduction instructions](ASSET_CREDITS.md) for source imagery, licensing and attribution. The [English remaster brief](docs/remaster-prompt.md) describes this revision. The earlier [rebuild prompt](docs/rebuild-prompt.md) and [spacecraft prompt](docs/spacecraft-prompt.md) document the original Orbital Playground.

## Verification

Run these checks from the repository root with Node.js 22.6 or newer for TypeScript stripping.

```sh
pnpm --filter @threejs-x-space/experience-orbital verify:flight
pnpm build
pnpm lint
pnpm typecheck
```

The [flight tests](scripts/verify-flight.ts) cover the guided baseline, five predictions, frame grouping, pause and boundaries. The [mission tests](scripts/verify-mission.ts) compare the 1,156 guided samples, observation records, retry retention, replay isolation, skipping, the ending and reset. The reference flight visits Pelagos, Nyx and Helios in 9.625 simulated seconds and earns 8,400 points.

Browser review used Chromium 156.0.8078.4 on Linux with WebGL 2 and ANGLE over Mesa llvmpipe (LLVM 20.1.2). At a 1280 × 768 viewport, a recorded guided flight took 51.75 seconds before the ending. The browser delivered 1,391 animation callbacks, about 26.9 per second. The adaptive scene buffer was 1049 × 590 for most of the run. This measures a software renderer during capture. Physical phone and discrete GPU performance remain unmeasured.

Two visual passes covered 1440 × 900 desktop and 390 × 844 and 844 × 390 mobile layouts. The second pass checked the isolated sunrise, highlights on the panels, the stellar silhouette, archive typography and the portrait launch point. Interaction checks included touch and pinch, reduced motion, recovery, replay seeking, photo and report downloads, Portal re-entry and forced WebGL loss and restoration.

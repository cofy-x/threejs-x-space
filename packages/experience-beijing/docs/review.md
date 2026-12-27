# Browser review

## Repeat the checks

Run the workspace checks and the package simulations from the repository root.

```sh
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/experience-beijing test
```

The simulations exercise guide recovery, collision at both thresholds, walking, crouching, crank and wheel motion, a delayed tour start, tyre continuity, paw contacts, snow compression, cross-tile persistence and refilling. [The browser review entry](../scripts/review.js) imports the same runtime as the Portal and supplies an explicit simulation clock. The review entry is outside the deployed app.

For deterministic capture, serve the review entry in one terminal. Use the repository root.

```sh
pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-beijing --port 5491
```

Run the following in another terminal. Playwright is a separate review tool. The package does not need a browser automation dependency to run. Set `REVIEW_URL` if Vite selects another port.

```sh
TOOLS="$(mktemp -d)"
npm install --prefix "$TOOLS" playwright@1.66.1
"$TOOLS/node_modules/.bin/playwright" install chromium
export NODE_PATH="$TOOLS/node_modules"
cd packages/experience-beijing
node scripts/controls.cjs
node scripts/capture.cjs "$TOOLS/log" profile
node scripts/capture.cjs "$TOOLS/views" stills
WIDTH=768 node scripts/capture.cjs "$TOOLS/tour" route
node scripts/capture.cjs "$TOOLS/movie" frames
node scripts/capture.cjs "$TOOLS/movie" audio
```

[The controls check](../scripts/controls.cjs) drives key and mouse events, advances the clock, interrupts the walk, pushes and closes doors, pets the cat, tests swinging clearance, sits down, toggles the radio, wipes the pane and walks back into the court. It repositions the walker between some checks. The separate route run follows the continuous walk with no camera jumps. For the stills, [the capture script](../scripts/capture.cjs) selects fixed poses and lets exposure settle. The trail close-up follows 8.7 seconds of keyboard walking. The window pair uses a real pointer drag. The film uses scripted strokes in the same pane mask.

| Cameras | What to inspect |
| --- | --- |
| 01–04 | Entrance, weathered gate, lamp with snow, parked bicycle |
| 05–07 | Shoe tread, backward view of the trail, moving bicycle tracks |
| 08–10 | Street oven, winter roofline, branch alley |
| 11–13 | Closed gate, opening panels, brick screen |
| 14–15 | Reveal after the turn, persimmons and roof snow |
| 16–18 | Cat leaving the porch, paw prints and approach, misted window |
| 19–21 | Curtain in motion, greeting, first view inside |
| 22–23 | Furnishings, dumplings and tea |
| 24–25 | Same pane before and after a wipe |
| 26–28 | Seated view, look back from the yard, return towards the entry |

The video is a condensed 64-second edit at 1280 × 720 and 16 frames per second. The source is 1,024 browser-rendered frames with selected time ranges from the walk. This lets the camera and physics advance at a consistent pace even on a slow renderer. The audio pass renders the same edit timeline through an OfflineAudioContext. It uses an approximate cyclist position for panning. The greeting was captioned because the capture browser had no installed local Mandarin voice. To reproduce the underlying video with the environment mix, run

```sh
cd "$TOOLS/movie"
ffmpeg -framerate 16 -i %05d.jpg -f s16le -ar 44100 -ac 2 -i first-snow.s16le \
  -vf format=yuv420p -af volume=7dB -c:v libx264 -preset fast -crf 17 \
  -c:a aac -b:a 160k -movflags +faststart first-snow.mp4
```

For the captioned cut, draw the greeting from [the dialogue source](../src/audio.ts) between 41.56 s and 44.43 s at 29 px, centred 78 px above the bottom. Use a font with Simplified Chinese glyphs. For parallel rendering the final two arguments to `frames` are the first frame and the exclusive upper bound. Each slice advances the walk from the start. Differences in exposure history near cuts and slight variation between GPUs are expected.

## Measurements

The capture browser was headless Chromium using ANGLE over Vulkan SwiftShader (Subzero) on a CPU. A locally bundled copy of the review entry ran at a fixed 1280 × 720. Each position warmed up for one placement and two frames. Eight 50 ms simulation advances were then timed around the draw, including a synchronising pixel read. FPS below is the reciprocal of the average wall-clock frame time. The simulation step and video frame rate are independent of the timing results.

| View | Mean ms | FPS | Draw calls | Triangles | Textures | Tracked MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Entrance | 498.6 | 2.01 | 359 | 469,480 | 66 | 31.47 |
| Street corner | 495.1 | 2.02 | 129 | 223,408 | 89 | 39.51 |
| Courtyard | 454.6 | 2.20 | 250 | 426,802 | 117 | 65.58 |
| Dinner | 398.9 | 2.51 | 100 | 210,912 | 117 | 65.58 |
| Window | 550.7 | 1.82 | 258 | 425,787 | 160 | 82.16 |

Initialisation to the review callback took 0.93 s. The first synchronous entrance render took another 11.94 s, including shader compilation and uploads. These are software measurements only. Production checks ran at 1440 × 900 and in a 390 × 844 mobile viewport with touch emulation and reduced motion. The interactive build adapts resolution. No dedicated GPU, physical phone or hardware refresh target was verified.

The draw totals include postprocessing. Texture counts are cumulative Three.js allocations as views are visited. The MiB column estimates immutable WebGL texture storage by counting mip levels in calls to texStorage2D and texStorage3D and tracking deletes. CPU arrays, transient copies, mutable render targets and driver overhead can add to that figure. This run samples five viewpoints. Walking through all sectors can load additional textures.

The entrance submits the most geometry. The view through the glass also shades the court and performs a framebuffer copy and fourteen texture taps. These are likely bottlenecks along with per-pixel light and snow shading. The [visibility pass](../src/visibility.ts) culls static batches past blind turns, filters individual instances and removes distant fittings. [The render budget](../src/budget.ts) caps desktop at 2,073,600 pixels and touch at 920,000. It can reduce the resolution and visible particle fraction after sustained slow frames. GPU fences prevent a backlog. The stereo sound graph starts on demand.

## Visual findings

The first review showed hard rectangular snow cutouts and cold uniform panes. Separating hard particle shelter from soft snow coverage and tinting illuminated glass improved these views. Reviewing cameras 11–21 together prompted a longer view of the closed gate and a lower gaze as the cat approaches. Testing a manual return showed how a person standing in the inward swing could hold the door open. A clearance hint now appears until the person steps away. Tests also checked auto walk interruption, pausing, reset, fullscreen, mobile gestures, the two alternate starts, desktop and touch wiping, and the fallback message when float-capable WebGL 2 is unavailable.

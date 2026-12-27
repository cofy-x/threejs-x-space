# Running and reviewing The Lake Wind

## Production and offline use

Run from the repository root with Node 24 and pnpm 11.5.1.

```sh
pnpm install --frozen-lockfile
pnpm --filter @threejs-x-space/experience-dali test
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/portal preview --port 4197
```

Load the [production route](http://localhost:4197/threejs-x-space/experiences/dali) and refresh it. The build emits `apps/portal/dist/experiences/dali.html` from the same shell. The Portal loads the package on demand. All four data maps go through Vite asset URLs. The [offline export](../scripts/standalone.mjs) inlines the same React entry, renderer, data, CSS and license notices in one HTML file. Open that file directly in a WebGL 2 browser.

```sh
node packages/experience-dali/scripts/standalone.mjs /tmp/Dali.html
```

## Browser observations

The production Portal was reviewed in Chromium at 390 × 844, 720 × 850, 1024 × 768 and 1440 × 900. The new card and launch link led to experiment 13. Both the Portal navigation and a direct reload used the Pages base. Browser interaction checks covered the built route at 1280 × 720 and 390 × 844 with touch emulation and the offline file at 1280 × 720. The offline run made zero HTTP requests. These are desktop and emulated touch checks using SwiftShader. Physical mobile browsers and hardware GPUs remain unmeasured.

- Start a tour. Walk or look to take over, open the settings and enable sound. Check volume, reduced motion, pause, resume and fullscreen. Hold a key and leave the tab to check for stuck input.
- Use **Find the bicycle**, mount, ring the bell, pedal, coast, brake and get off. Check the bicycle stays parked. Turn on the shore, go to the pier, stand, sit, hide controls, double-tap or press H to restore and return to the courtyard.
- Check the fallback on a missing float extension and a lost WebGL context. The experience should display its reload action. The developmental review caught a touch double-tap that did not restore the interface and an earlier wall crossing the route. A later review adjusted rider visibility during mounting and used distance for road vibration.
- [Bicycle tests](../tests/bike.test.mjs) check rolling, transmission, forces, braking and steering. [Trip tests](../tests/trip.test.mjs) cover the complete guide, parking, manual takeover, clearances, slope continuity, wind transport and restarting beyond the pier. The browser recording additionally runs against the populated scene.

## Performance

The [profile script](../scripts/profile.cjs) uses Chromium through ANGLE Vulkan with SwiftShader at a fixed 960 × 540 and a 2048² shadow map. The desktop review disables multisampling on this software device. Each row discards two initial frames, then averages six frames stepped by 100 ms of simulation time. The timer includes simulation, rendering and a one-pixel synchronous readback. FPS is the reciprocal of the mean time. These short samples compare views under controlled conditions. They include synchronization overhead and exclude video encoding.

The comparison uses the previous Dali scene and the revised scene on the same machine, in separate runs with no simultaneous captures. Simulation time, position, heading and pitch matched at all ten starts. Main resolution, shadow resolution and camera settings were fixed. Secondary passes, material approximations and distance limits differ as described below. Use the same profile script against both sources. An arrow runs from the earlier scene to the revision.

| View | Start (s) | ms/frame | Reduction | FPS | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Courtyard | 0 | 941.1 → 652.3 | 30.7% | 1.06 → 1.53 | 85.5 → 83.5 | 502,363 → 454,193 |
| Walk | 26 | 904.8 → 571.1 | 36.9% | 1.11 → 1.75 | 85.2 → 75.5 | 406,523 → 338,138 |
| Ride | 91 | 716.0 → 473.4 | 33.9% | 1.40 → 2.11 | 146.5 → 137.7 | 482,126 → 406,487 |
| Descent | 98 | 1044.6 → 510.9 | 51.1% | 0.96 → 1.96 | 220.0 → 159.2 | 810,968 → 466,004 |
| Last wall | 101 | 785.7 → 563.2 | 28.3% | 1.27 → 1.78 | 154.5 → 127.5 | 626,623 → 421,078 |
| Panorama | 104 | 710.3 → 461.8 | 35.0% | 1.41 → 2.17 | 132.2 → 108.0 | 569,735 → 410,512 |
| Reeds | 128 | 964.3 → 377.4 | 60.9% | 1.04 → 2.65 | 274.8 → 195.7 | 1,009,957 → 494,886 |
| Fields | 175 | 1081.5 → 447.9 | 58.6% | 0.92 → 2.23 | 230.7 → 162.2 | 935,854 → 465,939 |
| Shore | 206 | 873.9 → 438.9 | 49.8% | 1.14 → 2.28 | 227.3 → 163.5 | 870,369 → 496,633 |
| Pier | 271 | 318.6 → 233.0 | 26.9% | 3.14 → 4.29 | 96.7 → 88.7 | 519,622 → 457,617 |

The six riding views from Descent through Shore have equal sample counts. Mean frame time fell from 910.0 to 466.7 ms (48.7% lower). The corresponding throughput was 1.10 and 2.14 FPS. Mean submitted triangles per frame changed from 803,917.8 to 459,175.3. Mean draws per frame changed from 206.6 to 152.7. These are local measurements over 36 frames per version. A continuous ride can have a different distribution of views and frame times.

Draws and triangles include shadow, reflection, scene and postprocessing submissions. The next table gives the revised pass breakdown and estimated storage, with the previous allocation included for comparison.

| View | Shadow triangles | Reflection triangles | Main triangles | Textures | Texture MiB | Total MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Courtyard | 155,248 | 0 | 298,925 | 39 | 69.7 | 83.7 → 100.7 |
| Walk | 116,944 | 0 | 221,174 | 39 | 69.7 | 87.9 → 103.3 |
| Ride | 136,899 | 0 | 269,569 | 40 | 69.8 | 102.0 → 110.0 |
| Descent | 126,160 | 75,568 | 264,254 | 40 | 69.8 | 104.8 → 110.5 |
| Last wall | 117,834 | 59,767 | 243,455 | 40 | 69.8 | 104.8 → 110.5 |
| Panorama | 102,103 | 48,488 | 259,900 | 41 | 69.8 | 104.8 → 110.7 |
| Reeds | 109,576 | 55,056 | 330,232 | 42 | 71.2 | 111.5 → 114.9 |
| Fields | 111,575 | 55,765 | 298,576 | 42 | 71.2 | 115.2 → 118.4 |
| Shore | 142,384 | 54,710 | 299,517 | 42 | 71.2 | 118.1 → 121.5 |
| Pier | 152,868 | 109,268 | 195,459 | 43 | 71.5 | 120.0 → 123.9 |

Storage is an estimate in MiB from live WebGL immutable texture allocations including mips and render targets, buffer allocations and renderbuffers. Total sums these three categories as successive parts of the scene become resident. It excludes browser and driver overhead, shader programs, decoded CPU images, temporary copies and the default framebuffer. WebGL provides no exact resident VRAM reading here. More plant and building detail and earlier warm-up increase allocations. The four compressed landscape maps total 1,775,620 bytes.

The [bank](../src/ground.ts) uses 60 m tiles. Outside the central turn, a distant tile uses 16 intervals per 60 m once its centre is at least 119 m away along the shore. Closer tiles use 100 intervals. Matching edges prevent gaps. The reflected view uses a separate narrow bank, omits road and vegetation details, and uses a long edge of 440 pixels on desktop, down from 510. Refraction covers the visible area below the horizon plus a margin at up to 72% of main resolution, previously 82%. [Weather and water](landscape.md) describe the sampling and reuse limits. [Lighting](../src/light.ts) reduces filtered environment samples on rough surfaces and depth comparisons on instanced foliage. The remaining work includes overdraw in foliage and filtered shadows on nearby buildings. The measurements combine all changes and cannot isolate the cost of individual shaders.

The full route is built in memory. The initial load includes the terrain and both cloud layers. A 128 × 72 offscreen HDR view near the final bend warms the shoreline materials and water passes before showing the courtyard. In play, the water pass begins 46 m before the last wall, and the reflection fades in from 34 m before it. The reflected view omits fine field details and reuses the previous texture between updates. Tiled ground, group distance tests, camera frustum culling and instancing control near-field work. This bounded approach avoids a network fetch at the bend. It does not stream an unlimited world or perform general occlusion queries.

The interactive [resolution budget](../src/budget.ts) caps the starting image at 2.07 million pixels on desktop and 0.92 million on touch. The camera requests two MSAA samples on hardware desktops above 80% scale. Slow frames reduce resolution in steps down to half scale or approximately 152,000 pixels, whichever floor is higher. Sustained pressure shortens the range of small vegetation, pebbles and their shadows. A GPU fence limits queued frames and hidden tabs suspend the loop. Simulation catch-up is capped at 200 ms, so playback will slow on very weak devices. The software measurements fall well below real-time speed. The encoded preview uses a separate clock.

## Consecutive riding frames

The second run uses the same 960 × 540 software setup with a 150 ms simulation step. This time the revised version ran first. The camera follows the descent and the turn from 96.00 to 107.85 seconds. A second stretch covers the lakeside grove from 125.00 to 130.85 seconds. Each stretch discards two warm-up frames, then keeps all consecutive frames with their rendering history. Every position, heading, pitch, speed and wind sample matched between builds. P95 uses the nearest-rank method. The combined row weights every frame equally. The step controls simulation time and can change how frequently the mirror is refreshed. These timings include the synchronous readback.

| Interval | Frames | Mean ms | Reduction | P95 ms | P95 reduction | FPS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Downhill and turn | 80 | 843.5 → 463.7 | 45.0% | 1081.3 → 543.6 | 49.7% | 1.19 → 2.16 |
| Lakeside grove | 40 | 1065.4 → 355.0 | 66.7% | 1202.5 → 404.0 | 66.4% | 0.94 → 2.82 |
| Combined | 120 | 917.4 → 427.5 | 53.4% | 1146.0 → 535.1 | 53.3% | 1.09 → 2.34 |

## Reproducing the images and film

Run the Portal development server in one terminal. In another terminal, run these commands from the package directory. Set `PORTAL` to the local origin without a trailing slash. Use a fresh directory for each revision. The scripts use the [review entry](../scripts/review.js), which supplies a controlled clock to the interactive renderer and reads its canvas without interface controls.

```sh
pnpm exec playwright install chromium
export PORTAL=http://localhost:5173
node scripts/profile.cjs
node scripts/profile.cjs --ride
node scripts/stills.cjs /tmp/dali-views
node scripts/capture.cjs /tmp/dali-film
node scripts/capture.cjs /tmp/dali-film audio
ffmpeg -framerate 24 -i /tmp/dali-film/%05d.jpg \
  -f s16le -ar 44100 -ac 2 -i /tmp/dali-film/wind.s16le \
  -af volume=10dB -c:a aac -b:a 160k \
  -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' \
  -c:v libx264 -crf 20 -preset medium -colorspace bt709 \
  -color_trc bt709 -color_primaries bt709 -movflags +faststart /tmp/Dali.mp4
```

The [image list](../scripts/stills.cjs) produces 38 views at 1920 × 1080. Supplying names after the output directory selects individual views. It integrates from the courtyard and permits an inspection pose or a head turn at the destination. The egret view also advances the encounter in two earlier draws. The first 33 numbers follow the [original shot list](original-prompt.txt). The paired review uses 28 views at matching simulation times and poses. They are 01, 03–04, 07, 10–28 and 34–38. The final five are additional inspections.

| Views | What to check |
| --- | --- |
| 01–06 | Court, cloth, flowers above white plaster, shade, gate and cloud elevation |
| 07–10 | Old tree and parked roadster, mechanics, rider and lane |
| 11–12 | Approach at 94.50 s and the gap just before the left wall ends at 99.71 s |
| 13–14 | First clear sightline through the gap at 100.21 s, then the last right wall clears at 101.32 s |
| 15–17 | Open horizon at 102.71 s, silver track at 104.65 s and bending reeds at 108.34 s |
| 18–21 | Tree shade, dense plants, side view and farms |
| 22–25 | Parked bicycle, shallows, moored skiff and takeoff |
| 26–28 | Cloud shadow, relighting and seated view |
| 29–33 | Dog, workshop, well, approach to the jetty and unloaded freewheel |
| 34–38 | Eaves, canopy, reed bed, shoreline and moorings |

The [video script](../scripts/capture.cjs) maps 318 simulation seconds into 82 seconds and samples 1,968 actual WebGL frames at 1280 × 720. The complete route stays in order. The long walk and middle ride are accelerated more than the turn and the mounting sequence. Look for the bicycle around 21 s, the opening onto Erhai around 32–39 s, the pier around 69 s and the moving shade during the final ten seconds. The stereo sound uses the scene's Web Audio mixer scheduled against the same timeline, with a bell strike at simulation second 87. No music or field recording is embedded.

For parallel capture append a zero-based part number and a total part count to the image command. Run every part once, then make the audio once. Each process integrates from the start and warms six preceding rendered frames. Existing frames are skipped when resuming. Minor differences in exposure, cloth or wildlife state can occur at part boundaries. Run a single uninterrupted process to keep all temporal history.

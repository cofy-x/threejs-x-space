# Browser review and reproduction

## Test setup

The review used Chromium 156.0.8078.4 on Linux with ANGLE Vulkan SwiftShader, Playwright 1.66.1 and Three.js 0.177.0. Both the desktop and touch tests ran on a CPU renderer. The touch viewport emulates a phone. Physical GPUs, phones and Safari remain unmeasured. The frame times below include software rasterization. They cannot predict hardware performance.

The production walkthrough used the portal at `/threejs-x-space/` and the experience at `/threejs-x-space/experiences/hong-kong`. Tests covered the following paths.

- Load the portal and enter the first featured experience at 1280 × 720 and 390 × 844. Check the canvas and document widths. Drag the desktop view, walk with keys and use the touch stick and a separate look gesture. Rotate the touch viewport to 844 × 390 during the ride.
- Test the guide, manual takeover, volume, radio, umbrella, reduced motion, pause, resume, hidden controls, fullscreen where available, taxi shortcut and reset. Leave the portal and return. Check the reload prompt with WebGL disabled.
- Open the exported HTML with networking disabled. Check startup, sound, controls, boarding, looking around and reset. Review the tram, arrival, door and promenade in the capture sequence.
- The test machine had no installed speech voices. Separate tests with substituted voice lists confirmed that the scene skipped speech for empty lists and remote-only Cantonese voices. It selected local `yue-HK` or `zh-HK` entries when available. The pronunciation on systems with these voices remains untested.

The [simulation tests](../tests/journey.test.mjs) cover waiting at the kerb, continuous boarding, manual and guided paths, the red light stop, optional exit, resuming the walk around obstructions, view limits, reduced motion and resolution recovery. Additional samples resumed the guide at 790 positions around the alley and 3,834 on the promenade. The last run had no steps outside the collision bounds.

The [visibility test](../tests/visibility.test.mjs) checks that alternating camera directions, empty selections and detail thresholds preserve instance colour and position. It also checks that repeated selections avoid a redundant upload.

## Measurements

The previous version and the revised scene ran in the same Chromium environment. Each version ran twice, in alternating order, with no other capture jobs in flight. The [review script](../scripts/capture.cjs) requests a 1280 × 720 buffer, refreshes all applicable reflections and reads one pixel per frame to wait for completion. Each view received two warm-up frames and six measured frames per run. Camera position, orientation and simulation time matched between runs. Three.js counters on the final frame include additional render passes.

| View | Original ms | Revised ms | Revised FPS | Calls before → after | Triangles before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Awning | 695.9 | 531.5 | 1.88 | 313 → 245 | 463,346 → 312,440 |
| Service alley | 658.4 | 501.0 | 2.00 | 316 → 265 | 437,852 → 279,236 |
| Pickup | 561.4 | 382.4 | 2.62 | 268 → 210 | 460,266 → 244,594 |
| Passenger | 774.9 | 536.8 | 1.86 | 451 → 352 | 592,142 → 349,422 |
| Tram | 604.9 | 376.7 | 2.65 | 294 → 219 | 574,864 → 385,700 |
| Promenade | 122.2 | 87.0 | 11.50 | 40 → 41 | 159,372 → 170,470 |

With equal weight per view, mean frame time fell from 569.6 to 402.5 ms (29.3%). Mean draw calls fell from 280.3 to 222 (20.8%) and triangle submissions from 447,974 to 290,310 (35.2%). The promenade now draws more triangles because it has little street geometry to cull and rain uses tapered quads. The peak sampled texture count increased from 35 to 37. The extra textures store wall detail and glass relief.

### Adaptive rendering

The standalone files ran without external assets in separate browser contexts at device scale 1. A WebGL fence limits outstanding work. Measurements use time between submissions 12 and 28 with the camera under the awning. Each pair settled at the same drawing buffer dimensions. Submission rates depend on browser scheduling and may differ from displayed frame rates.

| Viewport | Adapted buffer | Original interval | Revised interval | Original → revised submissions/s |
| --- | ---: | ---: | ---: | ---: |
| 1280 × 720 | 640 × 360 | 328.4 ms | 182.0 ms | 3.05 → 5.49 |
| 390 × 844 touch | 265 × 574 | 285.2 ms | 126.4 ms | 3.51 → 7.91 |

In separate production portal tests the first submission took 1.20 s at 1280 × 720 and 1.16 s at 390 × 844. These times include localhost navigation, module loading, scene construction, light baking and submission to the WebGL queue. Display can take longer. With the portal header visible, the adapted buffers measured 640 × 336 and 274 × 555 respectively.

The largest measured load is inside the moving taxi. The street and its reflection, rear camera, copy of the lit frame and refractive glass all overlap here. The sky and water view has much less street geometry. The [adaptive budget](../src/budget.ts) caps the desktop at about 2.07 million pixels and touch at 0.92 million. A fence prevents a backlog of unfinished frames. The road mirror uses 41% of each desktop axis and 33% on touch, down from 55% and 40%. It normally updates on alternate walking frames and every seated frame. Under sustained pressure it updates every third frame. The rear mirror uses every fourth seated frame. Detail and reflection continuity drop on slower devices.

The largest authored texture is the 2048 × 2048 shop atlas at 700,358 bytes on disk, about 16 MiB as RGBA8 before mipmaps. Vehicle graphics range from 256 × 64 to 2048 × 256. At 1280 × 720 one full RGBA16F colour target uses about 7.03 MiB. The light volume uses 1.22 MiB. The separate 480,429-byte MP3 loads on audio activation. The portal poster is a 192,336-byte WebP. The production build warns about the shared Three.js chunk exceeding 500 kB.

## Camera review

The first 25 stills follow the [24 requested views](prompt-production.md), with two frames at position 15. Eight more views cover close details. The 33 pairs use identical camera instructions and simulation times. Each image is a direct 1920 × 1080 browser render with the controls hidden. The comparison preserves the full frame.

| Frames | Visual checks |
| --- | --- |
| 01–04 | Awning clearance, café, first steps in rain, overhead lettering |
| 05–08 | Puddles, passing taxi, service lines, downhill view |
| 09–12 | Headlights, kerb stop, opening rear door, entry and cabin lamp |
| 13–16 | Side glass, driver, wet and swept windscreen, changing cabin light |
| 17–20 | Red light, tram, first glimpse of the ferry, clearing stroke |
| 21–24 | Waterfront, railing, departing taxi and moving ferry |
| 25–28 | Diner with chopsticks, café worker, pedestrian and driver |
| 29–32 | Record shop through wet glass, upper floors, cinema and kerb reflections |

The previous video review adjusted the warm and cool light balance, suppressed invalid highlights in the glass and mirror passes, reframed the passenger view and corrected a mismatch in the offline audio replay. That replay takes the passenger state directly from each video frame. The closed cabin is about 8 dB quieter than the street in the inspected samples. The two bell attacks precede the tram crossing.

The people have simplified geometry and repeated animation cycles. Reflections can lose detail at the road grade transition or screen edges. Rain shelter uses approximate volumes, and the glass combines a repeating relief texture and analytic flow. Traffic follows staged paths. The skyline compresses distance. The camera uses local optical effects without full velocity-buffer motion blur or gaze-controlled focus.

## Reproducing captures

Run the portal development server in one terminal as described in the [package guide](../README.md). Use a separate directory for Playwright and captures. The following commands run from the workspace root in a second terminal. Adjust `REVIEW_URL` for a different port. Set `CHROMIUM` to use an existing Chromium executable.

```sh
mkdir -p /tmp/last-fare-tools /tmp/last-fare
npm install --prefix /tmp/last-fare-tools playwright@1.66.1
/tmp/last-fare-tools/node_modules/.bin/playwright install chromium
export NODE_PATH=/tmp/last-fare-tools/node_modules
export REVIEW_URL=http://localhost:5173
capture=packages/experience-hong-kong/scripts/capture.cjs
node "$capture" /tmp/last-fare profile
node "$capture" /tmp/last-fare stills
node "$capture" /tmp/last-fare details
node "$capture" /tmp/last-fare frames 0 1140
node "$capture" /tmp/last-fare audio
```

The frame range has an inclusive start and exclusive end. Disjoint ranges can run in separate processes. Run audio after all frame logs are present. The 76 s edit compresses 150 s of scene time and uses fixed simulation steps with 15 output frames per second. This allows a software renderer to produce a continuous preview. It is a rendering of the interactive scene and does not measure interactive frame rate. Web Audio uses some randomized impacts, so individual sounds can differ between captures.

```sh
ffmpeg -framerate 15 -i /tmp/last-fare/frames/%04d.jpg \
  -f s16le -ar 48000 -ac 2 -i /tmp/last-fare/street.s16le \
  -vf 'scale=in_range=full:out_range=tv,format=yuv420p' \
  -af 'afade=t=in:d=0.3,afade=t=out:st=74:d=2' \
  -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 192k \
  -movflags +faststart /tmp/last-fare/preview.mp4

ffmpeg -i /tmp/last-fare/01-Shelter.jpg -vf scale=1440:-2 \
  -quality 87 /tmp/last-fare/hong-kong.webp
```

Review the poster before copying it to `apps/portal/public/hong-kong.webp`. The screenshots and video are delivery artifacts and remain outside the repository.

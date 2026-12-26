# Replaying and checking the walk

## Camera and audio capture

Start the [authoring server](rendering.md#rebuild-surfaces-and-light). In another terminal in `packages/experience-suzhou`, use a Python environment with Playwright and Chromium. The [capture driver](../scripts/capture.py) opens a [review page](../scripts/review.html) running the actual scene, input integrator, HDR pipeline, reflection cameras and water history. There is no camera cut in the movie. Stills can override the final pose to look at nearby objects or linger on the bridge.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
out=$(mktemp -d)
python3 scripts/capture.py "$out/views"
python3 scripts/capture.py "$out/frames" --frames 0 3240
ffmpeg -start_number 10 -i "$out/views/%02d.jpg" -vf 'scale=1120:-2,tile=1x7:padding=6:color=0x101b1c' -frames:v 1 -q:v 2 "$out/bridge-sequence.jpg"
```

The script prints draw calls and submitted triangles per frame. The 22 stills are 1920 × 1080. Shots 01–09 study the lane, plaster, roofline, first view, canal, slate, breakfast shop, rain and bridge entrance. Shots 10–16 show the vessel going under the bridge, in time order from the crest. The empty view samples the crest before the guided walker arrives. Shots 17–18 show the west landing and shallow treads. The last four revisit the boat, kitchen, wake and lane mouth.

The movie renders 135 seconds at 24 samples per second, 1280 × 720, without HUD or multisampling. The camera uses fixed time steps. Separate half-open ranges can be captured in parallel. Starting a range simulates the history, then renders up to 23 preceding frames to settle exposure. This may produce slight luminance differences at a join. The frame count measures exported playback time. Browser speed is measured separately below.

Open [the offline audio page](http://127.0.0.1:18302/scripts/soundtrack.html). When the button becomes available, save `walk.s16le`. [The audio driver](../scripts/soundtrack.js) renders 48 kHz stereo PCM with the same walker, blade positions and mixer. Individual droplets and other incidental sounds vary by take. To encode the preview with FFmpeg, run the command below, adjusting the download path as needed.

```sh
ffmpeg -framerate 24 -i "$out/frames/%05d.jpg" -f s16le -ar 48000 -ac 2 -i "$HOME/Downloads/walk.s16le" \
  -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k \
  -af 'volume=8dB,afade=t=in:d=0.5,afade=t=out:st=133:d=2' -movflags +faststart -shortest "$out/walk.mp4"
```

## Browser measurements

These are local headless Chromium results with ANGLE Vulkan **SwiftShader software rendering**. The touch case uses browser emulation. Hardware GPU frame rates, thermal behavior on a phone and network loading over the public internet remain unmeasured.

The production page was loaded directly from a loopback server in a fresh browser context per size. The first fence marks GPU submission. The second fence follows the initial wait for rendering and the next submission. Neither measures exact display latency. After starting Auto walk, 16 consecutive submission intervals were timed in the opening lane after three warm-up frames. The renderer waits for the previous fence before submitting again.

| Viewport at DPR 1 | First / second submission | Moving buffer | Moving fps | Draw calls | Triangles |
| --- | --- | --- | ---: | ---: | ---: |
| 1360 × 810 desktop | 2.28 / 5.70 s | 521 × 292 | 6.20 | 108–235 | 240,009–410,664 |
| 390 × 844 touch | 2.30 / 4.10 s | 274 × 555 | 6.57 | 102–194 | 226,077–396,416 |

For a second comparison the review page rendered a fixed 960 × 540 frame, refreshing each visible mirror. Counts include all passes and repeated geometry. The speed column includes six synchronous JPEG readbacks and is useful for comparing views on this host.

| View | Calls | Triangles | Captures per second |
| --- | ---: | ---: | ---: |
| Lane at 0 s | 239 | 410,870 | 1.35 |
| Bridge at 60 s | 445 | 551,367 | 1.78 |
| Approaching boat at 79 s | 459 | 595,901 | 1.73 |
| West landing at 134 s | 844 | 1,183,170 | 1.36 |

The 22 WebP files total 8,971,746 bytes including 817,928 bytes for both light maps. The two opt-in MP3s total 677,442 bytes. These are encoded file sizes. The renderer also allocates decoded maps, procedurally drawn atlases, geometry, depth and half-float targets.

The biggest costs are multiple draws of foliage and roof geometry, mirror fill and the full-screen camera pass. Batching and separate reflected-frustum tests lowered the 79 s comparison from 678 calls to 459. The start lane omits the canal reflection. Most crest views skip the paving reflection. The canal mirror stays current near the boat. Distant reflections can update on alternating frames at reduced resolution. [Resolution control](../src/render/budget.ts) limits touch rendering to 920,000 pixels and desktop to 2,073,600. Mirror widths are 50% and 69% of the corresponding main target for water, 36% and 48% for paving. After movement settles the renderer uses at least 80% per axis of the capped dimensions.

## Acceptance checks

The [walking tests](../tests/walk.test.mjs) cover both directions, takeover, collision bounds and returning to the route from the docks. [Bank tests](../tests/banks.test.mjs) cast rays into the actual steps and both undersides. [Boat tests](../tests/boat.test.mjs) sample 226 configurations and verify that the wake remains after the vessel moves. The smallest measured clearance against the conservative arch profiles was 1.096 m.

Browser review covered the production route and gallery link, portrait and landscape touch controls, keyboard and drag input, manual takeover, audio activation and volume, pause and resume, resetting, reduced motion, umbrella, lens drops, hiding controls and fullscreen. Disabling WebGL shows a fallback. Context loss offers a reload that restarts the walk. After Rain and River Steps also loaded and entered Auto walk with the shared camera. Inspect the actual image at the landing as well as the crest. The parapet can hide the hull from above while the landing still reveals the scull and its disturbance.

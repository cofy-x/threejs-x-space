# Validation and capture

## What was reviewed

Playwright Chromium on Linux ran the production route at 1280 × 720 and with touch emulation at 390 × 844 and 844 × 390. The Portal card was checked at 1440 × 900 and on the narrow viewport. Clicking or tapping the card reached the Shanghai experience under the Pages prefix. The unsupported context check returned an explanation and a reload button. The standalone HTML was opened using a file URL in an offline browser context with ambient sound enabled and no external requests.

Production checks covered keyboard movement and turning, Shift, mouse drag, touch steering and look, taking over a walk, reset, sound, volume, reduced motion, pause, resume, hiding controls, fullscreen where supported and rotation. The review page also exercised the bell, all fan states, radio, sitting and standing, followed by the walk and portrait homecoming. A local Chinese voice was unavailable in this Chromium session. The audible review covered the Web Audio mix only. No hardware GPU, physical phone, Safari or WebXR measurements were taken.

The [walk tests](../tests/walk.test.mjs) cover the route, rejoining, the moving bike, input takeover, limits and prompts. [Rig tests](../tests/life.test.mjs) check wrists, wheels, foot contact, the look up and parking. [Budget tests](../tests/budget.test.mjs) check buffer dimensions and sustained load. Run these and the workspace checks as described in the [README](../README.md).

## Frame measurements

The review renderer used ANGLE Vulkan with SwiftShader Device (Subzero) at 1280 × 720. Each row uses two warm-up frames and eight timed frames, with the final frame's Three.js counters. The timer includes a synchronizing one-pixel readback and excludes JPEG encoding. Calls and triangles include the shadow, reflection, main and post passes. The texture count grows as new materials enter view. The fixed review pass forces reflection updates, uses a 3072² shadow map, disables MSAA and bypasses resolution adaptation.

| View | Mean ms | Frames/s | Calls | Triangles | Resident texture objects |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 Passage | 661.6 | 1.51 | 621 | 1,012,842 | 51 |
| 08 Kitchen | 617.6 | 1.62 | 413 | 802,700 | 55 |
| 14 Bicycle on cotton | 733.1 | 1.36 | 741 | 1,177,122 | 61 |
| 19 Chair | 702.2 | 1.42 | 635 | 1,038,802 | 66 |

In a separate localhost production run, the first submitted frame fence was observed 2.16 s after desktop navigation and 2.21 s on emulated touch. The next fence was at 5.78 and 4.68 s respectively, including work queued on the software renderer. Seven subsequent inter-frame intervals during automatic walking averaged 533 ms on desktop and 407 ms with touch emulation. Timing depends on host load and view. These CPU results are too slow for smooth interaction. A hardware-accelerated browser is recommended. The exported film uses a fixed simulation clock.

The 18 WebP inputs total 8,397,374 bytes. The mono MP3 adds 243,117 bytes. A rough RGBA8 estimate for the WebPs including mipmaps and the repacked probe texture is 133 MiB. This includes 14.06 MiB of probe voxels. It excludes framebuffers, geometry, generated maps, temporary decoding and any driver duplication.

The most expensive sampled view combines the animated canopy, laundry, actor and bicycle with repeated geometry passes and per-pixel shadow filtering. [Batches](../src/world.ts) group fixed parts in 9 m sections. Distance culling trims small hardware first. The [frame budget](../src/render/budget.ts) limits the initial image to 2,073,600 pixels on desktop and 920,000 on touch. Fence feedback trims active resolution and disables multisampling when scaled. Sustained frame times above 54 ms at low resolution also reduce shadow size from 3072 to 2048 or from 1536 to 1024 on touch. A full-size image with sustained headroom restores the larger map.

## Review sequence

The camera list is in [capture.cjs](../scripts/capture.cjs). It uses X, S = −Z, yaw and pitch in radians, followed by optional event age and eye height. A single frame cannot convey the direction of wind or the order of the reveal. For that check also watch seconds 38–62 of the walk.

| Still | Check |
| --- | --- |
| 01–03 | Gate, threshold, sunlit lane and the shift in exposure |
| 04–06 | Roof wires and washing, brick and hardware, bicycle |
| 07–09 | Side lane, open kitchen, wet paving and reflected sky |
| 10 | Plane tree, branches and filtered light |
| 11 | Backlit sheets at rest |
| 12 | Gust lifting the hems and revealing wet concrete |
| 13 | Reverse side, clips and small folds |
| 14 | Wheels, arms and head on the deformed cotton |
| 15 | Father emerging from the right edge |
| 16 | Glance toward the opening casement |
| 17 | Parking and kickstand |
| 18–20 | Fan, seated view and reverse long view |
| 21–23 | Rear view of the moving roadster, alternative entry and upward view |

During iteration a low branch obscured the wheel, stray lines crossed the laundry and a premature glimpse of the rear wheel weakened the reveal. Adjustments to branch clearance, wire routing and guided gaze were reviewed in sequence. The viewer remains free to see the approach earlier by walking around the pole. The actor already walks the bicycle when he enters. For geometry and timing see [The return home](life.md) and [Wind, cotton and plane trees](wind.md).

## Reproduce the capture

Run the following from this package. Playwright is a local authoring dependency. The Portal runs without it.

```sh
npm install --prefix /tmp/shanghai-review playwright@1.66.1
/tmp/shanghai-review/node_modules/.bin/playwright install chromium
../../apps/portal/node_modules/.bin/vite --port 5197
```

Keep that server running. In a second terminal in the package directory, run the commands below. Set `REVIEW_URL` to the server's scripts directory, including the trailing slash, if using a different port.

```sh
export NODE_PATH=/tmp/shanghai-review/node_modules
out=/tmp/shanghai-film
node scripts/capture.cjs "$out" profile
node scripts/capture.cjs "$out/stills" stills
node scripts/capture.cjs "$out/frames" frames 0 2208
node scripts/capture.cjs "$out" audio
ffmpeg -framerate 24 -i "$out/frames/%05d.jpg" -f s16le -ar 48000 -ac 2 -i "$out/walk.s16le" \
  -c:v libx264 -threads 16 -crf 21 -preset medium -vf 'scale=out_color_matrix=bt709,format=yuv420p' \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -af volume=5dB \
  -c:a aac -b:a 192k -movflags +faststart "$out/Shanghai-1996.mp4"
ffmpeg -start_number 10 -i "$out/stills/%02d.jpg" -vf 'scale=640:-2,tile=2x4' \
  -frames:v 1 -q:v 2 "$out/homecoming.jpg"
```

The [review page](../scripts/review.html) starts the actual renderer without the Portal controls. The frame driver advances physics and the camera at 24 Hz, drawing 2,208 frames at 1280 × 720. For shorter samples use zero-based start and exclusive end indices. A split run simulates the earlier path and draws twelve preroll frames for exposure. The [soundtrack page](../scripts/soundtrack.html) uses a 48 kHz stereo offline context for the same 92 seconds. Neither page is a production entry. Rendering wall time is independent of playback duration.

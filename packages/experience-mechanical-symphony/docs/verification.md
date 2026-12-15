# Reviewing OPUS

The exhibition was checked on 15 December 2026 on Linux with a Xeon 6982P-C CPU, Chromium 156.0.8078.4, Playwright 1.64.1 and WebGL 2 through ANGLE and Mesa llvmpipe. The main frame measurements used 24 llvmpipe threads under Xvfb. All graphics measurements on this page reflect software rendering. Additional browser visits used Chromium with SwiftShader, Firefox 157.0 and WebKit 27.2. Touch layouts used emulation. Physical phones, hardware GPUs and Safari on Apple hardware remain unverified.

## Repeat the review

From the repository root with Node 24.16.0, pnpm 11.5.1, Blender 5.2.5 LTS, FFmpeg 6.1.1 and Python 3.12.3, install the locked workspace, run the [repository checks](../README.md#checks) and install Chromium.

```sh
pnpm install --frozen-lockfile
pnpm --filter @threejs-x-space/experience-mechanical-symphony exec playwright install chromium
```

Keep two servers running in separate terminals. The development server exposes the same renderer for offscreen measurements and photography. The production preview serves the built Portal at `/threejs-x-space/`. Build before starting the preview.

```sh
pnpm --filter @threejs-x-space/portal dev --host 127.0.0.1 --port 5177 --strictPort
```

```sh
pnpm --filter @threejs-x-space/portal preview --host 127.0.0.1 --port 4177 --strictPort
```

Start a third terminal in `packages/experience-mechanical-symphony`. The [browser helper](../scripts/browser.mjs) defaults to headless Chromium. For this Linux configuration start a shell under `xvfb-run -a bash` and set `export OPUS_GL=mesa LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=24` there. For other local ports set `OPUS_ORIGIN` to the development origin and `OPUS_SITE` to the production URL including the base path. Keep output outside the checkout. Run each timing pass on its own.

```sh
out="$(mktemp -d)"
node scripts/visit.mjs "$out"
node scripts/interact.mjs "$out/interaction"
node scripts/assembly.mjs "$out/assembly"
node scripts/conduct.mjs "$out/conduct"
OPUS_SIZE=1280x800 node scripts/live.mjs "$out/live.json"
OPUS_TEMPO=60 node scripts/live.mjs "$out/slow.json"
OPUS_TEMPO=180 node scripts/live.mjs "$out/fast.json"
for quality in high balanced performance
do
  OPUS_QUALITY="$quality" node scripts/rehearsal.mjs "$out/rehearsal-$quality.json"
done

node scripts/storyboard.mjs "$out/cameras"
node scripts/v12/reveal.mjs "$out/reveal"
OPUS_PORTRAIT=1 node scripts/storyboard.mjs "$out/cameras"
node scripts/parts.mjs "$out/parts"
OPUS_PORTRAIT=1 OPUS_SPREAD=1 OPUS_TIME=3.65 node scripts/parts.mjs "$out/parts"
OPUS_SPREAD=0 OPUS_TIME=0 node scripts/parts.mjs "$out/closed"
node scripts/radiance.mjs "$out/radiance.json"

export OPUS_SAMPLE_COUNT=18
OPUS_QUALITY=high OPUS_SIZE=1440x900 OPUS_CYCLES=3 node scripts/profile.mjs "$out/high.json"
OPUS_QUALITY=balanced OPUS_SIZE=390x844 OPUS_CYCLES=1 node scripts/profile.mjs "$out/balanced.json"
OPUS_QUALITY=performance OPUS_SIZE=844x390 OPUS_CYCLES=1 node scripts/profile.mjs "$out/performance.json"
```

For the [additional browser passes](../scripts/engines.mjs), install Playwright's `firefox` and `webkit` browsers alongside Chromium. Use an active desktop session or Xvfb. Firefox needs an audio output, which can be a local PulseAudio null sink. The commands below start from the same shell. Clearing `OPUS_GL` selects headless Chromium with SwiftShader on the review machine.

```sh
node scripts/engines.mjs "$out/browsers" firefox
OPUS_TOUCH=1 node scripts/engines.mjs "$out/browsers" webkit
OPUS_GL= node scripts/engines.mjs "$out/browsers" chromium
OPUS_LIMITED=1 node scripts/engines.mjs "$out/browsers" chromium
```

### Local document

Build the [single-file edition](../README.md#single-file-edition) into a new temporary folder. No Vite server is involved in these visits. Run the following in the package directory using the same browser configuration as above. The subshell keeps subsequent tests on the production server.

```sh
(
  export OPUS_HTML="$out/OPUS.html"
  node scripts/standalone.mjs "$OPUS_HTML"
  node scripts/engines.mjs "$out/local" chromium firefox
  OPUS_TOUCH=1 node scripts/engines.mjs "$out/local" webkit
  node scripts/live.mjs "$out/local/performance.json"
  node scripts/conduct.mjs "$out/local/direct"
)
```

The [test harness](../scripts/browser.mjs) disables the network and checks for requests beyond the document and its in-memory URLs. A fresh load of a single study should consume one embedded GLB and leave the other five packed. The moving visit opens the file without a fragment, checks the index previews, enters Pulse through the index and uses browser history to return to the prologue. Returning to Breath should reuse the same local file bytes.

## Production visit

- [Routes and controls](../scripts/visit.mjs) passed at 1920 × 1080, 1440 × 900, 390 × 844 and 844 × 390. The two smaller sizes use touch, mobile layout and device scale factor 2. The Portal preview requested zero GLBs. The prologue requested only Breath. The six studies and Finale opened directly, each with one canvas. Both old fan routes kept the custom query field and fragment. The new `.html` entry also resolved. Static output checks covered both path forms for all eight names. A separate smoke test opened the six other Portal experiences and found their canvases without browser errors.
- The same visit used reduced motion, keyboard stepping, the chapter index, a manual quarter-turn, hide and restore, full screen, sound, the quality selector and lens switch. It exercised a forced WebGL context loss and restoration, then aborted a model request and successfully retried. A separate test returned HTTP 404 for a chapter module during a change of instrument. Reload chapter reopened the same address with the new code. A second pass checked this path at 1440 × 900, 390 × 844 and 844 × 390. Holding a model request for 5.7 seconds also tested the inactivity timer. Controls stayed visible after the model arrived, faded and returned on pointer movement. [Conductor tests](../scripts/conduct.mjs) also covered a browser without WebGL 2.
- [Direct manipulation](../scripts/interact.mjs) passed all 18 combinations of six mechanisms and three layouts. The input targeted the fan, crank pulley, crown, reel, loom wheel and winding key on the canvas. It also covered speed changes, pause and step, travel and part inspection, winding, card or pin edits and a 3840 × 1760 fabric download. Desktop input used the mouse. Mobile input dispatched touch sequences. A separate test advanced the silent page clock past the end of the watch and music-box reserves. Both stopped and requested the correct winding control on desktop and portrait layouts. One turn of the crown restored a displayed 4% and one turn of the key restored 17%. Both resumed. This time jump was confined to the reserve test.
- [Disassembly and return](../scripts/assembly.mjs) completed the eight-second tour for every instrument with the mechanism stopped at time zero. It captured five canvas images per tour. After allowing for camera settling, the mean absolute change per RGB channel from the starting frame was at most 0.056 on a 0–255 scale across all six studies at a 96 × 60 comparison size. At full separation it ranged from 18.7 to 45.2. Automatic tracing then advanced from the first part to the next. Hold and Previous part returned to the first selection.
- An earlier run left Weave 13.54 RGB levels off after a return to the same position. The camera had stopped before exposure reached its target. The [meter](../src/stage/optics.ts) now uses the existing image buffers to converge over 420 ms of render time before it goes idle. The test requires a return within one level on average. It also checks that separation changes the picture by more than three levels.
- Photo downloads measured 3840 × 2160 and 2160 × 3840. At 1440 × 900 and 390 × 844 the conductor tests held the intake past the cut at 12 seconds, then recovered the V12. They exercised wheel, swipe, pinch, pan, mute, solo, tempo and resume. Four comparisons of the exported pictures with their viewfinder crops gave RGB correlations from 0.9632 to 0.9916. Differences include the higher resolution and independent settling of exposure and focus.

### Browser compatibility

- At 1024 × 700 in Firefox and Chromium with SwiftShader, and at 390 × 844 using WebKit touch input, the seven direct entries each displayed a single WebGL canvas. The checks sampled luma contrast, started audio, played, paused and muted. They also changed the cut angle for each mechanism and soloed the music box in the finale.
- A fourth pass on Chromium disabled both `EXT_color_buffer_float` and `EXT_color_buffer_half_float`. The initial test left the watch nearly black because the PMREM pass could not attach a half-float render target. The [CPU reflection fallback](../src/stage/reflections.ts) preserves the original HDR lighting for sampling. The fallback stores both image plates in sRGB to reduce banding behind the V12. Texture reads return linear values to the lens. All seven visits returned zero GL errors after the fix. These are simulated capability limits.
- Linux Firefox initially left the Web Audio context suspended on a host without an audio device. The successful Firefox pass used a temporary stereo sink. The limited Chromium pass separately withheld the first audio start, verified the timeout notice and successfully activated sound on retry. The listener can still operate the exhibition with no audio.

### Offline browser results

A separate [single-file build](../scripts/standalone.mjs) packed 48 files into a 65,672,112-byte document. All 21 direct visits in Chromium, Firefox and WebKit passed offline. Each non-concert entry left five models packed. The chapter index, moving Pulse opening and browser history also worked in all three engines. The visit back to the prologue reused the first model's bytes. The Portal keeps its normal on-demand transfers.

On the same software renderer, a cold Chromium visit to the offline finale reached the end in 120.145 wall seconds. It registered 1,888 animation callbacks, all 39 camera cues and 3,860 scheduled strikes with no loading pause. The maximum strike error was 2.9025 ms after subtracting the intentional 8 ms offset. This pass shared the machine with frame capture. The separate camera tests produced four 4K PNGs, with finder correlations of 0.9635–0.9916.

## Camera and asset review

- [Storyboards](../scripts/storyboard.mjs) sampled each opening at 25 positions and each of 39 concert shots at its first, middle and last frame in two orientations, giving 534 views. [Part sheets](../scripts/parts.mjs) checked each of the 71 selectable groups in situ and alone in three configurations. All 426 renders passed the geometry and image-contrast checks. These checks detect empty shots. They cannot prove clearance between arbitrary surfaces.
- [Radiance](../scripts/radiance.mjs) read linear values from the resolved half-float plate before lens processing. Across 234 frames at 672 × 378 and 390 × 844 the largest RGB component was 27.609375 and there were no nonfinite pixels. The check caught an earlier concentrated glint on the automaton that contaminated the bloom pyramid.
- [Blender comparison exports](blender/README.md#export-a-comparison-copy) reopened copies of all six compressed scenes in clean background sessions. Geometry checks and strict byte comparisons passed for the six runtime transfers and their exported maps. The six studio panoramas, three shared finish maps, four film prints, six index prints, two entrance plates and Portal cover also matched their separately regenerated files. A second test used a scratch package without the six Blender sources or their room transfers. Running `--rebuild` produced matching object and animation inventories. All 23 exported files matched the originals byte for byte. Blender container metadata can change on save. Keep the same toolchain for byte comparisons.
- [Source inventories](../scripts/inspect_source.py) found 8,242 objects in the six editable files. Samples at 25 frames per file gave 205,425 finite world transforms, with 4,929 objects changing from their starting transforms. The object driver and external dependency checks passed. The [studio generator](blender/README.md#rebuild-the-camera-scenes) reopened 55 numbered camera scenes with automatic script execution disabled. Two independent sets of 640 × 360 proofs at six samples had identical decoded RGB pixels in every view. All 55 final Cycles photographs were rendered at 3840 × 2160 with 96 samples. Correlation against the corresponding small proof after area reduction was at least 0.9506.

### Pulse at the cam covers

A frame-by-frame review of the [overture](performance.md#film-all-six-openings) found a sudden change in visibility as the red cover began to fade. A [two-pass dissolve](v12.md#through-the-cam-covers) now holds the pose, lens and mechanical time constant across both passes. After resampling the decoded 1080p film to 320 × 180 and converting its luma to full range, the change in average brightness at frame 994 fell from 21.94 to 0.28 levels on a 0–255 scale. Mean absolute pixel change fell from 35.89 to 14.51. The camshaft is moving through those frames.

The [live regression](../scripts/v12/reveal.mjs) samples 35 positions per quality setting at 960 × 540. Priming both views on the first opening frame eliminated shader links at the transition on this host. The High and simulated 8-bit Performance runs used four temporary textures during the dissolve. Counts returned from 14 to 10 and from 12 to 8 respectively. Closing the display during a transition released all geometries and textures in both runs. The extra draw still costs time while the views overlap.

## Frame measurements

The [fixed-resolution test](../scripts/profile.mjs) uses the [exhibition renderer](../src/stage/projection.ts) through a [development harness](../scripts/review.js) at one drawing pixel per viewport pixel. It runs three warm-ups and 18 moving full-view frames starting at five mechanical seconds. Every frame ends with a synchronous one-pixel read to wait for queued WebGL work. The frame rate is 18 divided by total elapsed seconds. The median column uses the upper middle sample. With 18 samples the reported 95th percentile is the maximum. This deliberately includes the readback cost and excludes model download, first compilation, React and adaptive scaling. Treat each row as a specific workload. Resolution, aspect and quality all change across the three passes.

### Transfer and draw cost

Byte counts include one GLB and all other image and binary payloads used by that isolated study. The latter include the active HDR, the three shared finishes, point paper for Weave and only the current film atlas for Light. Vite URL modules are excluded. Repeated shared finishes count in each independent page. The [asset register](../ASSETS.md) counts unique files and optional prints separately. Calls and triangles below include shadow and lens passes. They represent submitted work, so the same surface can count several times. Texture counts include render targets.

| High · 1440 × 900 | GLB bytes | Other data bytes | Calls | Triangles | Textures | Geometries | Median ms | P95 ms | fps |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Breath | 4,431,136 | 1,745,567 | 206 | 629,569 | 13 | 170 | 154.8 | 184.1 | 6.3 |
| Pulse | 6,230,188 | 1,420,958 | 243 | 729,539 | 10 | 156 | 164.9 | 172.6 | 6.0 |
| Time | 5,314,280 | 2,215,474 | 241 | 822,026 | 15 | 145 | 160.4 | 168.0 | 6.2 |
| Light | 8,212,580 | 1,992,410 | 237 | 751,235 | 13 | 173 | 181.5 | 187.4 | 5.5 |
| Weave | 4,800,632 | 2,258,053 | 256 | 683,335 | 14 | 220 | 289.7 | 328.2 | 3.4 |
| Life | 7,405,604 | 2,184,688 | 383 | 1,180,807 | 16 | 245 | 251.4 | 257.3 | 4.0 |

The [section seal](../src/stage/inspection.ts) draws the clipped stock again for the two winding-count passes. Its cost can exceed that of a normal frame considerably. These per-view snapshots use the High setting, macro at 5.1 seconds and separation and cut at 0.425 seconds.

| Study | Macro calls | Exploded calls | Section calls | Section triangles |
| --- | ---: | ---: | ---: | ---: |
| Breath | 187 | 254 | 573 | 1,914,739 |
| Pulse | 232 | 269 | 612 | 2,770,706 |
| Time | 220 | 239 | 523 | 1,699,307 |
| Light | 156 | 203 | 482 | 1,478,255 |
| Weave | 9 | 257 | 518 | 1,320,177 |
| Life | 257 | 376 | 859 | 2,356,815 |

### Narrow and wide viewports

| Quality | Study | Calls | Triangles | Textures | Geometries | Median ms | P95 ms | fps |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced · 390 × 844 | Breath | 206 | 629,569 | 13 | 170 | 144.1 | 156.1 | 6.9 |
| Balanced · 390 × 844 | Pulse | 242 | 729,538 | 9 | 156 | 137.1 | 148.1 | 7.2 |
| Balanced · 390 × 844 | Time | 241 | 822,026 | 15 | 145 | 115.3 | 125.5 | 8.6 |
| Balanced · 390 × 844 | Light | 237 | 751,235 | 13 | 173 | 135.7 | 144.4 | 7.3 |
| Balanced · 390 × 844 | Weave | 254 | 683,023 | 14 | 218 | 242.9 | 265.5 | 4.1 |
| Balanced · 390 × 844 | Life | 319 | 1,106,091 | 16 | 245 | 202.8 | 224.9 | 4.9 |
| Performance · 844 × 390 | Breath | 173 | 454,060 | 11 | 170 | 55.3 | 66.0 | 17.9 |
| Performance · 844 × 390 | Pulse | 165 | 386,162 | 8 | 156 | 51.5 | 56.4 | 19.3 |
| Performance · 844 × 390 | Time | 146 | 439,844 | 13 | 145 | 54.5 | 58.6 | 18.3 |
| Performance · 844 × 390 | Light | 185 | 454,458 | 11 | 173 | 56.8 | 58.1 | 17.6 |
| Performance · 844 × 390 | Weave | 220 | 640,382 | 12 | 220 | 107.4 | 109.7 | 9.3 |
| Performance · 844 × 390 | Life | 246 | 599,192 | 14 | 245 | 75.5 | 77.3 | 13.2 |

In the production player [automatic selection](../src/player.ts) starts on Performance with four or fewer logical cores or at most 3 GB of reported device memory. Otherwise a coarse pointer or device pixel ratio above 1.75 selects Balanced. The remaining devices start on High. The [adaptive budget](../src/stage/sampling.ts) reduces resolution during sustained load and restores the still image on stop. Automatic mode can also drop multisampling and use a smaller shadow. Performance omits live key shadows, depth of field and camera motion blur.

### Chapter changes

After each of 30 releases at 854 × 480 the test recorded Three.js resource counters. Each visit drew full, macro, exploded, section and follow views. The High pass ran three complete rounds. Balanced and Performance each ran once. After the first projector visit the High counts held at one geometry, nine textures and seven programs. The last two rounds matched at every release. Balanced ended on the same counts. Performance ended on one geometry, eight textures and two programs. After disposing the stage all three showed zero geometries and zero textures. The still-open High and Balanced renderers retained four programs each. A separate two-round High trace identified all four as Three.js `MeshDepthMaterial` programs used by the shadow pass. The identities and use counts stayed constant across the second round. Performance retained zero. These counters do not give resident driver memory or JavaScript heap size.

A separate [concert rehearsal](../scripts/rehearsal.mjs) included all 18 instrument entrances, the offscreen shader draws and each handover at the fastest tempo. The High pass kept at most three decoded subjects. Balanced and Performance kept at most two. With the projector, loom and automaton on the High stage, the renderer counted 638 geometries, 25 textures and 66 programs. The original rehearsal exposed an empty carrier for the punched cards that survived until the renderer closed. The first card update now disposes it. After the fix each setting ended with zero geometries and zero textures. High and Balanced kept three programs in this pass and Performance kept none.

## Live concert and sound

The [production listener](../scripts/live.mjs) observed the two-minute concert at 1280 × 800 on the local production server. It recorded animation callbacks, the displayed playhead, Web Audio start times and resource requests without seeking or altering the clock. All 39 cues registered between 26 and 192 callbacks each. The playhead reached 120 seconds after 120.094 seconds of wall time. There were 2,293 samples, 19.11 updates per second on average between the first and last observations, a median interval of 50.3 ms, a 95th percentile of 89.4 ms and a longest interval of 385.2 ms. A browser callback need not correspond to a newly presented image. The player showed no buffering state or WebGL errors. The trace contains six GLB requests for six distinct models.

| Contact | Expected | Scheduled | Minimum advance notice, ms |
| --- | ---: | ---: | ---: |
| Pulse | 631 | 631 | 3334.3 |
| Time | 783 | 783 | 3346.5 |
| Light | 1,990 | 1,990 | 3288.8 |
| Weave | 288 | 288 | 3365.9 |
| Life | 168 | 168 | 3346.9 |

All 3,860 discrete contacts were scheduled ahead of use with a maximum absolute timing error of 2.9025 ms after subtracting the deliberate 8 ms offset. The expected times come from the [contact generator](../src/sound/events.ts). The two continuous sounds, fan air and drive friction, start during playback initialization and are counted separately. These measurements concern scheduling on the 44.1 kHz audio clock. Speaker latency, the image shown at the exact instant of a strike and subjective listening quality remain unmeasured.

The two tempo limits were tested with 16 llvmpipe threads while Blender was rendering. The 120 bpm visit ran separately with 24 threads. Each performance visited every cue, requested just six GLBs and scheduled every strike in advance without entering the loading state. The rates below reflect different workloads. In an earlier 180 bpm run the score paused three times waiting for the next model. High quality now [prepares two upcoming instruments](performance.md#prepare-the-next-cut) when the cuts are close together.

| Tempo, bpm | Wall seconds | Callbacks | Mean Hz | Median ms | P95 ms | Max. strike error, ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 60 | 240.264 | 1,534 | 6.39 | 141.1 | 293.3 | 2.9025 |
| 120 | 120.094 | 2,293 | 19.11 | 50.3 | 89.4 | 2.9025 |
| 180 | 80.249 | 789 | 9.88 | 88.1 | 241.1 | 2.9025 |

The [concert print](performance.md#capture-a-performance) samples the WebGL score at a fixed 60 Hz. It produced 7,200 frames at 3840 × 2160 and a downsampled 1920 × 1080 copy, both 120 seconds long. Full decodes passed with nine chapter marks each. Neither copy triggered a black interval of at least 60 ms or a freeze longer than 550 ms at the chosen thresholds. The 48 kHz stereo WAV had 5,760,000 samples per channel, −21.0 LUFS integrated loudness, 10.8 LU range and no clipped samples. The two AAC tracks measured −21.1 LUFS with −2.5 dBTP peaks. An independent [decode](../scripts/check-film.mjs) checked all presentation timestamps and all 39 keyframe cuts. A repeat export at the first cut of each study reproduced all six UHD PNGs byte for byte. A second audio render differed by one 16-bit quantization step on 851 of the 11,520,000 interleaved values. All other values matched. The seven separate screen recordings retain the wall time of browser input, including slow frames.

## Limits of the exhibition

- This is a kinematic artwork. Computed ratios, poses and sample clearances support an illustrative motion. The [fan](turbofan.md) has a fixed spool ratio, and the [V12](v12.md) simplifies ports and lubrication. Neither predicts fluid flow, thermal behavior or loads. [Time](tourbillon.md) uses a prescribed oscillator and a modeled reserve.
- [Light](projector.md) uses a finite print with changing reel radii between −80 and 365 mechanical seconds and holds the terminal radii outside it. [Weave](loom.md) repeats a 192 × 96 panel, uses an 8 × 8 editing tile and simplifies the colored yarn supply. [Life](hummingbird.md) slows the wingbeat for inspection and represents the enclosed drive by its endpoints.
- The [lighting](../ASSETS.md#runtime-contract) combines Cycles bounce, prefiltered studio reflection, local shading and dynamic key shadows. Moving objects do not trigger a full indirect-light solve. Glass, projection, motion blur and depth of field are approximations. Low refresh rates can cause strobing. If half-float color targets are unavailable the optics use 8-bit color with less highlight range.
- Cuts use the winding of closed opaque geometry. Transparent films and open decorative surfaces are excluded from the copper cap. Assembly paths are staged for legibility. Selected-pair clearance checks do not guarantee collision-free movement for every possible separation, camera or combination of inputs.
- Network waits depend on the host. The live timing above used a local preview. A slow transfer can pause the show while the next chapter loads. Large drawing buffers, decoded textures and 4K photo export can exceed the memory of small devices.

## Check results

The workspace build, lint and type checks passed. The production build reported Vite's size advisory on the shared 698.88 kB Three.js chunk. The package test run passed 99 of 99 cases, including all four retained airfoil tests. Running the five workspace suites gave 279 passing cases, including those 99. The six individual mechanism suites also passed 47 checks in a separate run. The separate Orbital flight check passed. The standalone airfoil command passed the same four checks again. The Blender study passed its checks for topology, idempotent rebuild, preservation of edits and shared data, context and isolated GLB export.

All seven 1280 × 800 browser recordings passed complete audio and video decodes. The input column counts timestamped browser images. Output frames include the holds needed for the 30 Hz distribution files. Audio levels are measured after AAC decoding.

| Recording | Seconds | Input images | Output frames | Integrated LUFS | True peak dBTP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Breath | 48.00 | 590 | 1,440 | −21.1 | −8.0 |
| Pulse | 44.60 | 710 | 1,338 | −25.1 | −2.0 |
| Time | 41.30 | 747 | 1,239 | −25.5 | −2.6 |
| Light | 46.13 | 1,146 | 1,384 | −23.1 | −3.0 |
| Weave | 43.48 | 515 | 1,304 | −23.7 | −2.5 |
| Life | 45.03 | 778 | 1,351 | −21.1 | −4.7 |
| Finale | 120.44 | 2,163 | 3,613 | −22.3 | −2.9 |

The filmed browser session and the unrecorded 120 bpm performance above are different runs. The filmed session registered 2,149 animation callbacks and all 39 cues. The longest interval between captured images was 250.0 ms. Screen capture and video presentation rates measure different stages of the pipeline.

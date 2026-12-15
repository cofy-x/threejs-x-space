# Hangar 04 performance

The largest cost on the test host was shading the moving machine. The runtime keeps the full inspection mesh for a close look, cuts the work done in the moving reflection and shadow, and stops drawing when the image settles. The measurements below distinguish geometry in a file, geometry submitted across passes, allocated WebGL storage and wall-clock playback.

## Repeat the measurements

From the repository root with dependencies installed, run the local test page.

```sh
pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-robot --port 5216 --strictPort
```

Open [Render test](http://localhost:5216/scripts/measure.html). Use the same window size, display scale and power settings for comparisons. Leave the tab in front. **Stop** or Escape cancels a pass. Hiding the tab or resizing the window also ends it. **Save results** downloads the completed runs as JSON. The page uses the same [stage](../src/render/stage.ts), director, camera, materials and quality budget as the portal. It omits the portal UI and sound.

- **Frame rate** plays each selected machine at 1× in Cinematic mode. The [timer](../scripts/measure.mjs) starts after the first still has rendered and been read back. FPS is the number of animation frames divided by elapsed time. P95 is the 95th percentile of the frame intervals, including stalls. The JSON retains dimensions, draw calls, triangle and resource counts for every frame.
- **Storage** runs a separate [WebGL survey](../scripts/storage.mjs). It samples a still at 50%, motion with the selected budget at 55%, adaptive motion at 60% and the deployed still. The report separates buffers, textures and renderbuffers and includes the peak since the start of that machine's samples. The survey queries WebGL bindings, so it stays out of the timing run.

For a quick check in the experience, open **Settings** during a deployment. The live rate has a short averaging window. A stopped clock after a pause is intentional.

## Asset transfer and detail

Sizes are file bytes before any HTTP compression. The [GLBs](../src/assets/) use Meshopt compression and quantized attributes. Each machine carries its hierarchy, motion channels, per-corner finish data and three levels of indices. Repeated castings can share one mesh. Counts below include each occurrence of a casting once and exclude the bay and additional passes.

| Machine | GLB bytes | Two preview images, bytes | Links | Unique meshes | Channels | Full triangles | Distance | Motion |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vortex | 7,774,452 | 46,650 | 294 | 213 | 338 | 346,110 | 296,054 | 206,898 |
| Titan | 5,668,072 | 58,926 | 229 | 137 | 287 | 323,744 | 276,976 | 170,982 |
| Seraph | 6,545,176 | 43,268 | 196 | 141 | 193 | 293,042 | 253,446 | 181,026 |
| Onyx | 6,994,656 | 36,690 | 273 | 201 | 374 | 346,524 | 270,162 | 168,912 |

Each machine adds **zero private texture downloads**. The [shared maps](../ASSETS.md) total 3,937,263 bytes with the RGBE panorama, or 2,630,750 with the prefiltered reflection atlas. This includes the 65,520-byte diffuse light volume. WebP, JPEG and PNG reduce transfer size. The renderer uses decoded textures. The repeating normal bake covers machined relief. Larger seams, gaps and bevels are geometry.

The hangar adds 2,260,660 bytes and 127,636 triangles. On a fresh HDR visit the bay, Vortex and shared maps total **13,972,375 bytes** before scripts, styles and preview images. The eight small previews total 185,534 bytes. The four side views in the initial selection rail account for 70,262 bytes. The full-height views appear in the catalogue.

The [loading portraits](../src/assets/portraits/) are separate interface images. Vortex uses 81,704 bytes, Titan 93,032, Seraph 88,726 and Onyx 78,750. Including the Vortex portrait and the four side views gives **14,124,341 bytes** of scene assets and interface images on first entry. The idle fade starts after preparation. A delayed-request check held the model for more than 5.1 seconds and verified that the controls were still bright when the scene opened.

Visiting the portal gallery loads a cover without requesting the GLBs. Opening the experience requests the bay and Vortex. Manual selection fetches the requested machine. The [reel queue](../src/render/reel.ts) can prepare one additional CPU rig while the current machine is on screen.

## Render budgets

| Setting | Pixel ceiling | Device ratio cap | MSAA limit | Key shadow | Mirror width and height |
| --- | ---: | ---: | ---: | ---: | ---: |
| High | 3,300,000 | 1.64 | 4× | 2,048² | 74.4% |
| Balanced | 1,715,000 | 1.38 | 2× | 1,024² | 49% |
| Performance | 912,000 | 1 | Off | 512² | 32% |

The [budget](../src/render/quality.ts) selects a shared supported sample count for depth and colour. A small Balanced still can use 4× within the same pixel allowance. Slow hardware frames progressively lower the moving resolution, sample count and pass quality. A pause restores the requested still budget. Macro and selected parts retain the full mesh. The performance path reuses the original surface corners and a [separate approximation](../src/render/occluders.ts) for moving shadows, contact and reflections. The current pose and picking hierarchy are the same at each detail level.

On detected software renderers, motion uses the Performance passes without MSAA at a maximum of about 525,000, 329,000 or 176,000 pixels respectively. At a 1,366 × 814 canvas this gave 939 × 559, 743 × 443 and 543 × 324 during motion. The full-size High path includes object velocity for film blur. Its 55% sample on Onyx submitted 1,989,726 triangles in 37 calls. The adaptive software preview omits that velocity pass.

## WebGL storage and submissions

These samples use Chromium 156 with SwiftShader, WebGL 2, floating-point colour attachments, `WEBGL_multi_draw`, a 1,366 × 814 canvas at DPR 1, the original finish and the rainy hangar. The camera reserves the ordinary control margins. Each draw count covers the entire frame, including offscreen passes. A batched multi-draw counts as one submission. Culling changes the totals with angle and pose.

| Machine | High at 50%, calls | Triangles | Buffer MiB | Texture MiB | Renderbuffer MiB | Total MiB | High adaptive at 60%, calls | Triangles | Total MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vortex | 35 | 1,340,744 | 21.0 | 70.8 | 70.3 | 162.0 | 35 | 614,116 | 69.1 |
| Titan | 34 | 1,172,694 | 17.1 | 70.8 | 70.3 | 158.2 | 33 | 499,468 | 64.8 |
| Seraph | 33 | 918,192 | 18.6 | 70.8 | 70.3 | 159.7 | 34 | 527,054 | 66.5 |
| Onyx | 36 | 1,645,364 | 19.8 | 70.8 | 70.3 | 160.9 | 36 | 650,484 | 67.8 |

| Machine | Balanced still / moving MiB | Performance still / moving MiB | 390 × 844 Balanced still / moving MiB | Balanced still without multi-draw, calls / MiB |
| --- | ---: | ---: | ---: | ---: |
| Vortex | 83.1 / 63.7 | 72.0 / 61.0 | 83.6 / 63.7 | 66 / 86.8 |
| Titan | 79.3 / 59.3 | 68.2 / 56.7 | 79.8 / 59.3 | 58 / 84.8 |
| Seraph | 80.8 / 61.0 | 69.6 / 58.4 | 81.3 / 61.0 | 54 / 82.5 |
| Onyx | 82.0 / 62.3 | 70.8 / 59.7 | 82.5 / 62.3 | 78 / 86.9 |

Storage is an estimate of the live WebGL payload in MiB (1,048,576 bytes), rounded independently. It includes mip levels and multisample attachments and budgets four bytes per depth24 sample. It excludes the window surface, shader binaries, driver overhead, alignment, compositor, JS heap and CPU-side decoded data. The first and last deployed Vortex samples in a Vortex → Titan → Seraph → Onyx → Vortex run matched in payload bytes and live WebGL object counts in all five configurations. The linear scene buffer also serves as the [shader compilation target](../src/render/compile.ts). Balanced used 14 programs after playback, High used 15.

Without multi-draw the [fallback](../src/render/rigid-batch.ts) groups opaque castings into indexed draws. Each vertex uses a single link transform, without blending. Transparent lenses remain individually sortable. This saves hundreds of submissions at the cost of extra vertex storage and coarser frustum culling. It gave similar wall times on the tested software renderer.

In a separate 390 × 844, DPR 3, Balanced Vortex export, WebGL storage rose from 102.5 MiB to a peak of 249.5 MiB and returned to 102.5 MiB. The [4K export](../src/render/photo.ts) releases the large intermediate targets before PNG encoding. A device that handles ordinary playback can still run out of memory during export.

## Playback and hardware coverage

The render test records real elapsed time. The frame rate of an encoded presentation is independent of the speed at which the browser produced those frames.

### Production Portal timing

Each cell gives **submitted frames per second / P95 interval in milliseconds**. Both values are medians of three complete 1× deployments. A higher rate and a shorter interval are better. The quality and machine order rotated across the three runs. The desktop viewport was 1,366 × 862 with a 1,366 × 814 canvas. The last two columns use SwiftShader and Balanced in a 390 × 844 portrait viewport and an 844 × 390 landscape viewport. Their canvas sizes were 390 × 790 and 844 × 342. All runs used DPR 1.

| Machine | SwiftShader High | Balanced | Performance | llvmpipe High | Balanced | Performance | Portrait | Landscape |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vortex | 3.8 / 434 | 5.1 / 316 | 7.1 / 214 | 10.5 / 119 | 11.1 / 112 | 11.4 / 110 | 5.7 / 252 | 6.3 / 243 |
| Titan | 3.6 / 427 | 4.7 / 309 | 6.8 / 211 | 10.5 / 110 | 11.3 / 107 | 12.0 / 101 | 5.1 / 260 | 6.0 / 230 |
| Seraph | 4.7 / 269 | 6.3 / 206 | 8.6 / 149 | 11.7 / 100 | 12.2 / 99 | 13.0 / 91 | 6.7 / 173 | 7.4 / 168 |
| Onyx | 3.4 / 393 | 4.5 / 288 | 6.4 / 193 | 9.7 / 113 | 10.3 / 107 | 10.8 / 102 | 5.4 / 244 | 5.8 / 213 |

These 96 passes used the production preview in Chromium 156 on a shared Linux Xeon 6982P-C host, with headless ANGLE SwiftShader or windowed ANGLE Mesa llvmpipe in a virtual display. Both render on the CPU. Each pass used the default cinematic camera, original finish, rainy hangar and muted sound. Loading and the first still finished before timing. A browser observer counted draws into the default framebuffer from the **Transform** click to the first submission with the playhead at 100% and **Revert** visible. The first interval starts at the click. The clock and adaptive resolution ran normally. Submission timings can differ from compositor presentation and include occasional scheduling stalls.

Desktop medians ranged from 3.4–8.6 FPS on SwiftShader and 9.7–13.0 FPS on llvmpipe. Software rendering can skip visible positions during real-time playback. Step through the timeline or lower the speed to examine a fast mechanism. High restores a sharper still when paused.

### First entry

A fresh Chromium process opened each layout three times against the local production preview. The following times are medians from the start of navigation. Desktop used the default High setting. Both phone layouts used Balanced at DPR 1.

| Viewport and renderer | Portrait load event | First draw submitted | First draw fence observed |
| --- | ---: | ---: | ---: |
| Desktop, SwiftShader | 0.42 s | 1.26 s | 4.42 s |
| Desktop, llvmpipe | 0.35 s | 1.34 s | 1.42 s |
| Portrait, SwiftShader | 0.40 s | 1.29 s | 3.38 s |
| Landscape, SwiftShader | 0.39 s | 1.19 s | 3.41 s |

The portrait column records the image load event. The second time marks submission of the first full scene to the default framebuffer. The last time records the first animation frame that observed completion of a WebGL fence inserted after that draw. The check flushed the first still and polled without blocking. It finished before the motion benchmark. The display compositor can present at a different time. A network connection to a remote origin would add transfer time.

Every entry requested exactly the hangar and Vortex GLBs. The 14 scene and interface assets matched the on-disk payload of 14,124,341 bytes after HTTP decompression. The small side views include all four machines. Scripts, styles and the site icon are excluded from that figure.

### Other devices

No physical mobile device, integrated GPU or discrete GPU was available for a timing run. Phone-sized viewports test layout and input on this host. For an integrated GPU, start with Balanced and measure both motion and the return to a full still. For a discrete GPU, compare High with Balanced at the target display resolution, including the velocity pass. For a phone, start with the automatic Balanced setting, repeat after sustained playback and measure 4K export separately. If memory or frame intervals grow, retest in Performance. These are suggested test conditions. Actual frame rate, available samples, memory pressure and thermal behaviour depend on the device.

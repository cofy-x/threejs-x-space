# OPUS asset register

All six designs, tool paths, sets, finishes, photographs, punched patterns, music, synthesizer voices and light stages were made for this project. They follow the [repository license](../../LICENSE). The earlier [airfoil study](docs/legacy-turbofan.md) belongs to the same project. [Research material](docs/references.md) informed proportions and lighting. No third-party photograph, recording, HDR panorama, product logo or downloaded mechanical model is included.

## What ships

These are byte counts on disk. Each row represents an independent chapter. The last column covers its other files under `src/assets/<piece>`. Shared maps and interface files are counted separately. [Authoring notes](docs/blender/README.md) describe the editable sources. [Browser measurements](docs/verification.md) cover what a frame actually draws.

| Chapter | Compressed source | Runtime GLB | Nodes / meshes / materials | RGBE studio | Other bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Breath](docs/turbofan.md) | [5,087,088](docs/blender/turbofan.blend) | [4,431,136](src/assets/turbofan/breath.glb) | 116 / 84 / 27 | [637,581](src/assets/hdr/turbofan.hdr) | 434,182 |
| [Pulse](docs/v12.md) | [3,597,605](docs/blender/v12.blend) | [6,230,188](src/assets/v12/pulse.glb) | 616 / 40 / 17 | [747,154](src/assets/hdr/v12.hdr) | 0 |
| [Time](docs/tourbillon.md) | [9,705,495](docs/blender/tourbillon.blend) | [5,314,280](src/assets/tourbillon/time.glb) | 58 / 29 / 21 | [683,800](src/assets/hdr/tourbillon.hdr) | 857,870 |
| [Light](docs/projector.md) | [7,646,561](docs/blender/projector.blend) | [8,212,580](src/assets/projector/lantern.glb) | 58 / 42 / 31 | [710,214](src/assets/hdr/projector.hdr) | 3,135,690 |
| [Weave](docs/loom.md) | [7,190,380](docs/blender/loom.blend) | [4,800,632](src/assets/loom/jacquard.glb) | 71 / 51 / 25 | [530,011](src/assets/hdr/loom.hdr) | 1,054,238 |
| [Life](docs/hummingbird.md) | [8,895,403](docs/blender/hummingbird.blend) | [7,405,604](src/assets/hummingbird/life.glb) | 198 / 99 / 20 | [654,586](src/assets/hdr/hummingbird.hdr) | 856,298 |

The six editable files total 42,122,532 bytes. They stay outside the web bundle. The six GLBs total 36,394,420 bytes. All of [src/assets](src/assets/) together occupies 48,146,484 bytes, including the type, index, four film prints, notices and optional chapters. The Portal uses its own single [199,306-byte watch photograph](../../apps/portal/public/opus.webp). It can show the new work without importing a model or opening a WebGL context for this preview.

## Runtime contract

- Load with [GLTFLoader and the bundled Meshopt decoder](src/stage/loader.ts). All six GLBs require `EXT_meshopt_compression`. Preserve `EXT_mesh_gpu_instancing` in Breath and Weave and `KHR_mesh_quantization` in Time, Light and Life. Keep normals, intentional seams, material names, assembly origins and any light attributes. The Three.js loader converts compressed geometry locally.
- Each transfer holds the rigid bind layout. By design there are no glTF animation clips. The moving hierarchy, visible parts, inspection targets, materials, lighting, flexible geometry and camera marks are completed in [each study](src/pieces/) through the [study contract](src/contract.ts). Changing a pivot in Blender requires checking both the drive calculation and the pickup location.
- [Studios](scripts/studios.py) creates six 1024 × 512 Radiance RGBE environments with diffuse bounce, flags and softboxes. Three.js filters the active environment with PMREM and releases the source texture. If neither floating-point color attachment extension is available, the [reflection filter](src/stage/reflections.ts) instead samples that same panorama on the CPU. It packs 128-pixel faces, one-pixel gutters and ten blur levels into a 384 × 512 half-float CubeUV texture. The lens then stores both 8-bit color plates in sRGB to preserve shadow gradients and decodes them for linear sampling. The [studio definitions](src/catalog.ts) add the key, rim, exposure and set colors. Breath and Weave also carry baked illumination on the geometry and floor.
- [Finishes](scripts/finishes.py) makes the three seamless 768² WebP maps in [finish](src/assets/finish/). Seed 3185 generates tool scratches, cast pits and walnut fibers. [Physical materials](src/stage/finish.ts) use the samples as data in object space. Roughness and normal perturbations have separate strengths. Color imagery uses sRGB decoding. WebP saves transfer bytes and expands in GPU memory. No KTX decoder service is needed.

## Chapter textures and dynamic assets

| Source | Contents |
| --- | --- |
| [Hangar and fan](scripts/turbofan/maps.py) · [prelighting](scripts/turbofan/prelight.py) | `bay` 2048² concrete, `drawn` 768² blade finish, `bounce` 1024² lighting. The annular rows, spiral, directional wear, dust and optional flight paths have separate geometry or shading. |
| [V12](scripts/v12/) | Uses the shared maps, packed geometry and [runtime surfaces](src/pieces/v12/). No separate downloaded texture set. |
| [Watch surfaces](scripts/tourbillon/surfaces.py) | `calf` and `rays` at 768². `cotes`, `pearls` and `satin` at 512². The engraving, movement and hands are original. |
| [Projector prints](scripts/film.mjs) | Four original 3072 × 1728 WebP atlases. Each has 64 cells of 384 × 216 from Breath, Pulse, Time or Life. A single strip drives the moving film and screen. The projector, gate, shutter, volume and reels are rendered live. |
| [Jacquard](scripts/loom/maps.py) · [point paper](scripts/loom/brocade.py) | `grain` and `floor` 1024², `silk` 512 × 1536. Three 192 × 96 one-byte drafts make up [55,296 bytes](src/assets/loom/point-paper.bin). Editable cards, thread crossings and cloth are resolved locally. |
| [Automaton](scripts/hummingbird/palette.py) · [feather die](scripts/hummingbird/feather_die.py) | `wood` 1024², `quill` 768², `satin` and `petal` 512². `barbs` 768 × 512 carries the original high-to-low relief bake. The pin pattern also supplies the comb events. |

[Plates](scripts/plates.mjs) photographs the real WebGL output. The six 1440 × 810 index images and the 1152 × 720 and 540 × 1168 opening images live in [plates](src/assets/plates/). The opening image covers the first load. The interactive model supplies the moving picture. The tourbillon frame in the Portal is 1400 × 1080. The [score and sound design](docs/performance.md) use no external samples or pre-recorded backing track.

## Type and software notices

The following Latin WOFF2 files are unmodified releases from Fontsource. Preserve each SIL Open Font License 1.1 text with its file. The short family aliases in [styles.css](src/styles.css) are local CSS names.

| Use | Source and file | Copyright and license |
| --- | --- | --- |
| Titles | [Cormorant Garamond 5.3.1](https://www.npmjs.com/package/@fontsource/cormorant-garamond/v/5.3.1) · [400 normal](src/assets/type/cormorant-garamond.woff2) | [Cormorant Project Authors](src/assets/type/cormorant-garamond-OFL.txt) |
| Labels | [DM Sans Variable 5.3.1](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/5.3.1) · [weight axis, upright](src/assets/type/variable-dm-sans.woff2) | [DM Sans Project Authors](src/assets/type/variable-dm-sans-OFL.txt) |
| Instruments | [IBM Plex Mono 5.3.2](https://www.npmjs.com/package/@fontsource/ibm-plex-mono/v/5.3.2) · [400 normal](src/assets/type/ibm-plex-mono.woff2) | [IBM Corp.](src/assets/type/ibm-plex-mono-OFL.txt) |

The [MIT notices](src/assets/NOTICES.txt) accompany OPUS, Three.js r177 and its Meshopt decoder, React, React DOM, Scheduler, React Router, React Router DOM, [React Three Fiber](https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE), react-use-measure, its-fine, use-sync-external-store and Zustand. Settings links to these local notices and all three font licenses. Installed versions are recorded in the [workspace lockfile](../../pnpm-lock.yaml). Blender, Python image processing packages, the mesh encoder, Playwright and FFmpeg are production tools. No separate copies of their executables are bundled in the experience.

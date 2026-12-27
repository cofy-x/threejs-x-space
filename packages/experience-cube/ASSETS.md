# Octo's Cube assets

All character and reef geometry, pigment and surface maps, cube details and motion in this experience are original work distributed under the [repository MIT license](../../LICENSE). The browser supplies the moving arms, puzzle, environment dressing, water and lighting. All runtime data is local.

## What to edit

| Asset | Source | Runtime |
| --- | --- | --- |
| Mantle, arm roots, eyes, siphon and packed maps | [Editable Blender file](docs/blender/octo.blend), [sculpt generator](scripts/build_octo.py) and [pigment generator](scripts/octo_pigment.py) | [octo.glb](src/assets/octo.glb), [eye and mantle motion](src/character.ts), [skin and cornea](src/skin.ts) |
| Arms, web and two rows of suckers | [Rig](src/arm-rig.ts) and [mesh construction](src/tentacles.ts) | Dynamic surfaces and two instanced sets of discs |
| Eroded shelf, cobbles, sand and rock maps | [Procedural reef generator](scripts/reef.py) | [Local models and WebPs](src/assets/reef/), [placement and animation](src/reef.ts) |
| Shell midden, colonies, vegetation and fish | [Three.js builders](src/reef/) | Seeded geometry, instances and shader motion |
| Puzzle, wear and sand caught in seams | [Puzzle construction](src/puzzle.ts) | Rounded blocks, rolled label edges, a generated scratch and roughness map and instanced grains |
| Portal cover | A [Habitat frame](../../apps/portal/public/octos-cube.webp) from the running page, at 1.58 seconds in the opening scramble | The [preview component](../../apps/portal/src/components/cube-preview.tsx) references it through the Portal base URL |

Rebuild the character following the [Blender guide](docs/blender/README.md). Use the [reef guide](docs/reef.md) for the Python dependencies, compression tools, separate export directory and placement checks. To refresh the cover, set a 1472 × 1024 viewport and enable reduced motion to hold the water and camera still. Seek to 1.58 seconds in Habitat with the opening seed, export the clean 4K frame, then scale to 1472 × 1024 with Lanczos and encode one WebP at quality 84. The scene uses no photographic backgrounds or video textures.

## Runtime contract

One scene unit is about 7.3 cm. The sand is near Y = 0, +Y is up and +Z faces the viewer. The puzzle measures about 5.65 cm across. The [camera](src/camera.ts), [pose](src/timeline.ts) and arm constraints share these coordinates.

- The character GLB is about 2.11 MB. It contains 78,648 rendered triangles, two materials and four embedded WebP maps. The two eyes share sphere geometry. Both have independent pivots.
- Preserve the identity root `Octo`, mantle pivot `OctoMantle` at [0, 0.76, 0] and skin mesh `OctoSkin`. Retain the `Inhale` and `Focus` shape keys, UVs, normals and linear vertex pigment. Motion is sampled at runtime.
- `EyeLeft` and `EyeRight` have rest centers at [−0.524, 1.498, 0.493] and [0.43, 1.625, 0.492] in world space. Keep `EyeLeftCornea` and `EyeRightCornea` under their corresponding pivots.
- The desktop [limestone](src/assets/reef/limestone.glb) and mobile [shelf](src/assets/reef/shelf-lite.glb) share the `Shelf` and `Cobble` node contract. Load exactly one model per visit. The shelf carries baked occlusion in its vertex colors. Color maps use sRGB and relief maps use linear data.
- The GLBs use `EXT_meshopt_compression`. The character also requires `EXT_texture_webp` and the reef uses `KHR_mesh_quantization`. Three.js supplies the loader and the bundled Meshopt decoder. No decoder download or CDN is needed.

## Visual studies

The original photographic studies informed the reef, surface response and movement. Two AI concept images based on an earlier WebGL frame helped explore character proportions, colors and staging. The final sculpt, maps and motion are procedural. The Portal cover comes from the running scene. No reference images, scans or third-party geometry are embedded in the experience.

- [Monterey Bay Aquarium](https://www.montereybayaquarium.org/animals/animals-a-to-z/giant-pacific-octopus) and [Natural History Museum](https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html) informed the initial mantle, iris and pigmentation studies.
- [Alaska Wildlife Alliance](https://www.akwildlife.org/speciesspotlights/giantpacificoctopus) and [Deutschlandfunk Kultur](https://www.deutschlandfunkkultur.de/kraken-neugierig-geschickt-und-unglaublich-schlau-100.html) informed the sucker rows and the way an arm wraps around an object.
- [Into the Blue](https://www.intotheblue.it/gallery/molluschi-mollusca/polpo-octopus-vulgaris/) and [the shallow water at Šunj Beach](https://www.holidaycheck.de/pi/sunj-beach/ae9ab542-9be2-38f7-a1ae-4fc918211579) informed the den, open water and refracted sunlight.

## Third-party software

Three.js and its example modules are covered by the [Three.js MIT license](https://github.com/mrdoob/three.js/blob/r177/LICENSE). The build uses the [Meshopt decoder bundled with Three.js](https://github.com/mrdoob/three.js/blob/r177/examples/jsm/libs/meshopt_decoder.module.js). Its license follows.

```text
MIT License

Copyright (C) 2016-2022, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

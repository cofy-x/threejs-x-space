# From the bench to WebGL

Each compressed file is an editable model. The six construction recipes generated these scenes without subsequent hand edits. They keep the parameters and operations that are difficult to recover from finished geometry. The references below link to the specific modeling, export, camera and validation instructions for each one. See the [asset register](../../ASSETS.md) for licensing, sizes, texture channels, decoder requirements and differences between sources and transfers.

## At the bench

Use Blender 5.2.5 LTS with its bundled Cycles renderer and glTF 2.0 exporter. No third-party Blender add-on is required. Open a copy. Keep linked stock linked when editing a family of parts. Make the mesh single-user first to change a single blade, spoke or bearing. Inspect the parent empty, origin and local axis before applying a transform. Save with file compression on. Retain packed images, text blocks, shape keys, construction collections, attribute layers and material names. The cases below use different physical scales.

| Source and construction notes | First inspection | Coordinate and transfer details |
| --- | --- | --- |
| [Breath](turbofan.blend) · [recipe](../turbofan.md) | Inspect the 18 radial blade surfaces, root fastenings, nested shafts and seven spinning groups at frame 1. Play through frame 481 for both spools. | Metres, inlet along +Z in Three.js. The builder rotates Y-up coordinates into Blender. Export reverses this. Retain the fan and bay UVs, `Light` colors and linked row meshes. Keep the trolley and hangar clear of the engine section. |
| [Pulse](v12.blend) · [recipe](../v12.md) | Inspect a slider, wrist, rod, crankpin, cam and spring. Use the sweep check after adjusting a throw or cylinder. | 0.006 units/mm, +Z toward the pulleys, Y up on export. Keep `Powerplant`, `Crank`, `Flywheel`, both banks and individual cam and piston pivots. Linked stock becomes browser instances. |
| [Time](tourbillon.blend) · [recipe](../tourbillon.md) | Inspect the single bearing, gear profiles and inner terminal of the hairspring. At frame 1 the hands read 10:09:31. Play at 120 fps. | 10 mm/unit, dial normal +Z, crown +X and twelve +Y. Retain this basis without a second Y-up conversion. Keep pitch centers, the 32 spring keys, named pivot collections, jewels and cutters. |
| [Light](projector.blend) · [recipe](../projector.md) | View the gate and advance from Entry to Hold. The inspection timeline stretches one film frame across 16 Blender frames. | 0.0062 units/mm, operator at +Z and beam along +X. Keep `Projector` and `Booth` separate. Preserve the Geneva drive, shutter pivot, linked shutter blades, sprockets, reel axes and lens mechanism. |
| [Weave](loom.blend) · [recipe](../loom.md) | Open at frame 12, with 109 raised ends. Inspect the shared curve sweep, crossed silk, card cylinder and reed. | Metres, Y up after conversion. Keep `Jacquard`, `SilkHouse`, `Sword`, `Carriage`, `Cylinder`, `Griffe`, linked arrays, wood UVs and the `Point paper` text. `OfflineSilk` is the editable preview. The browser redraws it for the actual card bits. |
| [Life](hummingbird.blend) · [recipe](../hummingbird.md) | Inspect the mainspring, pin drum, lift, shoulder hinges and stepped vanes. Scrub frames 1 to 769 to compare the bill with the flower center. | 50 mm/unit, Y up, front +Z. Keep local mesh offsets, 101 pivot empties, three cutters, 86 actions and five packed maps. No automatic axis rotation. The browser updates the cylinder, ribbons and linkages. |

## Export a comparison copy

Install the workspace once with `pnpm install --frozen-lockfile` from the repository root. Run the next blocks in `packages/experience-mechanical-symphony`. Use a scratch path outside the checkout. Tested with Node 24.16, Python 3.12.3 for the command-line tools and Blender's bundled Python 3.13. The comparison script needs only Python's standard library, Blender, Node and the installed workspace.

```sh
work="$(mktemp -d)"
python3 scripts/reexport.py --out "$work" --threads 16
```

[reexport.py](../../scripts/reexport.py) copies each source to a new, empty directory, reopens it in a fresh background process, runs its geometry checks, exports and compares SHA-256 digests to the installed files. The [inventory pass](../../scripts/inspect_source.py) samples each timeline at 25 positions including its endpoints. It checks packed dependencies, object drivers and finite world matrices on mesh, curve, text and empty objects. Each study gets an `inventory.json` in the comparison directory. Objects that change only through mesh deformation or a shader can have a constant world matrix. Use `--pieces v12 projector` to select individual studies. Use `--strict` for byte comparisons on the same toolchain. A different Cycles device, encoder or exporter version may change bytes. The four film prints have a separate web capture step. Intermediates stay in the scratch directory for visual comparison.

To export edited work, use the corresponding recipe above with a separate destination and substitute your saved file. Breath and Weave take `--source` as **input** to reopen a model. Their scripts bake vertex and floor light and write the ready-to-load files directly. For the other four, open the copy on Blender's command line and pass `--from-scene`. In these four scripts `--source` names a **new output file** when generating the model from scratch.

- Pulse uses [pack.mjs](../../scripts/pack.mjs). Light uses [its own compactor](../../scripts/projector/compact.mjs) before the same packing pass.
- Time and Life use [the precision compactor](../../scripts/tourbillon/compact.mjs) and their own `finishes.json`. Keep the original map transforms and the per-pivot occlusion bake. Life also has a [Cycles tangent-normal bake](../../scripts/hummingbird/feather_die.py) from an engraved die of 1,048,576 triangles to a two-triangle receiver.
- Exporters consolidate evaluation results only in the temporary process. The browser adds the camera, shaders, analytical movements, contact sounds, section surfaces, adjustable optical image and dynamically deforming parts. Baked clips would conflict with signed scrubbing, editable patterns and variable speed.

## Rebuild the camera scenes

The canonical files preserve the geometry and pivots used for export. Breath and Weave contain lighting rigs. The other four recipes set up their studio when a review is requested. To keep the original cameras and stages in an editable file, run [studio_files.py](../../scripts/studio_files.py). It uses Blender's bundled Python and the standard library in the calling shell.

```sh
work="$(mktemp -d)"
python3 scripts/studio_files.py --out "$work/cameras" --proofs "$work/proofs" --threads 16
```

The script saves six compressed, self-contained files in a fresh folder and reopens them with automatic script execution disabled. It checks the selected camera in each viewport, moving drivers, light sources and external dependencies. A JSON index pairs the scene names with their output filenames, starting frames, focal lengths in millimeters, focus distances in scene units, aperture settings and light counts.

| File | Camera scenes | Compare |
| --- | ---: | --- |
| `turbofan.blend` | 4 | Fan and Macro for the leading edge, Reverse for the nozzle |
| `v12.blend` | 9 | Intake with the covers fitted, Cams and TDC with the mechanism open |
| `tourbillon.blend` | 6 | Ruby, Back and Crown on the same moving watch |
| `projector.blend` | 13 | Gate, Shutter, Beam and Screen along the optical path |
| `loom.blend` | 7 | Cards, lift hooks, shuttle and brocade at frame 12 |
| `hummingbird.blend` | 16 | Wing at frame 367 and Contact at 511 |

Open a copy. Choose a numbered scene from the top bar and press F12. Each scene has its own camera, starting time and visibility. Some poses include a subframe. Geometry, lights, actions and materials are shared within a file. The projector in Cycles has a packed still. Its moving image, the loom editor and the music clock run in the browser. Export web assets from the canonical sources above.

Use `--pieces tourbillon hummingbird` to limit the selection. Omitting `--proofs` skips the renders. With that option, each proof is 640 × 360 at six samples by default. Add `--width 3840 --samples 96` for full-resolution 16:9 plates. These switches affect only the proof images. The saved cameras open at 2400 × 1350 with a limit of 88 samples. Keep these optional files outside the checkout.

## Rebuild from the recipes

Start with the six linked guides. Each chapter keeps its own `scripts/<piece>/build.py`. For Time and Life a fresh geometry build also needs Shapely 2.1.2 in a temporary module directory compatible with Blender's Python. Reopening and exporting the saved model needs no Shapely installation. For the shared plates and the two textile and hangar map tools use a separate Python environment.

```sh
work="$(mktemp -d)"
python3 -m venv "$work/python"
"$work/python/bin/python" -m pip install numpy==2.5.5 scipy==1.18.1 pillow==13.0.0
"$work/python/bin/python" scripts/finishes.py --out "$work/finish"
blender -b --factory-startup --python-exit-code 1 -P scripts/studios.py -- \
  --out "$work/hdr" --width 1024 --samples 96
diff -rq src/assets/finish "$work/finish"
diff -rq src/assets/hdr "$work/hdr"
```

### Construct and compare all six models

The same [comparison tool](../../scripts/reexport.py) can build each model from its recipes, create the study-specific maps, run the Blender checks, pack the transfer and compare every output with the installed assets. Use the Python environment above for the map generators. The following commands use the Linux Blender distribution and install only Shapely into a scratch folder. Blender supplies NumPy for its own interpreter.

```sh
root="$(dirname "$(realpath "$(command -v blender)")")"
uv pip install --no-deps --python "$root/5.2/python/bin/python3.13" \
  --target "$work/deps" 'shapely==2.1.2'
"$work/python/bin/python" scripts/reexport.py --rebuild --strict \
  --out "$work" --deps "$work/deps" --threads 16
```

The new `rebuilt-*` directory contains a subdirectory and source inventory per study. Breath and Weave put their new scenes in `docs/blender` under each subdirectory. The other four put them directly in it. The procedural build does not read the existing Blender files. To check an isolated tree without the six asset directories, pass `--baseline /path/to/original/src/assets`. The baseline is used only for comparisons. The shared plates and panoramas use the commands above. The projection prints and UI photographs follow the [WebGL capture procedure](../performance.md#capture-a-performance).

In the hangar and the weaving room, Blender's bevel operator can return faces in a different order across builds. [Stock preparation](../../scripts/turbofan/machining.py) orders those faces by vertex indices before assigning UVs and baking. This preserves the winding of each face and stabilizes both sampling and compression. Compare the exported files and scene inventories. Compressed Blender files can differ in their internal metadata even with identical model data.

### Shared light and surface plates

[Studio construction](../../scripts/studios.py) surrounds a panoramic camera with shaped emitters, dark flags and diffuse reflectors. With Cycles seed 73 it renders up to four bounces, three diffuse, into a temporary half-float EXR. Filtering smooths weak indirect light while keeping bright strip boundaries. Radiance RGBE preserves the dynamic range. Use `--piece loom` to rebuild a single panorama. The shared [tool marks](../../scripts/finishes.py) use seed 3185. The blade and concrete seed is 74184, watch finish 28800, projector curtain 4895, walnut and silk 1814 and 743, and automaton finish 16064.

A manual Blender edit does not update Python or the WebGL solver. Port repeatable changes back to the builder. Document any intentional divergence in the chapter guide. Review the temporary GLB in the same bind pose, compare Cycles target frames with browser photographs and inspect clearances across motion. After updating assets run the [tests and device checks](../verification.md). Regenerate affected film prints and index plates from the finished scene using the [capture procedure](../performance.md). Keep the canonical Blender file, runtime transfer, supporting maps and notes together. Keep temporary renders, bakes and backups out of the checkout.

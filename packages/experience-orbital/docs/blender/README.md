# ASTRA-02 authoring guide

The [editable scene](astra-probe.blend), [build script](../../scripts/build-spacecraft.py) and [runtime GLB](../../src/assets/astra-probe.glb) describe the probe flown in *The Grand Tour*. The Python generator is the complete construction recipe. No manual changes were made after generation. [Asset credits](../../ASSET_CREDITS.md) cover authorship, reference material and licensing.

## Tools and construction

The current source was built and reopened using Blender 5.2.5 LTS in background mode with Blender's bundled glTF exporter and Cycles. The recipe uses Blender 4.2 or newer APIs. For this revision, use 5.2.5 or later to edit the saved scene. Geometry, the built-in typeface, inspection lights, materials and camera are local to Blender. The GLB needs no external files or mesh decoder.

- `create_core()` builds the octagonal instrument bus, two ceramic equipment decks, thermal louvers, copper heat pipes, harnesses with clamps, attitude jets and aft propulsion unit. `thermal_blankets()` quilts three panels per facet with sloping ridges and compressed edges. Seed `20402` repeats the same folds. Edge splits break up the reflections on tight folds.
- `propulsion()` revolves the bell profile, then adds heat fins, induction coils and the central extraction grid. The ion aperture faces aft at `[0, 0, -1.18]`. The smaller trim engine exits sit at `[±0.402, 0, -0.988]`.
- `add_wings()` attaches two leaves per solar wing. Each leaf has 56 individual chamfered cells, paired busbars, backing struts and latch hardware. The leaves share an offset folding axis so the supports face each other when stowed.
- `add_instruments()` builds the gimballed imaging head, four star tracker windows, antenna, telemetry whips and registration plate. The high-gain antenna has a 0.414-unit radius and 0.102-unit sag. Its feed lies at the paraboloid focus. The mission emblem and registry are geometry.
- `studio()` sets up a three-light inspection view and saves the compressed authoring scene with separate meshes, seven joint empties, live bevels, weighted normals and reflector thickness. `finalize()` bakes the modifiers into a disposable export copy and batches parts by joint.

The historical [spacecraft prompt](../spacecraft-prompt.md) specifies the earlier model. Use the generator above for this version. Preserve any future manual edits in a separate working copy until they have been represented in the recipe. The generator replaces its own marked objects in the named `Orbital - Astra 02` scene.

## Editing and export

Run these commands from `packages/experience-orbital`. Open the editable scene with `blender docs/blender/astra-probe.blend`. Select named assemblies in the outliner to inspect a bearing or edit an individual blanket, bracket or frame.

First make a comparison build in the ignored review directory.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/build-spacecraft.py -- --output docs/blender/.review/astra-probe.glb --blend docs/blender/.review/astra-probe.blend --preview docs/blender/.review/astra-probe.png
```

Reopen the saved scene in a fresh process and export without rebuilding geometry.

```sh
blender --background docs/blender/astra-probe.blend --python-exit-code 1 --python-expr "import runpy; recipe = runpy.run_path('scripts/build-spacecraft.py'); recipe['finalize']('docs/blender/.review/astra-probe-from-source.glb')"
```

Once approved, regenerate the canonical pair from the recipe.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/build-spacecraft.py -- --output src/assets/astra-probe.glb --blend docs/blender/astra-probe.blend
```

Paths passed to the script are relative to the current directory. If omitted, `--output` resolves to the owning package's `src/assets/astra-probe.glb`. The optional `--blend` saves the editable scene before batching and `--preview` renders the batched asset afterward. Keep the saved editable source separate from the export copy.

## Runtime contract

The generator maps runtime `[x, y, z]` to Blender `[x, -z, y]`. glTF Y-up export restores the authored coordinates with `+Z` toward the camera instrument, `+Y` toward the antenna, and `X` along the arrays. The origin is at the center of the bus. The flight scale is `0.057` for a deployed half-span of about `0.130` simulation units. The [director](../../src/director.ts) owns this scale, position and attitude.

| Node | Pivot in deployed model coordinates | Function |
| --- | --- | --- |
| `AstraProbe` | `[0, 0, 0]` | Rigid bus and equipment |
| `Port`, `Starboard` | `[±0.68, 0.02, 0]` | Fold about Z and track about X |
| `PortTip`, `StarboardTip` | `[±1.48, -0.037, 0]` | Fold relative to the inboard leaf |
| `CameraHead` | `[0, 0, 0.65]` | Pan and tilt toward a target within the yoke limits |
| `Dish` | `[0, 0.453, -0.258]` | Azimuth tracking and final downlink |
| `Propulsion` | `[0, 0, -0.56]` | Three engine bells and extraction grid |

The GLB includes no animation clips. [Spacecraft](../../src/spacecraft.tsx) applies poses supplied by the director, marks meshes for picking, modulates the `Astra_Ion`, `Astra_Signal` and `Astra_Imager` indicators, and draws the brief launch plume. A local PMREM provides metal and glass reflections with eclipse-dependent intensity. The renderer clones and releases the materials for each instance while retaining the geometry in the GLB loader cache.

## Validation

The authoring scene reopened in a fresh Blender process with 328 mesh objects, 191 modifiers, seven pivots and no linked libraries. Review included front and rear three-quarter, top, side, nose and aft views. A first render exposed the elevation bearing through the reflector. The bearing and mount were moved behind the dish and the corrected geometry was rendered again.

The canonical GLB and a fresh export from the saved source were read by Three.js GLTFLoader. Both contained eight meshes, 50 primitives, 48,606 triangles, 12 materials and the same named pivots. Both measured approximately `4.560 × 1.479 × 2.206` units when deployed. Applying the two folding angles gave a width of `1.690` units. The tested GLB was 1,549,112 bytes. Export uses `use_selection`, `use_active_scene` and `export_yup` with cameras, lights, extras and animation excluded. File size may vary with exporter metadata.

Review the probe in a browser after changing the geometry or materials. In particular check dish clearance, boundaries of the deployed arrays, the frame during folding, engine ignition, shadow response, and access to all four inspection targets.

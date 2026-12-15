# IV · Light

Look into the inspection door and turn the handwheel through one revolution. The pin sweeps into a slot, the cross turns and the polished crescent slides past its next hollow. Above the gate, a loop of film grows while a single picture stands still. The loop below shrinks by the same amount.

The open reels, louvred lamp housing, cast pedestal and contrasting strokes of bright trim draw on [historical projection equipment](https://hatchwellantiques.co.uk/product/simplex-35-mm-projector/). The [Kinoton FP 30 D threading instructions](https://patrimoine.bourgognefranchecomte.fr/documents/Kinoton_FP_30_D.pdf#page=52) informed the arrangement of the feed, loops and holdback. The geometry, finishes, decals, motion and four projected shorts are original OPUS work under the repository’s MIT license. The project includes no third-party film clips, photographic textures or imported mechanical models.

## Building the projector

The compressed [projector.blend](blender/projector.blend) opens without external assets. The construction uses Blender 5.2.5 LTS, its built-in Python, NumPy, Cycles, the glTF exporter and Node.js 24. The [source scripts](../scripts/projector/) reproduce the current design. All geometry edits are represented there.

Play frames 1–256 at 24 fps for a close look at the indexing action. Sixteen Blender frames correspond to one film frame, so the inspection cycle runs at one sixteenth of the browser’s nominal speed. Each `Entry` marker starts a pull-down. At `Hold`, four Blender frames later, the cross is stationary. The scene stores the short-cycle print as 16 successive shape keys plus a registered basis. The winding packs have separate keys for the changing outside radius. The inner wraps stay seated on the hubs.

- [dimensions.json](../src/pieces/projector/dimensions.json) holds the common dimensions in millimeters. [turning.py](../scripts/turning.py) generates beveled plates with through holes, revolved surfaces, tube sweeps and the `Toolpath` UVs.
- [motion.py](../scripts/projector/motion.py) builds the four-slot star, locking crescent, gear teeth, shutter and sprockets. [frame.py](../scripts/projector/frame.py) builds the reel flanges, spindle bearings, yokes, chassis and pedestal.
- [optics.py](../scripts/projector/optics.py) turns the reflector, condenser and lens cells. The iris uses ten linked blades on separate pins. Each engraved mark travels with its own ring.
- [booth.py](../scripts/projector/booth.py) models the walnut bench, film cans, switchboard, projection port and auditorium. The label edges use seed 3194 and the curtain folds use 4895. [finishes.py](../scripts/projector/finishes.py) bakes local Cycles occlusion into the `Contact` vertex colors.
- [thread.mjs](../scripts/projector/thread.mjs) samples the live [ribbon](../src/pieces/projector/ribbon.ts) for Blender. The shape keys taper displacement inside the flanges and repeat a short feed cycle. The browser trims the longer moving strip at the exact current tangencies.

## Transport

The [solver](../src/pieces/projector/transport.ts) takes a signed frame position. For a 35 mm release print, [Kodak lists a pitch of 0.1870 inches](https://www.kodak.com/en/motion/page/frequently-asked-questions/), giving 4.7498 mm per perforation. Four pitches advance one picture. At 24 fps, that is 455.9808 mm per second.

One input turn produces the [quarter-turn index and dwell](https://patents.google.com/patent/US20120224145A1/en) of a four-slot Geneva. The pin travels on a circle with radius `57 / √2` mm. During the first 90° of the cycle, its direction from the cross center sets the star angle. The remaining 270° leave the 16-tooth intermittent sprocket fixed. The 18-tooth pinion and 72-tooth gear drive the continuous side at one fourth of the input speed. The two shutter wings share the input shaft through a pair of miter gears. The first wing covers the entire pull-down.

Arc length starts at the feed exit. The upper loop stores the difference between continuous travel and indexed advance. The lower loop releases that same length. The tangent lines join circular arcs at matching position and slope. The 0.14 mm thick strip has two faces, two edges and actual wall surfaces around both rows of rounded perforations.

For each reel, the changing area of wound stock accounts for the changing free span at its contact point. The controller also subtracts movement of that point when solving spindle angle. The finite print covers mechanical seconds −80 to 365. Beyond that range the demonstration keeps the end radii and continues at the corresponding surface speeds. This avoids running the stock through the core on a long hold or backward scrub.

## Image and camera

The [optical model](../src/pieces/projector/optics.ts) uses a thin-lens approximation. The focal setting changes the size of the projected image, the helicoid changes focus distance and the diaphragm changes the pupil diameter and blur circle. The [projection shader](../src/pieces/projector/projection.ts) integrates light along the camera ray inside a six-plane shaft from lens to screen. Dust uses seed 782951. [Booth lettering](../src/pieces/projector/booth.ts) and stains use seed 8539. The opening follows the switch, handwheel, sprockets and objective before crossing the projection port and ending on the screen.

The [film capture script](../scripts/film.mjs) records 64 original WebGL views per print. Each 3072 × 1728 WebP holds eight rows of eight cells in reading order. Only the mounted reel is kept on the GPU. Performance mode halves each dimension. The screen and stock share one image and a common frame index. Playback at normal speed integrates the two shutter interruptions to avoid a 48 Hz flash. At very low speed the dimming follows the blade position. A paused, registered image stays lit for inspection.

The [Cycles studio](../scripts/projector/studio.py) creates temporary lights, stamps, camera, beam and dust for offline comparisons, using seed 498753 and one V12 frame from the local atlas. These preview additions are excluded from the editable file and GLB.

## Rebuild, inspect and export

Run from `packages/experience-mechanical-symphony` with the workspace dependencies installed. Generate comparison files in a separate directory.

```sh
work="$(mktemp -d)"
blender --background --factory-startup --python-exit-code 1 --python scripts/projector/build.py -- \
  --check --sweep --source "$work/projector.blend" --output "$work/raw.glb"
node scripts/projector/compact.mjs "$work/raw.glb" "$work/compact.glb"
node scripts/pack.mjs "$work/compact.glb" "$work/lantern.glb"
```

For a hand edit, preserve named pivots, linked blades, material slots, shape keys and contact colors. Save with compression enabled. Export the edited scene directly to preserve changes outside the construction scripts. Substitute your edited path for the source in this command.

```sh
work="$(mktemp -d)"
blender --background --factory-startup docs/blender/projector.blend \
  --python-exit-code 1 --python scripts/projector/build.py -- \
  --from-scene --check --sweep --output "$work/raw.glb" \
  --review "$work/plates" --views all --width 2560 --samples 64
node scripts/projector/compact.mjs "$work/raw.glb" "$work/compact.glb"
node scripts/pack.mjs "$work/compact.glb" "$work/lantern.glb"
node --import ./scripts/register.mjs --test scripts/projector/*.test.mjs
```

The optional review can select a comma-separated subset of `hero,profile,macro,gate,reel,back,switch,lens,shutter,beam,screen,iris,arm`. Compare the temporary model and renders before replacing either canonical asset.

## Browser contract and checks

The [runtime GLB](../src/assets/projector/lantern.glb) is Y-up with +Z toward the operator, the optical axis along +X and 0.0062 scene units per millimeter. `Projector` and `Booth` are independent roots. The cross, reel and sprocket pivots turn about Z. `Shutter`, `Focus`, `IrisRing` and `Leaf00` through `Leaf09` turn about X. The GLB stores the registered pose without clips, cameras, lights or the deforming `Stock`. The [browser assembly](../src/pieces/projector/assembly.ts) drives the named pivots, instances the blades and batches adjacent metal fittings while retaining individual roughness and reflectance.

The export contains 58 nodes, 368,316 unique triangles and 405,416 assembled triangles before the 56,068-triangle moving strip. [compact.mjs](../scripts/projector/compact.mjs) records normalized signed 16-bit normals and 8-bit contact colors. Maximum observed normal-component error was 0.00001526. [pack.mjs](../scripts/pack.mjs) applies Meshopt compression.

The model reopened in isolation and produced a byte-identical GLB. Checks covered closed surfaces, winding, UVs and 349 clearance pairs in each of 16 poses. The [motion tests](../scripts/projector/light.test.mjs) exercise arbitrary seeks, film area, tangent continuity, pin engagement, punch registration, aperture response and the compressed model. Optical rays check both shutter wings and all ten iris leaves. Browser reviews covered desktop, phone portrait and landscape, print replacement, frame stepping, alternate backdrops, reversible separation, isolation, chapter changes and WebGL context recovery.

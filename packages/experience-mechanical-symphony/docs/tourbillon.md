# III · Time

An open spring barrel sits at twelve o’clock, directly opposite the flying cage. Looking through the two openings reveals the slow and fast ends of the same train. Three pierced arms on the carriage echo the fan in *Breath*. The longest arm carries the small seconds. A curved gold scale to its right shows the energy left in the spring.

## Study and form

The one-sided bearing follows [historical flying tourbillons](https://www.hodinkee.com/articles/who-actually-invented-the-flying-tourbillon). In [movement macro photographs](https://swisswatches-magazine.com/breguet-classique-tourbillon-extra-plat-squelette-5395/), the polished walls of each aperture catch different parts of the studio, even around a single spoke. This prompted separate chamfers, black rebates and narrow reflective lips. [Finishing examples](https://wristcheck.com/discover/watch-101/everything-you-need-to-know-about-watch-finishing-techniques) guided the distinction between broad Geneva stripes, overlapping circular graining on the recessed plate and satin lines on moving parts. The case, pierced bridges, typography, textures and calibre are original work for OPUS. No external meshes, fonts, images or marks are distributed with this model.

## Edit and export

Open [tourbillon.blend](blender/tourbillon.blend) in Blender 5.2.5 LTS. Each moving assembly has its own collection and a named empty at its physical pivot. The sapphire, bearing stones, screws, lettering, scales and individual machined surfaces remain separate for editing. Stem and lug clearances retain their boolean cutters. The rest of the cuts and chamfers are modelled directly into the meshes. Frame 1 is 10:09:31 at 70% charge. The timeline runs at 120 fps for a minute. Simple drivers animate the going train and the hairspring has 32 deformation keys plus its basis.

The following commands run from `packages/experience-mechanical-symphony` after the workspace dependencies are installed. They use Blender's bundled Cycles and glTF exporter and the package's Meshoptimizer dependency. Save manual changes to a separate file first and substitute its path for the source argument. All destructive batching takes place in the background process after the source has been saved.

```sh
work="$(mktemp -d)"
blender -b -t 28 --factory-startup docs/blender/tourbillon.blend \
  --python-exit-code 1 -P scripts/tourbillon/build.py -- \
  --from-scene --check --runtime "$work" \
  --review "$work/review" --views hero,macro,ruby,back --width 2400 --samples 88
node scripts/tourbillon/compact.mjs "$work/transfer.glb" "$work/time.glb"
```

Review the four images. Other available views are `dial` and `crown`. The [reference stage](../scripts/tourbillon/lighting.py) reads the package's [HDR environment](../src/assets/hdr/tourbillon.hdr). Omit the review arguments for a faster export. The temporary `transfer.glb` contains uncompressed geometry. Only [time.glb](../src/assets/tourbillon/time.glb) and the five WebP plates belong in the runtime asset directory.

### Rebuild the design

[build.py](../scripts/tourbillon/build.py) and its sibling modules are the construction recipe. No manual edits are needed to reproduce this source. Rebuilding the recipe replaces any later manual edits. The procedural path additionally needs Shapely 2.1.2 for Blender's Python 3.13. For the official Linux distribution, create an isolated dependency directory and a comparison source.

```sh
work="$(mktemp -d)"
root="$(dirname "$(realpath "$(command -v blender)")")"
uv pip install --no-deps --python "$root/5.2/python/bin/python3.13" \
  --target "$work/deps" 'shapely==2.1.2'
blender -b -t 28 --factory-startup --python-exit-code 1 \
  -P scripts/tourbillon/build.py -- --deps "$work/deps" \
  --source "$work/tourbillon.blend" --runtime "$work" --check
node scripts/tourbillon/compact.mjs "$work/transfer.glb" "$work/time.glb"
```

1. [train.json](../src/pieces/tourbillon/train.json) defines the axes, gear counts, section depths, spring dimensions and oscillator limits. A Blender unit equals 10 mm. The dial faces +Z, twelve o’clock is +Y and the winding stem is +X. Export uses `export_yup=False` to keep this same basis in Three.js.
2. [atelier.py](../scripts/tourbillon/atelier.py) turns bearing profiles, cuts plates, triangulates pierced outlines and offsets bevels. [wheels.py](../scripts/tourbillon/wheels.py) generates matched cycloidal wheels and pinions, a conical pair and the barrel. [escapement.py](../scripts/tourbillon/escapement.py) cuts the fork slot with the roller pin’s swept path. [bridges.py](../scripts/tourbillon/bridges.py), [dial.py](../scripts/tourbillon/dial.py), [engraving.py](../scripts/tourbillon/engraving.py) and [housing.py](../scripts/tourbillon/housing.py) build the stationary architecture, hands, applied markings, raised bezel, sewn strap and clasp.
3. [surfaces.py](../scripts/tourbillon/surfaces.py) uses seed 28800 with [finishes.json](../src/pieces/tourbillon/finishes.json). Height occupies red and roughness modulation occupies green. The 768-pixel calfskin and sunburst and 512-pixel stripes, circular graining and satin sheets are packed in the source. Cycles bakes short-range occlusion into vertex colours. Each moving assembly occludes itself.
4. The [exporter](../scripts/tourbillon/transfer.py) consolidates geometry by pivot and material. [compact.mjs](../scripts/tourbillon/compact.mjs) restores index locality, packs 20-bit exponential positions, 12-bit octahedral normals and 16-bit UVs, then writes `EXT_meshopt_compression` and `KHR_mesh_quantization`. [index.ts](../src/pieces/tourbillon/index.ts) restores the UV transforms and finish names. [optical.ts](../src/pieces/tourbillon/optical.ts) approximates coated sapphire and coloured light through each ruby using the studio reflection map. The GLB carries no animation clips. [springs.ts](../src/pieces/tourbillon/springs.ts) replaces both source ribbons with closed indexed strips that respond to time and winding.

## Mechanical relationships

[Movement equations](../src/pieces/tourbillon/movement.ts) use elapsed mechanical seconds and cumulative crown turns. Positive Z rotation is counterclockwise as seen from the dial. See the AWCI studies of [wheel trains](https://www.awci.com/wp-content/uploads/ht/1977/1977-11-web.pdf#page=30), [motion work](https://www.awci.com/wp-content/uploads/ht/1999/1999-03-web.pdf#page=26) and [tourbillons](https://www.awci.com/wp-content/uploads/2017/11/HT_Jun_2017_Members_Only-1.pdf#page=21) for the underlying principles. These counts belong to the OPUS movement.

| Drive | Teeth | Result |
| --- | --- | --- |
| Crown to winding shaft | 10 / 30 | Changes axis through 90° |
| Winding shaft through idler to ratchet | 32 / 52 / 48 | 27 turns of the crown store six turns at the barrel arbor |
| Drum to centre | 80 / 10 | Eight hours per drum revolution and one hour per centre revolution |
| Centre to third | 75 / 10 | Eight minutes per third wheel revolution |
| Third to carriage | 80 / 10 | One clockwise carriage turn per minute |
| Fixed fourth wheel to escape pinion | 96 / 6 | Sixteen clockwise escape revolutions per minute in carriage coordinates |
| Cannon to minute wheel, minute pinion to hour wheel | 12 / 36 and 10 / 40 | Twelve hours per hour wheel revolution |

The cage carries `Balance`, `Fork`, `Escape` and `UpperCage`. Its fixed fourth wheel appears to turn backwards in that moving frame. The two [lever escapement](https://www.awci.com/wp-content/uploads/2018/02/Gruen-Horological-Text.pdf#page=15) pallets alternate between entry and exit locks. Each beat advances half of one of 15 club teeth. Sixteen turns × 15 teeth × two beats gives 480 beats per minute. A 4 Hz oscillator therefore drives eight releases a second. Each release takes 4.6% of a beat. A short smooth step holds the train still between releases.

The motion is kinematic. The balance has a prescribed 4.25 radian amplitude, the click follows a fitted flank and the leaf rotates a small amount about its anchor. Spring pitch changes preserve the integral of radius over angle. The interactive clock applies a phase offset. The reserve indicator reads six stored turns as 48 hours. Winding, charge depletion and the indicator are interactive in the browser. The Blender preview holds charge fixed. Friction, impulse force, positional timing errors and a differential for the indicator are outside this model.

## Validation

The procedural pass checks each planar gear pair at 32 phases, both escape banks at 241 positions over a whole tooth and the swept roller pin in both directions. `--check` verifies the named axes, closed edges, signed volumes, packed dependencies and conical clearance over 64 phases. An isolated copy of the 9.71 MB source produced the same optimized GLB and WebP bytes after re-opening. The shipping GLB has 431,296 triangles in 141 primitives and weighs 5.31 MB. The five plates total 0.86 MB. The two live springs add 14,384 triangles at full detail.

Run `node --import ./scripts/register.mjs --test scripts/tourbillon/*.test.mjs` with Node 24 after replacing assets. The tests check direction, release cadence, winding, spring length and clearance, then decode the actual GLB and inspect its hierarchy, normals, colours, UVs and materials. Browser review includes the opening, face, back, escapement, finish options, exploded assembly, sections and part views at desktop and phone sizes.

# Authoring Hangar 04

The machines, bay and machining sample are editable Blender assets. This directory holds the canonical sources. [Asset provenance and the runtime contract](../../ASSETS.md) cover the files actually sent to the browser. The [design study](../direction.md) collects visual references.

| Source | Edit or inspect | Motion and construction notes |
| --- | --- | --- |
| [vortex.blend](vortex.blend) | Coupe, 294 rigid assemblies, frames 1–271 | [Pitch, rolling axle, jacks, mask and hoses](vortex.md) |
| [titan.blend](titan.blend) | Hauler, 229 assemblies, frames 1–361 | [Outriggers, transfer deck and ram sequence](titan.md) |
| [seraph.blend](seraph.blend) | VTOL, 196 assemblies, frames 1–301 | [Lift, opposed rotors, undercarriage and vanes](seraph.md) |
| [onyx.blend](onyx.blend) | Motorcycle, 273 assemblies, frames 1–301 | [Split rims, articulated spine and four-pad gait](onyx.md) |
| [hangar.blend](hangar.blend) | Eight architectural groups, light rig, proxy floor, reflection origin | [Bay and bakes](#bay-and-bakes) |
| [milling.blend](milling.blend) | High-resolution displaced blank and flat receiver | [Machining and weather](#machining-and-weather) |

## Setup

Work from the repository root with the [workspace dependencies](../../../../README.md#getting-started) installed. The commands below use Blender 5.2.5 LTS, Cycles on CPU, Blender's Python and NumPy, Node.js 24 and the package's pinned meshoptimizer encoder. Blender must be able to find `node` on its path. No add-ons or linked asset libraries are needed. The separate surface generator uses a Python environment with NumPy and Pillow. The comparison build used NumPy 2.5.5 and Pillow 13.0.0 there.

Open an individual source with Blender's **File → Open**. A machine scene contains a vehicle and its animation. The hangar, rain, lights, screen effects, transport and synthesized sound join it in the browser. For a production framing check, open the experience. A raw GLB viewer can show its motion but lacks the finish shader.

## Edit a machine

The [forge](../../scripts/forge.py) samples an analytic hierarchy at 30 Hz. The `--draft` path builds a mechanical study before expensive surface work. The final recipes make separate solids from swept sections, lathes, negative spaces and routed profiles. A BMesh pass merges coincident points within 5 μm, recalculates faces, cuts bevels and marks hard edges. Solids sharing a pivot become connected or separate islands of one mesh. The geometry, bevel cuts and mirrored positions are baked. The area-weighted normal modifier remains editable.

- Use linked selection in Edit Mode to change a casting. Keep its origin at the bearing. The GLB inherits parent motion. Keep object scale at one and do not reparent with a non-identity parent inverse.
- Work in metres. Recipes and Three.js use +Y up, +Z forward and +X left. Blender uses +Z up and −Y forward. The scripts rotate both positions and the basis of each quaternion by a quarter turn around X.
- Keep the active `Metres` UVs, one repeat per metre on the dominant plane of each face. Keep the Boolean face attributes `machined` for bevels and `micro` for removable fittings. Use existing [palette](../../src/assets/finishes.json) slot names. The browser takes its material parameters from that table.
- Preserve the object names and properties `layer`, `explode` and optional `track`. The offset is in the **parent's recipe axes**. The tracking tuple gives the two names and the function. Descendants inherit the nearest labelled ancestor until another label takes over.
- Edit location and quaternion curves in the first action layer. Use linear keys and sample any new constraints into local curves first. The exporter reads these channels. It does not export constraints, modifiers as editable operations, animated scale, visibility, Euler channels, NLA blends or shape keys. Generator key reduction tests both normalized component interpolation and glTF quaternion interpolation.
- The scripts reproduce the authored shapes and motion. Manual changes in a saved source are authoritative for that file. Re-export it with `--source` to keep them. If an edit changes a socket or name, update the corresponding motion recipe, camera stops, validation pairs and [cue sheet](../../src/state/cues.ts) as needed.

## Build a comparison

Choose a fresh output folder. The regular build writes a compressed scene under `docs/blender` and the corresponding GLB under `src/assets` inside that folder. The following examples share the same shell variables.

```sh
owner=packages/experience-robot
output=$(mktemp -d)
for machine in vortex titan seraph onyx
do
  blender --background --factory-startup --python-exit-code 1 \
    -P "$owner/scripts/forge.py" -- "$machine" --out "$output"
done
```

For a quick study, append `--draft` and use a separate destination. For optional Cycles reference frames append `--render 0 0.5 1 --size 1600 --samples 32`. The preview lights, camera and plane are temporary. Use `--no-export` to skip packing. Use the following form to export only the saved scene.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/forge.py" -- vortex \
  --source "$owner/docs/blender/vortex.blend" --out "$output/reexport"
cmp "$owner/src/assets/vortex.glb" "$output/reexport/src/assets/vortex.glb"
```

The [exporter](../../scripts/export_machine.py) evaluates the normal modifier, samples short-range ambient visibility within 115 mm of each surface, preserves the rigid hierarchy and deduplicates identical primitives. [Motion detail](../../scripts/travel.mjs) builds a lighter index stream for rendering under load. [The packer](../../scripts/compress.mjs) encodes the streams independently. Avoid another generic mesh-merge or glTF pruning pass. It can discard the moving pivots, application attributes or the extra index accessors.

## Bay and bakes

[The bay recipe](../../scripts/hangar.py) builds a 36 × 48 m floor proxy, [roof, walls, galleries and doors](../../scripts/hangar_structure.py), [hoists, furniture and service areas](../../scripts/hangar_equipment.py), [electric tugs and work lights](../../scripts/hangar_service.py) and the [quay and harbour](../../scripts/hangar_harbor.py). Equipment layout uses seed 712, tug wear uses 421 plus the unit number and the skyline uses 1927. Five reflection cards, a bank of area lights, a cloudy world and a camera at 2.445 m establish the light field. Keep the `bay` flag and the group names. Edit the architecture in mesh space with its origins at the world origin. Preserve the material's viewport base colour and the `watts` property on luminous stock as well as its Cycles nodes.

[The bake script](../../scripts/hangar_bake.py) uses five maximum bounces, up to three diffuse and two glossy. It first bakes direct and indirect diffuse light to the `Irradiance` corner attribute with 48 samples. This is saved in the source. The exported corner values include albedo or emission. A second, indirect-only bake samples six white cosine receivers at each of 1,365 locations with 160 samples. The temporary receiver mesh is removed. A 40-sample equirectangular render produces a 1024 × 512 radiance panorama. The proxy floor and light rig participate in the bakes. The browser replaces the floor with a live reflection surface.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/hangar.py" -- --out "$output"
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/hangar.py" -- --source "$owner/docs/blender/hangar.blend" \
  --out "$output/reexport"
```

The second command preserves the saved corner bake and regenerates the light volume and panorama. Append `--rebake` after edits to geometry, light or material. This also saves the new source under the output directory. Use `--geometry-only` to skip the volume and panorama, or `--draft` in a scratch directory for low sample counts. Review all three files together. An edit to the grid or the room orientation also needs corresponding changes in the browser shaders.

## Machining and weather

[The milling script](../../scripts/milling.py) displaces a 0.32 m blank using five simple subdivision levels and a periodic height field from seed 1619. Change the displacement strength or the packed height map, leaving both meshes co-located. The flat receiver has an active non-colour image node. The selected-to-active tangent normal bake uses an 8 mm cage and 16 mm maximum ray distance. Both 512² images are packed. The browser uses only the baked PNG.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/milling.py" -- --out "$output"
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/milling.py" -- --source "$owner/docs/blender/milling.blend" \
  --out "$output/reexport"
python3 -m venv "$output/venv"
"$output/venv/bin/python" -m pip install numpy Pillow
"$output/venv/bin/python" "$owner/scripts/surfaces.py" --out "$output"
```

[The surface generator](../../scripts/surfaces.py) uses periodic noise and explicitly drawn scratches, overlapping grease prints, tyre arcs and drain areas. Seeds are 4121 for stock, 4917 for fine aggregate, 4991 for the wet apron and 641 for cloud and runoff. Treat these textures as linear data. Encoding can differ across Pillow and codec builds.

## Review before replacing assets

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/vortex_verify.py"
blender --background --factory-startup --python-exit-code 1 \
  "$owner/docs/blender/titan.blend" -P "$owner/scripts/titan_verify.py"
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/seraph_verify.py"
blender --background --factory-startup --python-exit-code 1 \
  -P "$owner/scripts/onyx_check.py"
for machine in vortex titan seraph onyx
do
  blender --background --factory-startup --python-exit-code 1 \
    -P "$owner/scripts/verify_runtime.py" -- "$machine" --assembly
done
pnpm --filter @threejs-x-space/experience-robot test
```

The second pass checks the files the visitor sees. [The sampler](../../scripts/sample.mjs) decodes the GLB with Three.js and uses the same rig as the browser. [The verifier](../../scripts/verify_runtime.py) compares the resulting node names with the Blender scene. Supply `--root "$output"` after `--assembly` to check the comparison build. Use `--rate 4` during iteration. The default 120 samples per second includes both ends and takes several minutes per machine.

1. [Check each rigid assembly](../../scripts/supports.py) in local space. Join coincident corners, intersecting solids and parts enclosed by a closed shell. Check that pieces split for different draws share a transform. Seraph's cowl sections and Onyx's lamp brackets mount individually on adjacent parts. Their verifiers check those interfaces.
2. In each pose, measure clearances and required contact at selected bearings. On Titan and Seraph a shaft with running clearance can sit inside a bearing without intersecting its walls. Measure engagement and radial fit before counting that connection.
3. Build a separate contact graph for the full, distance and moving geometry. Every link needs a path to the chassis within each graph. The small approximations used only for reflections and shadows on the Performance tier are outside this test.

The [stance tests](../../tests/stance.mjs) sample the decoded clips at 360 Hz, twelve times per Blender frame. At the planted points the largest measured errors were 0.266 mm for Vortex, 1.267 mm for Titan, 1.933 mm for Seraph and 1.438 mm for Onyx. Vortex uses the first planted position as its reference. The other tests use the authored world targets. The tests also check the transfer from stabilizers to shoes, fan tilt during lift and the sequence of four steps.

The verifiers cover specific contacts, pin continuity, reach and selected exterior clearances. Read each machine's notes for the scope. Cartridge fit, elastic deformation, dynamic stability and every possible swept contact are outside the model. Check the corners of the full deployment, reverse, five-layer separation, each tracking target and the macro focus at both ends of the range. Repeat on a phone-sized viewport with the controls visible.

For this release, all six compressed sources reopened as isolated copies with no asset directories present. Both the clean procedural build and re-export of the saved sources reproduced the machine and environment payloads. Preview geometry, the Cycles receiver grid and test renders stay outside the repository. When satisfied with a comparison build, replace the corresponding source, scripts and runtime files together and run the [repository checks](../../../../AGENTS.md#validation).

For selector pictures, run `pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-robot --port 5216 --strictPort` from the root and visit [the local authoring page](http://localhost:5216/scripts/cards.html). The [page](../../scripts/cards.html) uses [the actual light rig and shaders](../../scripts/cards.mjs), frames each endpoint in a transparent orthographic shot, downsamples it threefold and offers WebP downloads. The eight pictures go in `src/assets/cards/`. Rebuild the prefiltered `src/assets/bay-reflections.webp` on a device with floating-point render targets after a lighting bake. The separate portal cover comes from the full browser scene, as described in the [asset notes](../../ASSETS.md).

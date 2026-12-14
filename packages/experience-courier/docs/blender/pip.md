# Pip, mail carrier No. 05

[Pip’s compressed Blender file](pip.blend) is the editable character. The [runtime GLB](../../src/assets/courier.glb), mesh recipe, finishes and motion are original to Clockwork Courier and covered by the [repository’s MIT license](../../../../LICENSE). There are no external models, texture photographs or fonts in this asset. See the [asset register](../../ASSETS.md) for the rest of the experience.

## Reopen or rebuild

Run these commands from `packages/experience-courier` with Blender 5.2.5 and its bundled NumPy. No additional plug-ins are required. The output paths below keep both reviews outside the repository.

```sh
blender docs/blender/pip.blend

blender -b docs/blender/pip.blend --python-exit-code 1 \
  --python scripts/pip_assets.py -- --output /tmp/pip-reexport

blender -b --factory-startup --python-exit-code 1 \
  --python scripts/build_pip.py -- --output /tmp/pip-rebuild \
  --render --size 1168 --samples 40

cmp /tmp/pip-reexport/courier.glb /tmp/pip-rebuild/courier.glb
cmp /tmp/pip-reexport/courier.glb src/assets/courier.glb
node --experimental-strip-types --test tests/pip.test.mjs
```

The first command opens the model for editing. The second exports the saved model as it stands. The third builds a fresh `pip.blend` and `courier.glb` and then adds a temporary Cycles studio for front, side, back and elevated trail views. Both background commands accept the render options. Check the four images and the game before replacing the source and export together. The byte comparisons above are for an unchanged checkout with the same Blender build.

## Editing the model

- [build_pip.py](../../scripts/build_pip.py) defines the profiles, seams and pivots. [pip_tools.py](../../scripts/pip_tools.py) connects rounded rings and sweeps, applies the bevel shapes in the mesh and unwraps each piece. In Edit Mode use **Select Linked** over a visor rim, stitch, buckle or similar island. The saved model keeps editable end caps and separate mechanical pivots. There are no live bevel modifiers or manual edits beyond the recipe.
- [pip_assets.py](../../scripts/pip_assets.py) bakes sixteen finishes with seed `192505`. The `Workshop` UV layer assigns each finish a tile with six pixels of padding. The packed 1024 × 1024 JPEGs hold sRGB pigments, roughness in green with metalness in blue, and tangent-space normals. A rest-pose bake samples 42 directions within 0.105 units of each surface and stores local occlusion in the `Shelter` corner colors.
- Change the recipe for repeatable work, especially when moving a seam or adding geometry that needs a new occlusion bake. A fresh build replaces any hand edits in its output folder. For manual variations, keep a separate saved source and use the re-export command. Apply desired modifiers first. The exporter reads the base mesh, active UVs, corner colors, packed images and `Joy` shape key directly. Editing a material node alone will not change the GLB.

## Runtime contract

One Blender unit is one world unit. The `Pip` root is on the floor between the boots. The model is about 1.55 units tall. Blender faces −Y with Z up. The export faces +Z with Y up. The following heights are in the neutral pose.

| Nodes | Pivot and use |
| --- | --- |
| `Body` → `Head` → `LightEyes`, `Key` | Hip at 0.431, neck at 0.853. The eye mesh blinks about its center and has a `Joy` morph. The winding key turns on its spindle. |
| `Upper` → `Fore` → `Palm` → `Fingers` | Shoulder at 0.749, two 0.20-unit sections and a curling grip. Append `L` for −X or `R` for +X. |
| `Thigh` → `Shin` → `Boot` | Same suffixes. Hips at 0.431, knees at 0.264 and ankles at 0.105. |
| `Satchel`, `Carriage`, `Slider`, `Tray` | Suspended bag and independent moving parts under `Body`. The loaded core sits 0.273 above the tray pivot. |

[Three.js motion](../../src/art/pip.ts) clones the hierarchy and materials and shares geometry and textures. The limb solver reparents the moving sections so a sliding elbow cannot stretch the glove. Distance drives the stride. The foot target follows the local slope. The [energy assembly](../../src/art/machines/energy.ts) supplies the single world-space core. In normalized action time Pip grips it at 0.18, seats it on the tray by 0.70 and seats it back in a socket at 0.45 of a placement. The source has no baked clips, cameras, lights or copy of the cargo.

The exporter triangulates a temporary copy for tangent calculation and writes indexed glTF 2.0 with float positions, normalized byte normals, tangents and colors, and normalized 16-bit UVs. Three’s GLTFLoader supports `KHR_mesh_quantization` and `KHR_materials_emissive_strength` directly. No decoder or external image requests are needed. Keep each mesh below 65,536 split vertices. The current GLB has 29,464 split vertices and 36,286 triangles across 22 meshes, with one primitive per mesh and two shared materials, `Pip workshop` and `Pip filament`.

## Checks

The 1,133,494-byte source reopened in a separate Blender process with only its packed textures. Its 1,562,032-byte export matched the original byte for byte and passed the Khronos glTF Validator with zero errors or warnings. The [model tests](../../tests/pip.test.mjs) load the real GLB, skip browser pixel decoding and check pose isolation, reduced motion, boot contact, sampled glass clearance, continuity through handoffs, the moving grip and the recessed button. These sample vertices at selected poses. Inspect the materials, fingers, tray, lever grip, slopes and farewell in the browser at desktop size and 390 × 844 after changes.

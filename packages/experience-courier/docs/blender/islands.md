# The postal landmarks

[Open the editable set](islands.blend) or inspect its [browser export](../../src/assets/islands.glb). The three buildings, enamel lettering, gardens and terrain are original work under the [repository license](../../../../LICENSE). See the [asset register](../../ASSETS.md) for the shared surfaces and other models.

## Reopen, rebuild and compare

Use Blender 5.2.5 LTS with its bundled glTF exporter and Cycles. The compression step uses the MIT-licensed `gltfpack` command from meshoptimizer. Version 1.3.0 of the npm package produced this export. The following commands run from `packages/experience-courier` and keep all test output and tools outside the repository.

```sh
blender docs/blender/islands.blend

npm install --prefix /tmp/courier-island-tools --no-save gltfpack@1.3.0
export PATH="/tmp/courier-island-tools/node_modules/.bin:$PATH"

blender -b docs/blender/islands.blend --python-exit-code 1 \
  -P scripts/build_islands.py -- --out /tmp/island-review --reexport --review

blender -b --factory-startup --python-exit-code 1 \
  -P scripts/build_islands.py -- --out /tmp/island-rebuild

cmp /tmp/island-review/islands.glb /tmp/island-rebuild/islands.glb
cmp /tmp/island-review/islands.glb src/assets/islands.glb
node --experimental-strip-types --test tests/islands.test.mjs
```

`--reexport` uses the open scene and its existing bake. `--review` adds front, side and rear Cycles renders for each building after exporting. The camera, lights and seamless studio floor exist only in that review process. Pass `--gltfpack /path/to/gltfpack` to select another installation.

## Construction and editing

The [builder](../../scripts/build_islands.py) starts a fresh scene for a rebuild. All dimensions use a single scene unit per world unit. The Python recipes specify Y up, +Z forward and +X to the right. [Joinery](../../scripts/island_workshop.py) converts to Blender Z up with fronts facing −Y. It builds connected profiles, bevelled timber and masonry, glazed arches, lathes and radial assemblies. The building roots stand eight units apart in the source gallery. The Layout workspace opens with all three in view and displays their baked vertex colors. Their X offsets are for inspection. The browser places each local assembly on its own island.

- [The Sky Post Office](../../scripts/island_post.py) uses overlapping courses of individually varied clay tiles, half curtains, mortared walls, a bell tower, copper downpipes, a pillar box and a double-sided painted sign. `PostHouse` keeps its editable 0.012-unit bevel and weighted normals. `PostVane` rotates around the brass mast.
- [The windmill and observatory](../../scripts/island_landmarks.py) use tapered stone courses, timber decks, shaped brass gear teeth and sheet copper. Preserve the shafts, bearing heights and optical axis when editing the mesh islands in Edit Mode.
- Seed `1905` controls construction variation. Grain-oriented UVs repeat about every 1.6 world units. A 24-direction finite-range visibility bake adds crevice shade and a warm bounce to the active `Patina` vertex colors. The recipe adds color changes at exposed tile lips and along damp foundations. The Blender file is self-contained. The [surface library](../../src/art/materials.ts) adds repeatable color, normal and roughness maps in Three.js.

The saved scene matches the recipes without manual modifications. Preserve the original mesh colors when editing by hand. To rebake after reshaping a part, update its recipe and rebuild from the unshaded colors. Repeated baking into an existing `Patina` layer would darken the result. Review both the temporary source and the GLB before replacing the two tracked assets together.

## Runtime contract

The GLB applies the source modifiers, converts to Y up and includes 12 meshes with 44,558 triangles. It uses 15-bit position quantization via `KHR_mesh_quantization`, float UVs and vertex colors. Three.js can load it directly without a separate decoder. The compressed source is 997,567 bytes and the GLB is 2,234,712 bytes. All motion is procedural. The file carries no clips, images, cameras or lights.

Preserve the `Workshop.*` material names, root names and decompression nodes under each named pivot. [The batch builder](../../src/art/islands/workshop.ts) copies the geometry into local buffers, carries the baked colors through to the shared PBR finishes and batches rigid parts by surface.

| Root | Moving assemblies and placement |
| --- | --- |
| `SkyPost` | Keep `PostVane` above the clock tower. [The post office](../../src/art/islands/post.ts) adds the seconds hands, postal workbench, drying line, flower boxes and airship pier. |
| `WindGarden` | `MillHouse` carries `MillRotor` and `MillPinion` on parallel +Z shafts at heights 4.105 and 3.385. Their 24 and 16 teeth counter-rotate. The open belt drives `MillDrum` at the pulley radius ratio 0.176 / 0.295. [The wind garden](../../src/art/islands/wind-garden.ts) supplies the greenhouse, pool and waterfall. |
| `Observatory` | `ObservatoryMasonry` supports `TransitDome`, `TransitShutter` and `Refractor`. Their common origin is 2.383 units above the base. The barrel looks along +Z, pivots around X and tracks in azimuth with the dome. [The observatory](../../src/art/islands/observatory.ts) adds the meridian inlay, dial hands, pressure vessel, service stairs and geared orrery. |

[The four island sets](../../src/art/islands.ts) use [hand-drawn perimeters and clipped paving](../../src/art/islands/terrain.ts) around the [game positions](../../src/art/layout.ts). Each underside houses a ring with 24 teeth and an eight-tooth outboard pinion. [The lighthouse landing](../../src/art/islands/landing.ts) meets the [tower and crossing assemblies](machines.md). Leaves, cloth, smoke and fine droplets share the eastward breeze with a quarter-strength component toward +Z. Reduced motion holds the mechanism poses and canopy time and hides airborne moisture.

## Validation

A fresh Blender process reopened the compressed file, checked UVs and vertex colors, rendered all nine views and produced a byte-identical GLB. The builder also checks node names, shader inputs and material keys after compression. The browser review covered desktop and portrait views of all four yards, the bridge and lift approaches and the island map.

The [headless checks](../../tests/islands.test.mjs) verify gear phase, pulley speed and reduced motion. The terrain check sampled the 81 permanent walkable cell centers and the 125 midpoints joining adjacent cells. It cast one downward ray at each position and 24 more around a radius of 0.375. All 5,150 samples met a surface near foot height and cleared solid scenery above it. The test excludes flexible foliage, the character and separately animated mechanisms. Recheck the moving decks, the turnbridge sweep and the telescope through their full travel whenever the set changes.

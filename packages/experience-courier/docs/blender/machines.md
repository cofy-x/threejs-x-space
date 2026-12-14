# Cloudline 05 and the postal route

The [editable mailship](ship.blend), its [construction recipe](../../scripts/build_mailship.py), the [browser model](../../src/assets/ship.glb) and the moving mechanisms are original work under the [repository license](../../../../LICENSE). The ship uses a packed textile print drawn in the recipe. See the [asset register](../../ASSETS.md) for the rest of the set.

## Reopen, rebuild and review

Run from `packages/experience-courier` with Blender 5.2.5 LTS and its bundled NumPy, Cycles and glTF exporter. No additional add-ons or image files are needed.

```sh
blender docs/blender/ship.blend

blender -b docs/blender/ship.blend --python-exit-code 1 \
  -P scripts/build_mailship.py -- --verify --output /tmp/mailship-export

blender -b --factory-startup --python-exit-code 1 \
  -P scripts/build_mailship.py -- --output /tmp/mailship-build --review

node --experimental-strip-types --test tests/machines.test.mjs
```

The first command opens the saved model. Use **Select Linked** in Edit Mode on a fin, spar, lamp or panel to edit a component. Keep each assembly unparented, with rotation and scale applied. The second command checks the open file and exports it without rebuilding. The third generates a new compressed source and GLB in an isolated process. `--review` adds a temporary Cycles studio after export and renders the launch, profile and engine views. It works with either background command.

The script is the complete recipe. There are no hand edits. Record changes in the recipe or preserve manual edits in a separate file and export them with `--verify`. Regeneration replaces files in the chosen output directory. Inspect the renders and test the GLB in the game before replacing the source and export together.

## Construction and runtime contract

1. `envelope()` sweeps 41 cross sections of 96 vertices along the 11.4-unit gasbag. The changing radius gives the nose more volume than the tail. Twenty-four sewn gores have shallow relief. `canvas()` draws the winged seal, stripes, stitches and woven dye variation with seed `1905`. It packs the result as one 2048 × 1024 sRGB JPEG, 372,809 bytes, on the `Aerostat` material.
2. Suspension hoops follow the skin. Four tailplanes brace against the rear bands. Tapered stays support the walnut gondola, deck, window banks, ladders and twin engine nacelles. The two three-bladed propellers use opposite blade pitch.
3. The `Canvas` UV layer wraps the gasbag and uses local planar projections on smaller parts. The source keeps editable bevels and weighted normals. Export evaluates modifiers with one bevel segment in place of two and restores the editing settings. The GLB has indexed triangles, normals, UVs and nine materials. `KHR_materials_emissive_strength` supplies the running and cabin lights. Three.js loads it directly, without an extra decoder, external images, cameras, lights or animation clips.

One Blender unit equals one world unit. The nose faces +X. Blender +Z becomes browser +Y, and Blender −Y becomes browser +Z. The hull is centered on the envelope. Seven fixed assemblies have zero translation. The four moving assemblies use the following pivots in browser coordinates.

| Node | Pivot | Runtime use |
| --- | --- | --- |
| `PropellerPort` | (−1.58, −2.11, 1.28) | Local X shaft |
| `PropellerStarboard` | (−1.58, −2.11, −1.28) | Opposite local X rotation |
| `MailPennant` | (−2.60, −1.61, 0) | Local Z flutter increases towards the loose edge |
| `SignalLamp` | (2.29, −2.625, 0) | The `Running lights` insert flashes back at the tower |

[Flight code](../../src/art/machines/mailship.ts) batches the fixed assemblies by material. It owns the animated geometry and fades the ship into view through mist. The model remains hidden until seven seconds into the ending. The signal starts just before eleven seconds and the ship turns toward the islands.

## Machines made in Three.js

The [route assembly](../../src/art/machines.ts) builds each mechanism around the shared [landing and socket coordinates](../../src/art/layout.ts). [Workshop](../../src/art/machines/workshop.ts) batches fittings by moving part and surface, samples 25° involute teeth and omits fine hardware at a distance. To move a machine, check the footpath, approach pose and camera as well as the mesh.

- [Energy core](../../src/art/machines/energy.ts) owns one radius-0.225 object. Its socket centers sit 0.61 units above the housing feet. Two rigid glass shutters roll below the equator and retract into the parcel stand before pickup. The shader refracts a view ray inside the sphere to sample the filament. Reflective glass, floating sparks, ceramic insulators, a moving armature and a local light complete it. [Pip](../../src/art/pip.ts) moves this same object through the pickup, tray and insertion poses.
- [Crossings](../../src/art/machines/crossings.ts) rise 0.55 over 4.75 units. The drawbridge recomputes both rope tangents and the wrap around each pulley. The payout drives a 24-tooth drum and 12-tooth pinion. The turnbridge has a 40-tooth wheel, 10-tooth pinion and four positions at −68°, −34°, 0° and 34° measured from east toward south. The bounded sweep keeps the deck out of the observatory road. A disconnected, unlocked bridge returns to its park position. A locked bridge stays aligned and traversable.
- [Garden lift](../../src/art/machines/lift.ts) uses the journey height for the platform and socket. Counterweights move the same distance in reverse. Sheaves drive 18- and 9-tooth wheels alongside the guides. Two piston sections extend equally. The curved aprons clear the car at both levels.
- [Lighthouse](../../src/art/machines/lighthouse.ts) builds the masonry, stairs, gallery, glazed lantern and Fresnel assembly. The tower drive starts at delivery. A rising conduit and successive window lights lead to the flare and beam. The beam approximates scattering inside a tapered volume. The core and beam use local optical approximations to avoid a second scene render.

## Validation

The 679,564-byte source reopened in a separate Blender process with its image packed and paths relative. The 1,284,388-byte GLB has 11 meshes, 35 primitives, 23,909 split vertices and 19,580 triangles. Both exports passed Khronos glTF Validator with zero errors or warnings. Untextured fittings retain UVs for repainting. The clean re-export matched the hierarchy, pivots, indices and packed image. Vertex attribute differences were below 0.000001.

The [machine tests](../../tests/machines.test.mjs) check dome clearance, gear phase, cable travel, deck alignment, lock behavior, the moving lift socket and replay. They skip browser image decoding. Chromium reviews at desktop size and 390 × 844 covered early removal, reverse travel, all four turn positions, delivery, the answering lamp and the final approach. After editing, also inspect the hand contacts and moving clearances in the game.

# Hangar 04 assets

## Origin and distribution

The machine designs, mechanical rigs, bay, quay, service vehicles, lettering, surface patterns, light bakes, rendered thumbnails and sound design were made for this experience. They ship with the source under the [repository MIT license](../../LICENSE). The [design study](docs/direction.md) links to reference photography. No external models, image maps, panoramas, fonts, sound samples or music were taken from those references. The painted numbers and emblems use geometry drawn in the recipes. The interface uses system fonts. The [sound stage](docs/sound.md) synthesizes its sources with Web Audio.

[Blender sources and rebuild instructions](docs/blender/README.md) include the six editable files, the generator entry points and the checks for comparing a new export with the checked-in assets. The Python generators use Blender's own API. The [packer](scripts/compress.mjs) uses the MIT-licensed [meshoptimizer](https://github.com/zeux/meshoptimizer) encoder. The [loader](src/render/assets.ts) uses the decoder distributed with [Three.js](https://github.com/mrdoob/three.js). Library dependencies remain under their respective licenses.

## Geometry contract

| File | Role | What must survive export |
| --- | --- | --- |
| [vortex.glb](src/assets/vortex.glb) | Endurance coupe | Front hubs, rolling carriage, jacks, reeved hoses and optical mask |
| [titan.glb](src/assets/titan.glb) | Quarry vehicle | Opposed wheel journals, stabilizers, sliding deck and lift rams |
| [seraph.glb](src/assets/seraph.glb) | VTOL | Duct bearings, wing rails, shutters and feather pivots |
| [onyx.glb](src/assets/onyx.glb) | Long-wheelbase bike | Split wheel carriers, hip slides, spine, feet and tail chain |
| [hangar.glb](src/assets/hangar.glb) | Eight batched environment meshes | Corner radiance, treatment codes and group names |

All five files use glTF 2.0 with `EXT_meshopt_compression` and `KHR_mesh_quantization`. Coordinates are metres with +Y up. Each machine has a single `Deploy` clip. Its tracks carry local translations and rotations. Keep node names and the `layer`, `explode` and optional `track` extras. The [rig](src/render/rig.ts) uses them for the exploded offsets, label text, hit testing and camera bounds. Some meshes have several instances. Keep each instance's pivot.

[The exporter](scripts/export_machine.py) rounds positions to 1/16,384 m and metre UVs to 1/4,096. Corner normals are normalized signed 16-bit triples with a padding word. `COLOR_0` is a preview swatch. `_SURFACE` contains four unsigned bytes for finish index, machined bevel, short-range visibility and fine-detail membership. The solid and optical draws have separate primitives. The ordinary index stream contains the complete part. Its `extras.baseCount` prefix omits the fine work. Optional `extras.travel` identifies another index accessor that reuses the same vertices for moving views at lower budgets. [Motion simplification](scripts/travel.mjs) locks painted and optical stock as well as thin bearing surfaces.

The hall uses 1/2,048 m positions. In its `COLOR_0`, the first three components store the square root of radiance divided by one plus radiance, with the ratio taken before the square root. The fourth component distinguishes hanging equipment, the harbour surface and painted gate sections. [The hall shader](src/render/hangar.ts) reconstructs the light values.

## Materials and indirect light

[The finish table](src/assets/finishes.json) supplies an sRGB base colour, metallic fraction, roughness, clear coat and optional emission per slot. Common stock precedes machine-specific paint, accents, lamp colours and glazing. Preserve order when editing. Rebuild the machines if a slot moves. The [metal shader](src/render/metal.ts) combines the slots with edge exposure, baked cavity visibility, directional tool marks, carbon weave, grease, scratches and wetness. Use Studio to check a change in each lighting setup. Compare the highlight on a curved shoulder with bare machined metal, tyre rubber and the unlit side of the same part.

| Map | Sampling | Source and use |
| --- | --- | --- |
| [milling.png](src/assets/milling.png) | 512² linear RGB | Tangent normal from a selected-to-active Cycles bake of a displaced plate onto a flat receiver. The material repeats this pattern across the moving castings. |
| [stock.webp](src/assets/stock.webp) | 1,024² linear RGB | Scratches and deposits, erosion, moisture and oils. |
| [concrete.jpg](src/assets/concrete.jpg) | 1,536² linear RGB | Two slopes of a cut aggregate surface and a fine albedo mask. |
| [apron.webp](src/assets/apron.webp) | 1,024² linear RGB | Drainage, wheel tracks and staining across the apron. |
| [weather.webp](src/assets/weather.webp) | 512² linear RGB | Three independent noise scales for haze, spray and weathering. |
| [bay.hdr](src/assets/bay.hdr) | 1,024 × 512 RGBE | Cycles panoramic radiance at the bay. Three.js filters the panorama for varying specular roughness. |
| [bay-reflections.webp](src/assets/bay-reflections.webp) | 768 × 1,024 sRGB | Precomputed CubeUV roughness levels for the fallback without floating-point render targets. Restore the linear range with a factor of 24. |
| [diffuse.bin](src/assets/diffuse.bin) | 78 × 7 × 15 RGBA16F | Little-endian indirect diffuse receiver samples. Pack six 13-wide X blocks in +X, +Y, +Z, −X, −Y, −Z order. |

The light grid spans X from −14 to 14 m, Y from 0.074 to 11 m and Z from −21 to 21 m. [The bake](scripts/hangar_bake.py) excludes direct light from the receiver volume. The shader samples it at each moving surface's world position, blending face samples by the surface normal. The fixed bay has its own direct and bounced light bake. Key, rim, lamps, shadows, wet floor reflections and contact effects update in the browser. A moving machine can receive the baked bounce. It cannot relight the baked volume. The other Studio lighting setups reuse the same bake.

WebP and JPEG compress downloads. The GPU samples decoded textures. The high-to-low bake covers repeating machining relief. Large seams, bevels, panel thickness, hydraulic lines and engraved marks are modeled. The [measurements](docs/performance.md) distinguish compressed bytes from runtime storage.

## Preview images

The [machine cards](src/assets/cards/) are transparent browser renders of both endpoints. See the [rebuild guide](docs/blender/README.md#review-before-replacing-assets) to regenerate them. The [portal cover](../../apps/portal/public/hangar-04.webp) uses the last Vortex pose at 1968 × 1574, Cinematic camera, High quality, Original finish and Rainy hangar with the controls hidden. Resize that frame to 1240 × 992 with Lanczos and encode WebP at quality 90. The portal can show it without loading a machine.

Each [loading portrait](src/assets/portraits/) is a browser capture of the corresponding mechanism at 100%. Choose the first [Macro stop](src/render/shots.ts) on that machine, keep Original finish and Rainy hangar and save a 4K frame. The four stops are Optical mask, Shutter assembly, Flight optics and Predator optics. Resize the PNG to 1440 × 810 with Lanczos and encode a WebP at quality 82. For example, to regenerate the Vortex portrait from the package directory, use FFmpeg with libwebp.

```sh
ffmpeg -i vortex.png -vf scale=1440:810:flags=lanczos -frames:v 1 \
  -c:v libwebp -pix_fmt yuv420p -quality 82 -compression_level 6 src/assets/portraits/vortex.webp
```

[Arrival](src/components/fleet.tsx) requests only the selected portrait while the model and materials load. It leaves the status text visible if the image fails. The portrait is removed before the interactive sequence and never appears in the showreel.

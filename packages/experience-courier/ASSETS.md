# Clockwork Courier asset register

All models, surface recipes, motion, weather, stamps, interface drawings, synthesized sound and the Portal photograph were created for this project. They are covered by the [repository MIT license](../../LICENSE). The typefaces below retain their own licenses. Reference photographs are for study only. The game makes no requests to model libraries, CDNs, remote fonts or audio services.

## Blender assets

The [authoring guide](docs/blender/README.md) links the construction recipes, export steps and scene contracts. These are the three glTF 2.0 models fetched by the [route loader](src/world.ts).

| Model and source | Compressed source | GLB | Triangles | Contents |
| --- | ---: | ---: | ---: | --- |
| [Pip](docs/blender/pip.blend) → [courier.glb](src/assets/courier.glb) | 1,133,494 B | 1,562,032 B | 36,286 | 22 articulated meshes, eye morph and three packed 1024 × 1024 maps |
| [Buildings](docs/blender/islands.blend) → [islands.glb](src/assets/islands.glb) | 997,567 B | 2,234,712 B | 44,558 | 12 meshes for the post office, mill and observatory, with UVs and shaded vertex colors |
| [Mailship](docs/blender/ship.blend) → [ship.glb](src/assets/ship.glb) | 679,564 B | 1,284,388 B | 19,580 | 11 assemblies and a packed 2048 × 1024 printed gasbag |

The browser uses Three.js GLTFLoader with the built-in quantized mesh and emissive strength extensions. Each file is self-contained. The runtime requires no separate geometry decoder. The compressed Blender archives and review cameras stay out of the browser build.

[Terrain and gardens](src/art/islands.ts), [mechanisms and the lighthouse](src/art/machines.ts) and [the courier's motion](src/art/pip.ts) are authored in code. The models contain no baked motion clips. The game has one [energy core](src/art/machines/energy.ts), including during a handoff. The courier, lift and sockets take turns placing the same object.

## Surface and volume data

| Files | Encoding | Construction |
| --- | --- | --- |
| [surfaces.webp](src/assets/surfaces.webp) and [relief.webp](src/assets/relief.webp) | Two 1536 × 1536 atlases. Sixteen 384 × 384 swatches hold sRGB pigment, tangent-space normal X and Y, and roughness. | [Surface recipe](scripts/bake_surfaces.py), seed 192503. [Materials](src/art/materials.ts) cut repeatable tiles for independent mipmaps and anisotropic sampling. |
| [weather.webp](src/assets/weather.webp) | A 192 × 192 × 64 volume of density, sun transmittance and overhead visibility. | [Cloud recipe](scripts/bake_weather.py), seed 510092. [Sky](src/render/sky.glsl) integrates scattered radiance from the current camera through the volume. |
| [wisps.png](src/assets/wisps.png) | A 64 × 64 × 64 scalar erosion field. | The same weather recipe supplies small cloud details, [mist](src/render/mist.glsl) and variation on the [mountain mesh](src/render/ridges.ts). |
| [indirect.webp](src/assets/indirect.webp) and [visibility.webp](src/assets/visibility.webp) | Two 128 × 80 × 64 volumes in X, Z, Y order. RGB diffuse return, sky visibility, local clearance and lamp transfer. | [Set survey](scripts/light-set.mjs) and [light transport](scripts/bake_irradiance.py). The shader reconstructs the square-root encoded radiance and adjusts lamp contribution with dusk. |

Each volume is stored as eight rows of eight slices. [The unpacker](src/render/volume.ts) reconstructs a 3D texture at load time. The sky, shadows, mist, lens and color transform are rendered from the current view. [Lighting](src/render/lighting.ts) generates an HDR reflection environment and day and night spherical harmonics in memory.

## Drawings, cover and sound

- [Postal artwork](src/art/postage.ts) draws **First Dispatch**, **Windflower** and **North Star** as SVGs for both the scene and the album. [Interface](src/interface.tsx) includes the winged letter, button symbols and cancellation mark.
- [Portal photograph](../../apps/portal/public/clockwork-courier.webp) is a 1280 × 960 WebP, 125,052 bytes. It was captured in a production browser build in Photo mode, near the start of the route. The [preview component](../../apps/portal/src/components/courier-preview.tsx) loads this file independently of the game.
- [Soundscape](src/sound.ts) uses Web Audio oscillators, filtered noise, envelopes and stereo panning with distance attenuation. It contains no recordings, samples or third-party music.

## Third-party typefaces

The supplied Latin variable WOFF2 files are unchanged Fontsource builds with shortened local filenames. The license texts and copyright notices travel with the files. The handbook also links the copies emitted in the production build.

| Family | Files | Source and attribution |
| --- | --- | --- |
| Fraunces | [Regular](src/assets/type/fraunces.woff2), [italic](src/assets/type/fraunces-italic.woff2), [SIL OFL 1.1](src/assets/type/fraunces-OFL.txt) | Copyright 2020 The Fraunces Project Authors. [@fontsource-variable/fraunces 5.3.2](https://www.npmjs.com/package/@fontsource-variable/fraunces/v/5.3.2), Latin weight axis, normal and italic. |
| DM Sans | [Regular](src/assets/type/dm-sans.woff2), [SIL OFL 1.1](src/assets/type/dm-sans-OFL.txt) | Copyright 2014 The DM Sans Project Authors. [@fontsource-variable/dm-sans 5.3.1](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/5.3.1), Latin weight axis, normal. |

Keep the OFL notices when redistributing the font binaries. The Blender models, generated graphics and audio have no font dependencies at authoring time.

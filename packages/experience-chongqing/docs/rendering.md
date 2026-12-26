# Rendering and source assets

All positions are in meters. Y points up, X points right from the terrace and the main view looks down negative Z. The terrace sits at Y = 0. The [camera](../src/runtime.ts) uses a near plane of 0.068 m and a far plane of 22 km. Its vertical field of view varies from 60° to 91° with aspect ratio.

## Light transport

[The offline integrator](../scripts/irradiance.cpp) traces the stationary street geometry with Embree 4. It samples the sky shader in linear light, tests visibility to local emitters and follows up to two diffuse bounces. Thin foliage is subsampled and transparent objects are excluded. The current bake uses 1,536 paths per probe and 384 per ground texel plus 32 soft shadow samples for each ground texel. Geometry, outgoing light and emitter placement are fixed for this bake. The motion of fans, leaves, laundry and steam does not change indirect shadows.

The volume has 56 × 32 × 256 probes. Lattice coordinates `(i, j, k)` map to the street as follows.

```text
z = 0.25 k - 9
x = 0.32 i - 8.8
y = max(0, 0.22 z - 0.25) + 0.35 j - 0.68
```

Each probe stores six directional RGB lobes as the square root of half the linear irradiance, clipped at 2. The [runtime](../src/render/lighting.ts) reconstructs a trilinear 3D texture and blends signed lobes with squared normal weights. A separate 512 × 2048 map samples the actual stepped grade at 32 texels per meter. Small objects also receive screen-space contact shading. Analytical specular lobes follow the viewer. This is a hybrid HDR renderer with a fixed time of day.

[Polished treads](../src/render/mirror.ts) use a half-float planar reflection at 49% of the image dimensions with an oblique near plane. A single view follows the grade just ahead. Reflection parallax on a different flight is approximate. Surface normals, ripple displacement, roughness-dependent mip levels and grazing-angle Fresnel control the result. The mirror includes local buildings and sky. The [river](river.md) has an independent reflection cache and wave shader. [Runoff](../src/runoff.ts) couples falling droplets to short impact rings. A moving normal field follows the curbs downhill over each tread and riser. Water depth and pooling are authored, without fluid simulation.

[The shared HDR camera](../../three-utils/src/hdr-camera.ts) meters center-weighted log luminance in a 64 × 64 texture. A pair of 1 × 1 floating-point targets stores adaptation over time. Exposure is clamped to 0.60–2.35. The response reaches 90% of a brighter scene's correction in about 0.87 s and recovers toward darkness in about 1.59 s. Five scales of filtered highlights, depth-based contact shading, a small radial warp, chromatic offsets, vignette, a filmic curve and grain finish the image for an ordinary display. After Rain imports this same camera. The earlier study's camera code is unchanged.

[Resolution control](../src/render/budget.ts) caps the desktop frame at two million pixels and touch devices at 920,000. The renderer checks a GPU fence before submitting another frame, keeps simulation separate and reduces resolution when moving. A slow walk can reuse the previous reflection projection for one frame between updates. Full resolution returns at rest. The cost of standing views is limited by a lower animation refresh rate. The desktop path uses up to four samples where supported.

## Rebuild the art

The repository includes the optimized results. Only maintainers editing the assets need these steps. Use an isolated scratch directory and review each result before replacing its counterpart in [src/assets](../src/assets). Start the portal development server from the [experience notes](../README.md) first. Run the commands below from the repository root in a second shell on a little-endian machine.

```sh
cd packages/experience-chongqing
scratch=$(mktemp -d)
printf 'http://localhost:5173/@fs%s/scripts/prints.html\n' "$PWD"
printf 'http://localhost:5173/@fs%s/scripts/irradiance.html\n' "$PWD"
```

### Surfaces and lettering

With Python 3, NumPy, SciPy and Pillow installed, generate six seamless 1024² albedo and detail pairs.

```sh
python3 scripts/weather.py "$scratch"
```

[The generator](../scripts/weather.py) uses seed 1871. Warped masonry joints, sparse Voronoi cracks, chipped plaster, mineral deposits, runoff and moss affect reflectance and height. Red and blue in the detail map encode horizontal and vertical slopes. Green stores roughness. The [surface shader](../src/surfaces.ts) projects by dominant axis in world meters.

Open the first URL printed above with a CJK-capable system font and save `prints.webp`. [The authoring script](../scripts/prints.ts) paints a 2048² sheet of curtains, signs, plaques, kitchen tiles and fan grilles with seed 314. The shipped sheet was rendered in Chromium with WenQuanYi Zen Hei available as a fallback. The text on objects is local street artwork. The runtime loads the sheet directly. Font files are not distributed. The address table and coordinates live in [regions.ts](../src/street/regions.ts).

### Storm sky

Use a C++17 compiler with OpenMP and FFmpeg with WebP encoding. [The cloud integrator](../scripts/clouds.cpp) ray marches a three-dimensional density field with secondary samples toward the sun and sky. [The sky shader](../src/render/sky.ts) recombines transmittance, sunlight and skylight coefficients, slowly shifts the longitude and renders three layers of distant ridges. Cloud lighting is preintegrated and the clouds have no local parallax.

```sh
g++ -O3 -march=native -ffast-math -fopenmp -std=c++17 scripts/clouds.cpp -o "$scratch/clouds"
"$scratch/clouds" 5120 "$scratch/sky.rgb"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 5120x1280 -i "$scratch/sky.rgb" \
  -vf scale=4096:1024 -c:v libwebp -quality 95 "$scratch/storm.webp"
```

### Irradiance

Update the local sky, surface and print maps before exporting the scene. Open the second URL and save the download from [the exporter](../scripts/irradiance.js) as `street.bin` in the scratch directory. This intermediate stores the emitters, a 128 × 48 floating-point sky, the ground profile and world-space triangles with average linear albedo. The exporter expands instances. Regenerate both lighting maps after any change to geometry, surface reflectance, lamps or sky.

```sh
g++ -O3 -march=native -fopenmp -std=c++17 scripts/irradiance.cpp -lembree4 -o "$scratch/bake"
"$scratch/bake" "$scratch/street.bin" "$scratch/probes.rgb" 1536 "$scratch/ground.rgb"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 2688x1024 -i "$scratch/probes.rgb" \
  -c:v libwebp -quality 96 "$scratch/irradiance.webp"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 512x2048 -i "$scratch/ground.rgb" \
  -c:v libwebp -quality 96 "$scratch/ground.webp"
```

### Ambience and provenance

The original [alley ambience](../src/assets/alley.mp3) was created with OpenAI Sound for this project. It is a synthetic recording of roof drips, a drain, distant traffic, ventilation and faint kitchen sounds under a quiet summer evening. The brief specified a steady 18-second stereo loop in a narrow residential alley after a thunderstorm, without speech, footsteps or music. The included MP3 is the runtime master. To prepare an alternative 48 kHz stereo PCM16 take, use [the loop script](../scripts/ambience.py) and FFmpeg. The crossfade overlaps the first and last second. Generating a fresh take will produce different sound.

```sh
python3 scripts/ambience.py input.wav "$scratch/loop.wav"
ffmpeg -i "$scratch/loop.wav" -codec:a libmp3lame -q:a 4 "$scratch/alley.mp3"
```

[Web Audio](../src/audio.ts) adds distance-based kitchen clinks, filtered wind, the hum of a fan, wet footfalls and a passing horn. A pair of short filtered echoes decreases near the river. Audio is opt-in. Original code, artwork, generated sounds and the portal still are distributed with the [repository license](../../../LICENSE). The camera, light exporter and cloud calculations derive from [After Rain](../../experience-after-rain/README.md) in this repository. The reference photographs are study material only.

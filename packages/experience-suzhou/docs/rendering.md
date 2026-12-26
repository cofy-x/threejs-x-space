# Rendering and authoring

## Light transport

[After Rain](../../experience-after-rain/README.md) and [River Steps](../../experience-chongqing/README.md) established the camera and offline lighting approach. The [shared camera](../../three-utils/src/hdr-camera.ts) still meters a linear half-float frame on the GPU. A center-weighted logarithmic average drives a 0.60–2.35 exposure multiplier with different brightening and darkening rates. Small depth-based contact shadows, five scales of bloom, mild wide-angle distortion, grain and a filmic shoulder precede display. An optional sample-coordinate function adds the Suzhou lens drops in that same pass. The canvas presents a tone-mapped image on a normal display.

The [sky](../src/render/sky.ts) has broad soft light from the northwest. The [exporter](../scripts/irradiance.js) renders 128 × 48 linear sky samples and exports the geometry assembled by the browser. This bake used 448,373 triangles and 19 local emitters. It approximates leaf opacity by thinning the foliage and uses per-face mean albedo. A dark plane accounts for the canal in the diffuse paths.

The [Embree baker](../scripts/irradiance.cpp) tests emitter visibility, follows up to two diffuse bounces and gathers 1,536 stratified directions per probe. The lattice contains 100 × 24 × 256 probes with spacing of 45, 43 and 40 cm along X, Y and Z. Each holds six directional irradiance values. RGB channels encode the square root of half the linear value, capped at 1. The atlas is 4,800 × 768 pixels. [The material code](../src/render/lighting.ts) unpacks it into a 200 × 72 × 256 filtered volume, decodes it and weights the three incident lobes by the squared normal components.

At street level a separate 1,152 × 2,048 map resolves shadows beneath the eaves, pots and benches. It has 24 texels per meter, 384 diffuse samples and 32 area-light samples per evaluated texel. Moving objects receive light from this static field. Their motion changes highlights, reflections, screen-space occlusion and small caustic patterns on the arch. Dynamic objects do not rebake the indirect light.

## Rain and reflection

The [weather generator](../scripts/weather.py) uses seed 6151 for ten periodic 1,024² pairs. [Surface setup](../src/surfaces.ts) reads sRGB albedo, two linear slopes in red and blue and roughness in green. Slate repeats over 3.7 m, plaster over 3.83 m and roof tile over 1.4 m. Larger damp patches, moss near the plinth, fine runnels and a drier strip under the eaves break up repeating detail.

[Rain](../src/rain.ts) renders the upper surface of the stationary street into a 768 × 1,408 depth target once. The GPU tests airborne drops against that surface, moves them at 5.8–8.22 m/s with a small lateral drift and places brief impact sprays on top of the surface. The moving field contains 11,000 streaks on desktop and 4,800 on touch devices. Authored eave and outlet locations add separate gravity-driven drips. This single overhead layer approximates tree shelter and misses moving canopy edges. The umbrella masks rain near the camera. Edge droplets refract and slide over the lens independently, without a fluid coalescence model.

[Two reflected cameras](../src/render/mirror.ts) clip the scene at the waterline and the local wet paving level. Each uses a slightly wider projection and a mipmapped half-float target. The facing plane of a puddle on a stair is approximated by the local horizontal plane. Roughness and normal variation control the reflection blur. [The canal](water.md) has its own spatial history, Fresnel response, underwater tint, rain impacts and ripples.

## Rebuild surfaces and light

The shipped maps work without any authoring tools. To edit surfaces, run the following from `packages/experience-suzhou` using Python 3 with NumPy, SciPy and Pillow.

```sh
python3 scripts/weather.py src/assets
```

Regenerate the light after moving the houses, bridge, trees, emitters or sky, or changing the average surface reflectance. Start the authoring server from the **workspace root**.

```sh
pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-suzhou --host 127.0.0.1 --port 18302 --strictPort
```

Visit [the street exporter](http://127.0.0.1:18302/scripts/irradiance.html) and download `street.bin`. In a second terminal, work from **packages/experience-suzhou** with a C++17 compiler, OpenMP, Embree 4 development files and FFmpeg with libwebp. Adjust the download path if needed.

```sh
scratch=$(mktemp -d)
g++ -std=c++17 -O3 -march=native -fopenmp scripts/irradiance.cpp -lembree4 -o "$scratch/bake"
"$scratch/bake" "$HOME/Downloads/street.bin" "$scratch/probes.rgb" 1536 "$scratch/ground.rgb"
ffmpeg -y -f rawvideo -pixel_format rgb24 -video_size 4800x768 -i "$scratch/probes.rgb" -c:v libwebp -quality 96 src/assets/irradiance.webp
ffmpeg -y -f rawvideo -pixel_format rgb24 -video_size 1152x2048 -i "$scratch/ground.rgb" -c:v libwebp -quality 96 src/assets/ground.webp
```

Use fewer samples for geometry studies. Reload the viewer after both files are written. Keep the binary geometry, raw pixels and compiled executable outside the repository.

## Listening and asset provenance

The two MP3s are original effects generated for this walk using OpenAI Sound. The stereo background uses light rain on tile, leaves and paving, soft city air and occasional distant birds. The second take contains spaced wooden scull strokes, pivot creaks and water draining from the blade. The references in the other notes were used for observation only. No location recordings or music from those sources are distributed.

[The Web Audio mix](../src/audio.ts) loads the MP3s on request. The same scene coordinates place the kitchen, eaves, door, channel and moving blade. The mix varies rain color with estimated shelter and uses the walker's distance to trigger steps, including shorter stair intervals. Filtered noise, transients and short resonances supply air, steam, metal clinks, a bell, timber, splashes and drips. There is no spoken dialogue. Five selectable regions of the scull take vary in rate. Stroke phase gates the sound. Delays of 51, 93, 148 and 227 ms feed the filtered arch return as the boat passes. This is a geometric approximation of shelter and echo.

The exact playback assets are included. To substitute a new 28-second stereo PCM16 rain take and a ten-second scull take, use [the loop tool](../scripts/ambience.py) and the following encoding settings. The loop tool crossfades one second across the join. Check the stroke offsets in the mixer against the new recording.

```sh
python3 scripts/ambience.py rain.wav loop.wav
ffmpeg -i loop.wav -codec:a libmp3lame -q:a 4 src/assets/rain.mp3
ffmpeg -i scull.wav -ac 1 -af volume=5dB -codec:a libmp3lame -q:a 3 src/assets/oar.mp3
```

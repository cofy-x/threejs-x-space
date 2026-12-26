# Rendering and sound

## Light transport

The scene uses metres with Y up. The lane coordinate S is −Z. The opening is at S = 5, the service court at S = 35 and the drying pole at S = 54. The lane faces a low western sun. The vector from a surface toward the sun is proportional to (0.112, 0.36, −1), about 19.7° above the horizon. This artistic choice represents a summer afternoon around 17:30. The direction stays fixed so the sky, bounce and direct shadows agree. The world has no surveyed compass orientation.

- [World setup](../src/scene.ts) uses linear RGB (8.4, 6.25, 4.14) for the directional light. Its depth camera spans 24 × 25 m with near and far planes at 0.2 and 85 m. Quantization in the light's coordinate frame stabilizes fine shadows during a walk. Bias is −0.000061 with 12 mm normal bias. [Desktop shadow filtering](../src/render/sun.ts) uses five blocker samples and twelve filter taps with a penumbra radius of about 4.63 mm per metre of separation, bounded by texel size and a maximum filter width. Coarse pointers use Three.js soft PCF.
- The [scene exporter](../scripts/irradiance.js) reads the linear sky at 128 × 48 directions, four local emitters and the static opaque geometry with approximate diffuse reflectance. The [Embree 4 solver](../scripts/irradiance.cpp) samples 512 directions per probe. A path can hit two diffuse surfaces, picking up colored reflectance, visibility toward a sampled solar disc, room light and sky. Direct sunlight on the visible surface is evaluated live. The static volume omits flexible meshes and tagged movers. This keeps the father and hanging cloth out of the baked occlusion.
- The probe lattice contains 100 × 24 × 256 positions spaced by (0.27, 0.44, 0.43) from (−13, 0.06, −100). Six directional lobes at each location store square-root-encoded RGB coefficients. Atlas values saturate at two linear units. [At load time](../src/render/lighting.ts) the browser repacks the 4800 × 768 atlas into a linearly filtered 200 × 72 × 256 RGBA8 texture. Shading selects one sign per axis, squares the samples and weights them with the squared world normal. The paving uses a separate upward-facing 480 × 2200 bake at 20 texels/m and 128 paths per active texel.
- Thin walls can leak interpolated light and the sky contribution omits detailed canopy bounce. A local diffuse estimate near the sheets supplies warm fill. Moving objects receive probe lighting without feeding new paths back into the bake. The [cloth shader and collision limits](wind.md) describe direct backlighting and its single-depth approximation. Contact shading uses scene depth and additional small geometry under selected moving objects.
- [Paving](../src/ground.ts) blends 15 footprints with multiscale aggregate. A drying term approaches 0.22 at a rate of 0.003 per second. Roughness ranges from 0.91 on dry concrete through 0.42 on damp areas to 0.106 in pools. A [reflected camera](../src/render/mirror.ts) clips against the pavement and draws to a mipmapped half-float target at 48% linear resolution on desktop or 36% on touch. The normal runtime updates on turns and every second frame, or every third under sustained load. A steep upward view skips the reflection. Other shiny materials use approximate directional environment samples.
- [Clouds](../scripts/clouds.cpp) integrate a 3D density field offline. The [sky shader](../src/render/sky.ts) reconstructs color from coverage, solar scattering and skylight. Distance and angular proximity to the sun control haze. Two small backlit volumes of drifting dust read the real light depth texture.
- The [shared HDR camera](../../three-utils/src/hdr-camera.ts) renders linear half floats. A 64 × 64 center-weighted log luminance meter targets 0.057 with exposure clamped to 0.60–2.35. Adaptation rates are 1.45 and 2.65 per second. Highlight diffusion, depth contact shading, mild radial lens distortion, subpixel color separation, vignetting, a filmic curve and grain finish the image. Test the meter by leaving the passage, looking up, then looking into the open kitchen.

The design carries over the shared camera and uses the earlier [Japanese street](../../experience-after-rain/README.md), [Chongqing steps](../../experience-chongqing/README.md) and [Suzhou water lane](../../experience-suzhou/README.md) as engineering references. The scene-specific geometry builder, sky integration, mirror, inputs and probe baker use techniques from those experiments. In particular, Suzhou's directional probe approach is extended here to sample the sun on diffuse hits.

## Rebuilding the maps

The checked-in files are ready to run. Authoring needs Python 3 with NumPy and Pillow including WebP, the [lettering font](homes.md#surface-generation), a C++17 compiler with OpenMP, Embree 4 and WebGL 2 in the exporting browser. Embree runs in the authoring process only. Run from the package directory. Generate the sky before exporting the scene.

```sh
python3 scripts/homes.py
python3 scripts/paving.py src/assets
g++ -std=c++17 -O3 -ffast-math -fopenmp scripts/clouds.cpp -o /tmp/clouds
/tmp/clouds 4096 /tmp/clouds.rgb
python3 - <<'PY'
from pathlib import Path
from PIL import Image
im = Image.frombytes("RGB", (4096, 1024), Path("/tmp/clouds.rgb").read_bytes())
im.save("src/assets/cumulus.webp", quality=95, method=4)
PY
../../apps/portal/node_modules/.bin/vite --port 5197
```

Open [the light exporter](http://localhost:5197/scripts/irradiance.html), wait for the button and save the result as `/tmp/street.bin`. Run the following in a second terminal in the same package. Use normal floating-point semantics for Embree.

```sh
g++ -std=c++17 -O3 -fopenmp scripts/irradiance.cpp -lembree4 -o /tmp/irradiance
/tmp/irradiance /tmp/street.bin /tmp/light.rgb 512 /tmp/ground.rgb
python3 - <<'PY'
from pathlib import Path
from PIL import Image
for src, name, size in [("light", "irradiance", (4800, 768)), ("ground", "ground", (480, 2200))]:
    im = Image.frombytes("RGB", size, Path("/tmp/" + src + ".rgb").read_bytes())
    im.save("src/assets/" + name + ".webp", quality=94, method=4)
PY
```

Rebake after changes to the sun, sky, stationary emitters, masonry or large changes in albedo. The sun vector also appears in the cloud model with reversed Z, in the path tracer, in the sky and in the haze and dust shaders. Check the [shadow projection](life.md#timing-and-verification) whenever changing it. Keep the raw scene dump, binaries, videos and RGB buffers outside the package.

## Sound

[Web Audio](../src/audio.ts) uses positioned sources, distance rolloff, low-pass filtering across the service block and three early reflections at 42, 71 and 138 ms. The listener follows the camera. Five insect sources run at different rates and offsets. Filtered noise and oscillator envelopes supply the air, branches, water, utensils, rolling tires, freewheel, bell, birds, steps and fan. The same gust drives the cloth, foliage and wind sound. Footfalls use 0.684 m spacing and a coarse wet-area test. Window, bell and stand cues use crossings of the same clock as the [actor](../src/life/return.ts). This is a simplified acoustic model.

The [19-second insect bed](../src/assets/cicadas.mp3) is an original OpenAI Sound generation for this project, distributed with the project under its MIT license. It uses a hot Shanghai summer afternoon with continuous cicadas, quiet outdoor air, no speech and no music as its sound direction. No archival recording or sampled song is included. The MP3 is the runtime master. Rendering another take will produce a different chorus. To encode a replacement of the same duration, use the following settings.

```sh
ffmpeg -i cicadas.wav -ac 1 -ar 32000 -af 'afade=t=in:d=0.33,afade=t=out:st=18.3:d=0.7' -codec:a libmp3lame -q:a 3 src/assets/cicadas.mp3
```

[Local speech](../src/voices.ts) uses available Chinese Web Speech voices, with the child's call at event second 13.30 and the father's response at 14.42. Levels depend on distance. The speech engine has its own output outside the spatial bus. Devices without a compatible local voice omit the words. The [offline audio export](../scripts/soundtrack.js) renders the Web Audio graph alone.

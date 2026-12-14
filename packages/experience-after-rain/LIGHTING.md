# Lighting and sky authoring

The browser renders the scene in half-float HDR. The indirect transport for the stationary street and the integration through the cloud field can be reused across every frame. The four original textures in [src/assets](src/assets) encode those calculations and local reflections. They contain no downloaded environment imagery. All scripts and generated assets use the [repository license](../../LICENSE).

## When to rebuild

| Change | Rebuild in order |
| --- | --- |
| Cloud shapes, density or sun direction | Clouds, diffuse lighting, reflections |
| Sky colors, geometry, base colors, emitter placement or intensity | Diffuse lighting, reflections |
| Window emission maps, material highlights or atmospheric haze | Reflections |
| Walking, display curve, film grain, road wetness or ripple timing | No lighting rebuild |

The tools use a desktop browser, a C++17 compiler with OpenMP, Embree 4 and FFmpeg with libwebp. They are only needed for authoring. The commands below use a temporary directory on a little-endian machine. Keep the same shell and working directory through each step. Review each output before copying it into the package. Keep the intermediates outside the repository.

Start the portal development server in a separate terminal as described in the [experience notes](README.md#run). From the repository root in your authoring terminal, run

```sh
cd packages/experience-after-rain
scratch=$(mktemp -d)
printf 'http://localhost:5173/@fs%s/scripts/irradiance.html\n' "$PWD"
printf 'http://localhost:5173/@fs%s/scripts/gloss.html\n' "$PWD"
```

The URLs use Vite's development filesystem route for files within this workspace. Neither authoring page is part of the public portal.

## Cloud field

[clouds.cpp](scripts/clouds.cpp) builds a three-dimensional field of irregular towers, lower sheets and wisps. It traces the sky hemisphere through the density, with secondary samples towards the sun and zenith. The field uses kilometres with positive Z towards the sunset. The fixed noise seed and the lobe table are in the source. Each pixel stores opacity, the square root of the sunlight contribution and the skylight contribution. [The sky shader](src/render/sky.ts) orients this lookup towards the end of the lane, applies the twilight color gradient and evaluates the HDR light.

```sh
g++ -O3 -march=native -ffast-math -fopenmp -std=c++17 scripts/clouds.cpp -o "$scratch/clouds"
"$scratch/clouds" 6144 "$scratch/storm.rgb"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 6144x1536 -i "$scratch/storm.rgb" \
  -vf scale=4096:1024 -c:v libwebp -quality 95 "$scratch/cumulus.webp"
cp "$scratch/cumulus.webp" src/assets/
```

## Diffuse lighting

Open the first URL. [The exporter](scripts/irradiance.js) builds the actual street and renders the sky into a small linear floating-point target. Save the button's download as `street.bin` in the temporary directory. The intermediate contains a light count, emitter data, a 128 × 48 RGBA sky and triangles with average linear albedo, all in 32-bit floats. The shadow geometry omits transparent glass and thin cables, and thins out the leaf cards. The current export has 90 emitters.

[The Embree integrator](scripts/irradiance.cpp) casts shadow rays and integrates sky radiance with up to two diffuse bounces. The six signed-axis cosine lobes form an ambient cube at each of 56 × 40 × 256 positions. The grid uses 0.25 m spacing between X = −5.375 and 6.375 and Z = −35 and 13, with Y ranging from 0.08 to 9.83. Beyond this core the spacing increases to 2.5 m along X and 1.25 m along Z. This keeps both cross streets within 256 depth slices. The separate upward-facing road grid resolves shadows at 64 samples per metre from X = −3.5 to 4.5 and Z = −45 to 19. It averages light positions across the source area. The commands use 2,048 paths per volume probe and 512 per road texel. Use a lower count while iterating.

```sh
g++ -O3 -march=native -fopenmp -std=c++17 scripts/irradiance.cpp -lembree4 -o "$scratch/irradiance"
"$scratch/irradiance" "$scratch/street.bin" "$scratch/probes.rgb" 2048 "$scratch/ground.rgb"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 2688x1280 -i "$scratch/probes.rgb" \
  -c:v libwebp -quality 96 "$scratch/irradiance.webp"
ffmpeg -f rawvideo -pixel_format rgb24 -video_size 512x4096 -i "$scratch/ground.rgb" \
  -c:v libwebp -quality 96 "$scratch/ground.webp"
cp "$scratch/irradiance.webp" "$scratch/ground.webp" src/assets/
```

[The loader](src/render/lighting.ts) assembles the 16 × 16 tiles into a hardware-filtered 3D texture. Each tile holds positive XYZ across the first row and negative XYZ across the second. Both diffuse maps store the square root of half the irradiance, capped at one. A small residual skylight term preserves detail in enclosed corners. Individual surface details below the probe spacing use additional screen-space contact shading.

## Local reflections

Reload the second URL after installing the diffuse maps. [The capture tool](scripts/gloss.js) uses 192-pixel cube faces at ten stations on the centerline, 2.3 m above ground, every 6 m from Z = −36 to 18. The material pass uses the diffuse bake and a matte road to avoid recursive reflections. The tool converts each cube into a 512 × 256 equirectangular image and encodes linear RGB as `sqrt(L / (1 + L))`. Save the single WebP download into the temporary directory.

```sh
cp "$scratch/gloss.webp" src/assets/
```

[The runtime shader](src/render/reflections.ts) blends neighboring stations and approximates wall and ground parallax. It limits very bright samples to reduce glare from compressed highlights. The [asphalt mirror](src/render/road.ts) renders the view again below the road plane and responds to the actual camera position.

## Review

Reload the walk and inspect the same positions in both directions. Check for light leaking through gateposts, hard borders between reflection probes, missing shadow contact under the tyres and any flicker around overhead lines. Look up into the clouds and then down into the shade to see the exposure change. Browser fonts, GPU drivers, floating-point math and image encoders can change a few pixels between builds.

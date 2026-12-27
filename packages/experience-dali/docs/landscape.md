# Cangshan, the cloud layers and Erhai

The main sightline is west from a fictional settlement on the eastern shore. One unit is a metre. North is +X, up is +Y, east is +Z. The origin is approximately 25.754° N, 100.224° E. At this latitude the sampled western shore is about 7 km away. The highest ridge on the same line is about 18 km away and 1.9 km above lake level. This leaves room for a narrow band of white buildings and cultivated land between the water and the forest.

The [Erhai lake-effect study](https://html.rhhz.net/qxxb_cn/html/2015047.htm) provides geographical context for the plain and the surrounding relief. [A view across the lake](https://www.sohu.com/a/776699845_121010793) and [photographs from the eastern side](https://you.m.autohome.com.cn/details/120043) informed the separation of the blue ridges, pale shoreline and darker water. The photographs are reference material only.

## Elevation source and attribution

SRTM data courtesy of the U.S. Geological Survey. NASA/NGA Shuttle Radar Topography Mission elevation data is distributed through the [Mapzen Terrain Tiles public dataset on AWS](https://registry.opendata.aws/terrain-tiles/). The source was the single [Skadi N25E100 tile](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N25/N25E100.hgt.gz). See [Mapzen's source credits and public domain notice for SRTM](https://github.com/tilezen/joerd/blob/master/docs/attribution.md#srtm). The project authors made all modifications described here. The landscape is an artistic reconstruction and unsuitable for navigation or survey work.

The [preparation script](../scripts/terrain.py) reads a 3,601 × 3,601 grid of signed big-endian elevations, applies a separable 3 × 3 tent filter and crops the region to 52.8 × 35 km. The local tangent approximation uses 110,800 m per degree of latitude and 100,300 m per degree of longitude. The zero reference is the 1,962 m plateau in this particular raster. Published water levels can differ with date and elevation datum. The [ridge shader](../src/landscape/ridges.ts) increases vertical relief by a factor of 1.13 in the east and up to 1.56 at Cangshan to keep the valleys legible at wide camera angles. The immediate lake edge, slopes up to the lane and transition into the foothills are designed around the route. A coarse height sample distinguishes exposed spurs from sheltered gullies to modulate local shading and haze. Field strips and distant rooftops are procedural shading.

## Build and edit

All four runtime textures ship with the package. To regenerate them, use Python 3 with NumPy and Pillow including WebP support, and a C++17 compiler with OpenMP. Run from the package directory and use a separate output directory for comparison.

```sh
python3 -m venv /tmp/dali-bake
/tmp/dali-bake/bin/python -m pip install numpy pillow
OMP_NUM_THREADS=8 /tmp/dali-bake/bin/python scripts/terrain.py /tmp/dali-layers
```

Pass `--tile /path/to/N25E100.hgt.gz` to reuse a local source download. The script otherwise fetches it from the URL above. On macOS, use GNU g++ with OpenMP support. The temporary executable, uncompressed light coefficients and downloaded data live outside the repository. Compare the four outputs with the files in `src/assets` before replacing them. Compiler, NumPy and WebP versions can change the encoded bytes.

| Asset | Dimensions | Linear channel contents |
| --- | --- | --- |
| [cangshan.webp](../src/assets/cangshan.webp) | 1152 × 768 | North and east slopes, sqrt(height above water / 2300 m). Lossless. |
| [towers.webp](../src/assets/towers.webp) | 4096 × 1024 | Angular extinction, square root of directly scattered light and diffuse skylight. |
| [shadow.webp](../src/assets/shadow.webp) | 1024 × 1024 | The same coefficients integrated along the sun vector through an 8 × 8 km lower cloud field. |
| [ripples.webp](../src/assets/ripples.webp) | 256 × 256 | Two periodic wave slopes and a curvature channel. Lossless. |

No Blender step is needed. The [landscape entry](../src/landscape.ts) waits for all four local assets before the first view. The mesh uses denser sample bands near the rider and the mountain face. The mobile grid uses fewer vertices. This fixed distribution of detail avoids tile changes at the reveal.

## Light and weather

The [cloud baker](../scripts/terrain-clouds.cpp) extends the [Shanghai volume integration](../../experience-shanghai/scripts/clouds.cpp). The density combines convective towers, domain-warped noise, smaller turbulent boundaries and a broken deck closer to the lake. At each scattering point the baker takes additional steps towards the sun and zenith to estimate self-shadowing and skylight. A second attenuation scale approximates multiple scattering. The noise lattice uses the integer seed offset 201.

The [sky shader](../src/landscape/atmosphere.ts) recombines these quantities in HDR with an analytic sky gradient and solar lobe. The distant bank uses a 12.1 km shell approximation for parallax and slow orographic drift. Its shape and lighting are preintegrated. The lower deck moves at (3.2, 13.4) m/s in XZ and takes four filtered samples along the current view. Their footprint widens as the view diverges from the solar ray. Comparing the distant light coefficients against a wider footprint restores contrast between sunlit cloud lobes and their shaded interiors. A sun ray from the terrain or the lake intersects the same moving field at 2,100 m above water. The normalized vector (−0.41, 0.66, −0.63) places the sun roughly 41° high to the southwest. This direction is shared by the physical light, highlights and cloud bake. Changing it requires updating the baker and the projection in the shader together.

Only the lower deck casts moving world-space shadows. Distant condensation is a separate shading approximation. To watch the crossing, take the jetty view near simulation start. Compare 0, 32 and 58 seconds for sun, deep shade and returning light. A later crossing occurs around 285–303 seconds. The clock keeps advancing in a stationary view.

Two National Park Service time lapses were useful for reviewing how shadows break up over uneven terrain. In M. Quinn’s [fixed view](https://home.nps.gov/media/video/view.htm?id=3CE1B6AA-8163-47F6-BD79-01672AB3E64C) the near ridge falls into shade around 24 seconds while the far cliffs remain sunlit. In the [summer cloud pan by Blum, Wang and Well](https://www.nps.gov/media/video/view.htm?id=9B44DA43-9CA5-49A8-A78F-C64C0B1AFDAC) the light crosses the drainage and returns between 10 and 20 seconds. The comparison concerns spatial separation only. These are accelerated views outside China. The cloud speed in the simulation is an artistic choice.

## Water passes

The [lake mesh and shader](../src/landscape/lake.ts) follow the shore function and snap a dense grid to the camera's north coordinate. Samples become progressively farther apart offshore. Three crossing gravity waves have nominal amplitudes of 4.2, 1.6 and 2.8 cm. Local wind modulates their energy and the slope of short waves. The preparation script uses a seeded inverse Fourier transform of a directional band of gravity waves. Crossing layers advect at different velocities. Their coordinates follow a projection onto the still lake plane, with longer waves distorting shorter ones. The reflected half-vector and filtered slopes drive the silver path. More of the highlight width comes from unresolved roughness towards the horizon.

The [oblique planar reflection](../src/landscape/reflection.ts) adapts the [Chongqing mirror](../../experience-chongqing/src/render/mirror.ts). It renders the sky, mountains and selected shore geometry on layer 0 and a simplified bank on layer 2 to a half-float target with a long edge of 440 pixels on desktop or 272 on mobile. The view is wider than the main lens and refreshed more often during turns and near the pier. Away from the pier, frames can reuse the world-space projection for 160 ms on desktop or 210 ms on mobile. A filtered proxy covers directions outside the reflected frustum. The [refraction pass](../src/landscape/refraction.ts) copies the area below the horizon with a margin for wave distortion, using at most 72% of the linear resolution of the resolved HDR frame. It packs eye depth beside colour, then draws the water with the original scene depth test. Refracted offsets reject foreground samples. Water absorbs red more strongly than blue. Curvature provides an inexpensive moving caustic term.

These filters approximate optical effects. Reflection refreshes can lag the main view, screen-space refraction cannot recover hidden geometry, and the water surface omits full fluid and sediment simulation. The implementation was inspected in Chromium with SwiftShader, including an explicit two-sample MSAA trial. These checks cover software rendering only.

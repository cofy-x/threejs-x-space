# The view over the Yangtze

The view combines neighborhoods and landmarks to give the walk a strong sightline. The [Dongshuimen Bridge photographs](https://www.newton.com.tw/wiki/%E6%9D%B1%E6%B0%B4%E9%96%80%E9%95%B7%E6%B1%9F%E5%A4%A7%E6%A9%8B) informed the split piers, the dark lower deck and the amber zigzag of steel under the road. [This riverfront view](https://www.storyblocks.com/video/stock/chongqing-city-urban-architecture-and-dongshuimen-bridge-across-river-at-night-in-china-352578272) helped set the height of the camera above the water and the overlap of the bridge with the towers. The scene uses original procedural meshes and shaders. No reference photographs or footage ship with the package.

## Rebuild and edit

Opening the experience runs [createRiver](../src/river/index.ts). Geometry, window patterns and the foliage mask regenerate in memory. There is no export step. All distances below describe the artistic composition in meters. The terrace floor is at Y = 0 and the view opens toward negative Z.

| Layer | Authoring controls |
| --- | --- |
| [Downhill roofs](../src/river/terraces.ts) | Seed 7225 sets the hillside plan. Seed 4733 varies the roof entrances, antennas and water tanks. The nearest three roofs have explicit footprints to preserve a gap in the middle. |
| [Opposite bank](../src/river/city.ts) | Seed 13025 sets the buildings behind the waterfront. Edit `major` to change the landmark silhouettes. Per-instance seeds stay constant across each facade. As the window grid shrinks below a pixel, the shader fades toward average floor illumination. |
| [Bridge and quays](../src/river/bridge.ts) | The near pier is at X = 146, Z = −313. The road runs at Y = −50 with a 552 m main span. The far promenade follows Z = −955. |
| [Water and boats](../src/river/water.ts) | Water sits at Y = −105. The four ship vectors give initial X, initial Z, length and signed speed. Each boat follows its own closed route. Its position and heading drive the wake and moving lamp reflections. |
| [Lighting and traffic](../src/river/geometry.ts) | Tapered beams share indexed geometry and baked face colors. Instance attributes drive the animated vehicle bodies, headlamps and obstruction lights. The distance shader blends blue channel haze into the warmer uphill air. |

## Reflection cache and cost

A virtual camera at (0, −211.62, −5) captures the bridge, fixed lights and opposite bank on layer 5 in a half-float target. This is a single fixed view for the small terrace. Parallax in reflected silhouettes is approximate. Three samples, offset by advected noise and wake slopes, break the reflection into ripples. The sky color, narrow lamp streaks and moving ship lights are evaluated separately. Moving traffic and changing windows do not update the cache. Keep the lamp intersection equations in the water shader in sync with the bridge and promenade if moving either.

The desktop river group contains 14 meshes. Mobile uses 12 distant rows instead of 19, limits detailed rooftop fittings to 55 m and reduces the reflection target from 2048 × 512 to 1024 × 256. These choices are made at construction so there is no visible distance switch. The group is culled while the final buildings completely hide it.

For a composition check, stand at (0, 1.62, −7) and look down about 8 degrees. Turn either way to inspect the two headlands, then look down about 40 degrees to check the foreground roofs and the near road. Walk back through the opening and verify that the masonry hides the view before the river group is culled.

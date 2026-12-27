# Dali — The Lake Wind

## Experience brief

Follow the wind through indigo cotton in a Bai courtyard, walk out to an old tree and coast down to Erhai on a green bicycle. Start at rest under moving shadows. Pedal, let the freewheel take over and watch the last plaster wall give way to silver on the water. The lane and horizon stay central in portrait, with thumb controls at the edges. Widescreen frames the lake between the bars and clouds. Keep the tour interruptible, sound opt-in and sway optional, and adapt resolution within a WebGL 2 budget.

## Play

Use Node.js 24 and pnpm 11.5.1. Run these commands at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Dali on the development server](http://localhost:5173/experiences/dali) or choose experiment 13 in the Portal. The experience needs WebGL 2 and `EXT_color_buffer_float`. Press **T** or select **Auto tour** to follow the complete route. Turn on **Ambient sound** to hear the village. The first view waits for you, and the weather continues when you stop.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | W A S D, hold Shift for a brisk pace | Left stick |
| Look around | Drag or hold the arrow keys | Drag in the scene |
| Mount, dismount, sit or stand | E or use the prompt | Tap the prompt |
| Pedal and coast | Hold W, release to coast | Hold Pedal, release to coast |
| Steer | A and D | Left stick |
| Brake | S or Space | Brake |
| Ring | B | Bell |
| Start or take over | T, or move or look during the tour | Auto tour, Take over or manual input |
| Pause or restart | P pauses and R returns to the courtyard | Settings or reset button |
| Hide and restore the interface | H or double-click to restore | Eye icon, double-tap the view to restore |

Brake to below 0.45 m/s to dismount. The stand comes down and the bicycle stays where you left it. Walk to the end of the wooden pier to sit. Settings also take you directly to the bicycle, the lakeshore ride or a seated view. **Reduce motion** follows the operating system initially and removes head bob, brake dip, pedal sway and camera roll. Fullscreen appears where the browser supports it.

## Route and camera

The [world functions](src/world.ts) use metres, with Y up, north along +X and the lake to the west along −Z. The starting point is 13 m above lake level. This is an original composite village on the east shore in early October at about 4 pm China Standard Time. The [autumn aerial photographs of Erhai](https://www.ynxc.gov.cn/html/2026/jjlb_1105/3041374.html) informed the patches of ochre and green across the plain and the size of the gaps between cloud shadows. The [Erhai cycling account](https://www.activesgcircle.gov.sg/learn/cycling/cycling-around-erhai-lake) and [east shore description](https://traceeast.com/dali/attraction/the-scenery-of-erhai-lake/) provided route context. The compressed ride covers a small portion of this landscape.

The [trip controller](src/motion.ts) advances in 10 ms steps. It follows the same bicycle dynamics and collisions in manual and guided riding. The guide looks ahead by a speed-dependent distance, cuts pedal power through the descent, limits speed with the brakes and looks towards the lake as the road turns north. A handover preserves momentum. Starting a tour from the seated view, beyond the destination or away from the route returns to the courtyard. A spatial grid of oriented footprints handles walls, trees and rocks. Walking slides along clear axes. At low speed the rider can turn on the spot to get away from an obstacle. The shore and deck have separate walkable bounds.

| Time from a fresh tour | Location and motion |
| --- | --- |
| 0–82 s | Walk 157 m through the drying yard, gate, stone lane and square. |
| 82–95 s | Mount over 1.58 s, pedal through the lane and approach the descent. |
| 95–108 s | Coast past the walls at 218 and 224 m, then round a 31 m radius bend. Peak speed is about 30.4 km/h. |
| 108–257 s | Follow the reeds, trees, stone walls and farms. Brake under the tree after about 841 m of riding. |
| 257–267 s | Lower the stand, walk another 12 m and sit by the moored boat. |
| 267 s onward | Stay as long as you like. Watch for the crossing cloud and returning sun around 295 and 317 s. |

Free riding extends another 226 m north of the stop. The player can return south, retrace the lane and leave the bicycle at other points. The detailed route has finite boundaries. The far mountains and opposite shore are scenery. Both the terrain and the near shore are three-dimensional, with a fixed relationship between the road and horizon. There is no scene change at the last wall.

## Lighting and wind

- [Daylight](src/light.ts) uses a warm directional sun at intensity 5.55 and a 256 × 128 half-float environment with a bright solar lobe. Three.js prefilters this environment for metal and glossy reflections. Rough nonmetals use a low-order approximation of the two hemispheres and the solar lobe. Instanced cutouts use four depth comparisons with bilinear weighting. Walls and roads retain the wider shadow filter. A moving soft PCF shadow map spans 32 m at 2048² on desktop and 25 m at 1024² on touch devices.
- The village has a 48 × 16 × 480 terrain-following irradiance volume at half-metre spacing. At creation, a sun ray and five sky rays test simplified wall and ground occupancy. Two passes sweep the horizontal axes in both directions and propagate light upwards from the ground. Ground and wall reflectances are 0.36 and 0.69. Transport falls by a factor of 0.89 per step. A trilinear lookup gives local bounced energy and sky access. The shader tints bounce warm, modulates it with cloud cover and uses a separate sky, field or water fill outside the village. This approximate diffuse solution uses static proxies. Moving objects change direct shadows and contact shading without rebaking the volume.
- The [shared HDR camera](../three-utils/src/hdr-camera.ts) meters log luminance on a 64² target, adapts exposure within 0.60–2.35, adds contact occlusion and five scales of filtered bloom, and applies a film curve with a small lens distortion, vignette and grain. Exposure changes faster on leaving shadow than on entering it. The camera uses 0.06 m and 49 km clip planes. The output is tone-mapped for normal browser displays.
- A shared CPU and GLSL field transports gusts from Erhai along (0.23, 0.97) at 5.2 m/s. Long fronts curve across the wind, with two faster variations. Lane position, height and exposure change shelter. [Vegetation](src/flora.ts) uses seeded branches, instanced leaf clusters, grass, reeds, flowers and crops. It bends vertices according to height, phase and stiffness in both colour and depth passes. Cloth, the chime, boat, water, bicycle drag and sound sample the same field. Clouds aloft travel faster. Wind is an authored flow and shelter model.
- [Ground](src/ground.ts) builds bank strips, road sections, stone walls and the timber pier. Near the rider, the bank follows the shoreline at 0.6 m intervals. The road combines worn wheel tracks, coarse shoulders and a fine gravel layer. A one-time pass darkens ground vertices around solid footprints. The [harvest field](src/harvest.ts) shares the grain texture and gusts with the rest of the valley. Paving, small cracks, grain, bark and gravel are deterministic canvas maps, with painted vertex variation and bump on hard surfaces.

## Implementation and sources

| Topic | Files and construction notes |
| --- | --- |
| Camera lifecycle, resource cleanup and input | [Runtime](src/runtime.ts), [interface](src/index.tsx), [input](src/input.ts), [resolution controller](src/budget.ts) |
| Real elevation data, attribution, clouds, sky and lake | [Landscape and asset generation](docs/landscape.md) |
| Trunks, foliage, grain, sedges, reeds and pebbles | [Vegetation and the waterline](docs/flora.md) |
| Bai architecture, indigo dye, cloth and domestic life | [Village construction](docs/village.md) |
| Bicycle geometry, body motion, physics, sound, boat and birds | [Roadster and soundscape](docs/bike.md) |
| Measurements, checks, capture and known limitations | [Browser review](docs/review.md) |
| User-supplied creative brief, preserved verbatim in Chinese | [Original prompt](docs/original-prompt.txt) |

The implementation draws on earlier studies of wet materials in [After Rain](../experience-after-rain/README.md), planar reflection in [Chongqing](../experience-chongqing/README.md), boat construction in [Suzhou](../experience-suzhou/README.md), cloth, cloud integration and sound in [Shanghai](../experience-shanghai/README.md), the first-person vehicle transition in [Hong Kong](../experience-hong-kong/README.md) and the roadster and camera budget in [Beijing](../experience-beijing/README.md). The only runtime workspace dependency is the shared utility package. The browser builds the models, patterns and audio from source. Four local WebPs hold the elevation and weather data. No photographic backgrounds, sound recordings, external fonts, downloaded models or Blender exports are required.

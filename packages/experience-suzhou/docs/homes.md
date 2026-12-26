# Houses along the water

## Reference study

The rain in [China Jiangsu's Pingjiang photograph](https://jsnews.jschina.com.cn/yuanchuang/202407/t20240710_s672a016be4b0b0802d847a0b.shtml) leaves a wide dark band at the foot of the wall. Damp plaster flakes away above it in irregular patches. A [view along the towpath](https://touch.travel.qunar.com/comment/5677480) shows a service pipe crossing several different roof heights. These views informed the alternation of plain gables and windowed fronts, the exposed masonry and the services threaded between homes.

[Pingjiang's windows](https://www.sohu.com/a/536634102_120856433) sit close under a supported secondary roof. The [view from a bridge](https://dp.pconline.com.cn/dphoto/list_3573188.html) shows the curved tile courses ending in pointed drips, open wooden sashes, roll-up blinds and a narrow gallery over the canal. Along the opposite bank, pots and buckets sit below an air conditioner. The [rainy lane](https://jp.trip.com/moments/detail/suzhou-11-143971885/) helped set the scale of the passage relative to a door. Color in the scene comes mostly from reflected window light and occasional lamps.

The layout and dimensions here are artistic estimates. These photographs informed the study and are excluded from the distribution.

## Construction and editing

- [The lot tables](../src/homes.ts) give the start and end along Z, frontage type, eave height and depth of the main houses in meters. Lower waterside wings leave glimpses of taller rear buildings. The alley walls sit 1.94 m apart and the recessed courtyard is visible through a 1.4 m opening. The courtyard and the kitchen are viewed from the public path.
- [Local frames](../src/homes/frame.ts) point positive Z out of the door and measure height above the paving. The window material combines modeled frames with drawn latticework and simulated opaque or glowing panes. Canvas draws the six maps at startup, using seed 312 for the grain and local system fonts for the house numbers and Chinese lettering on objects. The exact lettering depends on font availability.
- [Roof pitches](../src/homes/roof.ts) use a shallow curve above timber rafters. The visible eave courses have a modeled lip every 20.5 cm and a channel pitch of about 19 cm. The small upturns at the ends reach 7.2 cm. Upper courses share a simpler continuous slope. Rear and distant roofs use fewer triangles. Spatial grouping keeps the roof sections in batches.
- [Doors and services](../src/homes/frontage.ts) share materials and instanced geometry with the houses. Pots provide root positions to the [planting system](../src/trees.ts). Eaves and drain outlets supply positions to the rain system.
- [Street details](../src/homes/life.ts) include the bamboo chair, cooking utensils, steam baskets and a bicycle with a wheel diameter of about 70 cm including the tire. Fourteen translucent billows drift from the steamer in the opening. They use a generated 96 × 96 texture and a continuous time parameter.

All geometry, procedural drawings and motion are original Three.js work under the [repository license](../../../LICENSE). Rebuilding the light maps is necessary after changing structural geometry, lamp placement or the average reflectance of the surfaces. Review both the projected view and the water reflection from the crown of the bridge, then look up from street level to check the soffits and eave joints.

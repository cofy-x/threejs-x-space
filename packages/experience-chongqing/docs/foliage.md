# Huangge trees and courtyard planting

[Photographs of Chongqing wall roots](https://www.sanook.com/news/4160318/) guided the forked roots that fan over the coping and disappear into mortar joints. The [Shancheng Lane walk](https://gochinafreely.com/things-to-do/mountain-city-trail-chongqing-urban-hike) helped set the scale of the branches above the steps and the plants spilling out of the walls. The scene uses original procedural geometry and textures. No reference image ships with it.

Opening the experience regenerates all plants in the browser. The [layout](../src/foliage/index.ts) uses seed 3384 for the wall plants, pots and fallen leaves. Pot and tree bases share the walker's floor heights and collision list. [Tree construction](../src/foliage/ficus.ts) uses tapered, fluted tubes and separate seeds per tree. The [mesh builder](../src/foliage/growth.ts) batches four materials in five sections of the walk.

[Surface generation](../src/foliage/surfaces.ts) paints a 1024 × 1024 leaf atlas with seed 18857 and builds a seamless 256 × 256 bark texture with seed 981. Nearby leaves use individually curved blades. A whole twig occupies a pair of joined quads high in the canopy. The wind shader keeps the base of each blade fixed. The wet highlights use a bump approximation from the same texture as the leaf color. Contact shadows use soft decals.

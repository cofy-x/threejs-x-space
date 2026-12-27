# Vegetation and the waterline

[The garden](../src/flora.ts) builds the whole route once. All geometry, maps and animations in this section are original Three.js and Canvas 2D work. Coordinates are in metres. A tree’s root is the centre of its collision footprint. The road, shoreline, grade and gusts come from [world.ts](../src/world.ts).

## Layout and growth

The original planting plan uses random streams 911 and 97287. The older tree generator advanced stream 911 by 3,411 draws per tree plus one extra draw at Z ≥ −225 m. The field rows also advanced the edge stream before the last shelterbelts. Preserving those advances keeps every later trunk and collision footprint in place. When migrating to the new growth method, a direct comparison of all 135 original garden footprints found identical positions and extents. The village and any extra shelterbelts call the same tree builder with explicit locations.

[Wood](../src/flora/trees.ts) grows each tree from its own coordinate seed. It sweeps tapered tubes around the local direction of the trunk and each ascending limb. The previous ring’s axis supplies the next ring’s reference direction. The grain follows the bend, the radius flares at the base and the roots disappear into the ground. A wide crown distinguishes the old tree in the square. The pier tree leans towards Erhai, and some shoreline trees carry drooping sprays. The distant fields mix upright and broad crowns with fewer radial and longitudinal segments.

## Leaves, reeds and grass

[The texture painter](../src/flora/sprays.ts) generates four variations each of foliage, reeds, grain, meadow grass and wildflowers. The shader selects one quadrant from a stable hash of each instance position. Bent leaf clusters attach along individual twigs. Reed plumes have a separate arched axis above the blade nodes. The spread, colour and height of meadow plants vary across patches. The wet margin uses tapered three-dimensional ribbons so the player can look down between the blades. [Shore pebbles](../src/flora/gravel.ts) use smooth, distorted spheroids, a gritty bump map and soft contact patches aligned with the local slope.

The wind shader samples the shared travelling gust, adds local phase variation, and weights the response towards each tip. The roots stay fixed. Colour and shadow rendering use the same deformation. These motions approximate elasticity, without simulating individual leaf collisions.

## Cost and limits

The garden groups geometry by material and spatial cell. Woody stems use indexed geometry, and repeated plants and stones use instancing. The main camera sees all groups. The reflection camera sees the trees and skips fine grass, grain, reeds and gravel. The garden shuffles each instance list once. Reducing the draw count with distance then removes scattered plants and tips across a patch. Compact mode shortens the range of fine details and their shadows. These are discrete visibility changes, so thin stems can appear or disappear at a distance. Leaf and grass clusters remain cutouts and may reveal their edges at grazing angles.

See the [review procedure](review.md) for the camera script. Check the square, grove, reed bed, shallows and pier at bicycle speed and while stopped.

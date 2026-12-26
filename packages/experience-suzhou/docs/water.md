# Camera, boat and waterline

## Observations behind the model

The [Pingjiang street walk](https://locuschina.com/info/ja/suzhou0007-pingjiang-road-citywalk-route-a-stroll-through-suzhou-s-history) shows a low bamboo roof tied along its length, tire fenders on cords, and working platforms at both ends. In the [view from inside the boat](https://joanchou.pixnet.net/blog/posts/7111062800), the coiled painter rests directly on the wet cross planks. The [stern quarter photograph](https://orientaldaily.on.cc/cnt/lifestyle/20120728/00294_001.html) shows a wide transom, a narrower waterline and a long sloping oar. The operator can stand with feet well apart. In the [view from above](https://triple.guide/attractions/5df8dde6-0b2c-48a9-9129-bc2dfd4b140f) the disturbed water is a band of broken reflections trailing a small, brighter ripple at the blade. The older houses stay recognizable in the water outside this band. These photographs informed the proportions, muted timber and motion. Dimensions and timing are artistic estimates. No reference pictures ship in the package.

### Motion check

In [Cfq938888 Chen’s Suzhou canal footage](https://www.pexels.com/video/a-boat-is-floating-down-a-narrow-canal-26727895/), the next boat slips clear of a low bridge as the nearest boat approaches the camera (0–8 s). The roof hides the operator’s hands until the last few meters. At 11.5–12.5 s and again around 14–16 s, the operator stands side-on, reaches the grip across the stern and draws it back. Shoulder travel is much smaller than handle travel. Pale arcs of disturbed water overlap behind the stern and interrupt the reflection of the wall without a continuous band of foam.

Compare the bridge view with those arcs, the reach of the elbows and the delay before the operator comes into view. The scene keeps both hands on the shaft, whereas the operator in this particular clip briefly works one-handed. The clip identifies the city only and has no audio track. It was reviewed separately and is excluded from the distribution.

## Construction and motion

The [boat](../src/boat.ts) points along local +Z. Water level is Y = 0. The [hull](../src/boat/hull.ts) is 6.64 m long and 1.69 m across amidships, with approximately 25 cm draft. Six modeled strakes per side taper to the ends and follow the sheer upward. The deck, benches, joinery, 110 split bamboo strips, coiled line, bucket and fenders share a single mesh. The [local grain generator](../src/boat/timber.ts) uses seed 417. The mesh carries local cavity shading under the roof and receives the scene's indirect light as it moves.

The [crew rig](../src/boat/crew.ts) uses articulated meshes. Both feet are fixed to the 34.2 cm high stern platform. Two-link inverse kinematics bend the knees and elbows around the moving pelvis and shoulders. Fingers, thumb and palm rotate with two grip points on the oar. The shaft pitches, feathers and sweeps around the pin 91 cm above mean water. The actual shaft intersection with Y = 0 gives the world position of blade noise and turbulence. The operator draws in the sweep and dips the torso near each arch. The rocking is procedural. The [walk simulation](../src/walk.ts) updates the boat’s position with elapsed simulation time and a nominal speed of 1.19 m/s. It uses a scheduled route without a rigid-body solver.

Run the [crossing and wake tests](../tests/boat.test.mjs) from this package with Node 22.6 or later.

```sh
node --experimental-strip-types --test tests/boat.test.mjs
```

The clearance check samples all vertices at 12.5 cm travel intervals against both elliptical openings, allowing 12 mm for the straight chords of the stone courses. Across 226 samples the highest vertex under either arch reached 2.00 m, the blade reached 48 cm below water and the smallest overhead gap was 1.09 m or more. Recheck after changing the rig, rocking, channel or masonry.

## Water

The [channel mesh](../src/water/channel.ts) has 704 longitudinal spans and 36 transverse spans. A fixed history records position, arrival time, speed and heading as the bow crosses each 25 cm interval. Divergent crests propagate laterally at 39 cm/s. Image sources approximate the first reflected front from the bank. Seven short-lived rotating disturbances mark recent reversals of the blade. Energy decays at each recorded position independently of the boat. The test verifies that advancing the bow preserves an old arrival and resetting a passage clears the history.

The [GPU shader](../src/water/shader.ts) combines low-amplitude surface displacement with three moving scales of a filtered slope texture (seed 619). Three interleaved stochastic rain patterns produce expanding wave packets. The largest rings share timing and locations with the [ballistic splash points](../src/water.ts). Rings fade as their wavelength becomes too small for the pixel footprint. Drift and bobbing on the small leaves use local time and position.

A [clipped HDR reflection](../src/render/mirror.ts) includes offscreen buildings and the animated group. A perturbed reflection ray offsets the projected coordinates before filtered sampling. Angle, distance, suspended sediment and local shading determine how much light comes through. Shallow stair and oar regions transmit the submerged geometry, with an approximate optical lift and wave distortion in the [material shader](../src/render/lighting.ts). Turbidity, shelter, reflected fronts and distance to the reflected surface are approximations. The water does not solve volumetric flow, arbitrary object collisions or detailed underwater optics.

All boat geometry and maps are generated by the code above on scene creation. No additional build stage or downloaded model is required.

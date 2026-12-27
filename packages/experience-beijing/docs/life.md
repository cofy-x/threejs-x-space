# The ride and the welcome

The bicycles, people and cat are editable Three.js geometry, assembled at startup by [life.ts](../src/life.ts). Their dimensions are in metres and their clocks are in seconds. Run the experience to regenerate them. There are no external character, fur or bicycle files to download or bake.

## Reference studies

- The [Xinhua winter cabbage retrospective](https://www.news.cn/20241115/d1c965a26a874ca589c83b9ed924bf07/c.html) shows a wide bed of cabbages extending above the axle with little wasted space. A [Beijing street photograph in a hutong retrospective](https://p0.51img.ca/i/62669be938f37.jpeg) shows the sharp contrast between the narrow front bicycle wheel of a cargo tricycle and its loaded rear axle on a snowy road. The [street market](../src/street/market.ts) supplies the vegetables for the cargo bed.
- [Kristoffer Albrecht's photography portfolio](https://www.all-about-photo.com/photographers/photographer/633/kristoffer-albrecht) provided a view of bundled riders with relatively high, swept handlebars and elbows held close. [A 1991 Beijing slide by Gary Todd](https://commons.wikimedia.org/wiki/File:Beijing_Street_%26_Bicycles_%2810553331396%29.jpg) is a further period reference.
- The [National Weather Service's photograph of Toby in the snow](https://www.weather.gov/images/lub/events/2015/20151227-blizzard/Toby%20Snow%20Romping%20151228-1a-small.jpg) shows how the winter coat thickens the silhouette between chest and hips while the foreleg reaches forward. Preview frames from [a doorstep in Alberta](https://www.youtube.com/watch?v=xhRTcBQeP4U) and [Kymi following boot prints](https://www.youtube.com/watch?v=m3IZ2kBI1dg) show the hesitation at the threshold and the raised tail on the approach. The [Alberta clip description](https://viralhog.com/watch/file/386349281) describes how hind paws land in front tracks.

These references are for study. No images, film frames or third-party meshes are included in the scene.

## Working parts

The [roadster](../src/life/bike.ts) and [mesh builder](../src/life/model.ts) adapt this repository's [Shanghai bicycle](../../experience-shanghai/src/life/bike.ts). Each hub is 0.355 m above its contact, with 1.1 m between axles and 36 crossed spokes per wheel. The painted frame, chrome, pedals and tyres have separate local transforms. A 163 mm crank rotates once per 2.12 wheel rotations. Shoe targets share that crank phase. On parked bicycles, snow is a separate mesh following the crown of each mudguard, bars, saddle, rack and wire basket. The cargo version has two rear wheels separated by 1.06 m and a timber bed. The moving bicycle begins 29 m north of the origin, rolls at about 2.56 m/s and moves laterally when a walker is in its path. Both hub projections stamp the snow at 18 mm intervals.

The [people](../src/life/people.ts) have tailored cross sections and an inverse kinematics solver for elbow and knee bends. The [portrait](../src/life/portrait.ts) adapts the [Hong Kong head](../../experience-hong-kong/src/human.ts) with a separate mouth, fine grey strands at the temples and different winter headwear. A nine-second cycle aligns the vendor's left mitten with the stove lid. The grandmother starts near the east window. Her right hand reaches for the curtain as the door swings away. Her mouth moves from 1.56 to 4.79 seconds after the door trigger. She turns away and walks back into the room, leaving a clear path to the window. The mouth uses a timed envelope with syllabic motion. Finger poses, facial expressions and contact between fabric and hands are approximations.

The [tabby](../src/life/tabby.ts) has a skinned torso and 3,650 tapered guard hairs attached to four spine bones. The head has its own sculpted eye sockets, muzzle and painted markings. Thirteen linked segments form the tail. The forepaws and hind paws on one side are separated by about 0.24 m. Their relative phase depends on that distance divided by stride length. At full stride, a paw moves backwards in local space during stance, cancelling the root motion. The swing raises it by up to 63 mm. The first grounded frame transforms the pad centre into world space for the [snow height field](../src/snow.ts). The cat follows a fixed line to the visitor's side and back. Head direction and petting respond to the visitor. It has no autonomous path planner.

The cat’s clock starts when the visitor first reaches Z < −88.35 and pauses if they return to Z ≥ −78.

| Elapsed seconds | Cat action |
| --- | --- |
| 0 to 1.2 | Watch from the raised porch |
| 1.2 to 1.614 | Spring about 0.73 m towards the snow |
| 1.614 to 6.054 | Approach with a 0.393 m stride |
| 6.07 to 9.8 | Shake a paw, sit and look up |
| 9.8 to 13.42 | Turn and hurry back with a 0.490 m stride |
| 13.42 to 15.18 | Jump back up, turn and settle by the window |

## Reproduction

Run the [rig tests](../tests/life.test.mjs) from the workspace root.

```sh
node --experimental-strip-types --test packages/experience-beijing/tests/life.test.mjs
```

The tests verify the crank and wheel relationship, check tyre spacing through a swerve and exercise paw contacts at 30, 50 and 60 simulation updates per second. For a visual check, watch the rider from the side, enter the courtyard, crouch near the returning paw prints and pause under the eaves. Inspect the hand by the moving drape from the courtyard side of the sill.

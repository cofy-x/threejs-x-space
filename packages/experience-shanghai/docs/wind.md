# Wind, cotton and plane trees

## Studies

- In [Jérôme De Perlinghi’s Shanghai photographs](https://www.jeromedeperlinghi.com/portfolios/shanghai-1985-1993-the-early-years), the low lines in front of house 89 carry patterned textiles of different sizes. The upper poles extend out of the windows on brackets. The handlebars, passing handcart and pedestrian below give a sense of the necessary headroom. In [a color photograph published by Shanghai Observer](https://www.jfdaily.com/sgh/detail?id=602323), white shirts hang from the shoulders while a yellow garment doubles over a diagonal line near a window. The tonal contrast comes mostly from the pale laundry above the dark lower stories. A [later black-and-white lane photograph](https://awazo.com/article/cleanings_are_above_the_street.html) shows trousers hanging by the waistband and the varying depths of hems. These informed placement, garment shapes, the mixture of ropes and poles, and the staggered drying heights.
- In [Ignacio Ortega’s footage of drying laundry](https://www.pexels.com/video/laundry-drying-on-lines-4245059/), the lengths of the free edges change in projection as successive folds catch the wind. Inspecting nine frames at one-third-second intervals showed an almost stationary upper edge at each clip, little radiating creases around the fasteners, and a much larger, lagging motion at the bottom. One corner can lift while the adjacent sheet is already falling. The clip is a motion study from a different climate.
- [Deepdale’s London plane photographs](https://www.deepdale-trees.co.uk/trees/trees/platanus-acerifolia.html) show pale cream patches inside islands of flaking olive and gray bark and the thick curved forks that split into fine lateral branches. The four trees are individual procedural drawings with different seeds, scales and pruning.

These references are for study only. The package includes no reference photos or video. All meshes and texture pixels here are generated from source at startup. No Blender export, external resource, remote font or offline build step is required for this part of the scene.

## Rebuilding the assets

[buildWind](../src/wind.ts) creates the materials, drying racks, planting and solver. The [atlas generator](../src/wind/atlas.ts) uses seeded noise to paint 512 × 512 bark, a 512 × 512 leaf atlas with two hand-defined outlines and branching veins, and a 768 × 768 cotton crease and grain map. Change the drawing functions or their seeds and reload the page. [Material code](../src/wind/material.ts) adds thread contrast that fades beyond the sampling limit, thicker stitched edges, tucks around pegs and occasional floral or striped printing.

The [laundry schedule](../src/wind/lines.ts) uses meters down the lane, pole heights, margins from the left wall and a list of garment types. The public walking route stays under the high lines. Sleeves and trouser legs use cut or disconnected mesh strips. The shirt, dress and vest fronts and backs have different necklines. The higher washing uses vertex bending with spatially varying phase and adjustable shelter. The clothes are deliberately positioned for clearance, without general collision detection against the houses or one another.

The [tree builder](../src/wind/trees.ts) adapts the moving cross section of the [Suzhou branches](../../experience-suzhou/src/trees/growth.ts) and the [batching approach](../src/wind/geometry.ts) used for foliage there. Branches split into forks and terminal twigs that support 12–15 individually oriented blades per spray. The main tree has 7,710 cutout leaves. Each has two strips of triangles with a curved center and twisted tip. Large branches hold still while smaller ones move with the breeze. The independent leaf flutter is added to this shared low-frequency movement. A second atlas cell supplies the leaves of the flowering plants beside the houses. The visible materials and custom depth materials share the same vertex displacement and leaf cutouts.

## Cloth solver

[Three panels](../src/wind/sheets.ts) hang from a bamboo pole at Y = 2.65 m and Z = −54 m. The left end shelters a tea table. The other two panels take the main gust.

| Panel from left | Width × drop in meters | Grid cells | Dampness | Wind multiplier |
| --- | --- | --- | --- | --- |
| Sheltered | 1.68 × 2.36 | 24 × 30 | 0.98 | 0.18 |
| Middle | 1.79 × 2.50 | 27 × 30 | 0.69 | 1 |
| Right | 2.23 × 2.58 | 33 × 30 | 0.08 | 1 |

The solver uses Verlet integration with a 1/60 s fixed step, gravity of 9.81 m/s², and four position-based constraint iterations per step. It runs within 22 m along the route and 10 m laterally. The top row is pinned in a gathered shape. A short strip wraps around the bamboo to form the doubled edge. Warp and weft links have relaxation factors 1 and 0.83, shear links 0.23 and two-step bending links 0.41 and 0.129. The horizontal rest length includes variable slack. Long-range tethers limit extension to 1.003 times the drop. More dampness lowers both the force response and the retained velocity fraction, which starts at 0.977 and loses 0.012 times the dampness each step.

A spatially offset pressure pulse around 1.65 s after the trigger acts on the current cloth normals. Local eddies superimpose small disturbances. At other times a weaker gust recurs every 19.7 s. The gust envelope also drives leaves, distant washing, dust and ambient sound. The simplified wind field uses assigned shelter factors. The solver separates neighboring hems and limits motion at the ground, tea table and bicycle passage. It does not perform arbitrary triangle self-collision, fluid simulation or full cloth contact with moving people.

With three seconds of settling from time zero and a fixed step, the measured mean middle and right hem heights rose from about 0.14 and 0.05 m to 1.12 and 1.34 m at event time 1.5 s. At 5 s they had fallen to about 0.13 and 0.05 m. The initial phase of the breeze and the timestep sequence affect those values.

## Backlighting and browser verification

The front side receives standard material lighting. A second diffuse term on the back side uses the directional light color **after** Three.js evaluates the real shadow map. Its throughput varies with incidence, view angle and seam thickness. The cloth is opaque to camera rays. Backlighting is an approximation to scattering through cotton. The single shadow map records the nearest blocker, so a second layer blocks direct light and indirect fill remains. It cannot reproduce continuous spectral absorption through many overlapping layers.

For light from (0.112, 0.36, −1), a point on a blocker at Z = −54 − d projects onto an undisturbed sheet at (x − 0.112d, y − 0.36d, −54). With the bicycle at Z = −54.64, the projected rim drops by about 23 cm. Greater distances would put most of the wheel below the sheet. In the renderer the shadow test is performed on every actual deformed surface point.

For a repeatable check use the [review page](../scripts/review.html) and the camera at (−0.38, 1.62, −50.23), yaw 0.127 and pitch −0.09 radians. Start with event time zero and advance the simulation rather than setting the final time alone. In Chromium, the lower edges lifted by 2 s, the extra sheet concealed the man around 6–7 s, the front wheel shadow reached the central sheet near 8 s, and the man and bicycle were clearly readable at 9.9 s. Initial reviews showed a distant tree obscuring the wheel. Pruning the tree at 72 m cleared the lower part of the cloth. A lower branch on the courtyard tree keeps the upper part in moving, dappled shade. From the reverse viewpoint one can see the bicycle, its separation from the panels and the doubled cloth around the bamboo.

# TT-02 TITAN

[Blender source](titan.blend) · [Runtime asset](../../src/assets/titan.glb) · [Rig and motion](../../scripts/titan.py) · [Mechanism checks](../../scripts/titan_verify.py)

TITAN carries interchangeable battery packs around a salt mine. Its empty transfer deck folds into a pair of fan housings. The mudguards become shoulder plates, the pump cases feed the lifting hands and the radiator stays visible on the chest. The caged mine lamp and twin dust filters identify the survey head.

The eight-wheel carrier measures 9.18 m long, 5.36 m wide and 3.69 m high on 1.72 m tyres. In the browser the standing machine is 8.33 m tall with a span of 7.84 m. Allow 8.88 m across the arms during deployment and 8.42 m overhead for the peak of the lift.

## Design studies

[Epiroc's workshop photographs](https://epiroc.blog/canada/minetruck-mt65-build-in-lively-ontario-canada) informed the cab posts, tread blocks and exposed service points. The [Liebherr carrier photographs](https://www-assets.liebherr.com/media/bu-media/lhbu-corp/news/corp_news_2024/07/f_79/min_41/liebherr-press-release-liebherr-and-fortescue-announce-partnership-for-development-of-ahs.pdf#page=3) helped establish platform depth, guard rails and the contrast between the large wheels and narrow access hardware. [Hydraulic system details](https://interflon.com/nl/hydrauliek-olie) informed the rod seals and the routing of pipes past the cylinders.

The design, lettering, geometry and motion are original. All reference images stayed outside the project.

## Motion and assembly map

The `Deploy` clip lasts 12 seconds. At 30 fps the carrier is frame 1 and the standing pose is frame 361. Times below use the fraction `t = (frame − 1) / 360`. The recipe uses metres, +Y up, +Z forward and +X on the carrier's left. Blender uses +Z up and −Y forward. Each axis in the table is local to its parent unless labelled world. A `left_` row also describes its `right_` counterpart. Arrow chains follow the saved parent hierarchy.

| Carrier component | Deployed role and object hierarchy | Travel and timing |
| --- | --- | --- |
| Pivot bolster and longitudinal beams | Pelvis and spine, `trunnion` → `thorax` | The bolster sinks briefly, then rises on Y. The spine pitches about −X from 0.141 to 0.829. Small lateral shifts and two compression strokes transfer the load. |
| Outriggers | Waist stops, `trunnion` → `left_jack_0…5` and `left_stabiliser` | Six nested sections extend on world −Y. Pads plant at 0.074. They rise at 0.647 and retract towards −Z from 0.764 to 0.895. `left_brace_0` aims from the pelvis to the column. |
| Lift cylinders | Torso actuators, `trunnion` → `left_erector_0` → `left_erector_1` and `left_erector_2` | Each barrel swings on its mounting pin and its sleeves travel along local +Y to the moving spine lug. |
| Front steering and second axle | Shoulder drive and rear counterweight, `thorax` → `left_wheel_a_axle` → `left_wheel_a` and equivalent `b` chain | A and B steer about Y and spread on X. A settles inboard at the shoulder. Its strut meets the rear of the hub to clear the sidewall and collar. From 0.331 to 0.567 B climbs on Y beside `left_slide`. Both tyres turn about axle X. |
| Rear chassis and tandem | Thigh and shin, `trunnion` → `left_rail` → `left_bogie` → `left_foot` | From 0.077 to 0.570 the two beams fold about X with lateral correction about Y. The ankle counter-rotates as `left_hip_plate` extends on −Y. `left_knee` slides out 67 mm on X once tyre C clears. The instep rises as the shin guard releases. |
| Shin guard | `left_bogie` → `left_shin_slide` → `left_shin_plate` | A rectangular plunger lets the guard travel 348 mm on −Y from 0.313 to 0.515. The crosshead runs 244 mm on −Z from 0.370 to 0.559. A 99 mm lift and return from 0.432 to 0.722 gives the instep room. The right guard follows 0.048 later. |
| Third drive axle | Hip counterweight, `left_rail` → `left_wheel_c_axle` → `left_wheel_c` | C rides out on X as the tandem unloads, then moves forward along the rail on +Z from 0.320 to 0.570. The trailing damper follows the hub. |
| Rear drive axle | Heel drive, `left_foot` → `left_wheel_d_axle` → `left_wheel_d` | D rolls forward with the ankle. From 0.655 to 0.795 the eccentric `left_crank` rotates 1.13 radians about X, taking the unloaded wheel up and back. |
| Rear sill and sliding skid | Ground shoe, `left_foot` → `left_shoe` → `left_toe` → `left_inside_lug` and `left_outside_lug` | The tongue advances 294 mm on +Z from 0.310 to 0.520, stopping short of the planted outrigger. Two pads fan out about Y. Slides and a diagonal brace raise `left_instep` before the sole drops. The right foot follows 0.048 later. |
| Transfer deck and tailgate | Battery rack, `trunnion` → `platform` → `drop_saddle` → `sled` → `gate` | The deck pitches about +X from 0.101 to 0.467. The gate folds on X. Two posts lower the saddle 316 mm on −Y from 0.330 to 0.490. The sled then runs 433 mm on +Z from 0.495 to 0.689. From 0.672 to 0.811 the support draws the rack another 155 mm along −Z to clear the cab roof. |
| Deck sides and fans | Cooling fins, `platform` → `left_deck` → `left_wall` and `left_clasps` | Clasps release on Z at 0.015. Each fence rolls over the moving rail about Z in three strokes ending at 0.710. `cooler_lower` on the platform and `cooler_upper` on the sled turn in opposite directions about Y. |
| Front frame tongues and radiator | Chest, `thorax` → `left_apron_yoke` → `left_apron` and `thorax` → `drawbar` → `grille` | Six `vane_*` shutters pitch on X at startup. The carriage drops on −Y at 0.339, pitches the radiator on X and moves it down the spine on −Z. The left yoke drops 211 mm on −Y from 0.400 to 0.573. Its tongue slides 270 mm on +Z from 0.626 to 0.762 and turns 0.146 radians about Z from 0.697 to 0.804. The right side follows 0.012 later. |
| Headlamps and fairings | Flank lights, `grille` → `left_bumper`, with `left_collar` on `thorax` | The collar slides towards −Z and out on X. From 0.575 the light housings yaw about Y, then draw in 63 mm and move forward 41 mm to clear the arches. |
| Cab and starter drums | Back of the power plant, `thorax` → `cab` and `power` | Sliding 0.68 m and 0.716 m respectively along −Z between 0.324 and 0.567 clears the roof for the head lift. |
| Front fender and guides | Shoulder, `thorax` → `left_boom` → `left_hanger` → `left_shoulder` | The beam extends 1.21 m on X before the guides descend on −Y. The `left_arch` lip pitches about X. The `left_shoulder_cap` rolls about Z and returns along −Z by 0.898. |
| Pump case and elbow carrier | Upper arm and press, `left_shoulder` → `left_arm` → `left_press` | The upper arm swings on X and Y. From 0.375 the press bends about X, extends on −Z and rolls on Z. `left_elbow_ram_*` and the nine `left_conduit_*` links meet the moving press at separate pins. |
| Coupler and lifting hooks | Hand, `left_press` → `left_hand` → `left_digit_0…3` → corresponding `left_hook_*` | The wrist extends 223 mm on −Z from 0.623. Three fingers open in succession about X, the thumb turns across the palm about Y and Z, and the distal joints curl back on X. |
| Inspection camera and lamp cage | Survey head, `thorax` → `head` → `brow`, `mask`, `left_cheek` and `optics` | A 136 mm lift on +Z from 0.640 to 0.725 clears the cable loop as the head pitches on X from 0.661. The rack feeds 367 mm along −Y from 0.754 to 0.898 and lifts a further 137 mm from 0.800 to 0.898. The brow slides forward, the dust mask closes on Y and the cheek guards retract on X. The `optics` tray advances 68 mm on +Z. Its two lids swing up about X as the head scans about Y and settles. |

### Load transfer and linkage solve

The truck rises between the front pads and the rolling rear wheels. Pad centres stay at `(±1.128, 0, 2.04)` from 0.074 to 0.647. The left sole arrives at `(1.23, 0, 0.19)` at 0.580. The right arrives at `(−1.23, 0, −0.19)` at 0.628. Both remain planted through the final lock.

Each knee lies at the intersection of a 1.57 m radius about the hip pin and a 1.71 m radius about the heel pin. A forward pole chooses the bending direction. Each ram solves its direction from the two attachment points and divides the change in span between rigid sleeves. The knee and ankle rams use separate pins 226 mm apart along the bogie's Z axis. The mounting bosses use the same coordinates as the moving rods.

The nine 223 mm hose guards on each elbow follow a polygonal arc. For half-angle `a`, their end-to-end span is `0.223 × sin(a) / sin(a / 9)`. Solving this angle independently at each sample keeps the pins together through reversals.

### Bearings and slides

Each rotating wheel fits over a stationary chrome journal attached to its own motor. The nominal radii are 106 mm for the journal and 110 mm for the iron bore. The [motion simplifier](../../scripts/travel.mjs) retains both walls. Reducing the number of sides on the inner wall would narrow the bore at its flats.

Two rails between the bogie beams carry the shin crosshead. The plunger slides in a rectangular socket that keeps the guard from twisting. The apron rides a round key, which lets the tongue turn in its yoke beneath the chest. On the transfer deck the two blind guide posts sit ahead of the retracted sled. The fork reaches back around the fan to hold the rail seals. In the separation view the guard, apron and sled start to move before their actuators, exposing each guide.

Six pairs of fixed ears hold the radiator pivots. The shutter pins above the eyes span the outer ears and a shared centre support on the camera tray. The pinhole optics sit behind the closed shutters, and two short guide rods keep the tray seated in the head when it advances.

## Authoring and export

The early motion study used simplified solid envelopes to test the tyre paths, the rolling ankle constraint and the support handoff. The finished recipe groups each moving assembly into a mesh with separate, editable islands. The [wheel and cylinder](../../scripts/titan_drive.py), [arm](../../scripts/titan_arms.py), [leg](../../scripts/titan_legs.py), [cab and radiator](../../scripts/titan_forward.py), [helmet](../../scripts/titan_head.py) and [transfer deck](../../scripts/titan_deck.py) modules use the [plate, lathe and stencil tools](../../scripts/titan_stock.py). There are no additional manual edits to regenerate.

Run from the repository root with the workspace dependencies installed. The checked source uses Blender 5.2.5 LTS. Add `--draft` to the first command for a fast mechanism preview.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- titan \
  --out /tmp/titan-review --render 0 .52 1 --view .63 .21 1

blender --background --factory-startup --python-exit-code 1 \
  packages/experience-robot/docs/blender/titan.blend \
  -P packages/experience-robot/scripts/titan_verify.py
```

[Forge](../../scripts/forge.py) cuts bevels and hard seams, retains weighted normal modifiers and writes location and quaternion curves. Use linked selection in Edit Mode for a single casting. Preserve the pivots, parents, names, UV layer `Metres`, material slots, face attributes `machined` and `micro`, and custom properties `layer`, `explode` and optional `track`. The UV projection uses one repeat per metre. The [finish palette](../../src/assets/finishes.json) supplies the stock colours, clear lenses, steel, rubber and emitters. The [browser material](../../src/render/metal.ts) adds the worn paint, oil, dirt and moisture. No external texture file accompanies this machine.

To export an edited source without regenerating the geometry, save the edits in Blender and pass that file to `--source`. The following command re-exports the checked source into a separate directory.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- titan \
  --source packages/experience-robot/docs/blender/titan.blend --out /tmp/titan-export
```

Use `--out packages/experience-robot` for the published files. The build command replaces the source and GLB. The `--source` command writes only the GLB. The [exporter](../../scripts/export_machine.py) evaluates the meshes and bakes short-range occlusion per rigid assembly. The `_SURFACE` attribute carries the finish, bevel, occlusion and fine-detail data. The [packer](../../scripts/compress.mjs) uses Meshopt compression and quantised geometry. The [runtime](../../src/render/rig.ts) samples the same translation and quaternion tracks in either direction.

## Validation and limits

Run the [decoded mesh checks](../../scripts/verify_runtime.py) from the repository root. Add `--root /tmp/titan-review` to test the output of the comparison build above.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/verify_runtime.py -- titan --rate 120 --assembly
```

- The source has 229 articulated objects and 5,648 mesh islands. The verifier checks hierarchy, UVs, face attributes and closed geometry. A clean Blender process reopened the isolated 5,522,007-byte source and reproduced the 5,668,072-byte GLB byte for byte.
- At each of 361 whole frames the verifier checks 2,805 pairs for unwanted surface contact. The 1,796 tyre pairs cover each wheel against every other link, including its own axle and the other wheels. The remaining checks include the visor, radiator vanes, cab, rack, folding hands, leg plates, knee and ankle actuators, struts, arches, outriggers and toes. A separate set of 22 interfaces must retain contact throughout the stroke.
- The verifier samples the motion recipe at 721 poses and revisits them in shuffled order. The smallest nominal tyre gap is 136.9 mm, the smallest ram overlap is 89 mm, the smallest nominal slide engagement is 78 mm and the largest pin error is below 0.003 mm. The estimated centre of mass stays at least 182 mm inside a four-point support polygon. This visual balance check uses approximate point weights and omits traction, deformation and inertial forces.
- The GLB has 137 distinct meshes, 41 selectable assemblies and 287 animation channels. It draws 323,744 triangles at full detail, 276,976 at distance and 170,982 in motion. These counts cover one model pass before glass backfaces, reflections, lights and shadows. The [local support check](../../scripts/supports.py) finds a single connected group within every rigid link at each detail level.
- Three.js sampled the compressed clip at 1,441 points in both directions. All world matrices matched on return visits. Maximum planted-sole displacement was 1.27 mm and the deepest excursion below the floor was 0.85 mm.
- The decoded test runs the same clearance and contact checks at 120 Hz. It builds a separate contact graph for each detail level. Each wheel counts as connected only after `decoded_guides` checks the shaft axis, axial insertion and clearance from the journal to the nearest bore flat. Across the eight drives, minimum insertion was 312.01 mm and the minimum radial clearance was 3.440 mm. All 229 links remained connected to the chassis at every sample.
- A separate calculation covers any relative spin between a wheel and its coaxial motor. [The verifier](../../scripts/titan_verify.py) encloses every triangle in its axial and radial ranges. These ranges stay unchanged under a rotation about the shared X axis. The smallest distance between the two sets of rectangles gives a conservative lower bound of 3.440 mm over all eight drives and all three detail levels. Other interfaces still use sampled poses.
- Browser review covered desktop and phone layouts, moving and stationary detail, intermediate poses, exploded layers, part tracking and close-ups of the eyes, radiator, wheels, shin slides, apron and rack. Internal housings, pins, seals and sleeves can share space. The tests omit contacts between samples, unlisted pairs and some forms of complete enclosure. They do not certify manufacturing clearances or load capacity.

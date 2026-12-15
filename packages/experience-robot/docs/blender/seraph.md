# SR-03 SERAPH

[Editable Blender scene](seraph.blend) · [Browser GLB](../../src/assets/seraph.glb) · [Rig and motion](../../scripts/seraph.py) · [Clearance checks](../../scripts/seraph_verify.py)

SERAPH is a twin-duct offshore rescue aircraft. The intakes on either side of the cockpit become shoulder guards. The nose opens along a narrow centre seam, leaving the two manipulators free. The main wing rotates behind the engines. Its ceramic panels spread in sequence and reveal a second row of dark vanes. The fans hold their lift orientation through touchdown, then turn forward as the machine offers its left hand.

On its three wheels the aircraft is 8.68 m long, 8.85 m wide and 3.11 m high. The standing wings reach 8.02 m above the floor and span 8.95 m. Allow 8.82 m overhead during deployment.

## Design references

The [IDMR Eagle study](https://id-mr.com/eagle/) and [Manta aircraft](https://www.mantaaircraft.com/aircraft) informed the transition from the raised canopy to the thinner tail. The [Airbus E-Fan](https://en.wikipedia.org/wiki/Airbus_E-Fan) and [Bell Nexus concept](https://verticalmag.com/features/bell-unveils-full-design-for-nexus-air-taxi/) helped establish the depth of a duct and the placement of its supporting arms. The [GE90 photographs](https://en.wikipedia.org/wiki/General_Electric_GE90) informed blade sweep and the polished edge.

The geometry, three-vane emblem, lettering and motion were drawn for this project. No reference media, third-party models or fonts ship with SERAPH.

## Motion and parts map

The `Deploy` clip lasts 10 seconds. Frame 1 is the parked aircraft and frame 301 is the standing machine at 30 fps. Times below use `t = (frame − 1) / 300`. Coordinates are in metres with +Y up, +Z forward and +X to port. Blender uses +Z up and −Y forward. Arrows follow the object hierarchy. Each axis is local to the parent unless marked otherwise.

The port suffix `_l` has a mirrored starboard counterpart `_r`. Starboard typically trails by 0.010 of the clip, the arms by 0.017 and the legs by 0.018. The landing targets and the final reach are asymmetric.

| Aircraft component | Deployed role and parent chain | Travel and timing |
| --- | --- | --- |
| Flight deck | Shoulder bridge, root `deck` | Rises 4.264 m on world Y from 0.079 to 0.513, drifts aft, descends from 0.657 and rebounds at 0.874. Small yaw and roll carry the weight toward the leading leg. |
| Twin nacelles | Back-mounted lift units, `deck` → `pylon_l` → `duct_l` | The 1.01 m pylon clears the shoulder on Y and Z from 0.077 to 0.419. The duct counter-rotates to keep its inlet up. It pitches 1.291 radians about world X from 0.826 to 0.935 and the pylon swings aft from 0.856 to 0.967. |
| Fan and split cowl | `duct_l` → `rotor_l` and `cowl_l0…1` | The fan spins about Y, accelerates at 0.002–0.117 and coasts down at 0.749–0.987. The cowl halves slide up and apart on Y and Z from 0.133 to 0.419. |
| Underbody and dorsal covers | Spine, `deck` → `keel` → `hips`, `power`, `carapace_l` and `latch_l` | The locks open about Y at 0.074. The 1.57 m keel tips the stern down about −X at 0.239–0.612. The two covers swing out on Y around the converter. The hip axle yaws from 0.426 to 0.788. Locks re-engage by 0.709. |
| Nose fork and canopy | Chest, `deck` → `canopy_slide` → `canopy` → `nose_gear` and `chine_l` | The fork retracts into the belly around X at 0.151–0.301. The crosshead slides 141 mm forward on Z at 0.360–0.525. The canopy pitches about its transverse X axle at 0.447–0.692. Its side rails open about Y and Z around the glazing. |
| Wing box and stern | Feather rack, `deck` → `spar_l` → `chord_l` → `fillet_l` and `fin_l` | The 1.87 m spar lifts on X and Y from 0.089 to 0.283. Root fairings part on Z at 0.104. The chord turns about −X from 0.195 to 0.562. The tail fin rolls out about Z at 0.462–0.729 to act as a balance vane. |
| Upper wing | Eight primary feathers, `chord_l` → `quill_l0…7` | Each hinge turns on Y with a small Z twist. The leading panel moves at 0.436 and subsequent panels start 0.021 apart. A short return stroke damps the spread. |
| Lower wing | Seven overlapping vanes, `chord_l` → `slat_l1…7` | A second hinge row sits 133 mm lower and half a pitch aft. The vanes rotate on Y and Z from 0.517 in steps of 0.020. The last arrives at 0.881. |
| Fuselage sides and intakes | Upper arm, `deck` → `yoke_l` → `upper_arm_l` → `shoulder_l` and `sill_l` | The yoke slides out 171 mm on X from 0.081 to 0.161. The two arms yaw apart at 0.119, then pitch down from 0.255 to 0.610. The intake rolls outward about Z. The sill retracts on local Y in two strokes, 61 mm at 0.183–0.279 and 78 mm at 0.329–0.519. |
| Forward fuselage | Elbow and wrist, `upper_arm_l` → `forearm_l` → `sleeve_l`, `rack_l` and `hand_l` | The sleeve follows the elbow about X from 0.335 to 0.697. The rack holds the nose halves parallel during release. The port wrist turns palm up on Y from 0.584 while the trailing arm relaxes. |
| Split prow | Forearm fairings, `rack_l` → `pawl_l0` → `bow_l` and `rack_l` → `pawl_l1` → `shutter_l` | The lower slide moves 191 mm along −Z at 0.095–0.234 and the upper slide moves 201 mm along +Z at 0.109–0.251. The lower leaf turns 3.207 radians about +X at 0.210–0.451. The upper leaf turns 3.371 radians about −X at 0.247–0.488. |
| Rescue manipulator | Five articulated digits, `hand_l` → `finger_l0…4` → corresponding `pad_l0…4` | Four knuckles and distal pads open about X from 0.482 in 0.024 steps. The thumb rotates out about Y and Z. The trailing hand curls from 0.774. |
| Aft rails and strakes | Legs, `hips` → `thigh_l` → `calf_l` → `foot_l` | The hip slides out 56 mm. Hip, knee and ankle begin rotating about X at 0.176, 0.294 and 0.328. World-space landing constraints progressively take over from 0.543 to 0.776. |
| Belly fairings | Thigh armour `thigh_l` → `hull_l`, `scale_l` and shin armour `calf_l` → `knee_l`, `greave_l`, `heel_cowl_l` | The strake swings about Z at 0.166. The heel cover pitches clear on X at 0.181. The knee shield pitches forward from 0.210 and flexes as the leg loads. |
| Main undercarriage | Rolling heel, `foot_l` → `gear_l` → `wheel_l` and sole, `foot_l` → `toe_l` | The bogie swings about X from 0.167 to 0.385, carrying the free wheel to the heel. The toe opens 1.12 radians about X from 0.467 to 0.716. |
| Dorsal sensor housing | Head, `deck` → `neck` → `head` → `sensor_l`, `cheek_l`, `brow_l` and `chin` | A 45° slide advances 151 mm on each of Y and Z at 0.633–0.805. The sensor vanes swing forward on X. The head pitches up from 0.692, the cheeks spread about Y, then the brow and chin seat about X. The gaze turns, dips on landing and recovers by 0.992. |

### Joint constraints

Each inlet has 17 twisted rotor blades and nine stationary outlet vanes. The two hubs turn in opposite directions. Integrating the speed curve gives an absolute angle at every time, including during reverse seeks. Peak speed is 4.17 turns per second for legibility on screen. The nacelle gimbal cancels pylon attitude during lift. The motion is choreographed without solving thrust or fluid dynamics.

The knee lies at the intersection of spheres centred on the hip and ankle with radii 1.37 m and 1.50 m. A forward pole selects the bend. The left ankle lands at `(0.847, 0.45, 0.277)` and the right at `(−0.847, 0.45, −0.277)`. The soles plant near 0.793 and 0.802. Their positions remain fixed while the hips sink and the leg joints compress.

Each side has seven hydraulic pairs. `elevate`, `sweep` and `reach` run from the deck to the spar, pylon and upper arm respectively. `elbow` joins the upper arm to the forearm. `stride`, `knee` and `foot` connect the keel, thigh, calf and ankle in succession. Each `_case` follows the base pin and each `_rod` follows the driven pin. The two pieces share a Y axis along the line between the pins.

The wrist carriage has four open bores. The two rods of each slide carry a transverse pin through the barrel of a nose leaf. Slots at the root of the leaf clear both rod supports as the leaf turns back over the forearm. Two alloy lugs join each barrel to its skin. The inboard lug of each lower shutter reaches 8 mm farther into the curved return. The canopy uses the same principle on a wider axle. Its trunnions turn on the crosshead while the two rods translate in the deck. The head lift passes between the halves of the rear cross shaft.

The shoulder supply `bus_l0…7` starts on the deck and terminates on the upper arm. The knee return `return_l0…7` connects the thigh and calf. Each cable has eight rigid 86 mm links. For half joint angle `a`, the end distance is `0.086 × sin(8a) / sin(a)`. A bisection solve keeps both ferrules seated as the distance changes.

## Editing and rebuilding

The [motion study](../../scripts/seraph_blockout.py) uses simplified envelopes and the same hierarchy as the final build. Use it to check new travel ranges before changing the [flight cell](../../scripts/seraph_skin.py), [nacelles and wings](../../scripts/seraph_flight.py), [arms](../../scripts/seraph_arm.py), [landing gear and legs](../../scripts/seraph_leg.py) or [optics](../../scripts/seraph_head.py). The [machining tools](../../scripts/seraph_parts.py) generate the turned profiles, cable carriers, actuators, journal caps, wheels and raised markings. The recipe is deterministic and includes all edits.

Use Blender 5.2.5 LTS with its bundled Python and NumPy, Node.js and the installed workspace dependencies. No Blender add-ons are required. From the repository root, build a comparison copy and run the checks in a fresh process.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- seraph \
  --out /tmp/seraph-review --render 0 .43 .70 1 --view .38 .19 1

blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/seraph_verify.py -- \
  /tmp/seraph-review/docs/blender/seraph.blend

blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/verify_runtime.py -- seraph \
  --root /tmp/seraph-review --rate 120 --assembly
```

Add `--draft` to the build to generate the study. Pass `--motion` in place of the source path for the kinematic checks alone. Omit the source path from the second command or the `--root` option from the third to check the canonical files.

[Forge](../../scripts/forge.py) bakes the bevels, groups rigid islands by pivot and keeps weighted normal modifiers. It samples the constraints and reduces the translation and quaternion curves. In Blender, use linked selection in Edit Mode for a single fitting. Leave the object origins at the pivots. Preserve names, parent links, material slots, `Metres` UVs, `machined` and `micro` face attributes and the `layer`, `explode` and optional `track` properties. The UV projection repeats once per metre. The cabin uses a thin, two-sided windscreen inside the gasket.

The `trim_limit` value controls which fittings can be omitted at distance. The [head](../../scripts/seraph_head.py) uses a 16 mm limit to keep the black bushings behind its six lenses. The [upper nose leaves](../../scripts/seraph_arm.py) use 50 mm to keep their optical mounting posts. Other assemblies retain the 66 mm default. These limits apply to the diagonal of a fitting’s local bounding box.

For direct Blender edits, save a copy and use `--source` to export that scene. Regenerating from the scripts replaces manual edits. To update the repository after review use `--out packages/experience-robot`. A build writes the source and GLB. A source export writes only the GLB.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- seraph \
  --source packages/experience-robot/docs/blender/seraph.blend \
  --out /tmp/seraph-export
```

The [exporter](../../scripts/export_machine.py) evaluates the modifiers, bakes short-range occlusion per assembly and stores the finish index, bevel, occlusion and fine detail in `_SURFACE`. The [packer](../../scripts/compress.mjs) requires `EXT_meshopt_compression` and `KHR_mesh_quantization`. The [finish palette](../../src/assets/finishes.json) and [browser shader](../../src/render/metal.ts) supply the ceramic, silver, dark glass, gold, optics and weathering. The asset requires no external images. The [browser rig](../../src/render/rig.ts) samples the clip and applies inspection offsets independently. Lighting, wake and floor reflections belong to the scene.

## Running clearances

The [runtime verifier](../../scripts/verify_runtime.py) checks the meshes decoded by Three.js. With `--assembly`, it builds a separate contact graph for each detail level. Thirteen pairs of links run with clearance. The verifier joins them only after checking all 19 shafts and bores. Each end ring must encircle the axis and the intervening wall must stay closed in all three index streams. The [motion simplifier](../../scripts/travel.mjs) preserves the bore surfaces, lower shutter mounts, duct bearings, lamp sockets, lens bushings and rubber sole backing. It also retains the hinge pins, journal caps and plates that carry thin trim on the canopy, keel and wing panels.

The table gives lower bounds across 1,201 poses at 120 Hz, rounded down to 0.01 mm. Axial engagement is the common length of the shaft and bore, including overlapping guide lips. The radial margin allows for the widest polygon chord, the largest shaft radius and the measured offset between the axes.

| Interface | Guides | Axial engagement (mm) | Radial margin (mm) |
| --- | ---: | ---: | ---: |
| Flight deck to neck | 1 | 18.38 | 3.37 |
| Flight deck to canopy crosshead | 2 | 67.99 | 4.06 |
| Crosshead to canopy trunnions | 2 | 63.96 | 4.14 |
| Duct spindles to rotor hubs | 2 | 153.99 | 7.73 |
| Wrist racks to upper slides | 4 | 58.99 | 2.08 |
| Wrist racks to lower slides | 4 | 25.99 | 2.08 |
| Slide pins to bow and shutter barrels | 4 | 189.94 | 3.65 |

## Validation and limits

- A clean Blender process opened an isolated copy of the compressed source and reproduced the GLB byte for byte. The source is 4,964,050 bytes and the export is 6,545,176 bytes.
- The 196 named assemblies contain 4,138 mesh islands including the windscreen. The GLB shares 141 distinct meshes. It has 38 selectable groups, 189 animated nodes and 193 rotation or translation channels. A full model pass contains 293,042 triangles, reduced to 253,446 at rest and 181,026 in motion in the Performance tier.
- The verifier samples 601 poses in each direction. Each fan completed 33.71445 turns. The minimum engagement across the 14 hydraulic pairs was 48.5 mm, excluding the dust seal. Landing pad error before key reduction stayed below 0.003 mm. The saved source also passed topology and position quantization checks, floor contact checks and 1,275 selected part-pair clearance tests at each of 301 frames. The largest hose tip error after key reduction was 0.65 mm.
- The verifier checks the roots of the nose leaves for self-intersections and measures the shafts and bores in the saved mesh. At full extension the upper and lower wrist slides retained 59 mm and 26 mm of engagement. The canopy retained 68 mm and the neck retained just over 18 mm.
- In the decoded clip, all 196 links had a path to the flight deck in each detail level at every sample. The peak offset of the nominal guide axes was below 0.001 mm. Additional mount checks cover the 34 blade roots, 18 stators, 12 cowl sectors, four radial bearings, eight nose lugs, 20 tread blocks, six lens stacks, two nose optics and the backing behind the smaller lamps.
- A separate check grouped triangles at coincident vertices, then joined intersecting or fully enclosed pieces within each rigid link. It found 4,061 mesh islands at full detail, 2,587 at distance and 2,537 in motion before joining. Each link formed one group except the four split cowls. Each cowl has three independent sectors that all seat directly on the duct.
- Browser checks covered the assembled, airborne, landed and separated states, the rear, underside and overhead views, and six macro stops. The portal review exercised seeking and frame stepping at 1280 × 768, 390 × 844 and 844 × 390. Desktop and portrait checks also covered selection and separation of the canopy. Sampling the exported clip at 601 points in both directions gave identical world matrices on each return visit. Planted pad displacement stayed below 1.94 mm. A reverse seek from the standing pose to 0.27 reproduced the same deck-level Performance image on all three viewports.
- The clearance checks cover blades against ducts, adjacent vanes, wheels, finger joints, cable paths and the wrist, canopy and neck guides. They exclude intended contacts at press fits, nested housings and seals. The motion stream simplifies curved surfaces. Macro and part tracking use the full geometry. These discrete samples do not certify continuous manufacturing clearance or load capacity.

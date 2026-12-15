# OX-04 ONYX

[Editable Blender source](onyx.blend) · [Browser asset](../../src/assets/onyx.glb) · [Assembly recipe](../../scripts/onyx.py) · [Mechanism checks](../../scripts/onyx_check.py)

The motorcycle has a 2.17 m wheelbase, a 0.71 m front tyre and a 0.806 m rear tyre. The saddle dips to about 0.85 m between the folding suspension links. The charging cap and angled instrument pack sit ahead of the rider. The panther stands about 1.62 m tall at the ears in the last frame. Its spine advances 0.615 m during the walk.

## Design studies

The long, low stance and concentration of mechanical mass at the axles grew from a study of [Honda's EV Outlier concept](https://global.honda/en/design/project/2025outlier/). The rider triangle and swept saddle draw on the [Ducati XDiavel V4](https://www.ducati.com/gb/en/bikes/xdiavel/xdiavel-v4). Its [lighting beneath the tail](https://www.ducati.com/us/en/news/new-xdiavel-v4-the-sport-cruiser-imagined-by-ducati) suggested a pair of stop lamps that move apart to release the rear mudguard.

The eye sockets, ear cups and two-part muzzle draw on photographs of a [black jaguar](https://commons.wikimedia.org/wiki/File:Black_jaguar.jpg) and a [melanistic leopard](https://commons.wikimedia.org/wiki/File:Black_Panther_-_India.jpg).

[Cat limb trajectories](https://pmc.ncbi.nlm.nih.gov/articles/PMC4137248/) informed the joint order and the proportions of the segments below the wrist and ankle. The walk uses a [lateral footfall sequence](https://pmc.ncbi.nlm.nih.gov/articles/PMC4044364/) and a low shoulder position inspired by [studies of stalking posture](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0003808). The mechanism, surfaces, lettering and motion are original. The source contains no reference photographs, third-party meshes or motion capture.

## Motion and part map

All times below are fractions of the 10-second `Deploy` clip. The build uses metres, +Y up, +Z forward and +X on the animal's left. The Blender scene uses +Z up and −Y forward. The exporter converts between these axes. Frame 1 is the motorcycle and frame 301 is the standing panther, at 30 fps. Local pivots sit on the bearings or sliding carriages. The suffixes `fl`, `fr`, `hl` and `hr` identify the left and right forelimbs and hindlimbs. A row using `fl` also describes the corresponding mirrored assemblies unless specified.

| Motorcycle assembly | Panther assembly and parent chain | Movement and order |
| --- | --- | --- |
| Central frame and rib crossmembers | `frame_bow0` → `frame_bow1…4` and `frame_stern1…4` | The chassis dips at 0.050. From 0.297 the ribs separate along Z and pitch about X. At 0.568 the arched back stretches. Each rib follows the local tangent during the walk. |
| Saddle pads, side skins and undertray | Each rib → `saddle_*`, `cell_*`, `cradle_*` | Six stitched cushions and three console plates release in a wave from 0.046. Each post retracts to lower its plate onto the arched spine. The battery stacks stay with their ribs while lower covers clear the deploying feet and slide down on Y. |
| Tank, rear deck and cooling ducts | `frame_bow2` → `tank_left/right`, `frame_stern2` → `deck_left/right`, `frame_bow0` → `duct_*` → `cooler_*` | The flanks move out on X at 0.104, roll about Z and pitch with the back. The coolers close on lateral rails from 0.464 to 0.616. |
| Split stop lamp | `deck_left/right` → `tail_guide_*` → `tail_lamp_*` | Each cross-slide carries two vertical sleeves 136 mm out on X from 0.042 to 0.161. The lamp rises 94 mm on Y from 0.438 to 0.701 so the tail can sweep beneath it. |
| Grip, hydraulic lever and riser | `frame_bow4` → `riser_left/right` → `handle_left/right` | The grips yaw inward at 0.091. Each hydraulic line meets the riser at the swivel. The stems rotate back on transverse pins at 0.203 and settle along the dorsal plates. |
| Rear mudguard and battery return | `frame_stern4` → `fender_1` → … → `fender_19`, with `rear_shutter` on the last rib | The root lifts at 0.103. Pitch and yaw travel down the chain. A short −Z slide closes the rear vent after the rear wheel advances away at 0.288. |
| Front and rear suspension mounts | `frame_bow4` or `frame_stern4` → `carriage_fl` → `mantle_fl` and `upper_fl` | The shoulder blade and hip socket move on Y and Z as the pads deploy at 0.109 and 0.141. Forelimb travel is larger. The mantle tilts on X over the moving bearing. |
| Folded upper and lower arms | `upper_fl` → `lower_fl` → `heel_fl`, with `thigh_fl` on the upper arm | The elbow points back and the hind knee points forward. The main joints flex about X with a small lateral correction. |
| Side sill | `lower_fl` → `sill_fl`, with `lower_fl` → `sill_guide_fl` → `sill_slide_fl` | The cover releases at 0.052 and slides against the shank from 0.247. The guide rocks on the shank while twin rods extend along local −Y to the cover pin. |
| Suspension strut | `upper_fl` → `jack_fl` → `seal_fl` → `rod_fl` | The cylinder turns toward the pin on `lower_fl`. Its two nested stages share the stroke along local −Y. |
| Outboard kickplates | `heel_fl` → `paw_fl` → `toe_fl0…3` | Each palm turns out around Y. Four staggered toes pitch and spread. Three tread sections under each toe land on the same plane as the three lobes of the palm. Fore pads plant at 0.211 and hind pads at 0.241. |
| Crosshead, fork and swingarm | `frame_bow1` or `frame_stern1` → `guide_fl` → `cross_fl` → `rail_fl` → `fork_fl` → `sleeve_fl` → `piston_fl` → `cap_fl` | Rear axles roll away at 0.242, front axles at 0.260. The nested rail opens on X at 0.303. The fork pitches and retracts along local −Y as the rotor swings over the leg from 0.412. |
| Rear swingarm cover | `fork_hl` → `hip_plate_hl` and its right counterpart | The vented cover shifts outwards and rotates about local Y from 0.347 to 0.514 as each rim opens around the haunch. |
| Sliding axle | `drive_fl` → `spindle_fl`, seated in `cap_fl` | The wheel carries a polished shaft along its X axis. The fork moves out to clear the knees, then draws the shaft back into both seats as the wheel halves separate. |
| Hub, tyre and spokes | `cap_fl` → `drive_fl` → `rim_fl0…5` → corresponding `spoke_fl0…5` | Each wheel separates at its centre seam. Six rigid sectors per half rotate on X pins into an oval from 0.436 to 0.591. Two long spokes carry the top and bottom of the oval. Four shorter spokes retract further into the centre housing as the rim folds. |
| Layered axle shrouds | `cap_fl` → `cowl_upper_fl`, `cowl_lower_fl`, `scoop_upper_fl`, `scoop_lower_fl` | Four leaves swivel at the hub from 0.428 with staggered starts. A small local Z rotation wraps them around the shoulder or haunch. |
| Front wheel arch | `frame_bow4` → `front_arch` → `front_slider`, with a guide at `footing` | The tip retracts 0.189 m on local −Z at 0.236. The arch clears the tyre and pitches down by 1.64 radians from 0.347 to form the breastplate. |
| Running light | `front_arch` → `lamp_rail` → `lamp_cradle` → `day_lamp` | The rail advances 41 mm from 0.048 to 0.168, clearing the lower edge of the flyscreen. The rockers lower the light beneath the muzzle, then lift it over the separating tyre halves. The rail retracts 308 mm as the light turns on a transverse pin 58 mm behind its centre and seats against the breastplate. |
| Steering column and wiring | `frame_bow4` → `steering` → `neck_collar` → `neck_slide` → `head` | Twin collars extend from 0.137. Five linked cable sleeves per side bend between the steering plug and head socket. The column dips for the crouch and lifts for the scan. |
| Telescoping screen | `head` → `windscreen` → `flyscreen` → `flyscreen_slide` | At 0.138 the upper glass slides 177 mm along local Z. The lower shell tips back at 0.217 and moves 182 mm towards the crown. The instrument pack stays on the rear of the skull. |
| Lamps, masks and mirrors | `head` → `lamp_*`, `cheek_*`, `jaw`, `nose`, `mirror_*` | The chin and muzzle slide out from 0.345. Mirrors turn into directional receivers at 0.354. The lamps roll and yaw into the eye sockets from 0.412. The skull turns towards the camera from 0.890. |

### Bearing and contact constraints

[Motion parameters](../../scripts/onyx_motion.py) define the fore links as 435, 467 and 154 mm and the hind links as 470, 501 and 322 mm. The end point is the main pad. Its pitched distal segment determines the wrist or ankle. The two remaining lengths and a signed bend direction determine the elbow or knee. Each loaded pad stays at a fixed world position as the shoulder slides past it. The centre rib first shifts over the right legs and then over the left.

| Foot | Lift | Plant |
| --- | ---: | ---: |
| Left hind | 0.675 | 0.747 |
| Left fore | 0.747 | 0.822 |
| Right hind | 0.822 | 0.898 |
| Right fore | 0.898 | 0.977 |

The stop lamps sit aft of the deck seam. Their fixed sleeves run across the top of the deck. Each horizontal rod stays engaged by at least 36 mm and each vertical plunger by at least 26 mm. At the front arch, each 66 mm sliding stem passes through its rocker pin. The main sleeve holds at least 16 mm of that stem even when its decorative end collar is omitted at distance.

The four side sills use 108 mm guides and 108 mm plungers. Each pair pivots at different points on the shank and cover to accommodate the opposite bends of the front and rear joints. Adjust both anchors in `sill_pivots` when editing the cover profile. The guide points at the cover pin throughout the release, including the interval when the panel is clear of the shank. Two iron wear plates on the front rib carry the shoulder journals below the main pivot. The tapered post on `frame_stern3` follows the taller stroke of the rear saddle cushion.

Each front spindle is 233 mm long and each rear spindle is 259 mm. Their polished bodies are 51 mm in diameter. The front spindle takes 58% of the relative lateral travel in the rotor seat and the rear takes 61.5%. The fork seat takes the remainder. The check allows for a 2 mm chamfer at each end and projects the witness bands onto the tilted seal plane. The fork, sleeve and piston end at 313, 304 and 297 mm along local −Y. Twin 382 mm rods connect the final stage to the axle housing. The housing clears the rotor even at full retraction.

The wheel solve keeps the two outer hinges at the equator coincident as the other four pins move apart. The mudguard begins as a 473 mm radius arc. Its link spacing starts at the chord of a 0.17 radian step and extends by 15% on sliding pins. Each steering cable uses five 84 mm sections. For plug separation `d`, link length `L` and turn angle `a`, the symmetric chain satisfies `d = L (1 + 2 cos(a) + 2 cos(2a))`.

## Construction and edits

Use Blender 5.2.5 with its bundled Python and the workspace's Node and pnpm dependencies, including `meshoptimizer`. The recipe is deterministic. No add-ons or random seeds are required. Run the following from the repository root after installing workspace dependencies.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/onyx_check.py

blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- onyx \
  --out /tmp/onyx-review --render 0 .25 .5 .75 1 --view 1 .28 .68

blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/verify_runtime.py -- onyx \
  --root /tmp/onyx-review --rate 120 --assembly
```

By default `onyx_check.py` tests the equations, then opens the saved source and checks its hierarchy, keys, geometry and selected clearances. Append `-- --motion` to the first command to run only the equations. Append `-- /tmp/onyx-review/docs/blender/onyx.blend` to check the separate full-detail build from the second command. The third command decodes that GLB in Three.js and tests the poses against the saved rig. Omit `--root /tmp/onyx-review` to test the checked-in pair.

Add `--draft` to the build command for a faster pass without bevels, occlusion baking or most fine fittings. The early draft was used to test two wheel layouts and the handoff to four ground contacts in Blender and Three.js. The second layout folds the split rims into the silhouette of each haunch.

Edit the [wheel and fork](../../scripts/onyx_wheel.py), [limbs](../../scripts/onyx_legs.py), [body panels](../../scripts/onyx_fairing.py), [head](../../scripts/onyx_head.py) or [spine and tail](../../scripts/onyx_spine.py) at their profile stations. [Section helpers](../../scripts/onyx_forms.py) interpolate the curved plates. [Forge](../../scripts/forge.py) applies bevel cuts, marks sharp edges and retains weighted-normal modifiers. It groups rigid islands at each pivot and bakes the analytic transforms into editable location and quaternion curves. There are no additional manual geometry edits in this version.

The [saddle recipe](../../scripts/onyx_seat.py) shares seven cross-sections between its six independently hinged cushions. Adjust `SEAMS` to change the seat height and waist. Each cushion uses the same contour for its leather surface, stitched piping and carbon tray. The dark, rough upholstery reuses the tread finish. The [rear covers and lights](../../scripts/onyx_cruiser.py), [rider controls](../../scripts/onyx_controls.py) and [screen and lamp bridge](../../scripts/onyx_screen.py) have separate profiles. The central display uses modelled strokes and shows zero at rest. Its graphics are fixed to the head through the full clip.

To preserve edits made directly in Blender, save a copy and point `--source` at it. Keep the object parents, pivots, names, material slots, `Metres` UV map, `machined` and `micro` face attributes and `layer`, `explode` and optional `track` properties. Regenerating from the scripts replaces manual changes.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- onyx \
  --source packages/experience-robot/docs/blender/onyx.blend --out /tmp/onyx-export
```

To replace the canonical pair from the recipe after review, run the build command with `--out packages/experience-robot` and omit the preview options. With `--source`, the command only writes the GLB.

## Surface and runtime contract

The [finish palette](../../src/assets/finishes.json) separates violet-black paint, lighter panel edges, anodised violet, dark carbon, tyre rubber, steel, optical glass and cold emitters. The tread channels, brake tracks, die-cut OX-04 marks, lens covers and claw sockets are geometry. The [exporter](../../scripts/export_machine.py) stores the finish index, bevel mask, baked local occlusion and fine-detail flag in `_SURFACE`. Three.js supplies the runtime surface treatment, lighting, camera, tracking and exploded offsets. All body motion comes from the clip.

The [packer](../../scripts/compress.mjs) uses `EXT_meshopt_compression` with quantised geometry. Use a glTF loader with Meshopt decoding and `KHR_mesh_quantization` support. ONYX has no external texture files. The source groups 5,028 solid islands into 273 objects. The export has 25 tracking targets, 201 distinct meshes, 280 primitive instances and 374 translation or rotation channels. Full detail draws 346,524 triangles. The distance and motion streams draw 270,162 and 168,912 respectively. These counts exclude shadows, reflections and the surrounding scene.

At distance the optics retain the three diode cups behind each lens group and the controls retain the thumb-switch housings. The [motion index builder](../../scripts/travel.mjs) preserves the chrome posts and iron load-bearing faces of the ribs. Both halves of each running light rocker share one set of keys. The [runtime check](../../scripts/verify_runtime.py) tests each arm against its own supports in each stream.

## Validation and limits

- The mechanism check sampled 601 poses before key reduction. Minimum tested sleeve overlap was 6.76 mm and remaining leg reach was 8.62 mm. The centre rib stayed inside the support triangle at every sampled three-pad stance, with a minimum margin of 0.81 mm. This is a geometric balance check. Actual mass, inertia, grip and material loads are outside the solve.
- The [360 Hz stance check](../../tests/stance.mjs) uses the exported clip and the actual width of the pads. A triangle of pivot points alone misses the tread area. Close to the exchange at 82.2%, the rib projection passed 0.14 mm outside that idealized triangle between samples of the earlier check. Using the bottom corners shared by all three detail levels, the smallest distance inside the ground support polygon was 62.98 mm. The test omits the moving paw and all toes from the polygon. It checks the height of each planted toe separately.
- A separate Blender process opened a copy of the compressed source and produced a byte-identical GLB. The source is 4,897,145 bytes and the export is 6,994,656 bytes.
- A Chromium Three.js check of the compressed clip sampled 1,201 poses. The largest planted-pad error was 1.44 mm at lift-off. The lowest vertex stayed within 0.87 mm of the ground plane at full and distance detail and within 1.64 mm in the motion stream. Wheel hinge, damper pin and cable endpoint errors stayed below 0.43 mm. The running light trunnion stayed within 0.12 mm of its rocker pivot. The same 121 checkpoints evaluated in reverse produced identical world matrices.
- All 273 source meshes have closed, consistently wound edges. No triangle collapsed on the exporter’s 1/16,384 m position grid.
- At all 301 source frames, 7,246 selected exterior pairs stayed clear and 142 bearing pairs retained contact with fine fittings removed. The paths include each spoke from the rim to the rotor, the spindle and nested fork back to the frame, and each side sill through its two sliding links to the shank. The outer rotor and fork housings must stay clear of one another.
- At 1,201 decoded poses per index stream, the same clearance and bearing tests passed. No stream contained a zero-area triangle. The minimum spindle engagement was 15.87 mm. Minimum sill overlap and retraction reserve were 40.37 mm and 6.63 mm. Cover pin error stayed below 0.16 mm.
- The assembly check found a path back to the chassis for all 273 links at every sampled pose in each stream. It also tested individual pieces of trim and checked each shoulder and hip journal against the frame and sliding rails.
- Browser review covered front, rear, overhead, side, low and three-quarter views, reverse motion, exploded poses and close-ups of the rider controls, saddle, optics, tyres, wrists and pads. Internal sliding sleeves, hinge housings and layered skins can overlap. The assembly is intended for animation and inspection, with no manufacturing tolerance guarantee.

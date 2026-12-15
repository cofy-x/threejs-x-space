# VX–01 · Vortex

[Blender source](vortex.blend) · [Runtime model](../../src/assets/vortex.glb) · [Motion](../../scripts/vortex.py) · [Verification](../../scripts/vortex_verify.py)

The front of the endurance coupe becomes the chest. The seat and harness nest between two folded arms. The rear axle rolls underneath the car and carries the heel of each leg towards the front. It takes the weight before the nose can turn over. The same lens rows, centres of the wheels, stop lamps and glass stay visible from one form to the other.

## Study and construction

The [initial volume study](../../scripts/vortex_blockout.py) uses coarse sections on the production pivots. Run it with `--draft` to see the wheel paths, the diffuser sliding out from under the tail and the jack handoff without the finish work. The [design notes](../direction.md) describe the photography and construction references.

- The 3.045 m wheelbase runs from Z = −1.537 m to +1.508 m. The unloaded front and rear wheel centres are 0.408 m and 0.433 m above the deck. [The wheels](../../scripts/vortex_wheels.py) use turned profiles with two cut rain grooves, shoulder blocks, centre locks and index marks. Brake castings and the stub axle stay with the knuckle as the rim turns.
- [Radial arch sections](../../scripts/vortex_body.py) transition into the upper deck. Independent contoured skins form the two hood halves, the central intake blade and the lamp cassettes. Each cassette has a recessed radiator, individual optical elements and a specular cover.
- [The glazing](../../scripts/vortex_glass.py) shares section stations at the roof and door gaskets. The seats and shoulder harnesses stay in the tub. Two [impellers](../../scripts/vortex_cooling.py) turn inside ducts on the underside of the fastback. That underside becomes visible when the cover rolls over.
- The [spine and ribs](../../scripts/vortex_frame.py), [arms](../../scripts/vortex_arms.py), [legs](../../scripts/vortex_legs.py) and [optical mask](../../scripts/vortex_mask.py) use the same [flanges, cast sections, cable runs, engravings and crest](../../scripts/vortex_shop.py). The neck slides out through the gap between the hood halves. A second grille encloses the carrier while the cheeks open.
- The [finish table](../../src/assets/finishes.json) assigns dark coated steel to the skin, cool titanium to the structural parts, woven composite to the lower blades, hot orange to selected retainers and separate emission values to lamps and eyes. The browser adds wetting, wear, roughness changes and the final ignition sequence.

## Part map

Use the local axes in the motion script, with +Y up, +Z towards the nose and +X on the driver's left. Blender converts these to +Z up, −Y forward and +X left. Paired examples use the left suffix `_l`. Their `_r` counterparts mirror the lateral travel. The right side can trail the left by up to 0.024 of the clip. Times refer to a nine-second `Deploy` clip, from frame 1 to 271 at 30 fps. Blender frame = 1 + 270 × t.

| Parked assembly | Deployed role and parent chain | Travel and order |
| --- | --- | --- |
| Rear bulkhead and torque tube | Pelvis and spine, `keel → column → sternum` | The keel dips 34 mm, lifts from 0.126 and pitches about X in two strokes. The tube retracts along Z to make room. The final lift runs from 0.431 to 0.682, followed by a rebound and a smaller lock impulse. |
| Air jacks | Abdominal braces, `keel → jack_l → ram_l → piston_l → shoe_l` | Sleeves extend along local Y. Each shoe holds a fixed point on the deck from 0.184 until 0.460. The feet are down before the jacks rotate into sockets on the chest at 0.641. |
| Cockpit and rear cover | Dorsal frame, `column → tub → hatch → blower_l` | A 52 mm lift releases the under-lid cooling ducts. The paired `flap` drives link canopy and hatch. Two further strokes of 241 and 433 mm clear the knees. The transverse hinge rolls 3.098 radians from 0.163 to 0.726. The impellers turn 7.5 revolutions in opposite directions. |
| Windscreen and doors | Spine shield and rear vanes, `column → canopy → door_l → sill_l` | The door lifts on the longitudinal Z hinge at 0.072. The lower sill folds in two strokes around its own Z clevis. A 114 mm initial rise breaks the seal. The glazing travels back 462 mm on the moving carriage as the open doors sweep behind the shoulders. |
| Inverter and side ducts | Core and flank vents, `column → core` and `column → port_l → gill0_l … gill2_l` | The core turns 2.48 radians around Y during startup. From 0.201 to 0.624 the oblique struts swing the manifold 352 mm out and 261 mm forward to clear the folding thigh, then return it behind the rotor. Three louvres open in sequence from 0.566 to 0.813, uppermost first. |
| Front suspension and rim | Shoulder rotor, `sternum → beam_l → shoulder_l → hub_l → front_l` | The beam extends along X at 0.135. The split wishbone and damper keep the tread tangent to the floor into the lift. The hub slides back along Z from 0.289 to 0.622, then tilts outward on Z. |
| Wheel arch | Shoulder cowl, `hub_l → fender_l` | The arch pitches on the splined fork at the axle from 0.278 to 0.466. It returns partway after 0.659, once the upper arm has passed beneath it. |
| Sidepod and inner sill | Upper arm and forearm, `shoulder_l → bicep_l → elbow_l → arm_l → vane_l` | The elbow flexes around X to lift the folded wrist past the rear tyre. The heat sink slides 107 mm out of the sidepod from 0.358 to 0.711. The shoulder releases the arm at 0.526, then draws it in. |
| Rear latch | Hand, `elbow_l → hand_l → digit0_l → digit0tip_l` | The splined wrist turns about local Y after clearing the rocker. Four fingers and an opposed thumb extend in a stagger from 0.657. Proximal and distal Z hinges close at different rates after 0.815. |
| Splitter and headlamps | Breastplate and pectoral optics, `sternum → nose`, `sternum → lamp_l` | The centre blade clears the head mast by following an arc in YZ and pitching about X at 0.408. The left `shuttle_l` slides from 433 to 250 mm off centre as its `brace_l` folds the nose. Each lamp slides sideways, traverses a second arc at 0.443 and cants inward as the shoulders settle. |
| Underfloor rails | Thigh, knee and shin, `keel → hip_l → thigh_l → knee_l → tibia_l → shin_l` | Hip sockets open on X at 0.135. The largest knee bend from 0.206 to 0.414 compresses both rails and carries the knee out and forward between hip and ankle. `slide_l` follows the knee along the thigh, `patella_l` rotates on X and `guard_l` follows the shin. |
| Rear wheel and flank | Calf rotor and outer shell, `shin_l → bogie_l → rear_l`, `bogie_l → haunch_l` | The axle rolls forward on X at 0.228. The rotation follows the distance travelled divided by tyre radius. Once the sole lands, the damper draws the axle up the shin through 0.654. |
| Rear diffuser and stop lights | Plantar support and heel, `shin_l → foot_l → skid_l → toe_l → instep_l`, `foot_l → heel_l` | A 153 mm skid slide retracts on Y as the toe advances 73 mm from a 46 mm offset along Z. The paired medial and lateral actuators rotate the instep on X about (0, −0.118, 0.529) in toe space. The ankle counter-rotates the shin to keep the sole horizontal. The lamp pitches about X over the heel. The feet settle with 296 mm of longitudinal stagger. |
| Bonnet and sensor carrier | Collar and head, `sternum → hood_l` and `sternum → neck → head` | Each hood half rolls about Z from 0.194 and lifts a further 105 mm to bridge the shoulders. The three-stage `mast` drives pitch the collar around X at 0.747 as it slides out on Z. The head yaws to one side before turning towards the camera. |
| Sensor shutters | Face, `head → visor`, `jaw`, `cheek_l` and `ear_l` | Three-stage `mandible` drives move the cheek plates outward as they yaw, the visor lifts on Y and the jaw rotates around X. The ears extend at 0.881. The eyes ignite between 0.900 and 0.927, then the shoulder catches engage. |

## Constraint solve

The rear diffuser sockets follow independent floor paths. Each knee is placed halfway down its hip-to-ankle chord plus a transverse offset and a perpendicular bow in the YZ plane. The two telescopic leg sections point their local −Y axes at the next pin. The lower frame shortens as the rear wheels travel under the car. Once the feet land, the changing hip position drives the leg extension.

[Actuators](../../scripts/vortex_links.py) are dimensioned against 201 samples of the complete motion. For the 21 driven spans per side, transform the remote pin into the base socket's frame. Align local +Y with that vector, keeping the trunnion transverse. If the span is d, a sleeve length is L and there are n tubes, successive origins translate by (d − L) / (n − 1). The two jacks use separate target paths. No animated scale is required.

[Flexible lines](../../scripts/vortex_lines.py) have fixed arc lengths. Each elbow return has ten links, each knee line nine and each flank line twelve. The solver chooses a bend plane from the end sockets and a guide vector. With n links of length s, it bisects the half-angle a until the chord equals s × sin(n × a) / sin(a). The 499 mm flank line runs from the port manifold to the sternum. Crimps seat the ends. All 62 sleeves keep their lengths through pauses and reversals.

## Rebuild and verify

Follow the [shared instructions](README.md) for dependencies, Blender edits, export and comparison. From the repository root, run the following in a scratch directory.

```sh
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/forge.py -- vortex --out /tmp/aster-review
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/vortex_verify.py -- \
  /tmp/aster-review/docs/blender/vortex.blend --ranges --assembly
blender --background --factory-startup --python-exit-code 1 \
  -P packages/experience-robot/scripts/verify_runtime.py -- vortex \
  --root /tmp/aster-review --rate 120 --assembly
```

Omit the verifier arguments to check the canonical file. Use `--motion` for only the linkage equations. The recipe contains all geometry and animation edits.

- The source has 4,914 authored solids on 294 pivots. The 6,839,101-byte Blender file exports 213 distinct meshes, 338 motion channels and 45 selectable assemblies. The compressed GLB is 7,774,452 bytes. One pass draws 346,110 triangles at full detail, 296,054 at distance or 206,898 in the moving Performance view.
- The full decoded surface has 4,907 islands after welding coincident corners. The assembly test checks the local seating of every island, including the air jack scales, bolts, rear light and toe trim. The motion stream keeps the ears' iron plates, the knee flanges and the waist fasteners intact.
- The solver samples 541 poses in each direction. The shortest telescope overlap was 10.1 mm. Left and right foot contact occurred near 0.4315 and 0.4556. The key reducer uses 0.035 mm for local positions and 0.000032 for quaternion error. At the 271 authored frames the largest endpoint deviations were 0.138 mm at a pin, 0.161 mm at a hose and 0.244 mm at a pad. The lowest keyed vertex was 0.30 mm below the deck. The head rose to 5.081 m during settling and finished at 5.033 m.
- The [runtime tests](../../tests/rig.test.mjs) check six pad positions and 18 driven endpoints at 360 Hz between keys. The [decoded surface check](../../scripts/verify_runtime.py) tested 30,642 selected exterior pairs at 1,081 poses. Every link had a path back to the keel at each of the three detail levels. The spindle engages the dark centre socket of the hatch. The blower blades and outer bands must clear the surrounding duct.
- The assembly tests allow overlap at nested slides, guide collars and crimps. They sample surfaces, so they can miss fully enclosed volumes, crossings between samples or unlisted pairs. The motion is art-directed and uses geometric support constraints without a dynamic load simulation.

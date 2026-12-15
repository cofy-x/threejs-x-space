# VI · Life

A hummingbird opens its wings beside a mechanical hibiscus. A glass case exposes the 16-second music cylinder below the perch. Follow the shaft behind the cylinder to see how the score, the bird and the flower share a clock.

## Form and movement

The silhouette draws on the tapering primaries and layered coverts of the [crowned woodnymph](https://en.wikipedia.org/wiki/Crowned_woodnymph). The foliage, anthers and central pearl take their proportions from the projecting column of a [Chinese hibiscus](https://en.wikipedia.org/wiki/Hibiscus_rosa-sinensis). A [Swiss cylinder box with marquetry](https://www.antikeo.com/en/catalog/collectibles/musical-instruments/large-swiss-cylinder-music-box-12-tunes-marquetry-decoration-late-19th-century-176488) informed the depth of the plinth, the fine brass lines and the contrast between warm wood and steel. The floral carving, enamel covers, pierced frame, rotary mechanism, lettering, textures and music are original to OPUS. These references supply no distributed images, models, music or brand marks.

The hover uses the high-clearance measurements in [table 1 of the Anna’s hummingbird study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4233700/). At a height of eight wing radii, the mean body and tail inclinations were 33.3° and 36.3°. The measured stroke swept 116.4° in a plane tilted 13.6° from horizontal. This automaton scales the measured 45.4 Hz to **two wing beats per second**. [Research on wing pitch](https://pubmed.ncbi.nlm.nih.gov/25599381/) and [wrist motion](https://pmc.ncbi.nlm.nih.gov/articles/PMC3311889/) guided the reversal, flexion and slight delay of the primary feather groups. The joints use a prescribed path, with a twice-per-beat vertical component crossing the tip trajectory at midstroke.

At the bench, a row of tiny blue vanes can disappear into the black flags and flare violet a moment later. [Multilayered feather barbules](https://link.springer.com/article/10.1007/s00359-018-1295-8) informed the direction of this shift. The real-time approximation combines a raked relief map, anisotropic reflection, a thin-film interference term and a grazing-angle tint.

## Open and re-export

Open [hummingbird.blend](blender/hummingbird.blend) in Blender 5.2.5 LTS. The file contains 1,772 editable mesh objects, three hidden cutters, 101 pivot empties, 86 native actions and five packed surface maps. A unit represents 50 mm. The 222 × 111 mm cabinet spans X and Z. Y points up and the front faces positive Z. Each pivot has its own collection. Parts keep their local positions in the mesh data. The unconverted coordinate system passes through the GLB.

Run the following from `packages/experience-mechanical-symphony` with the workspace dependencies installed. For a hand-edited version save a copy and use its path in place of the source below. The script consolidates meshes only in the background process. The packed file reopens without the procedural build dependencies.

```sh
work="$(mktemp -d)"
blender -b -t 28 --factory-startup docs/blender/hummingbird.blend \
  --python-exit-code 1 -P scripts/hummingbird/build.py -- \
  --from-scene --check --runtime "$work"
node scripts/tourbillon/compact.mjs "$work/transfer.glb" "$work/life.glb" \
  src/pieces/hummingbird/finishes.json
cmp "$work/life.glb" src/assets/hummingbird/life.glb
```

For an intentional asset update copy `life.glb` and the five `.webp` files from the temporary directory into [src/assets/hummingbird](../src/assets/hummingbird/). The intermediate `transfer.glb` stays outside the repository. Keep the part names, local coordinate frames and mapped material names in sync with the program. All fifteen opening stays share the same rod profile in the browser.

## Build from geometry

The [construction script](../scripts/hummingbird/build.py) can rebuild the source without manual edits. Use a new destination to preserve edits. The generator uses Shapely 2.1.2 installed into a temporary directory for Blender’s own Python 3.13. The official Linux distribution typically places that interpreter below its installation directory.

```sh
work="$(mktemp -d)"
uv pip install --no-deps \
  --python /opt/blender-5.2.5-linux-x64/5.2/python/bin/python3.13 \
  --target "$work/deps" shapely==2.1.2
blender -b -t 28 --factory-startup --python-exit-code 1 \
  -P scripts/hummingbird/build.py -- --deps "$work/deps" \
  --source "$work/hummingbird.blend" --check --runtime "$work"
node scripts/tourbillon/compact.mjs "$work/transfer.glb" "$work/life.glb" \
  src/pieces/hummingbird/finishes.json
node --import ./scripts/register.mjs --test scripts/hummingbird/*.test.mjs
```

- [timeline.mjs](../scripts/hummingbird/timeline.mjs) samples the [live solver](../src/pieces/hummingbird/kinematics.ts) and the [default score](../src/motion.ts). Frames 1 to 769 cover 16 seconds at 48 fps, with the last pose closing the loop. Play frames 1 to 768 for repeating video. Native quaternion, position and rod-length curves can be edited in Blender. Change the solver and regenerate to transfer a timing change to both formats.
- [jeweller.py](../scripts/hummingbird/jeweller.py) builds lofts, swept ribs, hinged vanes, gem settings and turned parts. It reuses the watch’s [milling operations](../scripts/tourbillon/atelier.py), [gear cutter](../scripts/tourbillon/wheels.py) and [original lettering](../scripts/tourbillon/engraving.py).
- [bird.py](../scripts/hummingbird/bird.py) cuts the two breast galleries and rocker pockets. It lays 232 individual contour plates on the breast and head. Each side has ten primary vanes, six secondaries and eight greater coverts. [flower.py](../scripts/hummingbird/flower.py) raises the petal cups, veins, pollen filaments and staggered opening collars. [cabinet.py](../scripts/hummingbird/cabinet.py) forms the carved plinth, balusters, glazed case and parallel lift.
- [feather_die.py](../scripts/hummingbird/feather_die.py) projects a temporary 1,048,576-triangle engraving onto a two-triangle blank in Cycles. Its 768 × 512 tangent normal map is `barbs.webp`. [palette.py](../scripts/hummingbird/palette.py) uses seed 16064 for the remaining plates. Red stores relief, green roughness and blue color variation. The enamel and brushed metal maps use 512-pixel squares, the quill 768 and the walnut 1024.
- [transfer.py](../scripts/tourbillon/transfer.py) evaluates the cutters and joins rigid parts per pivot. Cycles bakes short-range vertex occlusion locally on moving assemblies. [runtime.py](../scripts/hummingbird/runtime.py) combines compatible metals, putting tinted occlusion in RGB and twice the local roughness in alpha. The [compressor](../scripts/tourbillon/compact.mjs) reorders indices, packs 20-bit positions, octahedral normals and normalized UVs, then applies Meshoptimizer. The [runtime transfer](../src/assets/hummingbird/life.glb) carries 590,022 triangles and 254 primitives.
- [index.ts](../src/pieces/hummingbird/index.ts) adds the live spring ribbon, instances the pins and batches the opening stays. [optical.ts](../src/pieces/hummingbird/optical.ts) restores UVs, optical finishes, the metal roughness channel and the soft reflection under the feet. The reflection uses only the nearby plinth surfaces. The lowest quality tier omits it.

## Power, music and the lift

[Music movement diagrams](https://www.nidec-instruments.com/og/en/movement.shtml) informed the placement of the mainspring, pinned cylinder, graduated steel tongues and governor. [layout.json](../src/pieces/hummingbird/layout.json) supplies the measured centers, tooth counts, spring and linkage dimensions. [drive.py](../scripts/hummingbird/drive.py) cuts the wheels from their actual distances and the cams from the programmed roller-center paths.

| Driving wheel | Driven wheel | Teeth | Driven turns in 16 s |
| --- | --- | --- | ---: |
| Barrel | Camshaft | 32 → 64 | +1 |
| Camshaft | Cylinder | 48 → 48 | −1 |
| Cylinder | Countershaft | 48 → 12 | +4 |
| Countershaft | Intermediate | 48 → 12 | −16 |
| Intermediate | Takeoff | 32 → 16 | +32 |
| Takeoff | Regulator | 36 → 12 | −96 |

A 36-tooth click holds the spring arbor. Two of six key turns are stored at the start. A full charge lasts 48 seconds. A [live closed ribbon](../src/pieces/tourbillon/springs.ts) gains six wraps from empty to full. Its radial profile preserves the first-order arc-length integral while the barrel turns around the held inner end. The source shows the initial coil and default pins. Winding and score edits are live browser operations.

The cylinder has **64 quarter-second columns** and eight lanes. Bit zero is the longest tongue. A column can hold a chord or remain blank. Pin angle in the cylinder frame is `0.1024 − 2π × column / 64`, measured from positive Z toward positive Y. The rotating cylinder advances that angle until the pin reaches the tongue’s edge at `time = column / 4`. The solver follows the tip on the underside before release, allowing a small longitudinal movement under the clamp. Audio reads the same column mask at release. The visible decay is slowed, with frequency ratios retained. The [motion tests](../scripts/hummingbird/motion.test.mjs) exercise entry, contact, release, edits and reverse seeks. The [asset test](../scripts/hummingbird/asset.test.mjs) decodes the compressed asset and checks its joint frames, surface maps and metal attributes.

A mitre pair takes the wing drive beneath the sounding board. A sheathed flexible transmission returns up the rear of the case. The tail motion engages the small friction clutch at the saddle. Integrating its two half-second slip ramps gives 26 turns of the chest crank. Crossheads drive slotted rockers beneath the shoulders. Another cam raises a straight rack against a 28-tooth wheel. A second parallel arm keeps the saddle flat while the body banks. The sheathed runs and the internal shoulder coupling are represented at their endpoints. Shaft speed, brake position, spring shape and feather motion are kinematic approximations. The model does not integrate friction, torque or aerodynamic loads.

| Time | Motion |
| --- | --- |
| 0.35–1.97 s | The head lifts and turns. |
| 1.64–3.85 s | Five pairs of tail feathers spread. The breast drive begins at 2.25 s. |
| 2.83–5.17 s | Each wrist uncurls three primary groups in sequence. |
| 4.46–9.35 s | The calyx opens, followed by two ranks of petals. Fifteen fixed-length stays determine the collar travel. |
| 5.49–8.71 s | The lift advances. The talons release the perch and tuck away. |
| 10.25–11.75 s | The bill tip rests on the pearl while the wings continue beating. |
| 12.12–16 s | The collars return, the lift descends and the wings close. |

## Photography and review

[lighting.py](../scripts/hummingbird/lighting.py) sets an emerald backdrop, four area lights and a smoked table around the same local [studio environment](../src/assets/hdr/hummingbird.hdr) used in the gallery. [photography.ts](../src/pieces/hummingbird/photography.ts) frames a 24 mm vertical sensor, lets the close views ride the lift and adjusts the wing angle for the hovering passage. The case lifts clear for the internal lenses.

```sh
work="$(mktemp -d)"
blender -b -t 28 --factory-startup docs/blender/hummingbird.blend \
  --python-exit-code 1 -P scripts/hummingbird/build.py -- \
  --from-scene --check --review "$work" --width 2400 --samples 88 \
  --views hero,flight,contact,wing,drum,face,gear,back
```

Use the [camera review page](../scripts/review.html?piece=hummingbird&shot=hero) through Vite. In the console, `review.sample({shot:"wing",time:7.625})` shows the swept primaries and the exposed breast window. Compare `flight` and `contact` at 10.625 s, `drum` at 6 s, `gear` at 0.3 s and `hero`, `face` and `back` at rest. The browser uses real-time reflections and depth of field. Small changes in highlight width and shadow softness are expected between the two renderers.

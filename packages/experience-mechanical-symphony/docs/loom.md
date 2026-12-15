# V · Weave

One perforation leaves a hook in the path of a rising knife. Follow that hook down its cord to a single warp end. In the brocade, one glint on the hummingbird's wing records that decision.

[Posselt's illustrated account](https://www.gutenberg.org/files/54193/old/54193-h/54193-h.htm) informed the arrangement of the needles, hooks and griffe, the moving frame of lifting knives. Compare the hanging cards on the [Science Museum Group hand loom](https://collection.sciencemuseumgroup.org.uk/objects/co8405056/jacquard-hand-loom) with the [National Museums Scotland explanation of selection](https://www.nms.ac.uk/discover-catalogue/the-jacquard-loom-innovation-in-textiles-and-computing). The warm light and winding shelves take cues from the [Nishijin workshops](https://kyoto.travel/en/travel-inspiration/kyotos-historical-textile-district/). This is an original single-lift study. The ornaments, textile designs, model, maps and workshop were drawn or generated for OPUS under the repository's MIT license. No museum imagery is embedded.

## Reading one pick

The [motion model](../src/pieces/loom/motion.ts) evaluates signed mechanical time. A turn of the wheel takes half a second. Each turn lays one pick of weft across 192 ends of warp. Ninety-six picks complete the repeat in 48 seconds. The camera can follow any part through a backward seek without replaying intermediate frames.

| Phase of a turn | Action |
| --- | --- |
| 0–0.105 | The carriage presses the card against the needles. A blank shifts its needle and hook 32 mm away from the knife. |
| 0.107–0.231 | The griffe rises 246 mm. The chosen heddles open a passage called the shed. |
| 0.237–0.487 | The shuttle carries the pirn across the shed, reversing direction each pick. |
| 0.504–0.674 | The griffe descends. The weighted eyes lower the raised ends. |
| 0.68–0.776 | The reader withdraws 132 mm. At phase 0.75 the reed packs the pick against the edge of the woven cloth. |
| 0.761–0.996 | The pawl takes up one tooth. Between 0.78 and 0.995 the square cylinder turns one quarter revolution. |

The handwheel and reed are joined by a four-bar linkage. The lower intersection of circles about the crank pin and overhead pivot gives a fixed 812 mm connecting rod and 1.3 m sword throughout the cycle. The [dimensions](../src/pieces/loom/dimensions.json) use metres, Y up, +Z towards the finished panel and X along the shuttle race. The origin lies within the frame and the floor is at −2.4 m. Blender uses Z up, with the conversion reversed on glTF export.

The [threading](../src/pieces/loom/rig.ts) fans eight banks of 24 hooks through a staggered comber board to ends spaced 12 mm apart. The reed has 193 dents. One step feeds 11 mm, giving a 2.304 × 1.056 m repeat. The beam circumference equals the repeat. Its effective radius stays constant. Thread diameters and clearances are enlarged for visibility. Cams, picking and tension are idealized motions. The model omits force feedback, roll growth and slack in the distant folded cards. Exploded positions show relationships between assemblies.

## Point paper and silk

The [drawing script](../scripts/loom/brocade.py) samples original Bézier contours and ornaments on a 192 × 96 grid. In solid fields, every eleventh cell on a staggered diagonal reverses the binding to shorten floats. Three consecutive grids in [point-paper.bin](../src/assets/loom/point-paper.bin) hold Hummingbird, Damask and Twill. The high bit of each byte selects the hook. The low four bits index a dye. The row for zero-based pick `p` is `(37 − p) mod 96`. A partially woven panel is visible from the start. The [fabric shot](../src/pieces/loom/shots.ts) centres the bird at mechanical seconds 10, 58 and 106.

In Custom, bit `i mod 8` of the mask for step `p mod 8` directly controls end `i`. The [point paper](../src/pieces/loom/paper.ts) supplies the [perforated cards](../src/pieces/loom/cards.ts), hook selection, woven surface and print. Changing design or [palette](../src/pieces/loom/design.json) updates the whole repeat for comparison. **Save fabric** rasterizes the selected repeat at 3840 × 1760 with simplified fibre relief, independent of the camera and scrolling position. Colour assignment is illustrative. The incoming ivory yarn takes its figured colour at the cloth edge, with dye preparation and supplementary yarn feeds omitted.

The [runtime fabric](../src/pieces/loom/silk.ts) uses separate instanced strips for the two crossing directions. The selected end rises while its crossing weft falls. On the flat section a close lens can replace the visible patch with 49 ends by 37 picks, using twelve-sided profiles, four segments per crossing and two loose filaments per bundle. The material follows the fibre direction and darkens the contacts at crossings. Selection rays use the coarser cloth. Open threads and paper are excluded from solid section caps.

## Editable model and light

The [builder](../scripts/loom/build.py) creates the [walnut frame](../scripts/loom/frame.py), [reed, drive and beams](../scripts/loom/weaving.py), [Jacquard head](../scripts/loom/jacquard.py) and [silk house](../scripts/loom/silkhouse.py). Floor joints use seed 916 and shelves use 831. The [map generator](../scripts/loom/maps.py) uses seeds 1814 for walnut and 743 for silk. The wood channels hold tone, relief and sheen, with grain aligned to individual members. The silk map wraps slope, filament lustre and ply relief around a bundle.

Open [loom.blend](blender/loom.blend) at frame 12 for pick 21 with 109 raised ends. Frames 1–31 at 60 fps contain one crossing [sampled from the browser motion](../scripts/loom/sample.mjs) starting at second 10. The [source textile](../scripts/loom/fabric.py) under `OfflineSilk` includes 28 moving cards, free ends, `DressedWarp` and `GroundWeft`. Edit their centrelines, the `Advance` shape keys or the shared `Crossed silk` Geometry Nodes sweep. Make a linked part single-user before changing just one copy. The generator is authoritative and there were no subsequent manual edits. Save hand edits separately and export that file with `--source`. Manual changes to the source textile require matching changes to the browser generator.

[Cycles lighting](../scripts/loom/light.py) uses a raking sun, six area lights and seven AgX camera studies. It bakes machine occlusion at 72 samples and room diffuse illumination at 122 samples into corner colours. The floor uses a 66-sample receiver with the moving parts hidden. The [browser finish](../src/pieces/loom/finishes.ts) decodes this field separately from the grain. Linked objects share representative corner lighting.

Keep the roots `Jacquard` and `SilkHouse`, moving pivots including `Sword`, `Carriage`, `Cylinder` and `Griffe`, array names and linked mesh order. Preserve wood UVs, [material names](../scripts/loom/materials.py), the `Point paper` text and packed maps. Export removes `OfflineSilk` in memory and emits Y-up geometry, normals, transforms and normalized `COLOR_0`. Three reconstructs cards, free threads, cloth, lighting and animation. The GLB uses `EXT_mesh_gpu_instancing` and `EXT_meshopt_compression` with 17-bit position and 15-bit quaternion filtering. It requires Three's Meshopt decoder.

## Rebuild and inspect

Run in `packages/experience-mechanical-symphony` with Blender 5.2.5 LTS and bundled Cycles and glTF I/O, Node.js 24.16 and Python 3.13. The Python image packages are only needed to redraw the point paper and surface maps. Shared geometry, baking and compression code lives in [scripts/turbofan](../scripts/turbofan).

```sh
OUT="$(mktemp -d)"
python3 -m venv "$OUT/tools"
"$OUT/tools/bin/python" -m pip install numpy==2.5.5 scipy==1.18.1 pillow==13.0.0
"$OUT/tools/bin/python" scripts/loom/brocade.py --out "$OUT/maps"
"$OUT/tools/bin/python" scripts/loom/maps.py --out "$OUT/maps"
blender -b --factory-startup -t 28 --python-exit-code 1 \
  -P scripts/loom/build.py -- --out "$OUT/build" --maps "$OUT/maps" \
  --render hero macro reverse fabric cards hooks shuttle --samples 88 --size 1920
blender -b "$OUT/build/docs/blender/loom.blend" --python-exit-code 1 \
  -P scripts/loom/audit.py
blender -b --factory-startup -t 28 --python-exit-code 1 \
  -P scripts/loom/build.py -- --out "$OUT/reopen" \
  --source "$OUT/build/docs/blender/loom.blend"
diff -rq "$OUT/build/src/assets/loom" "$OUT/reopen/src/assets/loom"
node --import ./scripts/register.mjs --test scripts/loom/*.test.mjs
```

Omit `--maps` to use the packaged patterns and maps. Use `--draft` for cheaper bakes or `--no-export` for source and camera review. Compare the temporary source and all five runtime files before replacing the packaged copies. The [studio generator](../scripts/studios.py) supplies the browser reflection environment.

| Asset | Bytes |
| --- | ---: |
| [Compressed Blender scene](blender/loom.blend) | 7,190,380 |
| [Runtime GLB](../src/assets/loom/jacquard.glb) | 4,800,632 |
| [Three point papers](../src/assets/loom/point-paper.bin) | 55,296 |
| [Walnut, 1024²](../src/assets/loom/grain.webp) | 425,998 |
| [Filaments, 512 × 1536](../src/assets/loom/silk.webp) | 505,086 |
| [Floor light, 1024²](../src/assets/loom/floor.webp) | 67,858 |
| [Reflection environment](../src/assets/hdr/loom.hdr) | 530,011 |

## Validation

The [Blender audit](../scripts/loom/audit.py) opened an isolated copy, checked packed textures and independent moving arrays, verified 36 closed machine meshes and evaluated 1,009,920 swept vertices. Two exports from the saved scene matched byte for byte on the tested host. The [Node tests](../scripts/loom/mechanics.test.mjs) cover linkage closure, shuttle clearance, hook selection, laced card continuity, beam travel, patterns, image export, GLB structure and release of the panel geometry used during concert preparation.

From the repository root run `pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-mechanical-symphony`. Visit `/scripts/review.html?piece=loom&quality=balanced` at the printed origin and run this in the browser console once the loom appears.

```js
(await import("./loom/browser-audit.mjs")).audit(window.review)
```

The [browser audit](../scripts/loom/browser-audit.mjs) checked 19,968 hook states and cast 1,536 rays through moving cards, finding 583 open holes. All 173 machine transforms returned after reverse seeking and separation. All 13 isolated parts were visible. Portal checks at 1440 × 900 and 390 × 844 included stepping, editing a punch, changing dyes and saving both Custom Jade and Hummingbird Indigo. Each design produced identical PNGs across the two viewports.

The GLB expands to 371,244 triangles across 198 draws before dynamic threads and cards. The table shows submitted calls / triangles across camera lab passes in Chromium with software WebGL. The 390 × 844 portrait and 844 × 390 landscape checks used emulated touch viewports. The magnifier is disabled when a wide or oblique frustum extends outside its patch.

| View | High · 1920 × 1080 | Balanced · 1440 × 900 | Performance · 390 × 844 |
| --- | ---: | ---: | ---: |
| Full | 254 / 671,083 | 254 / 671,083 | 216 / 627,818 |
| Fabric | 164 / 490,623 | 160 / 487,995 | 167 / 562,926 |
| Macro | 9 / 396,489 | 9 / 396,489 | 8 / 396,488 |
| Exploded | 256 / 747,883 | 256 / 747,883 | 218 / 704,618 |
| Centre cut | 517 / 1,314,797 | 517 / 1,314,797 | 477 / 1,270,520 |

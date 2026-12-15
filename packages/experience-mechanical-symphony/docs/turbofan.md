# I · Breath

The B-18 is an original two-spool turbofan on a low maintenance trolley. Its first image should read as a single ribbon of light. Pull back from the polished leading edge until the graphite faces separate, the spiral becomes legible and the architecture gives the fan its scale.

The editable [Blender file](blender/turbofan.blend) and the [construction scripts](../scripts/turbofan/) describe this chapter. The [earlier blade study](legacy-turbofan.md) records the previous exhibit. All geometry, diagrams on the machine, textures and illumination plates in this chapter were made for OPUS and share the repository license.

## Observations translated into the model

- [GE Aerospace's fan development account](https://www.geaerospace.com/news/press-releases/commercial-engines/ge-fans-out-testing-new-ge9x-fan-blades) describes a distinct protective leading edge on a dark composite blade. The B-18 uses a brushed blue-grey titanium treatment and a separately finished wear strip. The changing reflected width of that strip is an important cue to the twist.
- [NASA's axial compressor](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/axial-compressors/) and [power turbine](https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/powturb.html) explain the alternating motion and separate shafts. Trace the thin fixed tip rails while the platforms below turn.
- The [MTU maintenance gallery](https://www.mtu.de/maintenance/commercial-maintenance/our-individual-services/) informed the height of the service platforms, the gap under a wheeled fixture and the density of the exposed harness. The hangar, stencil alphabet and fittings were drawn from scratch. Reference photographs stay external.

## Model and movement

One unit is one metre. Authoring functions accept Three.js coordinates, Y up and the inlet facing +Z. [Machining](../scripts/turbofan/machining.py) rotates these by +90° around X on entry to Blender. The glTF Y-up export reverses that conversion. The shaft runs through the origin. Preserve the names and pivots of the assembly empties when editing.

[Rotors](../scripts/turbofan/rotors.py) wraps the pressure and suction surfaces around concentric cylinders. It uses cosine-spaced samples, varying section thickness, stagger, camber, axial position and angular sweep. Both skins meet at the leading and trailing edges. Paired triangles close the root and tip. Each of 18 fan blades has 65 radial stations and 52 contour samples from a 454 mm root radius to a 1,493 mm tip. The leading chord shifts from 592 mm toward 688 mm, ending near 662 mm. The casing bore is 1,503 mm in radius. The small clearance remains positive after polygonization and compression.

| Group | Rows | Connection |
| --- | ---: | --- |
| Fan and booster | 1 + 3 | Inner shaft |
| Bypass guide and structural vanes | 32 + 8 vanes | Fixed splitter |
| Compressor | 8 | Outer shaft |
| Annular liner | 14 swirl cups | Fixed inner supports |
| High turbine | 2 | Outer shaft |
| Low turbine | 5 | Inner shaft |
| Tail cone | 10 struts, 24 shield petals | Fixed exhaust frame |

The Blender timeline spans frames 1–481 at 30 fps. Seven roots carry linear angular keys about Blender +Y. The [browser clock](../src/pieces/turbofan/motion.ts) samples the same rotations about Three.js −Z. The inner shaft turns once in four mechanical seconds. The outer shaft makes 17 turns in four inner-shaft turns. Both reset together after 16 seconds. A seek, reversal or paused frame needs no historical integration. The shared player controls the speed ramp.

[Fairings and accessories](../scripts/turbofan/casing.py) include a rolled inlet, an acoustic liner, hinged covers, a pump and gearbox housing, control lines and sensors. [Service marks](../scripts/turbofan/stencils.py) are small solids with a hand-built alphabet. The [trolley](../scripts/turbofan/stand.py) puts the split bearing yokes outside the blade envelopes. Its twin casters touch Y = −2.25 m. The trolley and [36 × 42 m maintenance hall](../scripts/turbofan/hangar.py) stay independent of the clipping plane.

The [study](../src/pieces/turbofan/index.ts) holds the upper hinge at Y = 1.744 m. Service swings the two doors apart. Core removes the fairings. The interior camera lifts the liner and broader tip shrouds to expose the stationary supports, swirl cups and moving blades. Separation opens the covers before moving the inlet and cartridges along Z. The [air paths](../src/pieces/turbofan/air.ts) use smooth radii at axial stations and three moving tracer points per ribbon. They disappear during separation.

The stage counts, speed ratio, heat colour, flow and indicated rpm are illustrative. Independent real spools change their relative speeds. This study fixes that ratio for repeatable playback. The accessory gearbox shows its outer castings and fittings. The case, combustor and shaft webs simplify the internal cavities. The display separation is an exploded illustration without a maintenance sequence or a clearance guarantee during disassembly.

## Surface and light

[Map generation](../scripts/turbofan/maps.py) uses seed 74184. The concrete combines cut joints, wheel tracks, safety stripes, oil and aggregate. In the blade map, red carries long press marks, green carries fine strokes and blue encodes scratches and pits. Blade UVs measure chordwise distance and radius. The [runtime materials](../src/pieces/turbofan/surfaces.ts) combine those channels with a roughness gradient, anisotropy and normal relief. The polished lip follows its rolled contour. The liner uses a distance-filtered perforation field. Removing a blade exposes its back to an additional reflected strip.

[Cycles prelighting](../scripts/turbofan/prelight.py) bakes short-range visibility for each unique piece of stock. Linked copies share a representative bake. Static hall corners receive direct and indirect diffuse light with three diffuse bounces. The 32 m floor receiver includes the trolley and excludes the moving engine. It uses 52 samples per texel. Its compressed light field is decoded separately from the concrete. Real-time shadows, a contact term and a restrained window reflection complete the floor. The hall shader clips foreground trusses when the visitor moves the lens through a wall or above the ceiling. Extreme views below the apron or beyond the workshop fall back to the studio backdrop.

The [HDR rig](../scripts/studios.py) has nine ceiling diffusers, a bank of cool window panels, narrow strip sources and a warm return at the rear. It feeds the shared filtered environment map. The editable scene uses its own area lights, AgX and a 24 mm vertical camera gate. The [browser shots](../src/pieces/turbofan/shots.ts) match that gate, with dedicated portrait framing. The opening moves from 121 mm to an 86 mm blade study, the 63 mm fan portrait, a frontal reveal and a 54 mm three-quarter view.

The fan shader reconstructs the leading-edge azimuth and attenuates harmonics of the blade-pass frequency with a Gaussian shutter. This removes sharp repeats while retaining the moving geometry. Each [inner stack](../src/pieces/turbofan/exposure.ts) gets a low-cost surface swept from the actual row profiles. It fades in between 17 and 58 blade passages per second. The original rows continue to rotate underneath and supply the section geometry. These are approximations to long exposures. Very low refresh rates can still reveal strobing at intermediate speeds.

## Rebuild and inspect

Run from `packages/experience-mechanical-symphony`. The tested toolchain was Blender 5.2.5 LTS with bundled Cycles and glTF I/O, Node.js 24.16, Python 3.13, NumPy 2.5.5, SciPy 1.18.1 and Pillow 13. The Blender exporter and [colour packer](../scripts/turbofan/compact.py) use the Meshopt encoder in that Blender release. The Python image libraries are needed only to regenerate the two surface maps.

```sh
OUT="$(mktemp -d)"
python3 scripts/turbofan/maps.py --out "$OUT/maps"
blender -b --factory-startup -t 28 --python-exit-code 1 \
  -P scripts/turbofan/build.py -- --out "$OUT/build" --maps "$OUT/maps" \
  --render hero fan macro reverse --size 1920 --samples 72
blender -b "$OUT/build/docs/blender/turbofan.blend" --python-exit-code 1 \
  -P scripts/turbofan/audit.py
blender -b --factory-startup -t 28 --python-exit-code 1 \
  -P scripts/turbofan/build.py -- --out "$OUT/reopen" \
  --source "$OUT/build/docs/blender/turbofan.blend"
diff -rq "$OUT/build/src/assets/turbofan" "$OUT/reopen/src/assets/turbofan"
blender -b --factory-startup -t 28 --python-exit-code 1 \
  -P scripts/studios.py -- --piece turbofan --out "$OUT/hdr"
node --import ./scripts/register.mjs --test scripts/turbofan/*.test.mjs
```

[Build](../scripts/turbofan/build.py) saves a compressed source with packed textures before it bakes and optimizes the runtime scene. The generator is authoritative. There were no subsequent hand edits. To change a row, edit one linked blade in Blender or change the station function and rebuild. Make a copy single-user before changing just one blade. For manual edits, save a separate source and pass its absolute path to `--source`. Preserve the copies of the two fan materials, the packed map names, UV layers, set roots and assembly names. Use `--draft` for low sample bakes or `--no-export` for source and camera checks. The default `--maps` directory uses the committed surface maps.

The GLB carries geometry, names, transforms, raw material values and normalized `COLOR_0`. It uses `EXT_mesh_gpu_instancing` and `EXT_meshopt_compression` with 17-bit position filtering and 15-bit quaternion filtering. The browser loads it with Three's Meshopt decoder. Seventeen linked blades and one individually selectable blade form the wheel. Animation, studio lighting and cameras are supplied by the browser. After comparing the temporary outputs, update the source, GLB and all three maps together. The Node tests inspect the files in this package.

| Local asset | Bytes |
| --- | ---: |
| [Editable Blender scene](blender/turbofan.blend) | 5,087,088 |
| [Runtime GLB](../src/assets/turbofan/breath.glb) | 4,431,136 |
| [Concrete, 2048²](../src/assets/turbofan/bay.webp) | 124,114 |
| [Blade finish, 768²](../src/assets/turbofan/drawn.webp) | 191,044 |
| [Floor light, 1024²](../src/assets/turbofan/bounce.webp) | 119,024 |
| [Reflection environment](../src/assets/hdr/turbofan.hdr) | 637,581 |

### Checks and budget

The [Blender audit](../scripts/turbofan/audit.py) checked 84 closed meshes, caster contact and 39 foil rows. It tested triangle intersections between both spools and the stationary assembly over 33 poses including fractional frames. The separate re-export matched the four runtime files byte for byte on the tested host. The [Node checks](../scripts/turbofan/mechanics.test.mjs) also weld the decoded blade across material seams and verify opposite edge winding, seating, clearance, phase, hinge positions and flow continuity.

To exercise the actual browser solver, run `pnpm --filter @threejs-x-space/portal exec vite ../../packages/experience-mechanical-symphony` from the repository root. Visit `/scripts/review.html?piece=turbofan&quality=balanced` on the printed development origin. In its console run the following command once the engine appears.

```js
(await import("./turbofan/browser-audit.mjs")).audit(window.review)
```

The [browser audit](../scripts/turbofan/browser-audit.mjs) exercised 3,124 clock samples, 1,288 separation samples and 33 isolation and casing combinations. In the front annulus with exposure locked, two phases 0.2 mechanical seconds apart gave a mean absolute 8-bit luma change of 24.35 at rest and 1.01 with the 12× shutter. Repeating the initial phase reproduced the same values. This is a temporal contrast check over one region.

The full GLB expands to 617,016 triangles in 212 draws. Closed views skip the hidden compressor cartridges. Small fittings use baked contact and receive shadows without a second casting pass. Sections use extra winding passes. The table includes all submitted passes in the camera lab on Chromium with software WebGL. Values are calls / triangles at rest. Portrait and landscape mobile checks used emulated viewports.

| View | High · 1920 × 1080 | Balanced · 1440 × 900 | Performance · 390 × 844 |
| --- | ---: | ---: | ---: |
| Fan portrait | 67 / 369,633 | 67 / 369,633 | 56 / 239,300 |
| Full view | 206 / 629,569 | 206 / 629,569 | 173 / 454,060 |
| Macro | 192 / 618,925 | 192 / 618,925 | 167 / 449,152 |
| Exploded | 254 / 808,017 | 254 / 808,017 | 216 / 617,020 |
| Center cut | 573 / 1,914,739 | 573 / 1,914,739 | 535 / 1,723,742 |

The 844 × 390 landscape check used Balanced. Actual frame times depend on the device, shadow refresh cadence and internal render scale. See the [exhibition notes](../README.md) for the full application and the [reference board](references.md) for the other chapters.

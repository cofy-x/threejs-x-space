# Rendering and simulation

## Coordinates and timing

The origin is the first view at street level. One Three.js unit is a metre. X points east, Y up and negative Z north. The centreline turns east by the potato seller at Z = −62, bends north at X = 24, crosses the gate at Z = −84 and slips west of the screen. The room opens at (20, −98). [Walk data](../src/walk.ts) contains each target, look point, speed and dwell. The 129.92 m route takes about 127 simulation seconds. The test harness advances the same simulation in steps no longer than 20 ms. Interactive frames clamp elapsed time to 160 ms to avoid crossing walls during stalls. The simulation runs slowly if frames consistently take longer than this.

The walker approaches 1.41 m/s normally, 2.52 m/s when brisk and 0.72 m/s when crouching. A 1.616 m standing eye, 0.826 m crouch and 1.075 m seated eye follow local ground height with exponential damping. The gate and door integrate damped springs with stiffness and damping pairs (22, 8.5) and (36, 10). Each panel is tested as a rotating segment with a 228 mm clearance. The cloth opening follows the same control state as the collision test. A 17 cm local grid can reconnect a manually interrupted walk around obstacles. Automatic mode uses the same movement boundaries as free walking.

## Light

[Lighting](../src/light.ts) voxelises the major solids, roof proxies, bright snow and darker room floor on an 80 × 16 × 232 grid starting at (−6, −0.5, −106). Every half-metre cell samples the vertical sky direction and eight oblique directions. At a solid boundary, coloured lamp contributions and sky light seed three diffuse bounces. Each pass sweeps both directions of all three axes, gathering incident light at the next solid and attenuating each air step by 0.93. Diffuse transfer uses 0.29 on the first bounce and 0.145 thereafter. The approximate solution uploads once as a 2.27 MiB RGBA16F volume. RGB holds reflected radiance. Alpha holds the fraction of sky visible.

The physical material shaders sample 39 cm out along the normal. Snow albedo, building occlusion and wall colours therefore affect the fill on passing figures and lower beams. Seven nearby lights provide the dynamic component. Opening the gate, lifting the indoor curtain, the television and the barrel lid affect local lighting. The entrance also adds warm diffuse fill near the sill. The static grid does not retrace moving leaves or guarantee light isolation through thin walls. The sky fades to 52% between 10 and 600 seconds. Exponential squared fog density is 0.034. Lamps are already on at the start.

The [shared HDR camera](../../three-utils/src/hdr-camera.ts) renders linear colour to a half-float buffer. A 64 × 64 centre-weighted log luminance meter clamps intensities to 0.005–2.0 and adapts exposure between 0.60 and 2.35. Rates are 1.45 and 2.65 per second. Five bloom levels, depth-based contact shading, subtle barrel distortion, colour fringing, vignette, a film curve and grain follow. Contact shadows use the visible depth buffer and authored soft patches. There is no full-scene shadow map, path tracer or temporal antialiasing pass. Display output is tone mapped to SDR.

## Weather and wear

[Surface generators](../src/surfaces.ts) pack two 512 × 512 mipmapped textures at startup. Seeded noise, ridged fibres, stains and brick course relief combine with dominant-axis world projections. Hinged gate faces use local paint maps. [World batches](../src/world.ts) group repeatable static solids by geometry, material and 12 m sector.

[Weather](../src/weather.ts) gives 24,300 desktop or 12,400 touch instances positions in three moving volumes 7, 22 and 54 m wide and 12 m tall. Their centres wrap around the observer without resetting the wind phase. Fall speeds range from 0.53 to 1.30 m/s. A rotating lobed analytic contour with depth-dependent softness shades each projected quad. Depth testing hides occluded flakes. A 640 × 1,856 RG8 field provides the highest major obstacle at 16 samples per metre and a blurred shelter channel. The occupied north room has an additional exclusion volume. This does not resolve every moving arm or twig. Fifty-six small fragments fall from the gate lintel on opening.

The steam renderer places overlapping, depth-tested, noise-modulated soft particles along rising trajectories. Chimney smoke rises farther than a kettle plume and travels downwind. Breaths pulse. Opening the curtain emits a short warm puff. These plumes approximate volume scattering. There is no fluid solver.

[The ground](../src/snow.ts) holds 96 tiles, each 4 m square. Each tile keeps a 448 × 448 RG8 array of pressure and displaced rim height. All CPU arrays together use 36.75 MiB. The renderer uploads marked tiles as needed. Surface elevation starts around 26 mm with several scales of drift, exposure to the sky, extra snow against walls and damp swept regions by doors and heat. Another 7 mm arrives over ten minutes. Each six-second update takes one byte value off surviving marks.

The player alternates shoe side at 0.615 m normal stride, 0.78 m brisk or 0.41 m crouched. Wheel centres from the animated steering path stamp a 38 mm track. The cat stamps its toes and pad at stance transitions. Pressure accumulates, reducing local depth by up to 79%. The rim can add 14%. A 112, 34 or 7 subdivision grid displaces vertices. Neighbour samples reconstruct fine normal changes below grid resolution. Colour, roughness, wet patches, grain, grazing highlights and a small diffuse lift for fresh snow are computed in the fragment shader. Sub-centimetre detail is primarily a shading effect.

## Condensation

[The two windows](../src/glass.ts) are 3.12 × 1.57 m world-space panes. The opaque view, snow and steam render first. The renderer copies HDR colour into a framebuffer texture and renders the panes against the same depth buffer before exposure. Fourteen samples blur the view according to local moisture and distance. Fine drops, frost near the edges, streaks and the mask gradient modulate refraction. Frame edges can only sample colour that exists on screen.

The pointer transform uses the same radial distortion as the camera. Ray intersections address separate 768 × 384 canvas masks in local UV coordinates. The stroke interpolates dabs at most six texels apart. Contact radius varies from 18.5 to 20.3 texels. Fast strokes remove less moisture. Each pass scatters residual droplets along the edge. The cleared region loses about 1.6% every 0.68 s. The mask survives backing away, crossing the room and returning. Reloading or choosing another starting point clears both masks.

## Sound and asset provenance

[The audio graph](../src/audio.ts) uses Web Audio panners, three short reflected delays, filtered noise, synthesized transients and a position-dependent low pass across the room boundary. Door and curtain openings change attenuation. New snow, compacted snow, swept damp ground, a stone threshold and the indoor floor have different mixes. Speech uses the device's local Web Speech voices with a Mandarin language tag. The home greeting, street call and short weather report depend on local availability. Voice output is separate from the spatial sound graph. The welcome also has an English caption. Lip movement follows a timed envelope. The scene has no music.

The three MP3 files are original synthetic effects generated with OpenAI Sound for this experience. No archival recordings, imitated performers, songs or imported voice profiles are distributed. Keep the following starts and durations when replacing them. Generate dry takes without music or speech.

| File | Sound direction | Generated take | Keep from the beginning |
| --- | --- | --- | --- |
| [foley.mp3](../src/assets/foley.mp3) | Several separated boot steps compressing soft snow, close and quiet | 8 s | 7.19 s |
| [gate.mp3](../src/assets/gate.mp3) | A solid wooden courtyard gate moving slowly on a dry hinge | 3.5 s | 2.45 s |
| [cat.mp3](../src/assets/cat.mp3) | A short soft domestic cat meow | 4.5 s | 1.4 s |

Encode a replacement from its original master using the corresponding trim, for example

```sh
ffmpeg -i gate.wav -t 2.45 -ar 32000 -ac 1 -b:a 96k src/assets/gate.mp3
```

The MP3s are the runtime sources. Generating a new take will vary. Adjust the offsets in the mixer after changing a file. The geometry, rigging, lamp placements and material generation remain editable entirely in this package. The shared camera, scene organisation, interaction patterns and asset export draw on the earlier After Rain, Chongqing, Suzhou, Shanghai and Hong Kong experiences in this repository.

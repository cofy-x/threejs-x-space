# Building the Cloudline Isles

Start with the [scale and art direction](../art-direction.md) and the [asset register](../../ASSETS.md). Each Blender file opens independently. The complete interactive set is assembled in [Three.js](../../src/world.ts). Source scenes contain only the parts needed for their own asset.

## Models

Use Blender 5.2.5 with its bundled Python, Cycles and glTF tools. The building export also uses gltfpack 1.3.0. The three guides include commands for re-exporting a saved source, recreating it from the recipe and rendering a review in an isolated background process.

| Editable source | Recipe | Editing and export |
| --- | --- | --- |
| [pip.blend](pip.blend) | [build_pip.py](../../scripts/build_pip.py), [pip_tools.py](../../scripts/pip_tools.py), [pip_assets.py](../../scripts/pip_assets.py) | [Rigid joints, UV baking, eye shape and cargo tray](pip.md) |
| [islands.blend](islands.blend) | [build_islands.py](../../scripts/build_islands.py), [post office](../../scripts/island_post.py), [landmarks](../../scripts/island_landmarks.py), [workshop](../../scripts/island_workshop.py) | [Building modules, vertex light, UVs and drive shafts](islands.md) |
| [ship.blend](ship.blend) | [build_mailship.py](../../scripts/build_mailship.py) | [Gasbag, rigging, gondola, propellers, beacon and crossing drives](machines.md) |

Use one Blender unit per world unit. Blender Z up becomes browser Y up. The [landing plan](../../src/art/layout.ts) defines paths, heights, sockets and the tower center. Check the origin and facing direction of each named moving assembly before editing a mesh. Pip uses rigid pivots with procedural inverse kinematics, so changing a shoulder or ankle also requires updating the solver.

There are no unrecorded manual edits to the three recipes. A hand edit in a saved scene does not update its generator. Export a candidate to a temporary directory and compare it with the current model before replacing both files. Keep analytical renders, backup files and intermediate exports outside the source tree. The [original generator](../../tools/build_courier.py) belongs to the [archived game](../recreating-the-game.md) and has a different rig.

## Surface, weather and light bakes

The following optional tools run in ordinary Python, separately from Blender. Use a temporary environment from the package directory. The reference builds used CPython 3.12, NumPy 2.5.5, SciPy 1.18.1, Pillow 13.0.0, embreex 4.4.0.post1 and Playwright 1.59.0.

```sh
python3 -m venv /tmp/cloudline-tools
. /tmp/cloudline-tools/bin/activate
python -m pip install numpy scipy Pillow embreex playwright
python -m playwright install chromium
python scripts/bake_surfaces.py /tmp/cloudline-review
python scripts/bake_weather.py /tmp/cloudline-review
```

The [surface recipe](../../scripts/bake_surfaces.py) computes paired pigment and packed relief tiles. Retain the 4 × 4 tile order from [materials.ts](../../src/art/materials.ts). The [weather recipe](../../scripts/bake_weather.py) builds periodic densities and integrates sun and sky transmittance. Use the final WebP and PNG files as data. Their height slices need to remain in sequence.

For a lighting update, review the proposed geometry and surface files in `src/assets` first. The survey reads those actual assets from a **development** server. From the workspace root in a second terminal, start the portal with a fixed port.

```sh
pnpm --filter @threejs-x-space/portal dev --host 127.0.0.1 --port 5173 --strictPort
```

From this package directory in the Python environment, run the light bake. Pass `--chromium /path/to/chromium` to use another installed browser executable.

```sh
python scripts/bake_irradiance.py --origin http://127.0.0.1:5173 /tmp/cloudline-review
```

[The survey](../../scripts/light-set.mjs) imports the same geometry builders as the player. Keep the exclusions for moving objects in sync with their names. [The CPU bake](../../scripts/bake_irradiance.py) traces the static scene with Embree, distributes diffuse transport twice between triangle samples and gathers 128 directions at each of 655,360 sites. This quarter-unit lattice spans X from −6 to 26, Y from −3 to 13 and Z from −14 to 6. Windows and street lamps are stored separately so their contribution can rise through sunset.

Review both output volumes together, then place `indirect.webp` and `visibility.webp` in `src/assets`. The static transport uses one representative sun direction. Real-time directional shadows, sky light, local sources, screen-space bounce and contact shading respond to the moving scene. A moving object samples the field without becoming a permanent obstruction in it.

## Review in context

1. Open each compressed source in a new Blender process with only its packed dependencies. Compare front, profile and rear views. Check the character from the elevated gameplay angle as well.
2. Inspect dimensions, material names, UVs, pivots, triangle count, glass clearance and texture packing in the re-export. Reopen the GLB through the browser loader. Check the mill belt, teeth, lift ropes and turnbridge clearance over their full travel.
3. Run the [validation commands](../../README.md#rebuild-and-review). Check daylight, dusk and the blue-hour finale in the browser on desktop and at 390 × 844. Check both high detail and performance settings.
4. To refresh the cover, start a delivery and walk one step west, one north and one south. Enter Photo mode, orbit toward the post office and zoom until Pip and the glass bell are both clear in a 4:3 frame. Capture the browser, then export a WebP. Confirm that the portrait crop retains Pip's face, boots and the core.

The reference cover was captured at 1728 × 1296. The following command produces a candidate outside the portal.

```sh
ffmpeg -i /tmp/cloudline-review/postcard.png -vf scale=1280:960:flags=lanczos \
  -c:v libwebp -compression_level 6 -quality 84 /tmp/cloudline-review/clockwork-courier.webp
```

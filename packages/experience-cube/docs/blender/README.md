# Editing Octo in Blender

[octo.blend](octo.blend) contains the editable mantle, head, eyes, siphon and arm roots. Open it in **Blender 5.2.5 LTS**. All four images are packed, and the saved viewport frames the animal in material preview. The [browser model](../../src/assets/octo.glb) contains the same hierarchy. See [asset provenance and runtime requirements](../../ASSETS.md) for licensing and dependencies.

The [arm rig](../../src/arm-rig.ts) and [surface generator](../../src/tentacles.ts) build the moving arms, web and suckers in Three.js. Review the whole animal in the [experience](../../README.md), where the arms continue from the eight tapered shoulders. The [reef](../reef.md) has its own procedural source.

## Construction

[build_octo.py](../../scripts/build_octo.py) and [octo_pigment.py](../../scripts/octo_pigment.py) reproduce the current source without manual edits. They use Blender's bundled Python, NumPy, glTF exporter and Cycles. No additional add-on or external texture directory is needed.

1. Shape the oblique rear sac and flared arm crown from separate cross sections. The two front shoulders rise around the puzzle. The others descend toward the sand. Adjust their paths in `shoulders` alongside the initial sections in the arm rig.
2. Sweep the lid profiles around the differently angled eyes. Extend the lower folds onto the cheek, add pointed papillae over each orbit, and turn the single siphon inward around its narrow opening.
3. Fuse the flesh by voxel remeshing at `0.0085` scene units. Smooth for 14 iterations at `0.57`, displace along the normals for folds and papillae, then soften the crests and reduce the body to 92,000 triangles. These operations are applied in the saved mesh.
4. Place the `SkinUV` seam down the back and conformally unwrap the skin. The UVs intentionally repeat beyond the unit square. Paint broad saddles, pale crests and dark orbital tissue into the point color attribute `Pigment`. The generator keeps the seeds for these spatial fields beside the individual layers.
5. Bake the repeating 1024 × 1024 rosette and tangent-space normal maps and 512 × 512 roughness map with seed `42547`. These maps carry the fine pores. The `Chromatophores` material multiplies albedo by `Pigment`. Set normal and roughness textures to Non-Color.
6. Give the linked corneal globes planar `IrisUV` coordinates and the `Amber iris` material. Seed `22491` produces the 512 × 512 iris, radial fibers and horizontal pupil.
7. Add the `Inhale` and `Focus` shape keys. The first expands the sac as the siphon narrows. The second slides the lid margins along the globes. The [pose controller](../../src/character.ts) drives both weights and tracks the puzzle with independent eye pivots.

## Editing contract

Keep the `Octo` root at identity. One scene unit represents about 7.3 cm. Blender uses +Z up and faces the model toward −Y. The exporter converts once to +Y up and +Z forward. In the exported rest pose the `OctoMantle` pivot sits at `[0, 0.76, 0]`. The world centers of `EyeLeft` and `EyeRight` are `[-0.478, 1.497, 0.349]` and `[0.474, 1.423, 0.292]`.

Edit `OctoSkin` with the Basis key selected. Retain both relative shapes and check them through their full range. Preserve `EyeLeftCornea` and `EyeRightCornea` under their respective pivots. Editing the shared globe mesh affects both eyes. Keep replacement images packed with relative paths and save with compression enabled.

For direct Blender edits, re-export the saved file with `--from-scene`. A fresh procedural rebuild uses the scripts alone. Record any manual changes here or incorporate them into the recipe.

## Export and review

Run from the repository root in a separate background process. The following exports only the saved character hierarchy to a temporary destination.

```sh
blender --background --factory-startup packages/experience-cube/docs/blender/octo.blend \
  --python-exit-code 1 --python packages/experience-cube/scripts/build_octo.py -- \
  --from-scene --output /tmp/octo-review/from-scene.glb
```

For a fresh sculpt, use the following command. Add `--stage blockout` for a faster silhouette check. The optional `--review` renders portrait, profile, front and eye detail views after saving and exporting, so the review lights and camera stay out of both assets.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python packages/experience-cube/scripts/build_octo.py -- \
  --source /tmp/octo-review/octo.blend --output /tmp/octo-review/octo.glb \
  --review /tmp/octo-review
```

Export glTF Binary with normals, UVs, active vertex colors, materials and position morph targets. Keep Apply Modifiers, morph normals and animation clips off. Meshopt compression and embedded WebP images at quality 93 require the Meshopt decoder and browser WebP support. The source is about 9.5 MB. The GLB is about 2.88 MB, with two mesh data blocks, two materials and 102,648 triangles across three visible mesh objects.

The source was reopened from an isolated directory and produced a byte-identical GLB. Topology checks covered manifold edges, outward orientation and self-intersections across sampled shape weights. When updating the character, compare the Cycles views and inspect the live route at desktop size and 390 × 844. Check the pupil against the lid, the siphon during inhalation and the shoulder transitions during a slow turn. Replace the source and GLB together after review.

Cycles previews show the packed materials. In the browser, [skin.ts](../../src/skin.ts) adds changing chromatophores, shared pigment at the arm roots, warm diffuse wrap and thin-tissue transmission. It approximates corneal refraction in eye space, with reflections from the scene's light probe and narrow analytical glints. These effects depend on the camera and light and are absent from a plain GLB viewer.

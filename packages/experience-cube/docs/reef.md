# Editing the limestone den

The [reef generator](../scripts/reef.py) is the editable source for the two rock models and four surface maps in [src/assets/reef](../src/assets/reef/). The [Three.js scene](../src/reef.ts) grows the colonies and plants, builds the seabed and animates the fish. All geometry and texture data are original work under the [repository license](../../../LICENSE). No photographs, scans or external meshes are needed. See [asset notices](../ASSETS.md) for the Meshopt decoder.

## Reproduce the assets

The portal uses the checked-in files. To rebuild them separately, run these commands from the repository root with Node, npm and uv available.

```sh
tools=$(mktemp -d)
uv venv --python 3.13.5 "$tools/python"
uv pip install --python "$tools/python/bin/python" \
  numpy==2.5.5 scipy==1.18.1 pillow==13.0.0 scikit-image==0.26.0 \
  fast-simplification==0.2.0 trimesh==5.2.5
npm install --prefix "$tools" --no-audit --no-fund gltfpack@1.3.0
"$tools/python/bin/python" packages/experience-cube/scripts/reef.py "$tools/export" \
  --gltfpack "$tools/node_modules/.bin/gltfpack"
diff -qr "$tools/export" packages/experience-cube/src/assets/reef
```

Add `--only rock` or `--only maps` to the Python command to iterate on one group. Each group has its own random seeds. A clean rebuild with the versions above produced byte-identical files on Linux x86-64. After editing, copy the changed exports into the asset directory for browser review and keep the generator in sync.

## Shape and surface

1. Edit `shelf` to change the arch and its recess. The generator cuts faults, eroded bands and solution cavities through a warped three-dimensional field. The mouth has a smaller recess for the curled arm on the left. One world unit is about 7.3 cm, +Y is up and +Z points out of the den. Keep the sand near Y = 0 within 2.45 units of the center on both axes.
2. Marching cubes extracts the rock surface. Simplification and six Taubin smoothing passes soften the ridges. The shelf's linear vertex colors combine algae, exposed limestone and occlusion sampled in 48 directions at six distances. The local sand plane contributes to that occlusion.
3. Both GLBs require `KHR_mesh_quantization` and `EXT_meshopt_compression`. Keep the `Shelf` and `Cobble` nodes and their child mesh transforms. [Ground placement](../src/reef/ground.ts) composes a 1.09 vertical scale and a shift of (−0.35, 0, −0.14) with the shelf's decode transform before sampling attachment points. This lifts the overhang clear of Octo's head. Each cobble instance keeps the cobble's own decode transform.
4. Each 1024 × 1024 WebP pair repeats across tile boundaries. Load `*-color.webp` in sRGB. In the linear `*-relief.webp` files, red and green encode signed slopes centered on 0.5 and blue holds roughness. The stone shader combines three world-space projections to cover undercuts. A standalone GLB viewer shows only the underlying rock.

## Light and color

The [sun and fill lights](../src/optics/light.ts) separate the warm animal and cube from the cool recess. A local light approximates reflection from the open sand to the right of the cube. Check the patches of light on both visible sides of the cube when moving it.

The [refracted wave field](../src/optics/caustics.ts) repeats every 4.3 world units. Its strongest variations fall on the sand. Higher surfaces sample softer levels of the same field to keep the eye and grip readable. Two crossing sets of wave crests shape the [shafts](../src/optics/volume.ts) in world space. Check the opening from both Habitat orientations and during an orbit.

The [arm height field](../src/optics/shadows.ts) provides the near contact shadow and two wider levels of shade on the sand. A disk with the area of one cube face follows the puzzle center to approximate how much fill the cube blocks. Pause during the first turn to check how the shadow softens beneath the lifted arm.

## Set dressing and review

- Edit [shells and rubble](../src/reef/midden.ts) to reposition the discarded valves, whelks and crab claw. The builder settles each piece after rotation and projects its underside into a 512 × 512 contact texture on the sand. The supporting arms sweep an open path through the gravel.
- [Barnacles, tube sponges and urchins](../src/reef/colonies.ts) and [attached algae](../src/reef/flora.ts) use nearby vertices on the loaded rock. A smaller mesh can change the individual attachment sites. The motion shader bends ribbon tips more than their roots and also drives the desktop shadow pass.
- [Outer ridges and fish](../src/reef/open-water.ts) use separate instanced meshes. The seven fish follow staggered elliptical paths around the rear wall. Inspect a full circuit of about 34 seconds when changing their paths or the rock profile.

| Reef budget | Desktop | Mobile |
| --- | ---: | ---: |
| Loaded GLB | limestone.glb | shelf-lite.glb |
| Shelf triangles | 70,922 | 29,068 |
| Triangles per cobble | 1,710 | 700 |
| GLB and four maps | 2.16 MiB | 1.90 MiB |
| Whole reef triangles, color pass | 204,213 | 90,971 |

The reef takes nine color draws before shadow and optical passes. Check Habitat, Macro and Cinematic at desktop size and 390 × 844. Watch the rear wall during a full breath, the shell pile beside the right support arm and the near foliage at the lowest orbit. Adjust the three camera clearance spheres in [reef.ts](../src/reef.ts) when moving the foreground.

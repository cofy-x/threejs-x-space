# Surface maps

The [generator](scripts/generate_surfaces.py) is the editable source for all 17 images in [src/assets/surfaces](src/assets/surfaces). These original procedural assets share the repository's [MIT license](../../LICENSE). No photographs, stock textures or third-party image data are embedded. The shapes of the damp patches and streaks were informed by [a rain-wet alley](https://ameblo.jp/usalica18/entry-12492038827.html) and examples of [stained masonry](https://dannetsuzai.jp/column/135/) and [old residential walls](https://www.city.koriyama.lg.jp/soshiki/128/5337.html).

## Rebuild

From the repository root, use Python 3.12 with NumPy 2.2.6 and Pillow 11.3.0. These packages are only needed when changing the maps. The website loads the optimized images.

```sh
cd packages/experience-after-rain
scratch=$(mktemp -d)
python3 -m venv "$scratch/venv"
"$scratch/venv/bin/python" -m pip install numpy==2.2.6 Pillow==11.3.0
"$scratch/venv/bin/python" scripts/generate_surfaces.py "$scratch/maps"
diff -qr src/assets/surfaces "$scratch/maps"
```

Each material function defines its seed and scale. Pass `--only block` to regenerate just the masonry, or see `--help` for the other materials. Review the result in a temporary directory before copying changed images to `src/assets/surfaces`. A clean rebuild produced byte-identical files with the versions above. Different image encoders can change the compressed bytes.

## Runtime contract

[The loader](src/surfaces.ts) marks albedo as sRGB and leaves all data textures linear. It sets repeats for architecture meshes with UVs in metres and positive V upward. Each architectural finish has a WebP albedo and a matching `-detail.webp`. The latter supplies bump height in red and roughness in green to Three.js. Blue repeats the height to reduce detail loss during compression.

| Material | Pixels per map | Width × height in metres | Placement |
| --- | --- | --- | --- |
| Block | 1792 × 672 | 6.4 × 2.4 | Stack bond with 0.4 × 0.2 m units. Set V to zero at grade for moss. |
| Plaster | 1024 × 1024 | 6 × 6 | Align V = 6 with the eaves for runoff streaks. |
| Concrete | 576 × 576 | 2 × 2 | Mottled cement for steps, posts and pots. |
| Gutter | 1296 × 120 | 3.6 × 0.33 | V = 0 at the asphalt edge, V = 0.33 at the damp edge beside the wall. |
| Wood | 512 × 768 | 2 × 3 | Align V with the grain. |
| Tile | 512 × 512 | 1 × 1 | Glazed ceramic. The roof geometry supplies the tile profile. |

The [road shader](src/render/road.ts) uses distance from the centreline and distance along negative Z. Its two spatial scales keep fine fractures independent of the large puddles and repairs.

| Map | Pixels | Footprint in metres | Contents |
| --- | --- | --- | --- |
| `asphalt.webp` | 1536 × 1536 | 6 × 6 | Chipped stone aggregate, tar, pits and branched fractures. |
| `asphalt-relief.jpg` | 1536 × 1536 | 6 × 6 | Red and green encode normal X and Y from −1 to +1. Blue holds dry roughness. Full chroma sampling preserves independent slopes. |
| `puddles.webp` | 512 × 2048 | 4.12 × 18 | Red encodes relative elevation, green darkens utility cuts and kerb edges, and blue breaks up the water film. |
| `cover.webp` and `cover-relief.jpg` | 512 × 512 | 0.6 m diameter | Cast iron with a ginkgo leaf, chevron grips and worn lifting slots. Uses the same encoding as asphalt. The rim spans 98% of the image width. |

A height threshold near 0.4 covers about 27% of the lane with standing water. The shader computes the moving reflection and ripple response. The cover's original design uses the recessed drainage holes and metal wear seen on [Tokyo street covers](https://tokyo-life-gallery.blogspot.com/2015/09/manhole-gallery-rain-drainage.html) as visual references. The 17 files total about 2.9 MiB and require roughly 67 MiB of GPU storage as RGBA8 with mipmaps.

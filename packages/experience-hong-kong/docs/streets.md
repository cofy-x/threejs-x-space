# Street construction and sign artwork

The route combines a sloping Hong Kong Island street with the density of signage associated with Kowloon. It is a fictional district set in 1998. Store names, displays, signs and the placement of buildings form an original composition.

## Visual references

- David Clarke's [photograph of Des Voeux Road West](https://arthistory.hku.hk/HKinTransition/image_detail.php?id=73410) informed the spacing of windows, security grilles, air conditioners and deep ground-floor shops. This later photograph is useful for surviving building forms.
- [A Sai Ying Pun street walk](https://4travel.jp/travelogue/11364775) shows how little sky and distant water remain visible between buildings on a steep street.
- [Street photographs from the 1990s](https://k.sina.cn/article_5878565502_p15e63ca7e02700zzwz.html?from=cul) show how projecting signs from opposite sides of the road overlap. The English captions sit alongside much larger Chinese lettering.
- M+ documents [how Hong Kong neon signs communicate](https://www.neonsigns.hk/neon-in-visual-culture/the-architecture-of-communication/?lang=en) and preserves [early design sketches](https://www.neonsigns.hk/making-of-neon-signs/neon-sketches/?lang=en). The separate face, raised border tubes, sheet metal casing, clamps and angled supports follow those construction principles.
- [Photographs of older cafés](https://rurubu.jp/andmore/article/11957) informed the window mullions, tiled walls, booths and ceiling fans.

These references guided the modeling. All runtime geometry and artwork were made for this experience. The photographs remain with their publishers.

## Editing the street

[City layout](../src/city.ts) lists the uphill blocks by their downhill boundaries, sign IDs and mounting dimensions. Follow [the shared layout](../src/layout.ts) in metres. The road descends toward negative world Z. West and east facades start at X = −7 and +7. The two service entrances at 22 and 42 m lead to the 2.4 m passage centered at X = −14. To move a wall, also adjust the [walking bounds and path](../src/walk.ts). The [alley](../src/city/alley.ts) includes service meters, boxed compressors, pipework, crates, a cat and an exhaust plume.

[Street and Face](../src/city/frame.ts) convert local facade coordinates to world space. Local U follows the shopfront from left to right as seen by a customer. Y measures height above that shop's threshold and positive depth projects out over the pavement. Keep the shared seed at 82837 to reproduce the current layout. Changing the order of random calls changes later lots. Apartment floors in [the building generator](../src/city/block.ts) vary from 2.78 to 3.17 m and the upper blocks rise five to twelve levels above the shops.

A 512 × 512 procedural texture supplies aggregate, rain streaks, patches of worn finish and grit through its red, green, blue and alpha channels. The texture has its own seed of 84931 and repeats across the street in world coordinates. Three samples at different scales modulate base color and roughness. Screen derivatives of the same height field perturb the surface normals. The tile pattern repeats ten times per metre horizontally and fifteen vertically. Grout and the corrugations on the roller shutters and canopies fade as they approach pixel size. Lit windows use local coordinates for folds, shadows from shades and dimmer edges.

The café has its own [interior, patrons and window](../src/city/life.ts). The glass uses local moving and stationary bead fields. The reflected ray meets the opposite pharmacy fascia in street coordinates. This local reflection approximates one shop. Other shops have framed glass entrances and [window displays](../src/city/displays.ts) including stacks of bowls, hanging roasts, gold chains on velvet busts and record sleeves. The [roadside details](../src/city/roadside.ts) include a newsstand, taxi stop, handrails and stepped side entrances. [Pedestrians](../src/city/people.ts) share articulated instanced parts and turn at the ends of short paths. A shared [figure builder](../src/human.ts) models brow, cheek, chin and nose on one surface to maintain continuity as a light travels across the profile. Separate cross sections shape collars, shoulders and clothing folds. The diner leans over his bowl and the worker wipes a table. Gesture cycles repeat and the faces are simplified for street viewing. Most storefronts are shallow sets.

The renderer batches solid forms by material, shape and distance. Fine objects use 18 m sections and skip the road mirror. Larger objects and sign faces use 40 m sections. The luminous motifs, the small HOTEL strip and the borders use physical tube segments with a view-dependent glow. Ceramic mounts and steel braces anchor the sign frames. Text on the signs uses the atlas with separate front and rear faces, so lettering remains readable from both directions. Brighter lettering samples its neighbors in the atlas to spill light onto the surrounding sign face. The sign generator registers the location, hue and power of each source with the shared lighting pass.

## Rebuilding the lettering

[The lettering script](../scripts/lettering.py) creates [the 2048 × 2048 sRGB WebP atlas](../src/city/ink.webp). Slot IDs 0–15 hold vertical signs, 16–31 hold horizontal signs, 32–39 hold menus and street notices, and 40–55 hold record sleeves, food placards and small ads. Traditional Chinese appears as in-world artwork. The atlas lets a browser display it without a local Chinese font or a font service.

The drawing tool uses [Noto Serif CJK HK Bold](https://github.com/notofonts/noto-cjk/blob/main/Serif/OTF/TraditionalChineseHK/NotoSerifCJKhk-Bold.otf), available under the [SIL Open Font License 1.1](https://github.com/notofonts/noto-cjk/blob/main/Serif/LICENSE). The repository includes the raster artwork only. Keep the font outside the repository. The source font used for the current artwork has SHA-256 digest `9abf6df4991de1375b2e3f4d67140b47ee318d9c94ca799302bce637ea8d4c0a`.

Run the following from this package directory with Python 3 and Pillow built with FreeType and WebP support. The original export used Pillow 13.0.0.

```sh
python3 -m venv /tmp/last-fare-ink
/tmp/last-fare-ink/bin/python -m pip install Pillow==13.0.0
curl -fL https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/OTF/TraditionalChineseHK/NotoSerifCJKhk-Bold.otf -o /tmp/last-fare-ink/hk.otf
/tmp/last-fare-ink/bin/python scripts/lettering.py /tmp/last-fare-ink/hk.otf /tmp/last-fare-ink/ink.webp
cmp src/city/ink.webp /tmp/last-fare-ink/ink.webp
```

Compare the result before replacing the runtime file. Different FreeType and WebP builds can produce different bytes. The first export is 700,358 bytes. Three.js builds mip levels at load time. The project loads the local asset through a module-relative URL, including when deployed under the GitHub Pages base path. No Blender files or browser-side generation tools are required.

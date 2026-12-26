# Traffic, tram and harbour

[The harbour entry point](../src/harbour.ts) shares the walker's clock and downhill coordinates. One unit is a metre. Progress increases along negative world Z. The tram intersection is at 370 m and the quay ends at 416 m. All moving vehicles, towers, pier structures and ferries are assembled from Three.js geometry at startup.

## Choreography

[Traffic](../src/harbour/traffic.ts) uses an uphill lane at X = 2 m. Six vehicles enter on a 5 m radius turn at the 295 m cross street and move at 6.65 m/s with 60 m spacing. An oncoming red cab starts 11 m downhill from the café. A downhill car leads the passenger taxi at 7.1 m/s and turns out of the way before the tram line. These are staged routes with fixed spacing. They have no general traffic planner. Each wheel uses travelled distance divided by rolling radius for its rotation. Up to 490 spray particles per nearby vehicle arc away from the contact patches. The two moving lights follow the nearest vehicle, then illuminate the traffic signal and passing tram near the junction. The nearest vehicle's position and speed also feed the audio mix.

[The tram](../src/harbour/tram.ts) travels east along the far track. Its paired wheels are 1.067 m apart and the pole reaches a contact wire 5.61 m above the street. The passenger silhouettes use seed 16. The signals share one clock with the taxi stop. At −3 s the signal goes red. At 0 s the taxi is stationary. The tram travels at 4.4 m/s and reaches the centre of the street at 5.2 s. Red and amber show together after 12 s, then green appears at 13 s. The taxi continues to the kerb at 394 m.

[The promenade](../src/harbour/quay.ts) frames the harbour with low ferry terminal sheds. [The bay](../src/harbour/bay.ts) has three staggered rows of towers, a ridge behind them, a clock tower, a folded roof and a double-ended ferry. Seed 1998 sets the tower sizes and lighting. The shader draws windows in world metres and filters them using screen derivatives. The skyline fades in through rain as the viewer descends. The opposite shore is compressed to place the first tower row roughly 675 m from the promenade. The skyline is an original period composition with approximate geography.

The boat moves at 1.58 m/s and heaves by about 13 cm. The wake tracks the hull. A 512 × 256 half-float mirror draws only the sky, shore and boat. It uses the projected-camera approach from [Suzhou](../../experience-suzhou/src/render/mirror.ts). Three bands of advected noise distort the mirror coordinates. Surface detail comes from the shader on a level plane. Both water and sky use the scene clock. The background contains no photographs.

## Authoring and references

[The mesh builder](../src/harbour/geometry.ts) batches fittings, windows and luminous trim by surface and moving assembly. The five WebP graphics in [the harbour source directory](../src/harbour/) are original lettering designs. They include a fictional herbal tea advert, route display, licence plate and taxi signs. Rebuild them with Python 3, Pillow with WebP support and [Noto Serif CJK HK Bold](https://github.com/notofonts/noto-cjk/blob/main/Serif/OTF/TraditionalChineseHK/NotoSerifCJKhk-Bold.otf). The font is distributed under the [SIL Open Font License 1.1](https://github.com/notofonts/noto-cjk/blob/main/Serif/LICENSE). The repository contains the raster artwork only.

From the package directory, use the [lettering script](../scripts/vehicle-labels.py) with an explicit font and output path.

```sh
python3 scripts/vehicle-labels.py /path/to/NotoSerifCJKhk-Bold.otf /tmp/vehicle-labels
```

Compare the five files against `src/harbour/` before replacing them. The reference build used Pillow 13.0.0 and the font with SHA-256 digest `9abf6df4991de1375b2e3f4d67140b47ee318d9c94ca799302bce637ea8d4c0a`.

The tram proportions and broad period advertising panels draw on [David Clarke's 1996 Central photograph](https://arthistory.hku.hk/HKinTransition/image_detail.php?id=1886). The [Hong Kong Transport Department's 2000 digest](https://www.td.gov.hk/filemanager/en/content_525/td2000e_s05.pdf#page=29) informed the track gauge. The ferry's length and beam follow the [Star Ferry vessel particulars](https://www.starferry.com.hk/en/watertour). The tower, low waterfront buildings and mountains take cues from [historic Tsim Sha Tsui photography](https://gwulo.com/media/40307). These sources informed the design. No source photos or advertisements are shipped.

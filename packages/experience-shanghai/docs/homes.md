# Houses in The Long Summer

The lane combines details from several neighborhoods. The route, street name, families, signs and house numbers are fictional. The spatial units below are design dimensions for this scene.

## What guided the architecture

- [Guo Bo's photographs of Shanghai lanes, collected by The Paper](https://m.thepaper.cn/newsDetail_forward_8736740) include an inhabited gateway on Taixing Road in Jing'an, drying racks above a Hongkou lane entrance and cleaning tools stored outside. The first view here has an upper floor over the passage and room for people to sit beside the through route. Poles, washing and cables interrupt the view of the sky at different heights.
- In [Shangguan's color views of Shanghai lanes](https://www.jfdaily.com/sgh/detail?id=602323), the red brick walls show dark bases, stone bands and windows set behind the masonry. Cool gray trim, cream plaster, patched-in timber and exposed pipes interrupt the red. The surface palette uses these contrasts. The brick pattern continues across the corners and wall returns, independent of box dimensions.
- [This account of Shanghai shikumen form and history](https://m.thepaper.cn/baijiahao_10654446) describes a small court opening to a reception room roughly four meters wide and six meters deep, wood stairs, dark paired doors with ring handles, granite trim and different masonry pediments. In the side lane, shared use of the court has brought the concrete trough and stove forward. The dining table, television and cabinet stay inside.
- [The quiet lane in Sixth Tone's retrospective](https://image5.sixthtone.com/image/5/62/471.jpg) shows a person seated next to a wall with the rest of the passage left open. People and cycles give a useful sense of scale. Here the broad entrance leads to a turn into a lane barely wide enough for two people to pass.
- A [calendar check for July 17, 1996](https://www.rili.com.cn/wannianli/1996/0717.html) gives Wednesday and the second day of the sixth lunar month, both printed on the calendar by the television.

The project distributes no reference photographs.

## Construction

[House rows](../src/homes.ts) specify wall X, start and end along negative world Z, eave height, depth, finish, door positions and optional enclosed balcony. [Local coordinates](../src/homes/frame.ts) use X along the front, Y upward and Z outward from the door. The houses and the [walkable areas](../src/layout.ts) share the same wall lines. When moving a wall, also check clothing supports, utility wires, props, plant positions and the light bake.

The entry passage measures 3.64 by 6 m. The central block is 4.25 m deep and has two working frontages. Its service lane measures 1.95 m across. The court at X = −8 m, Z = −35 m has a low screen, a 2 m opening, 28 cm walls and a 1.857 m setback to the upper floor. The two houses on opposite sides of the square have openings centered on Z = −55.35 m with 32 mm sills. The bicycle starts behind the left wall and the father enters the right house.

[Exterior components](../src/homes/front.ts) include paired doors with separate planks and hardware, stone water tables, three pediment styles, shutters, metal grilles, aerials and drainpipes. Thin tile courses and raised rolls cover the modeled roof slopes. The upstairs sash leaves pivot at their jambs through 1.31 radians between 12.3 and 13.3 seconds after the event starts. The shade comes from the moving geometry.

[Room fittings](../src/homes/life.ts) include ceiling fans, lamps, the staircase, washboard, enamel basin, CRT cabinet, table, two kitchens and translucent billows above the steamers. [Street services](../src/homes/services.ts) add cast-iron stoves, kettles, washing stations, brooms and rotating window extractors. Ordinary houses use closed volumes, modeled window trim and areas of shaded or lit glass. Only the open doors reveal furnished interiors. The camera stays in public space.

## Surface generation

The source of the geometry and animation is the TypeScript itself. The [offline generator](../scripts/homes.py) writes [the wall and print maps](../src/assets/homes) with NumPy and Pillow. To compare a rebuilt set without overwriting the checked-in files, run from this package with Python 3, NumPy, Pillow with WebP support and a local copy of WenQuanYi Zen Hei installed.

```sh
python3 scripts/homes.py --output /tmp/shanghai-finishes
```

The default font path is the one installed by Debian's `fonts-wqy-zenhei` package. Pass `--font /path/to/wqy-zenhei.ttc` on other systems. Omit `--output` to replace the runtime maps after review. The original illustrations, texture algorithm and models are under the [repository license](../../../LICENSE). The rendered paper notices, calendar and signs use [WenQuanYi Zen Hei](https://packages.debian.org/sid/fonts-wqy-zenhei), by Qianqian Fang and contributors, distributed under GPL-2 with the font embedding exception and the M+ Fonts License. The repository includes only the rasterized lettering. No font binary is bundled. The house numbers use browser-drawn numerals.

The generator uses NumPy seed 19960717. Brick and plaster each cover 3.072 m square in 1536 pixels, with 12 brick lengths, 48 courses and a nominal 10 mm joint. Wrapped bicubic noise displaces the courses, erodes edges, marks individual firings and breaks through limewash. The stove and dish areas use shorter-scale stone and timber. The detail maps encode signed slopes in red and blue and roughness in green. A shared 1024-square runoff texture varies stains, chalk and dampness with height at a different repeat distance from the brickwork. The runtime converts color maps from sRGB before lighting.

For inspection, start under the passage and check the door rings and notice against the brighter street. Turn left into the side lane, face the kitchen and look up to the transom. Cross the square, look back towards the staircase and turn to see the opening window above the opposite door. Regenerate irradiance after structural changes or large changes to albedo.

A fresh generation with NumPy 2.5.5 and Pillow 13.0.0 matched all 13 checked-in WebP files byte for byte. Inspection in Chromium with SwiftShader covered the passage, early lane, close gate, service lane, wash trough, kitchen, moving window and seated view. The opening and kitchen were also checked at a 390 × 844 CSS viewport with touch emulation.

# The walk through Dongsi

The lane is a fictional composite set in Beijing in 1992. The street plates refer to Dongsi Sitiao. The bend, lot numbers, shopfronts, notice and newspaper layout are inventions for this walk. They do not document a particular address or an actual newspaper issue. The lettering on objects uses locally available Chinese fonts. Its appearance varies by device.

## Looking at the city

- Xu Yong's [hutong photographs](https://www.accartbooks.com/uk/book/xu-yong-2/) informed the proportions of the long, irregular walls and the small traces of domestic life along the edges. The Guangdong Museum of Art [dates the project to 1989–90](https://www.gdmoa.org/Exhibition/Exhibitions/2007/xgwd_2007/200703/t20070329_6426.shtml).
- [A winter hutong photograph](https://newbbs-fd.zol-img.com.cn/t_s1200x5000/g2/M00/0A/0B/ChMlWV5Zw9WIWw01AAUUzMr5Bo8AANgNQAAAAAABRTk543.jpg) helped shape the worn wall surfaces and thin bands of snow along the masonry.
- The placement of cabbage by household entrances follows [Beijing Daily's account of winter storage](https://xinwen.bjd.com.cn/content/s5ffeddbde4b06627aed6c1ce.html). The worn ration sign in the grocery is a remnant of the [transition away from rationing](https://news.bjd.com.cn/2024/07/03/10824109.shtml). It does not specify which products required a coupon.
- [Beijing's photographs of the first snow](https://www.beijing.gov.cn/tsbj/sxym/202111/t20211115_2536849.html) informed the amount of exposed bark and the colour of persimmons against white caps. The courtyard uses plain grey roofs.

These sources were visual and historical references only. The rendering loads no photographs or other assets from these sites.

## Editing and reproduction

[Street layout](../src/street.ts) is the editable scene plan. The geometry and maps are generated when the experience opens. No offline export is needed. Use the [package instructions](../README.md) to start the portal and reload after editing a generator. Counts and dimensions below are authoring choices in metres.

| File | Construction |
| --- | --- |
| [Frame](../src/street/frame.ts) | Local positive Z faces the street. Each lot rotates to a cardinal direction. The same transform places geometry, obstacles, snow shelters and lights. |
| [Houses](../src/street/houses.ts) | The main lane has 4.64 m between wall faces. Low garden walls alternate with higher workshops and houses. Some gates reveal a recessed second window about 2.2 m behind the leaves. Neighbouring windows use painted gradients, with silhouettes in selected panes. |
| [Roofs](../src/street/roofs.ts) | Divide each eave into roughly 172 mm modules. Build each cover tile with an inset end and a separate continuous strip of snow across the row. Five samples per module vary the lip with a seeded drift. Regular roof rise is about 0.39 m per metre of run. |
| [Services](../src/street/services.ts) | Each span joins the matching insulators on neighbouring concrete poles. Parabolic sag ranges from 0.32 to 0.79 m. Branch drops, meters, antennas, a pair of horns and lamp shades break the skyline. |
| [Trees](../src/street/trees.ts) | Each skeleton grows through a succession of tapered rings. The opening locust and courtyard persimmon each have six main limbs and five levels of lateral growth. The local sky direction projected perpendicular to each segment defines a partial snow cap. Loads diminish as the segment approaches vertical. The fruit and stems share an indexed mesh with the tree so distant culling keeps them together. Street tree sway is an approximation of about 0.0022 radians. |
| [Stores](../src/street/stores.ts) | Seasonal produce, firewood, coal, a washstand and planters use the common instance batches. |
| [Market](../src/street/market.ts) | The two shops have shallow stocked interiors behind misted panes. Cabbage fills the tricycle bed at a height of 0.81 m. The stove and vendor share a nine-second cycle with a 5.55 s offset from the scene clock. The lid rises 0.232 m between 1.0 and 1.8 s and descends between 3.8 and 4.6 s. The warm point light and steam follow the lift. |
| [Patina](../src/street/patina.ts) | The stove has a seeded 768 × 384 oxide map with darker streaks near the rim and raised bands. The notices, paper and wall runoff are separate canvas textures. |

Snow on street props, branches and roof lips uses fixed geometry. Dynamic compression and fresh accumulation on the walkable ground are calculated separately by the [snow field](../src/snow.ts). The opening scene, the street turn, gate and courtyard were inspected in Chromium using software WebGL. The framing was also checked at 390 × 844. In close views some fine twigs can alias, and the secondary gates and shop interiors are scenery.

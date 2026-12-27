# The courtyard house

The family and the property are fictional. The painted plaque puts the story at number 23 on Dongsi Sitiao in Beijing. All dimensions below are design values for this scene. No address or family history was inferred from a photograph.

## How the plan works

The entry faces south near the southeast corner. A person approaching from the lane sees a screen wall with a raised medallion through the gap between the red gate leaves. After turning left, they see the path between the screen and the south rooms. Only at the end of the path do the windows of the north room become visible.

The [Guangdong University of Technology architectural history course](https://jianzhushi.gdut.edu.cn/info/1182/1321.htm) describes the placement of the principal rooms, wings and entrance in a Beijing courtyard. [Beijing’s planning commission](https://ghzrzyw.beijing.gov.cn/zhengwuxinxi/zxzt/mcbhdjt/yjnr/202105/t20210501_2380481.html) illustrates the entry sequence, wall materials and gate details. This compact house keeps one court, three main bays and a short covered veranda. The side buildings are closed. Only the north room has an explorable interior.

| Feature | X in metres | Z in metres | Height above paving |
| --- | --- | --- | --- |
| Gate pivots | 23 and 25 | −84 | 0.18 m sill |
| Screen wall | 22 to 26 | −87 | 2.61 m eaves |
| Passage west of screen | 19.7 to 22 | −85.9 to −88 | Ground level |
| Main veranda | 14.6 to 25.4 | −96.8 to −98 | 0.25 m |
| Front door hinge | 19.32 | −98 | 0.25 m floor |
| Glass centres | 17.37 and 22.63 | −98.01 | 1.965 m |
| Dinner table | 18.1 | −101.35 | 1.021 m tabletop |
| Seat | 21.6 | −101.5 | 0.725 m cushion centre |

## Construction and motion

All house assets are built in the browser. To regenerate the house, load the experience or reload after editing the following Three.js sources. No additional model files or baking tools are required.

- [The house entry point](../src/home.ts) builds the fixed geometry once and accepts the gate, door and curtain fractions each simulation step. [Walking and collisions](../src/walk.ts) use those same fractions. If a pivot moves, update both modules and the corresponding path.
- [The frame and roof builder](../src/home/craft.ts) bends each roof pitch slightly between eave and ridge. A 158 mm nominal module sets tile spacing. A separate snow mesh has five subdivisions per tile across the roof. Its edge rolls down over the lip. The tile ends, eaves and exposed rafters remain separate solids. Roof snow is a fixed geometry approximation. The ground layer evolves independently.
- [Doors and curtain](../src/home/doors.ts) use local gate coordinates for the two seeded paint maps. The boards retain their grain when the leaves swing inward by 1.52 radians. The north door reaches 1.57 radians. Each ring responds to hinge motion with a restoring coefficient of 142 per second squared, exponential damping of 3 per second and a rebound factor of 0.51 at the stop. The quilted curtain has 40 by 34 mesh cells. Each row follows a damped spring with steps of at most 1/96 s. The top stays fixed while the lower edge trails the hand. The walk checks a conservative opening width. The cloth does not solve contact against every moving limb.
- [The courtyard](../src/home/court.ts) contains veranda posts, timber rails, lower wing roofs and reused storage vessels. [The repairs](../src/home/repairs.ts) add surface patches from seed 264 and utility cables. The windows in the side buildings use painted silhouettes. [The north windows](../src/glass.ts) look through to the living room.
- [The room](../src/home/room.ts) draws its November 1992 calendar, portrait, clock face, television landscape and crochet pattern onto local canvases. Chinese lettering on the physical plaque and calendar uses the browser’s system fonts. [Dinner](../src/home/dinner.ts) constructs the porcelain as turned profiles. The dumplings use variable-width folded meshes with a thicker belly, a narrow seam and bent ends. [Contact shading](../src/home/contacts.ts) supplies wide soft shadows under static furniture and crockery.

## Visual research

[Jia Yong’s retrospective on CGTN](https://news.cgtn.com/news/3d3d414e7741444e30457a6333566d54/index.html) includes street portraits, a tricycle stacked with briquettes and a snowball fight. The accompanying documentary shows a patched brick wall at about 2 minutes 13 seconds and utility wires against a green side door at 3 minutes 20 seconds. The material spans several decades. It informed the mix of repairs and older woodwork.

A [snowy hutong photograph](https://www.beijinghutongtour.com/wp-content/uploads/2010/10/Hutong-Residence.jpg) shows why a thin band of snow can make tile edges legible while leaving the wall underneath nearly dry. A [period furnishing reference](https://p1-tt.byteimg.com/origin/tos-cn-i-qvj2lq49k0/45e19313ccad472599163b60486d651e.jpg) shows the proportions of a small CRT, a dark wood cabinet and a thermos. In [CGTN’s 2023 first-snow report](https://news.cgtn.com/news/2023-12-11/First-snow-blankets-Beijing-1prV151e78Q/index.html), the contrast between swept paving, churned snow and the tops of parked bicycles is especially visible from 17 to 23 seconds. These references informed the design. The experience does not distribute their photos or video.

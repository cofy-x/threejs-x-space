"""Fixed plates. The narrow bridges leave a sight line through every driving wheel."""

from atelier import (
    AXES, origin, path, plate, ring, screw, jewel, disk, stroke, sector,
    round_corners, sh, Polygon,
)
from engraving import inscription


CAGE = AXES["Carriage"]
BARREL = AXES["Drum"]
THIRD = AXES["Third"]
RELAY = AXES["Idler"]
CROWN = AXES["Winding"]
POWER = AXES["Reserve"]
CLICK = AXES["Click"]


def main_plate():
    # Three milled lights let the going train show through the front.
    bearing = disk(origin, 1.723, 160)
    lights = [
        disk(BARREL, .764, 128),
        disk(CAGE, .594, 112),
        Polygon(path((-.207, .08), ((-.724, .159), (-.804, .519), (-1.142, .808)),
                     ((-1.591, .507), (-1.563, -.297), (-1.317, -.623)),
                     ((-1.145, -.827), (-.869, -.722), (-.877, -.529)),
                     ((-.885, -.317), (-.66, -.271), (-.509, -.326)),
                     ((-.214, -.321), (-.13, -.021), (-.207, .08)))),
        Polygon(path((-.684, -.742), ((-.658, -.823), (-.718, -1.008), (-.571, -1.189)),
                     ((-.662, -1.306), (-1.078, -1.026), (-1.1, -.865)),
                     ((-1, -.723), (-.83, -.775), (-.684, -.742)))),
        Polygon(path((.223, -.072), ((.519, -.211), (.593, -.284), (.643, -.557)),
                     ((.836, -.562), (.884, -.291), (.872, .064)),
                     ((.679, .29), (.415, .139), (.223, -.072)))),
    ]
    block = round_corners(bearing - sh.union_all(lights), .016)
    for center, radius in ((origin, .037), (THIRD, .035), (CROWN, .024), (RELAY, .024)):
        block -= disk(center, radius, 32)
    plate("Plate", "Pearled mainplate", "Pearl", block, -.118, -.061, .007, "Mirror", back="Geneva")
    # Broad milled shoulders and flared, drilled pedestals support the chatons.
    for center, z, r in ((THIRD, .157, .045), (CROWN, .0588, .038), (RELAY, .071, .038),
                         (origin, .111, .061)):
        ring("Plate", "Lower bearing pedestal", "Steel", center,
             .033 if center in (THIRD, origin) else .024, r, -.061, z, .002, 32)
        ring("Plate", "Collar", "Gilt", center, r, r+.022, -.063, -.041, .004, 32)
    for i, p in enumerate(((.653, -.94), (1.362, -.242), (-.738, .543),
                           (-1.104, .88), (-1.154, -.734), (.213, .019))):
        screw("Plate", p, -.06, .034, i * 1.33 + .153)
    # The stem bearing is broken into two bushing halves near the bevel set.
    ring("Plate", "Stem bearing", "Gilt", origin, .043, .073, 1.553, 1.692, .005, 36, axis="X")


def rear_plate():
    parent = "BackPlate"
    outer = disk(origin, 1.735, 176) - disk(origin, 1.51, 144)
    left = Polygon(path((-.035, .752),
                        ((-.308, .76), (-.811, .517), (-1.204, .077)),
                        ((-1.407, -.155), (-1.279, -.697), (-1.394, -.84)),
                        (-1.676, -.457), (-1.62, .417), (-1.026, 1.274),
                        ((-.757, 1.09), (-.381, 1.057), (.015, 1.044))))
    right = Polygon(path((1.525, .781),
                         ((1.313, .518), (1.049, .314), (.501, .217)),
                         ((.364, .193), (.097, .144), (.032, .119)),
                         ((-.122, .04), (-.04, -.089), (.074, -.117)),
                         ((.68, -.241), (.906, -.613), (.553, -1.214)),
                         ((.502, -1.297), (.478, -1.347), (.443, -1.518)),
                         (1.16, -1.204), (1.638, -.397)))
    cut = Polygon(path((1.125, .31), ((1.298, .368), (1.41, .083), (1.36, -.241)),
                       ((1.276, -.581), (1.062, -.84), (.945, -.643)),
                       ((1.118, -.206), (.73, -.063), (.54, .051)),
                       ((.674, .167), (.941, .19), (1.125, .31))))
    right -= round_corners(cut, .04)
    arc = stroke(path((-.048, .85), ((.574, .867), (.417, 1.228), (1.103, 1.184))), .111)
    lower = stroke(path((-.806, -1.435), ((-.487, -.995), (-.298, -.883), CAGE),
                        ((.269, -.852), (.436, -.809), (.769, -.589))), .131)
    third = stroke(path((-1.410, -.698), ((-1.122, -.635), (-.811, -.476), THIRD),
                        ((-.397, -.448), (-.139, -.225), origin)), .094)
    plate_shape = sh.union_all([outer, left, right, arc, lower, third,
                                disk(CAGE, .129), disk(THIRD, .114),
                                disk(BARREL, .147), disk(origin, .123)])
    plate_shape = round_corners(plate_shape, .043)
    plate_shape &= disk(origin, 1.735, 176)
    bearings = ((BARREL, .071), (origin, .052), (THIRD, .047), (CAGE, .066))
    for pos, r in bearings:
        plate_shape -= disk(pos, r, 32)
    plate(parent, "Split train bridge", "Pearl", plate_shape,
          -.438, -.377, .009, "Mirror", back="Geneva")
    for i, (p, r) in enumerate(bearings):
        jewel(parent, p, -.439, r, -1)
        if p in (BARREL, CAGE):
            for sign in (-1, 1):
                screw(parent, (p[0]+sign*.122, p[1]), -.439, .018, sign*.47, side=-1)
    # Slim brass borders sit in milled rebates along both long shoulders.
    for outline in (left, right):
        rebate = outline.buffer(-.037)
        lip = rebate - rebate.buffer(-.0052)
        lip &= disk(origin, 1.495, 120)
        for center, radius in bearings:
            lip -= disk(center, radius*2.3)
        plate(parent, "Rear bridge inlay", "Gold", lip, -.440, -.438)
    holes = [(-1.414, -.394), (-.744, .966), (.823, -.245), (1.433, .175),
             (.647, -1.157), (.644, 1.128), (-.502, -1.121), (-1.256, .560)]
    for i, p in enumerate(holes):
        screw(parent, p, -.439, .043, i * 1.963, side=-1)
    for i, p in enumerate(((-1.433, .263), (1.412, -.485), (-1.003, 1.025), (.89, -1.175))):
        ring(parent, "Pillar", "Gilt", p, 0, .056, -.377, -.12, .005, 32)
    ring(parent, "Mainplate rim", "Black", origin, 1.545, 1.656, -.444, -.438, .001, 144)
    plate(parent, "Chronometric engraving", "Gold",
          inscription("OPUS  ·  III", .059, (0, 1.598), .26, 1.598, True), -.447, -.444)
    plate(parent, "Frequency engraving", "Gold",
          inscription("28 800", .054, (0, -1.598), .26, -1.598, True), -.447, -.444)


def bridges():
    p = "Bridges"
    # The shapes echo swept fan blades, each ending at a functional bearing.
    right = stroke(path((1.306, .998), ((1.055, .791), (1.132, .675), RELAY),
                        ((.436, .523), (.389, .873), BARREL)), .126)
    right |= disk(BARREL, .115) | disk(RELAY, .083)
    right |= stroke(path((.807, .612), ((.99, .587), (1.03, .17), CROWN),
                         ((1.209, -.12), (1.477, -.018), (1.544, -.13))), .075)
    right |= disk(CROWN, .091) | disk((1.219, .895), .099)
    left = stroke(path((-1.576, -.348), ((-1.331, -.249), (-1.025, -.734), THIRD),
                       ((-.57, -.448), (-.411, -.284), (-.188, -.273))), .115)
    left |= disk(THIRD, .091)
    left |= stroke(path(THIRD, ((-.848, -.363), (-1.197, -.375), (-1.338, .117)),
                        ((-1.404, .309), (-1.193, .453), (-1.339, .708))), .082)
    left |= disk((-1.323, .263), .119)
    left |= disk((-1.283, -.418), .104)
    support = sector(CAGE, .699, .751, .677, 2.64, 56)
    support |= stroke(path((.537, -.385), ((.648, -.488), (.739, -.592), POWER)), .074)
    support |= disk(POWER, .099)
    cc = stroke(path((.199, -.161), ((.321, -.149), (.485, .011), AXES["Motion"])), .057)
    cc |= disk(AXES["Motion"], .057)
    shape = round_corners(sh.union_all([right, left, support, cc]), .035)
    for pt, radius in ((THIRD, .048), (CROWN, .049), (RELAY, .048), (BARREL, .065),
                       (POWER, .044), (AXES["Motion"], .026)):
        shape -= disk(pt, radius, 32)
    # Allow room for the flying cage and seconds aperture.
    shape -= disk(CAGE, .697, 128)
    plate(p, "Swept train supports", "Indigo", shape, .229, .264, .0072, "Rose")
    for pt, radius in ((THIRD, .044), (CROWN, .045), (RELAY, .044), (BARREL, .059),
                       (AXES["Motion"], .028)):
        jewel(p, pt, .266, radius)
    for i, pt in enumerate(((-1.323, .263), (-1.283, -.418), (1.219, .895))):
        screw(p, pt, .264, .054, i*2.14+.2)
        ring(p, "Shoulder boss", "Gilt", pt, 0, .067, -.058, .229, .004, 32)
    # Thin, bright line down the centre of each shoulder reinforces its curvature.
    for points in (path((.127, .86), ((.38, .79), (.5, .561), (.669, .593))),
                   path((.90, .564), ((1.005, .45), (1.025, .192), (1.07, .101))),
                   path((-.815, -.558), ((-.983, -.562), (-1.04, -.46), (-1.18, -.444)))):
        plate(p, "Bridge stringing", "Gold", stroke(points, .007, 3), .264, .267)
    shoulder = stroke(path((-.922, .519), ((-.989, .843), (-.73, .916), CLICK)), .109)
    shoulder |= disk(CLICK, .058)
    plate(p, "Winding pawl shoulder", "Geneva", shoulder, .067, .095, .005, "Mirror")
    ring(p, "Pawl buttress", "Frost", (-.917, .621), 0, .078, -.056, .067, .007)
    screw(p, (-.917, .621), .096, .036, .7)

    # A swooping fixed strap ties the click support to the main bridge.
    left_tie = Polygon(path((-1.381, .292), ((-1.33, .661), (-1.16, .741), (-.967, .843)),
                            ((-.839, .9), (-.678, 1.083), (-.57, 1.327)), (-.431, 1.399),
                            ((-.576, .779), (-1.085, .8), (-1.227, .254))))
    slot = stroke(path((-1.256, .481), ((-1.12, .801), (-.85, .724), (-.67, 1.05))), .046)
    left_tie = round_corners(left_tie - slot, .009)
    plate(p, "Click top-strap", "Geneva", left_tie, .171, .212, .0045, "Mirror")
    screw(p, (-1.136, .567), .212, .037, -.2)
    screw(p, (-.825, .876), .212, .023, .73)

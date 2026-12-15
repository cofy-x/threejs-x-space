"""The vitrine, carved plinth, inlaid ornaments and lift parallelogram."""

from math import cos, pi, sin, tau

from mathutils import Vector

from jeweller import (
    X, Y, Z, O, X_AXIS, Y_AXIS, origin, SPEC, plate, place, box, bezel, stone,
    lathe, ring, qy, qz, polar, rod, rail, tube, sphere, rivet, translate, turn,
    round_corners, disk, stroke, Polygon, path, sh,
)
from flower import leaf
from engraving import LETTERS, inscription


TOP = SPEC["cabinet"]["top"]
MID = -1.646
GALLERY = "Canopy"
BASE = "Cabinet"
STAND = "Bearings"
CY, CZ = SPEC["axes"]["Cylinder"]
BZ = SPEC["axes"]["Camshaft"][1]


def footprint(x, z, r=.154, c=.031):
    # The two angled cuts leave a short flat for the chased corner pieces.
    contour = Polygon([(x-r, z), (-x+r, z), (-x, z-r), (-x, -z+r),
                       (-x+r, -z), (x-r, -z), (x, -z+r), (x, z-r)])
    return contour.buffer(-c).buffer(c, quad_segs=4)


def horizontal(parent, name, mat, profile, lo, hi, bevel=0, edge=None):
    return place(plate(parent, name, mat, profile, lo, hi, bevel, edge), O, Y_AXIS)


def foot(sign, flank):
    centre = Vector((sign*1.867, SPEC["cabinet"]["bottom"], flank*.848))
    profile = [(0, 0), (.112, 0), (.126, .012), (.126, .021), (.119, .028),
               (.121, .036), (.151, .051), (.159, .069), (.159, .082),
               (.148, .102), (.123, .116), (.113, .127), (.152, .137),
               (.172, .146), (0, .146)]
    colors = ["Carbon", "Gold", "Honey", "Champagne", "Bronze", "Brass",
              "Brass", "Honey", "Brass", "Brass", "Gold", "Bronze", "Gold",
              "Gold", "Gold"]
    def flute(i, j, r, a):
        return r + (.005*cos(16*a) if 5 <= i <= 10 else 0)
    place(lathe(BASE, "Fluted bun foot", colors, profile, 48, pattern=flute), centre, Y_AXIS)
    bezel(BASE, "Foot liner", "Blue", centre, .145, .172, .14, .157, .004, 32, Y)


def cove():
    x = SPEC["cabinet"]["width"] / 2
    z = SPEC["cabinet"]["depth"] / 2
    for sign in (-1, 1):
        for flank in (-1, 1):
            foot(sign, flank)

    # The sounding board floats over a very shallow void. The flexible drive
    # runs below it, emerging through the brass eye at the rear.
    well = footprint(1.957, .952)
    for mat, inset, lo, hi, bevel, hollow in [
        ("Gold", .026, -1.799, -1.777, .005, False),
        ("Claret", 0, -1.777, -1.714, .019, False),
        ("Gold", .023, -1.714, -1.7, .003, False),
        ("Burl", .061, -1.7, -1.592, .009, True),
        ("Gold", .044, -1.592, -1.578, .004, True),
        ("Cherry", .022, -1.578, -1.54, .012, True),
        ("Brass", .017, -1.54, -1.521, .004, True),
        ("Gold", .028, -1.521, -1.508, .003, True),
    ]:
        layer = footprint(x-inset, z-inset)
        if hollow:
            layer -= well
        horizontal(BASE, "Stepped walnut plinth", mat, layer, lo, hi, bevel)
    for x in (-1.938, 1.938):
        for z in (-.746, .746):
            horizontal(BASE, "Soundboard support", "Burl",
                       disk((x, z), .067, 16), -1.715, -1.598, .004)


def ornaments():
    """Cut marquetry along all sides and raise the named enamel cartouche."""
    # A brass and a stained walnut line follow each other through the scroll.
    def ribbon(start, sweep, count, depth, side):
        step = sweep/count
        for i in range(count):
            direction = side * (-1 if i%2 else 1)
            center = start + step*(i+.5)
            curve = [(step*(j/18-.5), direction*.024*sin(j*tau/18)) for j in range(19)]
            contour = stroke(curve, .0075, 3)
            place(plate(BASE, "Ribbon stringing", "Honey", contour, depth, depth+.0042),
                  (center, MID, 0))
            for sign in (-1, 1):
                pts = path((.002, .012), ((.038, .054), (.113, .048), (step*.4, .032)),
                           ((.104, .038), (.061, .012), (.002, .012)))
                shape = Polygon(pts).simplify(.0014)
                shape = turn(shape, pi if sign == -1 else 0)
                place(plate(BASE, "Carved walnut leaflet", "Cherry", shape, depth, depth+.008, .002),
                      (center, MID, 0))
            stone(BASE, "Marquetry stud", "Gold", (center, MID, depth+.005), .012)
    ribbon(.461, 1.479, 4, 1.049, 1)
    ribbon(-1.94, 1.479, 4, 1.049, 1)

    for k in range(3):
        rotation = qy((k+1)*pi/2)
        depth = 2.159 if k != 1 else 1.049
        width = 1.821 if k != 1 else 3.96
        count = 6 if k != 1 else 12
        for i in range(count):
            u = (i+.5)/count
            centre = ((u-.5)*width, MID)
            leaflets = [(.011*sign, y*.028) for sign in (-1, 1) for y in (-1, 1)]
            leaflets = [(-.117, 0), leaflets[0], leaflets[2], (.117, 0), leaflets[3], leaflets[1]]
            glyph = translate(Polygon(leaflets)-disk(origin, .011, 12), *centre)
            place(plate(BASE, "Carved rosette", "Cherry", glyph, depth, depth+.009, .003), O, rotation)
            stone(BASE, "Small stud", "Honey", rotation @ Vector((*centre, depth)), .012, rotation@Z)

    # Keep the same handmade serif lettering as the watch.
    LETTERS["V"] = (Polygon([(.076, 1), (.213, 1), (.48, .153), (.792, 1),
                            (.849, 1), (.479, -.009), (.41, -.009)])
                    | box(0, .96, .319, 1) | box(.694, .96, .946, 1))
    outline = stroke([(-.332, MID), (.332, MID)], .159, 10)
    plate(BASE, "Chapter cartouche", "Gold", outline, 1.047, 1.078, .007, "Champagne")
    plate(BASE, "Enamel plaque", "Forest", outline.buffer(-.014), 1.078, 1.086, .002)
    glyphs = inscription("OPUS · VI", .073, (0, MID), spacing=.275)
    plate(BASE, "Cartouche lettering", "Champagne", glyphs, 1.086, 1.089)
    for sign in (-1, 1):
        rivet(BASE, (sign*.338, MID, 1.086), .017, Z, phase=.215*sign)


def baluster(x, z):
    centre = Vector((x, -1.521, z))
    profile = [(0, 0), (.087, 0), (.091, .038), (.084, .067),
               (.07, .082), (.071, .108), (.054, .143), (.043, .181),
               (.039, .733), (.044, .787), (.064, .813), (.068, .823),
               (.054, .863), (.066, .892), (.089, .928), (.091, .986), (0, .986)]
    colors = ["Brass", "Burl", "Gold", "Gold", "Blue", "Gold", "Honey", "Brass",
              "Honey", "Gold", "Gold", "Blue", "Brass", "Gold", "Burl", "Brass", "Brass"]
    place(lathe(GALLERY, "Gallery post", colors, profile, 32), centre, Y_AXIS)
    for j in range(6):
        u, v = polar(.04, tau*j/6)
        rod(GALLERY, "Reeding", "Gold", centre+Vector((u, .154, v)),
            centre+Vector((u, .752, v)), .0043, 6)
    bezel(GALLERY, "Capital", "Gold", centre, .061, .079, .888, .906, .003, 24, Y)
    top = Vector((x, TOP, z))
    bezel(GALLERY, "Jeweled cap", "Brass", top, 0, .073, -.009, .018, .004, 24, Y)
    bezel(GALLERY, "Setting", "Gold", top, .034, .052, .018, .032, .003, 24, Y)
    stone(GALLERY, "Carnelian", "Corundum", top+.032*Y, .041, Y)


def casing(data):
    # The case opens as one unit, leaving the transmission seated on the board.
    centre = Vector(data["lowerPin"])
    holes = disk((SPEC["spindleX"], -.6145), .044, 24) | disk((centre.x, .841), .04, 24)
    bed = footprint(1.957, .952) - holes
    horizontal(BASE, "Sound board", "Claret", bed, -1.594, -1.577, .004)
    # The steel and brass uprights seat in the upper veneer.
    horizontal(BASE, "Sound board veneer", "Burl", bed, -1.577, -1.519, .005)
    for x in (-2.067, 2.067):
        for z in (-1.018, 1.018):
            baluster(x, z)

    inner = footprint(1.982, .921, .135)
    cable = disk((centre.x, .837), .051, 28)
    for mat, x, z, a, b, r in [
        ("Gold", 2.181, 1.085, -.549, -.534, .003),
        ("Claret", 2.178, 1.083, -.534, -.474, .012),
        ("Brass", 2.2, 1.092, -.474, -.461, .003),
        ("Burl", 2.18, 1.08, -.461, -.438, .008),
        ("Gold", 2.153, 1.053, -.438, -.429, .003),
    ]:
        horizontal(GALLERY, "Top cornice", mat, footprint(x, z)-inner, a, b, r)
    opening = footprint(1.954, .893, .115)
    horizontal(GALLERY, "Gilt gallery liner", "Gold", inner-opening, -.49, -.441, .004)
    slot = translate(box(-.244, -.061, .223, .061), centre.x, -BZ)
    for x, radius in [(-1.634, .071), (1.361, .073)]:
        slot |= disk((x, -.338 if x < 0 else -BZ), radius, 28)
    for name, cam in data["cams"].items():
        if name != "Lift":
            slot |= disk((cam["x"], -BZ), .048, 24)
    horizontal("Glazing", "Sapphire deck", "Crystal", opening-slot-cable, -.489, -.472, .003)
    for sign in (-1, 1):
        # Small clearance for the glass to slip behind the turned corner columns.
        panel = box(-2.059, -1.509, 2.059, -.548)
        place(plate("Glazing", "Side light", "Crystal", panel, 1.042, 1.06, .004),
              O, qy(0 if sign == 1 else pi))
        panel = box(-1.505, -1.007, -.548, 1.007)
        if sign == 1:
            panel -= disk((CY, CZ), .082, 36)
        lo = 2.08 if sign == 1 else -2.098
        place(plate("Glazing", "End light", "Crystal", panel, lo, lo+.018, .004), O, X_AXIS)
    for mat, r0, r1, lo, hi in (
        ("Bronze", .054, .082, 2.071, 2.11),
        ("Gold", .054, .118, 2.11, 2.137),
        ("Brass", .054, .094, 2.137, 2.161),
    ):
        ring(GALLERY, "Key escutcheon", mat, (CY, CZ), r0, r1, lo, hi, .005, 44, axis="X")


def carriage(data):
    """Parallelogram lift with a concentric flexible spindle in the back pivot."""
    p = Vector(data["lowerPin"])
    x = p.x
    twin = SPEC["arm"]["twin"]
    span = data["armLength"]
    shoe = translate(box(-.112, .245, .16, .648), x, 0).buffer(.029)
    # The wheel passes through a relieved space in both glass and pedestal.
    wheel = box(x-.241, -BZ-.05, x+.212, -BZ+.05)
    for mat, a, b, inset, bevel in [
        ("Honey", -.472, -.428, 0, .007), ("Gold", -.428, -.416, .012, .003),
        ("Blue", -.416, -.401, .023, .003),
    ]:
        horizontal(STAND, "Carriage shoe", mat, shoe.buffer(-inset)-wheel, a, b, bevel)
    for z in (-.31, -.596):
        for sign in (-1, 1):
            rivet(STAND, (x+.021+sign*.098, -.401, z), .015, Y, .57*sign)

    for k, arm in enumerate(("Arm", "ReturnArm")):
        z = -.053*k
        radius = .031 if k == 0 else .02
        # Clipped corners, an undercut channel and the green enamel strip.
        body = stroke([(0, 0), (span, 0)], .051-.008*k)
        for i in (0, span):
            body |= disk((i, 0), radius+.016, 32)
            body -= disk((i, 0), radius, 28)
        for i in range(4):
            at = .132+i*(span-.264)/3
            body -= stroke([(at-.046, 0), (at+.046, 0)], .02-.003*k)
        plate(arm, "Chased parallel", "Gold", body, z-.013, z+.013, .003, "Champagne")
        for sign in (-1, 1):
            line = [(u, sign*(.018-.004*k), z+.013) for u in (.049, span-.049)]
            rod(arm, "Enamel race", "Forest", *line, .0041, 6)
        if k == 0:
            rod(arm, "Drive sleeve", "Bronze", (.035, 0, -.025), (span-.035, 0, -.025), .012, 10)

        # Front and rear pivots at the ends of each link.
        for parent, centre in ((STAND, p), ("Yoke", O)):
            axle = centre+X*(twin*k)
            if k == 1 or parent == "Yoke":
                bezel(parent, "Journal", "Steel", axle, 0, radius-.001, -.085, .023, .002, 18)
            bezel(parent, "End stone housing", "Gold", axle, 0, radius+.017,
                  .023, .037, .003, 24)
            bezel(parent, "Jewel seat", "Blue", axle, .011, radius+.007,
                  .037, .045, .002, 24)
            stone(parent, "Pivot jewel", "Corundum", axle+Z*.043, radius*.763)
            rivet(parent, axle-Z*.086, radius*.799, -Z, .733)

    upper = stroke([(0, 0), (twin, 0)], .066)
    upper |= disk(origin, .053, 24)
    for u, r in [(0, .032), (twin, .021)]:
        upper -= disk((u, 0), r, 24)
    plate("Yoke", "Saddle", "Honey", upper, -.104, -.076, .004, "Gold")
    # A gold-driven concentric journal passes from the yoke through the belly.
    bezel("Yoke", "Breast journal", "Gold", O, 0, .029, .041, .145, .002, 20)

    anchor = stroke([(x, p.y), (x+twin, p.y)], .083)
    anchor |= box(x-.047, -.409, x+twin+.036, -.369)
    anchor = round_corners(anchor, .011)
    anchor -= disk((x, p.y), .03, 32) | disk((x+twin, p.y), .021, 24)
    plate(STAND, "Shaft plate", "Brass", anchor, -.249, -.204, .005, "Gold")
    bezel(STAND, "Rear sleeve", "Bronze", (x, p.y, BZ), .029, .04, -.155, -.051, .004, 24)
    # Conduits along the rear edge carry the short cam strokes to their cables.
    channels = []
    for i, (name, cam) in enumerate(data["cams"].items()):
        if name == "Lift":
            continue
        foot = Vector((cam["x"], -.478, BZ))
        bezel(STAND, "Cable guide", "Bronze", foot, .016, .041, -.011, .046, .004, 20, Y)
        bezel(STAND, "Ram cap", "Gold", foot, 0, .034, .046, .061, .003, 20, Y)
        start = foot+Y*.056
        if name == "Bloom":
            channels.append([start, start+Vector((.025, .021, -.009)),
                             (1.317, -.414, BZ-.073), (1.361, -.392, BZ)])
            continue
        row = -.612-.046*i
        channels.append([start, start+Vector((0, .021, -.028)), (start.x, -.401, row+.023),
                         (start.x+(.029 if start.x < x else -.029), -.396, row),
                         (x, -.394, row), (x, p.y, BZ-.107)])
    for channel in channels:
        tube(STAND, "Control cable sheath", "Bronze", channel, .013, 10)


def perch():
    group = "Perch"
    root = Vector((-1.634, -.469, .338))
    spring = root+Vector((.025, .355, -.02))
    last = Vector((-1.157, .003, .235))
    branch = last+Vector((-.273, -.006, .041))
    def curve(u):
        return (1-u)**3*root+3*u*(1-u)**2*spring+3*u*u*(1-u)*branch+u**3*last
    rail(group, "Spur", "Bronze", curve, .028, 26, 12)
    for k in range(3):
        def gild(u):
            tangent = (curve(u+.001)-curve(u)).normalized()
            lateral = tangent.cross(Z).normalized()
            a = u*tau*1.02 + k*tau/3
            return curve(u)+.028*(cos(a)*lateral+sin(a)*tangent.cross(lateral))
        rail(group, "Wirework", "Gold", gild, .0044, 36, 6)
    for lo, hi, radius, mat in ((-.003, .027, .122, "Gold"), (.027, .067, .095, "Honey"),
                                   (.067, .112, .061, "Blue"), (.112, .133, .068, "Gold")):
        bezel(group, "Perch mount", mat, root, .026, radius, lo, hi, .005, 24, Y)
    bezel(group, "Perch", "Gold", last, 0, .0155, -.374, .018, .004, 24)
    for sign in (-1, 1):
        end = last if sign == 1 else last-.374*Z
        bezel(group, "Spur cap", "Gold", end, 0, .033, -.012, .021, .004, 24, Z*sign)
        stone(group, "Spur stone", "Corundum", end+sign*.021*Z, .021, Z*sign)
    leaf(group, curve(.34), (.416, -.144, .389), (.15, .84, .452), .084)


def build(data):
    cove()
    ornaments()
    casing(data)
    carriage(data)
    perch()

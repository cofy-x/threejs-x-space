"""The openwork breast, layered contour feathers, articulated beak and remiges."""

from math import atan2, cos, pi, sin, sqrt, tau
from mathutils import Vector

from jeweller import (
    SPEC, X, Y, Z, O, origin, qx, qy, qz, place, orient, plate, ring, rod, disk, lathe, loft,
    stone, sphere, rivet, patch, rail, tube, path, stroke, polar, bezel, fillet, turn, pierce,
    profile, round_corners, Polygon, sh,
)


NECK = Vector(SPEC["body"]["neck"])
WING = Vector(SPEC["body"]["wing"])
SADDLE = Vector(SPEC["body"]["pin"])
HEART = Vector((-.012, -.084, 0))
PORT = .165


def sweep(t):
    return min(1, max(0, t))


def smooth(t):
    t = sweep(t)
    return t*t*(3-2*t)


def silhouette(x):
    """A broad keel and rounded breast tapering towards the tail ferrule."""
    u = sweep((x+.621)/1.107)
    r = .081 + .116*u + .17 * max(0, sin(pi * u**1.39))**.92
    y = -.014 - .021 * sin(pi*u)**2 + .067 * smooth((u-.74)/.26)
    return y, r, r * (.86 + .087 * sin(pi*u))


def head_outline(x):
    t = sweep((x+.113)/.492)
    r = .247 * sqrt(max(.009, 1-(2*t-1)**2))
    return .026 + .008 * (1-t), r * .969, r * .915


def contour(x, a, h=0, head=False):
    y, high, wide = head_outline(x) if head else silhouette(x)
    return Vector((x, y + cos(a)*(high+h), sin(a)*(wide+h)))


def cover(parent, x, a, length, half, material, *, head=False, phase=0, accent=False):
    # Every end is rounded in both directions. Adjacent vanes nest like scales.
    def form(u, v, w):
        width = half * (.139 + .844 * max(0, sin(pi * sweep(u)**1.57))**.413)
        point = x - length * u
        arch = .0054 * (1-v*v) * sin(pi*u)
        tilt = .0023 * v * sin(phase)
        height = .0021 + .018*u + arch + .0045*w + tilt
        return contour(point, a + v*width + .012*u*sin(phase), height, head)

    patch(parent, "Enamel covert", material, form, 10, 6,
          edge="Gold" if accent else ("Brass" if head else "Forest"), sharp=1.24, bevel=accent)
    if accent:
        fillet(parent, "Chased quill", "Champagne", lambda u: form(u, 0, 1.16),
               .15, .885, .00175, 7, 5)


def plumage():
    for row, x in enumerate([-.453, -.358, -.267, -.173, -.079, .015, .107, .194, .272, .34, .401]):
        _, high, wide = silhouette(x-.071)
        count = int((high+wide) * pi / .083)
        length = min(.169, x+.589) if row < 8 else .135
        for i in range(count):
            a = (i + .5*(row%2))*tau/count
            point = contour(x-length*.52, a)
            # The two inspection lights and wing roots pierce the skin.
            samples = (contour(x-length*u, a+v*2.7/count) for u in (0, .5, 1) for v in (-1, 0, 1))
            if any((p.xy-HEART.xy).length < .191 and abs(p.z) > .096 for p in samples):
                continue
            actual = length
            if (point.xy - WING.xy).length < .091 and abs(sin(a)) > .64:
                continue
            if row < 2:
                color = "Kingfisher" if i % 3 else "Violet"
            elif cos(a) > .46:
                color = "Peacock" if (i+row)%3 else "Jade"
            elif row > 7:
                color = "Jade" if i % 3 else "Verde"
            else:
                color = "Verde" if i % 3 else "Peacock"
            cover("Body", x, a, actual, 3.23/count, color, phase=1.171*i + .58*row,
                  accent=(i + 3*row)%4 == 1)


def chest():
    # Through-bore the two windows. The sunk gear train can be viewed from both sides.
    shell = loft("Body", "Pierced emerald mantle", "Forest",
                 lambda u, a: contour(-.621 + u*1.023, a), 36, 68)
    cutter = ring("Body", "Window drill", "Carbon", tuple(HEART.xy), 0, PORT, -.5, .5, 0, 88)
    cutter["tool"] = True
    cutter.hide_render = True
    cutter.hide_set(True)
    cut = shell.modifiers.new("Two-sided regulator window", "BOOLEAN")
    cut.object = cutter
    cut.operation = "DIFFERENCE"
    cut.solver = "EXACT"
    plumage()
    bezel("Body", "Saddle", "Gold", SADDLE, .03, .062, -.022, .076, .005, 28)
    # The rising tail track presses the friction annulus onto the input face.
    bezel("Clutch", "Sliding friction disc", "Blue", O, .03, .066, -.008, .006, .002, 28)
    bezel("Clutch", "Working face", "Gold", O, .036, .061, .006, .011, .001, 28)
    bezel("Body", "Clutch ring", "Bronze", SADDLE, .03, .062, .117, .129, .002, 28)
    for j in range(4):
        bezel("Clutch", "Facing rivet", "Gold", (*polar(.046, tau*j/4), 0), 0, .005,
              -.011, -.008, .0005, 12)
    bezel("Body", "Central post", "Blue", HEART, .018, .031, -.129, .129, .002)
    bezel("Body", "Inner shade", "Carbon", HEART, .031, PORT, -.101, .101, .003, 60)

    for side, sign in (("Right", 1), ("Left", -1)):
        axis = Z * sign
        # Recess the top and bottom edges into the chest. Leave room for the crank inside.
        bezel("Body", "Deep gallery", "Bronze", HEART, .16, .179, .207, .292, .003, 68, axis)
        bezel("Body", "Ogee window", "Gold", HEART, .152, .186, .287, .312, .007, 68, axis)
        bezel("Body", "Azure gasket", "Blue", HEART, .156, .173, .312, .318, .0015, 64, axis)
        for j in range(12):
            point = Vector((*polar(.164, j*tau/12), .319*sign)) + HEART
            if j%3 == 0:
                rivet("Body", point, .009, axis, phase=.67*j, color="Champagne")
            else:
                sphere("Body", "Seed pearl", "Ivory", point, .0059, 8, 5)
        chord = stroke([(-.151, -.021), (-.089, .004), (0, 0), (.088, -.004), (.151, .021)], .024)
        chord = (chord | disk(origin, .041, 24)) - disk(origin, .012, 16)
        place(plate("Body", "Filigree bearing bridge", "Gold", chord, .306, .32, .0025, "Champagne"),
              HEART, orient(axis) @ qz(-.73))
        bezel("Body", "Chaton", "Champagne", HEART, .016, .028, .32, .328, .002, 20, axis)
        stone("Body", "Breast jewel", "Corundum", HEART + axis*.327, .0198, axis, 12)
        # A pocket behind the bezel clears the fork as well as the pin's
        # complete travel through the straight slot in the rear guide.
        low, high = sorted((.155*sign, .206*sign))
        pocket = stroke([(.014, .13), (.144, .147)], .184, 9)
        pocket |= stroke([(.017, -.006), (.017, .18)], .072)
        punch = plate("Body", "Rocker pocket", "Carbon", pocket, low, high)
        punch["tool"] = True
        punch.hide_render = True
        punch.hide_set(True)
        guide = shell.modifiers.new(side+" crosshead clearance", "BOOLEAN")
        guide.object = punch
        guide.operation = "DIFFERENCE"
        guide.solver = "EXACT"
        guide_plate = stroke([(.017, -.001), (.017, .15)], .035)
        guide_plate -= stroke([(.017, -.001), (.017, .15)], .014)
        low, high = sorted((.157*sign, .164*sign))
        plate("Body", "Straight guide", "Brass", guide_plate, low, high, .001)
        bezel("Slider"+side, "Guide pin", "Blue", O, 0, .006, -.023, .007, .001, 16, axis)
        rod("Slider"+side, "Crosshead", "Mirror", O, (0, SPEC["body"]["crosshead"]+.004, 0), .0059, 10)
        bezel("Slider"+side, "Little end", "Champagne", O, .0055, .015, -.009, .009, .002, 16)
        rod("Piston"+side, "Heart link", "Gold", O, Y, .007, 8)
        rocker = "Rocker"+side
        drive = stroke([(-.162, 0), (0, 0)], .031) | disk(origin, .026, 24)
        drive -= stroke([(-.159, 0), (-.112, 0)], .014) | disk(origin, .01, 16)
        plate(rocker, "Slotted shoulder rocker", "Gold", drive, -.005, .005, .001)
        pin = (0, SPEC["body"]["crosshead"], 0)
        bezel("Slider"+side, "Driving pin", "Blue", pin, 0, .006, 0, .024, .001, 16, axis)
        fulcrum = Vector(SPEC["body"]["rocker"])
        fulcrum.z *= sign
        bezel("Body", "Rocking pin", "Steel", fulcrum, 0, .009, -.013, .039, .001, 18, axis)
        shoulder = Vector((WING.x, WING.y, sign*WING.z))
        bezel("Body", "Axillary pivot", "Brass", shoulder,
              .02, .054, -.094, -.043, .005, 28, axis)
        bezel("Body", "Shoulder pedestal", "Verde", shoulder, .02, .064, -.174, -.095, .006, 28, axis)
        bezel("Body", "Shoulder bearing", "Champagne", shoulder, .02, .067, -.119, -.109, .002, 28, axis)
        bezel("Body", "Wing pin", "Mirror", shoulder, 0, .018, -.173, 0, .002, 18, axis)
        sphere("Body", "Shoulder globe", "Gold", shoulder, .045, 20, 10)
        arm = Vector((-.598, .018, 0))
        if sign > 0:
            bezel("Body", "Fan hinge", "Brass", arm, .023, .049, -.102, .102, .004, 24, axis=Z)
        rivet("Body", arm+axis*.102, .027, axis, phase=.73)

    module = 2*.173/48
    for key, teeth, phase in (("Heart", 36, pi), ("Pinion", 12, pi/12)):
        hole = .017 if key == "Heart" else .009
        wheel = profile(teeth, 12, module, phase) - disk(origin, hole, 24)
        wheel = pierce(wheel, .102, .034, 6, width=.168, tilt=.146) if teeth == 36 else wheel
        for sign in (-1, 1):
            low, high = sorted((.131*sign, .154*sign))
            plate(key, "Clockwork", "Honey" if teeth == 36 else "Steel",
                  wheel, low, high, .0011, "Champagne" if teeth == 36 else "Mirror")
            if teeth == 36:
                bezel(key, "Eccentric", "Gold", (.061, 0, sign*.15), 0, .011, 0, .039, .002, 16, Z*sign)
                bezel(key, "Orbital track", "Gold", O, .105, .11, low-.002, high+.002, .001, 52)
        bezel(key, "Staff", "Mirror", O, 0, hole, -.168, .168, .002, 24)

    for x, depth, radius in ((.385, .044, .217), (.428, .038, .181)):
        bezel("Body", "Neck collar", "Gold", (x, .042, 0), .1, radius, 0, depth, .006, 52, X)
    sphere("Body", "Neck joint", "Bronze", NECK, .16, 24, 14)


def face():
    parent = "Head"
    loft(parent, "Emerald casque", "Verde", lambda u, a: contour(-.113+.492*u, a, 0, True), 32, 48)
    for row, x in enumerate([.005, .054, .106, .158, .21, .261, .308, .352]):
        length = min(.099, x+.083)
        count = [13, 17, 20, 22, 20, 18, 16, 12][row]
        for i in range(count):
            a = (i + .5*(row%2))*tau/count
            point = contour(x-length*.5, a, 0, True)
            if abs(sin(a)) > .49 and ((point.xy - Vector((.215, .075))).length < .124 or 1.65 < a < 1.995 or 1.65 < tau-a < 1.995):
                continue
            if cos(a) > .55:
                color = ["Violet", "Kingfisher", "Kingfisher", "Peacock", "Peacock", "Jade", "Verde", "Jade"][row]
            elif cos(a) < -.3:
                color = "Jade" if (i+row)%3 else "Peacock"
            else:
                color = "Verde"
            cover(parent, x, a, length, 3.25/count, color, head=True,
                  phase=.716*i, accent=(i+2*row)%4 == 0)
    for sign in (-1, 1):
        direction = Vector((.318, .158, sign)).normalized()
        point = Vector((.218, .075, sign*.204))
        # Dark cornea over a brilliant setting, slightly canted towards the bill.
        bezel(parent, "Eyelid", "Ebonite", point, 0, .076, -.018, .014, .004, 44, direction)
        bezel(parent, "Eyelid wire", "Champagne", point, .055, .07, .012, .026, .005, 44, direction)
        bezel(parent, "Iris", "Bronze", point, .044, .0565, .024, .037, .004, 44, direction)
        eye = point + direction*.032
        sphere(parent, "Black opal", "Onyx", eye, .0498, 36, 20, (1, 1, .803), orient(direction))
        # A fine ring of bead setting hooks and two intentional diamond points.
        for j in range(8):
            a = j*tau/8 + .284
            stud = point + orient(direction) @ Vector((*polar(.0618, a), .026))
            sphere(parent, "Eyelid bead", "Gold", stud, .0054, 9, 5)
        glint = Vector((-.012, .024, .038*sign))
        stone(parent, "Eye light", "Mirror", eye+glint, .0079, glint.normalized(), 8)
        brow = []
        for k in range(19):
            u = k/18
            x = .009 + .337*u
            y = .123 + .053*sin(pi*u) - .046*u
            level, high, wide = head_outline(x)
            z = wide * sqrt(max(.06, 1-((y-level)/high)**2))
            brow.append((x, y, sign*(z+.015)))
        tube(parent, "Chased eyebrow", "Gold", brow, .007, 8)
        def cheek(u, v, h):
            width = .027 + .157*max(0, sin(pi*u))**.71
            return contour(.311 - u*.332, sign*(1.749 + .233*sin(pi*u) + v*width),
                           .021 + h*.007, True)
        patch(parent, "Enamel cheek", "Peacock", cheek, 18, 4, "Champagne", bevel=True)
        for edge in (-1, 1):
            fillet(parent, "Cheek wire", "Champagne", lambda u: cheek(u, edge, 1),
                   .005, .995, .0031, 20)
        for i in range(4):
            pt = cheek(.482+i*.107, 0, 1)
            sphere(parent, "Nape pin", "Ivory", pt, .0086-i*.001, 10, 6)

    # The upper and lower mandibles have independent taper and a visible parting line.
    def bill(u, a):
        x = .307 + .768*u
        y = .016+.042*(1-u)+.018*sin(pi*u)
        radius = .0034 + .046*(1-u)**1.32 + .012*max(0, 1-10*u)
        return (x, y + cos(a)*radius, sin(a)*radius*1.086)

    loft(parent, "Needle bill", "Gold", bill, 33, 28, sharp=.75)
    for sign in (-1, 1):
        def edge(u):
            x, y, z = bill(u, sign*pi/2)
            return x, y-.003, z
        fillet(parent, "Bill opening", "Ebonite", edge, .041, .986, .0025, 32, 6)
        sphere(parent, "Nostril", "Ebonite", (.417, .083, .036*sign), .011,
               12, 6, (1.47, .52, .61), qx(sign*.53))
    bezel(parent, "Bill ferrule", "Champagne", (.353, .056, 0),
          .038, .058, -.019, .027, .006, 32, X)


def feet():
    # The talons curve around a short bar at rest and retract before the lift.
    for side in ("Right", "Left"):
        parent = "Foot" + side
        ankle = Vector((-.022, -.094, 0))
        toe = Vector((.012, -.141, 0))
        rod(parent, "Tibia", "Bronze", O, ankle, .018, 12)
        rod(parent, "Tarsus", "Gold", ankle, toe, .013, 12)
        bezel(parent, "Heel", "Champagne", ankle, 0, .022, -.019, .019, .002, 16)
        for j in range(4):
            sign = 1 if j else -1
            z = -.029+.019*j
            points = [(.012+.031*sign*sin(pi*.77*k/14), -.172+.031*cos(pi*.77*k/14), z)
                      for k in range(15)]
            tube(parent, "Talon", "Gold", points, .0053, 7)
        bezel(parent, "Toe cluster", "Brass", toe, 0, .0088, -.035, .035, .001, 16)


def vane(parent, label, color, start, rotation, length, width, sign, bend, layer=0, detail=True):
    """A tapered metal foil with an embossed rachis and a raised gold return."""
    base = Vector(start)

    def face(u, v, h):
        arc = sin(pi*sweep(u))
        chord = width * (.055 + .98*max(0, sin(pi*sweep(u)**1.18))**.59)
        # Narrow leading vane and broader trailing vane.
        spread = chord * v * (.785 if v > 0 else 1.155)
        x = length*u - .021 * v*v * arc
        y = bend * arc * (.55 + .8*u) + spread
        z = sign*(layer + (h - .5)*.0064 + .032*arc*length + spread*u*.145
                  + .0048*(1-v*v)*arc + .0032*arc*(1-abs(v))**4)
        return base + rotation @ Vector((x, y, z))

    patch(parent, label, color, face, 22 if detail else 13, 6 if detail else 4,
          edge="Gold", sharp=1.129, bevel=detail)
    if detail:
        # The wire dies away before the fragile tip.
        fillet(parent, "Gold rachis", "Champagne", lambda u: face(u, 0, 1.06), .012, .935, .0035, 24)
        fillet(parent, "Rachis return", "Gold", lambda u: face(u, 0, -.02), .011, .827, .0025, 17, 5)
        # Delicate diagonal enamel breaks follow the iridescent barb texture.
        for i in (2, 5):
            def break_line(u):
                return face(.113*i + u*.125, -.09 - u*.881, 1.024)
            fillet(parent, "Barb inlay", "Gold", break_line, .01, .986, .0016, 7, 5)
    else:
        fillet(parent, "Cover feather shaft", "Gold", lambda u: face(u, 0, 1), .04, .826, .0024, 12, 5)
    return face


def wings():
    lengths = [1.268, 1.25, 1.186, 1.097, .975, .861, .732, .617, .499, .39]
    widths = [.065, .086, .089, .09, .094, .1, .099, .101, .098, .096]
    angles = [.082, -.012, -.11, -.217, -.328, -.45, -.589, -.75, -.919, -1.136]
    colors = ["Peacock", "Kingfisher", "Kingfisher", "Violet", "Kingfisher",
              "Peacock", "Kingfisher", "Violet", "Peacock", "Jade"]
    for side, sign in (("Right", -1), ("Left", 1)):
        p = "Wing"+side
        wrist = "Wrist"+side
        direction = Z*sign
        joint = Vector(SPEC["body"]["hinge"])
        # The forearm forks into two shaped rails at a bore through the wrist.
        long_rail = Polygon(path((-.029, .047),
            ((.098, .139), (.224, .125), (.394, .054)), (.385, -.047),
            ((.234, .019), (.122, .028), (.011, -.069))))
        aperture = Polygon(path((.084, .056), ((.148, .092), (.216, .087), (.318, .051)),
                                ((.203, .069), (.141, .055), (.084, .026))))
        long_rail |= disk(origin, .073, 36)
        long_rail |= disk(tuple(joint.xy), .059, 28)
        long_rail -= aperture | disk(origin, .029, 24) | disk(tuple(joint.xy), .022, 24)
        long_rail = round_corners(long_rail, .003)
        front = sorted((.037*sign, .058*sign))
        plate(p, "Pierced radius", "Gold", long_rail, *front, .0047, "Champagne")
        rod(p, "Ulna", "Gold", (.026, -.044, .038*sign), (.376, -.042, .038*sign), .012, 14)
        for pt, r, f in ((O, .061, .4), (joint, .049, 1.23)):
            bezel(p, "Axle", "Mirror", pt, 0, r*.45, -.064, .07, .0032, 20)
            bezel(p, "Sapphire pivot", "Blue", pt, r*.27, r, .059, .068, .0021, 24, direction)
            bezel(p, "Gem seat", "Champagne", pt, r*.227, r*.736, .068, .076, .002, 24, direction)
            stone(p, "Wing pivot jewel", "Corundum", pt + direction*.076, r*.54, direction, 12, f)
        for j in range(5):
            at = Vector((.092 + .046*j, .031+.027*sin(pi*(j+.4)/5), sign*.058))
            sphere(p, "Pavé", "Ivory", at, .0096, 9, 5)
        # Six short secondaries fall away from the forearm.
        for j in range(6):
            start = Vector((.037+.049*j, -.008, -.011*sign))
            color = ["Jade", "Peacock", "Peacock", "Kingfisher", "Violet", "Kingfisher"][j]
            vane(p, "Secondary", color, start, qz(-1.432 + .065*j),
                 .203 + .037*j, .066, sign, -.023, layer=.007*j, detail=False)

        bezel(wrist, "Wrist flange", "Gold", O, .018, .085, -.044, -.032, .003, 32, direction)
        # A stepped fan. Three coupled segments open in sequence.
        for i, (length, width, angle, material) in enumerate(zip(lengths, widths, angles, colors)):
            index = 0 if i < 3 else 1 if i < 7 else 2
            frame = "Plume" + side + str(index)
            start = Vector((.019 - i*.004, .021 - .006*i, 0))
            face = vane(frame, "Primary "+str(i+1), material, start, qz(angle), length, width,
                        sign, -.041*length, layer=.0112*(3-i))
            if i % 2 == 0:
                stud = face(.068, 0, 1)
                sphere(frame, "Root rivet", "Gold", stud, .01, 10, 5)
        # Rows of smaller coverts lock into the leading edge.
        for j in range(8):
            start = Vector((.058, -.054*j/7, sign*.047))
            yaw = .153 - .172*j
            color = ["Jade", "Peacock", "Jade", "Peacock"][j%4]
            vane(wrist, "Greater covert", color, start, qz(yaw),
                 .496 - .038*j, .061, sign, -.026, layer=.009*(2-j), detail=False)
        # Gold chased running ribs follow the first feather's leading edge.
        rail(wrist, "Leading edge", "Gold",
             lambda u: (.055+.411*u, .05+.047*u+.014*sin(pi*u), sign*(.061+.011*sin(pi*u))),
             .008, 16, 8)
        for j in range(4):
            point = (.095+.047*j, .052+.041*j/4, sign*.071)
            sphere(wrist, "Leading bead", "Champagne", point, .0113, 10, 5)


def fan():
    bezel("Tail", "Fan spindle", "Blue", O, 0, .0225, -.156, .156, .002, 24)
    bezel("Tail", "Fan arbor", "Mirror", O, 0, .014, -.061, .018, .002, 24, Y)
    bezel("Tail", "Fan return wheel", "Gold", O, .015, .056, -.059, -.039, .003, 24, Y)
    # A short counterweight balances the moment of the extended vanes.
    rod("Tail", "Weight arm", "Brass", (0, -.045, 0), (.134, -.104, 0), .013, 12)
    bezel("Tail", "Counterpoise", "Gold", (.134, -.104, 0), 0, .029, -.052, .052, .004, 24)
    for sign in (-1, 1):
        rivet("Tail", (.134, -.104, .052*sign), .016, Z*sign, .54)
    for i in range(5):
        for j in (0, 1):
            index = 2*i+j
            at = Vector((0, -.004*j, (index-4.5)*.0196))
            orientation = qy((j-.5)*.081) @ qx(-pi/2) @ qz(pi)
            color = ["Violet", "Kingfisher", "Peacock", "Jade", "Peacock"]
            u = abs(index-4.5)/4.5
            frame = "TailFan"+str(i)
            length = .606 + .193*u
            face = vane(frame, "Rectrix", color[i], at, orientation, length,
                        .066, 1, .006*(i-2), layer=.0059*index)
            for side in (-1, 1):
                fillet(frame, "Tail terminal", "Gold",
                       lambda s: face(.81 + abs(s)*.066, s, 1.1 if side > 0 else -.1),
                       -.89, .89, .0034, 10)
        bezel(frame, "Indexed collar", "Gold", O, .0145, .029, -.0028, .0028, .0008, 20, Y)
        for at in (2*i-4.5, 2*i-3.5):
            rod(frame, "Fan clevis", "Gold", (-.018, 0, 0), (-.027, 0, at*.0196), .004, 8)


def build(data):
    chest()
    face()
    feet()
    wings()
    fan()

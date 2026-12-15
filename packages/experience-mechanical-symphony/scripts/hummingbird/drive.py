"""Hand winding, cylinder, comb, compound drive, cams and speed regulator."""

from math import acos, atan2, cos, hypot, pi, sin, tau
from mathutils import Vector

from jeweller import (
    O, X, Y, Z, X_AXIS, SPEC, origin, orient, place, qx, qy, qz, bezel, stone, rod, tube, sphere,
    rivet, fillet, rail, lathe, ring, mesh, patch, plate, turn, translate, disk, box, path,
    round_corners, stroke, profile, pierce, Polygon, sh, polar,
)


AXES = SPEC["axes"]
CY, CZ = AXES["Cylinder"]
BZ = AXES["Camshaft"][1]
FAST = AXES["Countershaft"][1]


def turn_plate(parent, name, material, shape, x, thickness, bevel, edge=None):
    return place(plate(parent, name, material, shape, x-thickness/2, x+thickness/2,
                       bevel, edge), O, X_AXIS)


def pair_layout():
    for first, second, n, m, x in SPEC["pairs"]:
        y0, z0 = AXES[first]
        y1, z1 = AXES[second]
        heading = atan2(z1-z0, y1-y0)
        modulus = 2*hypot(y1-y0, z1-z0) / (n+m)
        smallest = min(n, m, 32)
        yield first, n, heading, modulus, smallest, x
        yield second, m, heading + pi + pi/m, modulus, smallest, x


def wheels():
    for name, n, zero, modulus, cutter, x in pair_layout():
        radius = n*modulus/2
        pinion = n <= 16
        tooth = profile(n, cutter, modulus, zero)
        bore = .028 if x < 0 else .043
        tooth -= disk(origin, bore, 28)
        if not pinion:
            hub = max(bore+.024, radius*.237)
            rim = radius-2.34*modulus
            tooth = pierce(tooth, rim, hub, 6 if n >= 40 else 5, .19, tilt=.149)
        thickness = .048 if pinion else .039
        turn_plate(name, f"Wheel with {n} teeth", "Steel" if pinion else "Honey",
                   tooth, x, thickness, .118*modulus, "Mirror" if pinion else "Gold")
        ring(name, "Boss", "Gold" if pinion else "Brass", origin, bore,
             min(radius*.755, bore+.027), x-.042, x+(.023 if name == "Takeoff" and pinion else .042), .003, 24, axis="X")
        if pinion:
            continue
        for sign in (-1, 1):
            centre = (x+sign*thickness/2, 0, 0)
            bezel(name, "Turned rim", "Champagne", centre, radius-2.04*modulus,
                  radius-1.57*modulus, 0, .004, .001, 60, X*sign)
            bezel(name, "Oil thrower", "Blue", centre, bore+.023,
                  bore+.031, 0, .004, .001, 20, X*sign)

    # The left drive alternates between a pair of parallel compound shafts.
    for p, start, end, r in [
        ("Cylinder", -1.149, 1.217, .0278), ("Camshaft", -1.601, 1.51, .0427),
        ("Countershaft", -1.324, -.933, .0278), ("Intermediate", -1.541, -1.151, .0278),
        ("Takeoff", -1.771, -1.43, .0278), ("Takeoff", -1.43, -1.368, .0096),
        ("Takeoff", -1.368, -1.326, .0278), ("Regulator", -1.924, -1.543, .0278),
    ]:
        ring(p, "Countershaft", "Steel", origin, 0, r, start, end, .003, 24, axis="X")
    ring("Cylinder", "Drive sleeve", "Steel", origin, .028, .0429, .954, 1.144, .003, 24, axis="X")


def mainspring():
    spec = SPEC["motor"]
    turns = spec["turns"] + 2
    width = spec["outer"] - spec["inner"]
    shift = 6 * (spec["integral"]/turns - spec["inner"] - width/2)
    vertices, faces = [], []
    segments = 960
    for i in range(segments+1):
        u = i/segments
        centre = spec["inner"] + u*(width + shift*(1-u))
        a = spec["angle"] + tau*turns*(1-u)
        for j in range(4):
            r = centre + (.5 if j in (1, 2) else -.5)*spec["gauge"]
            vertices.append((spec["z0"] if j < 2 else spec["z1"], r*sin(a), r*cos(a)))
        if i:
            base = (i-1)*4
            for j in range(4):
                a, b = base+j, base+(j+1)%4
                faces.append((a, a+4, b+4, b))
    end = segments*4
    faces.extend([(0, 1, 2, 3), (end+3, end+2, end+1, end)])
    mesh("Coil", "Mainspring", "Steel", vertices, faces, sharp=.648)


def barrel():
    p = "Barrel"
    ring(p, "Outer barrel pivot", "Steel", origin, .032, .043, 1.271, 1.416, .002, 32, axis="X")
    ring(p, "Bottom plate", "Brass", origin, .037, .352, 1.411, 1.442, .008, 80, axis="X")
    ring(p, "Spring housing", "Honey", origin, .32, .348, 1.441, 1.779, .006, 92, axis="X")
    for x in (1.451, 1.593, 1.732):
        ring(p, "Barrel hoop", "Gold", origin, .348, .357, x, x+.018, .003, 88, axis="X")
    cap = pierce(disk(origin, .364, 88), .317, .076, 5, .14, tilt=.16)-disk(origin, .036, 24)
    turn_plate(p, "Pierced spring keeper", "Brass", cap, 1.794, .036, .005, "Champagne")
    for j in range(5):
        pt = (1.812, *polar(.333, tau*j/5+.16))
        rivet(p, pt, .018, X, .55*j)
    ring(p, "Outer hook", "Gold", (.315, 0), 0, .0048, 1.441, 1.776, .001, 12, axis="X")
    mainspring()
    ring("Key", "Arbor", "Steel", origin, 0, .0315, 1.264, 2.369, .004, 32, axis="X")
    ring("Key", "Mainspring collet", "Blue", origin, .0315, .065, 1.443, 1.775, .003, 34, axis="X")

    # Cut each tooth from the swept tip of the oscillating click.
    pivot = Vector((-.193, .293))
    tip = Vector((.162, -.041))
    outline = []
    for j in range(36):
        for i in range(19):
            u = i/19
            def ease(v):
                x = max(0, min(1, v))
                return x*x*(3-2*x)
            angle = .102*ease(u/.84)*(1-ease((u-.9)/.1))
            y = pivot.x + tip.x*cos(angle) - tip.y*sin(angle)
            z = pivot.y + tip.x*sin(angle) + tip.y*cos(angle)
            outline.append(polar(hypot(y, z)-.00035, atan2(z, y) + (j+u)*tau/36))
    ratchet = pierce(Polygon(outline), .229, .058, 5, .15, .233) - disk(origin, .032, 24)
    turn_plate("Key", "Arbor ratchet", "Steel", ratchet, 1.866, .033, .0012, "Mirror")
    pawl = Polygon(path((-.028, -.016), (.017, -.037), (.124, -.029), (.162, -.041), (.142, -.014),
                         (.081, -.009), ((.034, .014), (-.015, .058), (-.033, .022))))
    pawl -= disk(origin, .013, 20)
    turn_plate("Click", "Click", "Blue", pawl, 1.866, .03, .002, "Mirror")
    anchor = (1.885, CY+pivot.x, CZ+pivot.y)
    bezel("Bearings", "Pawl pivot", "Gold", anchor, 0, .0125, -.057, .032, .002, 16, X)
    rivet("Bearings", anchor, .023, X, .33)

    for x0, x1, bore, radius, finish in (
        (1.812, 1.849, .032, .057, "Brass"),
        (1.883, 1.916, .032, .073, "Gold"),
        (1.947, 2.198, .034, .051, "Bronze"),
        (2.199, 2.25, .033, .117, "Gold"),
        (2.253, 2.274, .033, .093, "Ebonite"),
        (2.275, 2.329, .032, .101, "Champagne"),
    ):
        ring("Key", "Key shoulder", finish, origin, bore, radius, x0, x1, .006, 32, axis="X")

    # Double bow, pierced for a thumb and finger.
    handle = stroke([(2.331, 0), (2.493, 0)], .124)
    for sign in (-1, 1):
        center = (2.541, sign*.129)
        handle |= disk(center, .175, 48)
        handle -= disk(center, .112, 40)
    handle = round_corners(handle, .006)
    key = plate("Key", "Pierced winding key", "Honey", handle, -.035, .035, .012, "Champagne")
    place(key, O, qx(.264))
    for sign in (-1, 1):
        pt = qx(.264) @ Vector((2.487, 0, sign*.035))
        normal = qx(.264) @ (Z*sign)
        bezel("Key", "Bow mount", "Blue", pt, .009, .027, 0, .011, .002, 16, normal)
        stone("Key", "Bow jewel", "Corundum", pt+normal*.011, .018, normal, 10)


def music(data):
    p = "Cylinder"
    radius = SPEC["drum"]["surface"]
    ring(p, "Pinned drum", "Honey", origin, .282, radius, -.761, .761, .005, 160, axis="X")
    for sign in (-1, 1):
        for lo, hi, r0, r, mat in ((.762, .792, .028, .324, "Brass"), (.792, .806, .225, .311, "Gold"),
                                    (.806, .816, .258, .301, "Blue"), (.791, .841, .028, .092, "Gold"),
                                    (.831, .873, .028, .062, "Steel")):
            x0, x1 = sorted((sign*lo, sign*hi))
            ring(p, "Cylinder cheek", mat, origin, r0, r, x0, x1, .002, 68, axis="X")
        for i in range(6):
            rivet(p, (sign*.793, *polar(.187, i*tau/6)), .016, X*sign, .517*i)
    for lane in range(9):
        x = (lane-4)*SPEC["drum"]["spacing"]
        ring(p, "Lane", "Bronze", origin, radius, radius+.0024, x-.006, x+.006, .0006, 76, axis="X")
    # Author the default arrangement. In the gallery one instanced buffer is
    # rebuilt on edits, at the exact same positions in the cylinder's frame.
    for pin in data["pins"]:
        a = pin["angle"]
        direction = Vector((0, sin(a), cos(a)))
        base = Vector((pin["x"], 0, 0))
        shape = [(.0091, radius-.001), (.0081, radius+.008), (.005, radius+.039),
                 (.0011, SPEC["drum"]["tip"]), (0, SPEC["drum"]["tip"]), (0, radius-.001)]
        place(lathe("Pins", "Pin", "Mirror", shape, 10), base, orient(direction))

    for i, spec in enumerate(data["comb"]):
        p = "Reed" + str(i)
        length, x = spec["length"], spec["x"]
        root = length + spec["edge"]
        stroke_width = .059
        tooth = Polygon([(-stroke_width, .027), (-stroke_width, -.47*length),
                         (-.028, -.881*length), (-.018, -length), (.018, -length),
                         (.028, -.881*length), (stroke_width, -.47*length), (stroke_width, .027)])
        place(plate(p, "Tuned tongue", "Steel", tooth, -.022, 0, .0028, "Mirror"), O, qx(pi/2))
        support = Vector((x, CY-.184, root))
        bezel("Comb", "Tongue pillar", "Brass", support, 0, .061, -.291, .209, .005, 20, Y)
        bezel("Comb", "Anchor cap", "Gold", support, 0, .053, .231, .243, .003, 20, Y)
        rivet("Comb", support+Y*.243, .029, Y, i*.532)
    roots = [(spec["x"], spec["length"] + spec["edge"]) for spec in data["comb"]]
    shape = stroke(roots, .134, 6)
    place(plate("Comb", "Comb foot", "Gold", shape, -.024, .024, .007, "Champagne"),
          Vector((0, CY-.283, 0)), qx(pi/2))


def governor():
    p = "Regulator"
    arms = stroke([(-.132, 0), (.132, 0)], .041)
    for sign in (-1, 1):
        arms |= disk((.132*sign, 0), .032, 24)
        arms -= disk((.132*sign, 0), .012, 16)
    arms = (arms | disk(origin, .055)) - disk(origin, .028, 24)
    turn_plate(p, "Fly", "Brass", arms, -1.822, .032, .004, "Gold")
    ring(p, "Fly boss", "Gold", origin, .028, .063, -1.873, -1.84, .006, 24, axis="X")
    ring("Bearings", "Governor drum", "Bronze", (CY, CZ), .261, .282, -1.931, -1.799, .005, 80, axis="X")
    ring("Bearings", "Brake ring", "Gold", (CY, CZ), .249, .297, -1.951, -1.931, .004, 84, axis="X")
    for suffix, sign in (("Right", 1), ("Left", -1)):
        p = "Brake"+suffix
        plaquette = Polygon(path((-.023, .011), ((.112, .13), (.115, -.072), (.069, -.106)),
                                  (.044, -.1), ((.102, -.048), (.055, -.031), (.007, -.026))))
        weight = (plaquette | disk(origin, .026)) - disk(origin, .012, 16)
        if sign < 0:
            weight = turn(weight, pi)
        turn_plate(p, "Governor shoe", "Honey", weight, 0, .033, .004, "Gold")
        ring(p, "Brake pivot", "Steel", origin, 0, .0115, -.02, .057, .001, 16, axis="X")
        rivet(p, (-.021, 0, 0), .019, -X, .78)


def camshaft(data):
    for name, spec in data["cams"].items():
        x = spec["x"]
        # Offset the pitch curve by the follower radius, including the return flank.
        cam = Polygon(spec["pitchCurve"]).buffer(-.0355, join_style="mitre").simplify(.00013)
        cam = pierce(cam, spec["start"]-.055, .068, 3, .254, .142) - disk(origin, .043, 32)
        turn_plate("Camshaft", name+" cam", "Brass", cam, x, .063, .004, "Gold")
        ring("Camshaft", "Cam heel", "Blue", origin, .043, .066, x-.053, x+.053, .003, 20, axis="X")
        group = name+"Follower"
        ring(group, "Roller", "Mirror", origin, .013, .035, -.036, .036, .003, 24, axis="X")
        ring(group, "Roller pin", "Blue", origin, 0, .0128, -.059, .059, .002, 20, axis="X")
        for side in (-1, 1):
            support = stroke([(0, 0), (.073, 0)], .042) - disk(origin, .013, 16)
            turn_plate(group, "Fork", "Gold", support, side*.046, .016, .003)
        rod(group, "Roller fork yoke", "Gold", (-.054, .074, 0), (.054, .074, 0), .013, 12)
        height = .214 if name == "Lift" else .282
        rod(group, "Pushrod", "Steel", (0, .075, 0), (0, height, 0), .015, 14)
        reference = Vector((x, -.597, BZ))
        if name == "Lift":
            for side in (-1, 1):
                centre = reference + Z*.053*side - X*.023
                bezel("Bearings", "Flat guide", "Brass", centre, 0, .021, -.013, .104, .003, 18, Y)
        else:
            bezel("Bearings", "Ram guide", "Gold", reference, .017, .046, -.025, .112, .007, 24, Y)
            bezel("Bearings", "Ram collar", "Blue", reference, .046, .054, -.025, .002, .003, 20, Y)
            bezel(group, "Plunger", "Steel", O, .014, .026, .083, .098, .003, 16, Y)
    for x in (-1.544, -.546, .899, 1.47):
        ring("Bearings", "Camshaft bearing", "Gold", (CY, BZ), .043, .079, x-.052, x+.052, .006, 28, axis="X")
        frame = stroke([(CY, BZ), (-1.534, BZ)], .102) | disk((CY, BZ), .098, 28)
        turn_plate("Bearings", "Cam cleat", "Brass", frame-disk((CY, BZ), .079, 28), x, .065, .007, "Gold")


def rack(data):
    p = "Sector"
    radius = SPEC["arm"]["radius"]
    n = 28
    modulus = 2*radius/n
    tooth = profile(n, n, modulus, pi)
    wheel = pierce(tooth, .142, .048, 5, .26, -.114)-disk(origin, .029, 24)
    plate(p, "Lift wheel", "Brass", wheel, -.022, .022, .0017, "Gold")
    ring(p, "Lift shaft", "Steel", origin, 0, .029, -.059, SPEC["arm"]["z"]-BZ+.023, .003, 24)
    ring(p, "Lift hub", "Gold", origin, .029, .049, -.035, .035, .004, 24)
    # The generating circle is identical to the one that cut the sector.
    # At infinite pitch radius the mating cycloid unrolls onto a straight line.
    rise = data["lowerPin"][1] - CY - data["cams"]["Lift"]["start"]
    flank = []
    rolling = n/4
    for d in (-1.09, -.67, -.3, 0, .34, .64, .86):
        phase = acos(1-abs(d)/rolling)
        half = pi*.229 - (1 if d > 0 else -1)*rolling*(phase-sin(phase))
        flank.append((modulus*d, modulus*half))
    points = [(x, rise+(j+.5)*pi*modulus + side*y)
              for j in range(-7, 2) for side in (-1, 1) for x, y in flank[::-side]]
    points.extend([(-.046, points[-1][1]), (-.046, points[0][1])])
    plate("LiftFollower", "Rack", "Steel", Polygon(points), -.018, .018, .0016, "Mirror")
    plate("LiftFollower", "Rack knee", "Gold", stroke([(0, .187), (-.023, .217), (-.023, .291)], .026), -.02, .02, .003)
    centre = Vector(data["lowerPin"])
    centre.z = BZ
    bezel("Bearings", "Riser bearing", "Gold", centre, .03, .053, .041, .252, .005)
    bezel("Bearings", "Riser cap", "Gold", centre, .03, .062, -.072, -.042, .004)
    rivet("Bearings", centre-Z*.072, .029, -Z)


def bridge():
    # Three plates support the compound train with separate bores for each sleeve.
    p = "Bearings"
    for x in (-.913, .913, 1.243, -1.149, -1.326, -1.543, -1.776):
        dual = x < -1
        axes = (CZ, FAST) if dual else (CZ,)
        profile_pts = [(CY, a) for a in axes]
        support = stroke([(CY-.463, axes[0]), (CY, axes[0])], .111)
        for pt in profile_pts:
            support |= disk(pt, .103, 28)
        if dual:
            support |= stroke(profile_pts, .098)
            support |= stroke([(CY-.456, FAST), (CY, FAST)], .094)
        support = round_corners(support, .024)
        for pt in profile_pts:
            support -= disk(pt, .061, 24)
            sleeve = .044 if x == 1.243 else .0288
            reach = .024 if x == -1.776 else .039
            ring(p, "Steel bearing", "Mirror", pt, sleeve, .061,
                 x-reach, x+reach, .003, 24, axis="X")
        turn_plate(p, "Countershaft pillar", "Brass", support, x, .044, .005, "Gold")
        for sign in ((1,) if x == -1.776 else (-1, 1)):
            rivet(p, (x+sign*.022, CY-.161, axes[0]), .026, X*sign, phase=.81)
    # A pair of stepped arched shoes leaves the spring visible behind its key.
    mount = stroke([(CY-.453, CZ+.275), (CY-.114, CZ+.275),
                    (CY+.097, CZ+.234), (CY, CZ)], .082)
    mount |= disk((CY, CZ), .084, 28)
    mount -= disk((CY, CZ), .053, 24)
    turn_plate(p, "Winding bridge", "Brass", mount, 1.939, .039, .004, "Gold")
    rivet(p, (1.962, CY+.054, CZ+.239), .025, X)
    rod(p, "Pawl anchor", "Gold", (1.884, CY-.193, CZ+.293), (1.938, CY-.193, CZ+.293), .026, 16)
    stem = stroke([(CY-.462, CZ-.391), (CY-.251, CZ-.391),
                   (CY, CZ-.115), (CY, CZ)], .089)
    stem |= disk((CY, CZ), .088)
    stem -= disk((CY, CZ), .045)
    turn_plate(p, "Barrel pivot support", "Brass", stem, 1.292, .041, .003, "Gold")


def build(data):
    wheels()
    barrel()
    music(data)
    governor()
    camshaft(data)
    rack(data)
    bridge()
    transfer(data)



def transfer(data):
    """Right-angle takeoff and the drive sheath beneath the soundboard."""
    n, radius = 12, .026
    for joint, base, axis, front, lateral, advance in [
        ("Takeoff", X*(SPEC["spindleX"]), X, -Y, -Z, 0),
        ("Transfer", O, -Y, X, Z, .5),
    ]:
        points, faces = [], []
        for factor in (.698, 1):
            for j in range(n):
                for offset, add in ((-.5, -1), (-.327, -1), (-.121, .72),
                                    (.121, .72), (.327, -1)):
                    angle = tau*(j + offset + advance)/n
                    ring_dir = cos(angle)*front + sin(angle)*lateral
                    p = base + factor * ((radius+.0031*add)*ring_dir + (radius-.0031*add)*axis)
                    points.append(tuple(p))
        count = n*5
        for i in range(count):
            a, b = i, (i+1)%count
            faces.append((a, b, b+count, a+count))
        faces.extend((tuple(range(count-1, -1, -1)), tuple(range(count, 2*count))))
        mesh(joint, "Mitre gear", "Gold", points, faces, sharp=.3)
    bezel("Transfer", "Vertical spindle", "Steel", O, 0, .0098, -.477, -.021, .001, 20, Y)
    post = Vector((SPEC["spindleX"], CY-.432, FAST))
    bezel("Bearings", "Spindle bushing", "Brass", post, .011, .043, -.079, .052, .006, 24, Y)
    pivot = Vector(data["lowerPin"])
    via = [
        post-Y*.061, post-Y*.111, (-1.373, -1.637, FAST), (-1.34, -1.65, .332),
        (-.735, -1.65, -.631), (pivot.x, -1.622, -.816), (pivot.x, -1.518, -.841),
        (pivot.x, -.538, -.841), (pivot.x, -.431, -.813),
        (pivot.x, pivot.y, -.694), (pivot.x, pivot.y, BZ-.083),
    ]
    tube("Bearings", "Spiral drive sheath", "Bronze", via, .029, 10)
    for y in (-1.476, -1.256, -.982, -.735, -.519):
        bezel("Bearings", "Sheath tie", "Gold", (pivot.x, y, -.841), .026, .038, -.012, .012, .002, 16, Y)

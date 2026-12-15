"""Cycloidal gears, keyless work and the two spring ribbons."""

from math import acos, atan2, cos, sin, hypot, tau, pi

from atelier import (
    TRAIN, AXES, origin, mesh, polar, ring, lathe, plate, screw,
    path, turn, stroke, disk, sh, Polygon,
)


def rolling_angle(teeth, least, depth):
    """Angle from pitch to a point on an epicycloid or hypocycloid.

    The rolling circle has half the smallest pitch radius. A pinion with that
    pitch radius gets straight dedenda.
    """
    radius, rolling = teeth / 2, least / 4
    direction = -1 if depth < 0 else 1
    arm = radius + direction * rolling
    value = (arm ** 2 + rolling ** 2 - (radius + depth) ** 2) / (2 * arm * rolling * direction)
    a = acos(min(1, value)) * rolling / radius
    b = a * arm / rolling
    return atan2(arm * sin(a) - rolling * sin(b), arm * cos(a) - direction * rolling * cos(b))


def profile(n, least, module, phase=0):
    # A small running clearance is left on each flank.
    depth = (-1.06, -.72, -.36, 0, .31, .63, .88)
    half = [pi * .467 / n - (1 if d > 0 else -1) * rolling_angle(n, least, d) for d in depth]
    flank = [(module * (n / 2 + d), a) for d, a in zip(depth, half)]
    return Polygon([polar(r, phase + tau * j / n + side * a)
                    for j in range(n) for side in (-1, 1) for r, a in flank[::-side]])


def layout():
    pairs = {}
    for key, (a, b, na, nb, z) in TRAIN["pairs"].items():
        ax, ay = AXES[a] if key != "sun" else origin
        bx, by = AXES[b]
        heading = atan2(by-ay, bx-ax)
        module = 2 * hypot(bx-ax, by-ay) / (na + nb)
        # The same 52-tooth wheel is simultaneously driven and driving.
        phase_a = heading if key != "click" else pairs["wind"][1][-1]
        if key == "wind":
            phase_a += TRAIN["ratchetPhase"] * tau / na
        phase_b = heading + pi + (pi + (heading - phase_a) * na) / nb
        least = min(na, nb, 32)
        pairs[key] = ((a, z, na, least, module, phase_a), (b, z, nb, least, module, phase_b))
    return pairs


def test_meshes(pairs):
    """The sampled outlines may touch at their pitch point without crossing."""
    for name, ((a, _, na, least, m, p), (b, _, nb, _, _, q)) in pairs.items():
        first, second = profile(na, least, m, p), profile(nb, least, m, q)
        ax, ay = AXES[a] if name != "sun" else origin
        bx, by = AXES[b]
        for sample in range(32):
            angle = tau * sample / 32
            b_local = sh.transform(turn(second, -angle / nb), lambda points: points + [bx-ax, by-ay])
            if turn(first, angle / na).intersection(b_local).area > 1e-9:
                raise ArithmeticError(f"{name} has intersecting teeth at sample {sample}")


def pierce(shape, outer, inner, arm_count, width=.15, tilt=.02):
    sectors = []
    for j in range(arm_count):
        heading = tau * j / arm_count + tilt
        half = pi / arm_count
        start = half * (1 - width)
        end = half * (1 - width * .56)
        aperture = Polygon([polar(outer, heading - end + 2 * end * i / 20) for i in range(21)] +
                           [polar(inner, heading + tilt + start - 2 * start * i / 10) for i in range(11)])
        r = min(outer - inner, outer) * .084
        sectors.append(aperture.buffer(-r, join_style="mitre").buffer(r, quad_segs=3))
    return shape - sh.union_all(sectors)


def wheel(spec, thickness, hole, *, arms=0, face="Frost", edge="Gilt", phase=.01):
    parent, z, n, least, module, offset = spec
    r = module * n / 2
    outline = profile(n, least, module, offset)
    if hole:
        outline -= disk(origin, hole, 32)
    if arms:
        hub = max(hole + .027, r * .20)
        outer = min(r * .884, r - module * 2.37)
        outline = pierce(outline, outer, hub, arms, tilt=phase)
    plate(parent, f"{parent} · {n} teeth", face, outline,
          z - thickness / 2, z + thickness / 2, module * .13, edge)
    if arms:
        ring(parent, "Tapered wheel boss", edge, origin, hole, hub * .92,
             z + thickness / 2, z + thickness / 2 + .009, .0017, n=32)
        ring(parent, "Spoke rim fillet", edge, origin, outer, outer + min(r*.018, .006),
             z + thickness / 2, z + thickness / 2 + .0028, .0011, n=96)


def spring(parent, key, material, count, turns):
    spec = TRAIN[key]
    vertices, faces = [], []
    width = spec["outer"] - spec["inner"]
    shift = 6 * (spec["integral"] / turns - spec["inner"] - width / 2)
    for i in range(count + 1):
        s = i / count
        radius = spec["inner"] + s * (width + shift * (1 - s))
        angle = spec["angle"] + tau * turns * (1 - s)
        for side, z in ((-1, "z0"), (1, "z0"), (1, "z1"), (-1, "z1")):
            vertices.append((*polar(radius + side * spec["gauge"] / 2, angle), spec[z]))
        if i:
            for side in range(4):
                a = (i-1)*4 + side
                b = (i-1)*4 + (side+1) % 4
                faces.append((a, b, b+4, a+4))
    faces.extend([(3, 2, 1, 0), tuple(range(4*count, 4*count+4))])
    mesh(parent, key, material, vertices, faces)


def barrel(pairs):
    spec = pairs["barrel"][0]
    wheel(spec, .039, .069)
    # Recessed barrel floor, tall side wall, pierced cover and the outer spring hook.
    lathe("Drum", "Open spring drum", ["Gilt", "Frost", "Gold", "Gilt", "Black", "Gilt"],
          [(.733, -.1475), (.742, -.136), (.742, .012), (.735, .024),
           (.71, .024), (.71, -.1475)], 128)
    ring("Drum", "Spring bed", "Black", origin, .073, .709, -.1475, -.143, .001, 96)
    cover = pierce(disk(origin, .742, 144), .68, .13, 6, .18, .106) - disk(origin, .066)
    plate("Drum", "Six petal spring cover", "Steel", cover, .024, .054, .006, "Mirror")
    for i in range(6):
        screw("Drum", polar(.703, i * tau/6 + .106), .054, .018, i * .75)
    ring("Drum", "Hook", "Mirror", (0, .702), 0, .0086, -.142, .017, .003, 16)
    spring("OuterSpring", "mainspring", "Steel", 900, TRAIN["mainspring"]["turns"] + .7 * TRAIN["reserveTurns"])
    ring("Ratchet", "Barrel arbor", "Steel", origin, 0, .064, -.407, .232, .005)
    ring("Ratchet", "Spring collet", "Black", origin, .064, .079, -.14, .014, .002)


def going_train(pairs):
    pin = {"face": "Steel", "edge": "Mirror"}
    wheel(pairs["barrel"][1], .051, .03, **pin)
    wheel(pairs["centre"][0], .033, .03, arms=5, phase=.064)
    wheel(pairs["centre"][1], .043, .025, **pin)
    wheel(pairs["third"][0], .034, .025, arms=6, phase=-.13)
    wheel(pairs["third"][1], .048, .027, **pin)
    wheel(pairs["sun"][0], .024, .056, arms=6, face="Steel", edge="Mirror")
    wheel(pairs["sun"][1], .03, .008, **pin)
    wheel(pairs["cannon"][0], .031, .031, **pin)
    wheel(pairs["cannon"][1], .024, .017, arms=5, phase=.13)
    wheel(pairs["hour"][0], .028, .017, **pin)
    wheel(pairs["hour"][1], .028, .047, arms=5, phase=-.11)
    ring("Centre", "Long centre staff", "Mirror", origin, 0, .03, -.408, .402, .003)
    ring("Third", "Third pivot", "Mirror", origin, 0, .025, -.408, .232, .002)
    ring("Motion", "Minute wheel boss", "Mirror", origin, 0, .017, .122, .235, .001)
    ring("Cannon", "Friction pipe", "Steel", origin, .031, .041, .176, .473, .002)
    ring("Hour", "Hour pipe", "Gilt", origin, .043, .056, .222, .432, .002)
    ring("Carriage", "Flying spindle", "Mirror", origin, 0, .027, -.404, -.148, .003)
    ring("Fixed", "Fourth wheel inner seat", "Mirror", origin, .032, .062, -.282, -.198, .008)
    ring("Fixed", "Radial bearing shade", "Black", origin, .027, .031, -.282, -.2, .001)
    # Support the dead fourth wheel at the edge furthest from the third wheel.
    plate("Fixed", "Anchoring foot", "Pearl",
          stroke([(0, 0), (.151, -.345), (.189, -.573)], .084),
          -.253, -.236, .003, "Mirror")
    ring("Fixed", "Foot post", "Mirror", (.189, -.573), 0, .045, -.384, -.236, .004)
    screw("Fixed", (.189, -.573), -.236, .029)


def bevel_pair(parent, teeth, radius, other, along_x):
    # Matched conical gears share an apex at the crown-wheel pivot.
    points, quads = [], []
    base = AXES["Winding"][0]
    pitch = tau / teeth
    for factor in (.73, 1):
        for j in range(teeth):
            for frac, add in ((-.5, -1), (-.32, -1), (-.122, .74), (.122, .74), (.32, -1)):
                angle = (j + frac) * pitch + (pitch * .5 + pi / 2 if along_x else 0)
                # A tooth follows the pitch cone's normal instead of growing along its axis.
                reach = .013 * add / hypot(radius, other)
                r = factor * (radius + other * reach)
                z = factor * (other - radius * reach)
                x, y = polar(r, angle)
                points.append((base + z, x, y) if along_x else (x, y, z))
    count = teeth * 5
    for k in range(count):
        a, b = k, (k+1) % count
        quads.append((a, b, b+count, a+count))
    quads.extend((tuple(range(count-1, -1, -1)), tuple(range(count, count*2))))
    mesh(parent, "Matched bevel pinion", "Steel", points, quads, sharp=.3)


def winding(pairs):
    bevel_pair("Crown", 10, .081, .243, True)
    bevel_pair("Winding", 30, .243, .081, False)
    wheel(pairs["wind"][0], .026, .046, arms=5, face="Steel", edge="Mirror")
    wheel(pairs["wind"][1], .031, .04, arms=7, phase=.085)
    wheel(pairs["click"][1], .034, .064, arms=6, face="Steel", edge="Mirror", phase=-.032)
    for group, r in (("Winding", .046), ("Idler", .04)):
        ring(group, "Winding shaft", "Mirror", origin, 0, r, .071, .234, .003)
        ring(group, "Winding pinion boss", "Gilt", origin, r, .062, .138, .207, .003)
    ring("Ratchet", "Square drive", "Gilt", origin, .064, .093, .13, .222, .004)
    anchor = AXES["Leaf"]
    click = Polygon(path((-.031, .036), ((-.052, -.02), (-.04, -.034), (.01, -.062)),
                         (.164, -.117), (.19, -.135), (.223, -.102),
                         (.176, -.11), (.173, -.077), (.032, .026)))
    plate("Click", "Pawl", "Blue", click - disk(origin, .014), .099, .128, .003, "Mirror")
    ring("Bridges", "Pawl shoulder pin", "Gilt", AXES["Click"], 0, .0135, .095, .128, .001, 32)
    screw("Bridges", AXES["Click"], .128, .026)
    tongue = path((-.592, .959), ((-.803, .986), (-.9, .826), anchor))
    local_tongue = [(x-anchor[0], y-anchor[1]) for x, y in tongue]
    leaf = stroke(local_tongue, .021) | disk(origin, .028)
    plate("Leaf", "Click spring", "Steel", leaf - disk(origin, .0124), .106, .123, .002)
    ring("Bridges", "Leaf shoulder pin", "Gilt", anchor, 0, .012, .095, .123, .001, 24)
    screw("Bridges", anchor, .123, .019, .7)

"""The Sky Post Office. Dimensions are Y up with the front door on Z = 0."""

from math import atan2, cos, hypot, pi, sin, tau

from island_workshop import ORIGIN, Joinery, empty, rng

OAK = "663b28"
DARK = "402e2a"
WALNUT = "8b5331"
MORTAR = "f2d6a1"
PALE = "ffe4b1"
SHUTTER = "39675d"
RED = "b92d19"
BRASS = "daa150"
IRON = "293c3e"
COPPER = "b86132"
PANE = "ffb35e"
PANES = ["f69942", "ffcc76", "f5a64d", "ffb874"]
TERRA = ["ac3b20", "ce5128", "b74724", "cc5028", "d76431", "bf411c", "d35b32", "d56c38"]
STONE = ["806d61", "95796b", "b3987d", "a58b73", "79635a"]


def sash(g, detail, x, y, z, width, height, shutters=True):
    # A deep reveal and two independent panes behind a timber sash.
    with g.local((x, y, z)), detail.local((x, y, z)):
        g.box((0, 0, 0.025), (width + 0.11, height + 0.16, 0.14), "wood", DARK)
        for side in (-1, 1):
            g.box(
                (width * side * 0.227, 0, 0.103),
                (width * 0.43, height - 0.034, 0.032),
                "pane",
                rng.choice(PANES),
            )
            if not shutters:
                # Pleated half curtains tucked between the sash and the glass.
                for k in range(4):
                    pleats = []
                    for t in (k / 4, (k + 1) / 4):
                        for u, v in ((0.115, 0.464), (0.328, 0.069), (0.367, -0.04), (0.182, -0.467)):
                            px = side * width * (u + t * (0.439 - u))
                            pleats.append((px, v * height, 0.123 + 0.003 * cos(t * 4 * pi)))
                    faces = [(i, i + 4, i + 5, i + 1) for i in range(3)]
                    if side == 1:
                        faces = [f[::-1] for f in faces]
                    detail.part(pleats, faces, "fabric", "dc8551" if k % 2 else "e7a162")
                detail.box((width * side * 0.397, -0.029, 0.131), (0.058, 0.025, 0.015), "brass", BRASS)
            g.box((width * side * 0.46, 0, 0.13), (0.04, height, 0.033), "wood", PALE)
            if shutters:
                sx = (width * 0.5 + 0.22) * side
                with detail.local((sx, 0, 0.058), (0, side * -0.11, 0)):
                    detail.box(ORIGIN, (0.285, height + 0.03, 0.061), "wood", SHUTTER)
                    for i in range(round(height / 0.076)):
                        detail.box(
                            (0, -0.43 * height + 0.074 * i, 0.033),
                            (0.236, 0.044, 0.034),
                            "wood",
                            rng.choice(["558273", "497d72", "376055"]),
                            (0.24, 0, 0),
                        )
                    for yy in (-height * 0.35, height * 0.35):
                        detail.box((-0.087 * side, yy, 0.061), (0.156, 0.035, 0.027), "iron", IRON)
        detail.box((0, 0, 0.123), (0.041, height, 0.048), "wood", PALE)
        for side in (-1, 1):
            detail.box((0, height * 0.168 * side, 0.123), (width, 0.042, 0.039), "wood", PALE)
        g.box((0, -0.5 * height - 0.08, 0.085), (width + 0.24, 0.095, 0.37), "stone", "c8a982")
        g.box((0, 0.5 * height + 0.067, 0.084), (width + 0.19, 0.085, 0.19), "wood", WALNUT)
        if shutters:
            g.box((0, -0.5 * height + 0.023, 0.238), (width + 0.19, 0.149, 0.21), "wood", WALNUT)
            detail.box((0, -0.5 * height + 0.099, 0.238), (width + 0.26, 0.037, 0.24), "wood", OAK)
            for side in (-1, 1):
                detail.box(
                    (width * 0.38 * side, -0.5 * height + 0.01, 0.346), (0.041, 0.15, 0.024), "iron", IRON
                )


def pitched_roof(g, detail, tiles, span, ridge, eave, depth, rows, columns):
    # The roof ridge runs towards -Z. The rain edge of each tile overlaps
    # the next course and has a distinct rolled return at the lip.
    run = hypot(span, ridge - eave)
    pitch = atan2(ridge - eave, span)
    tw = depth / columns
    th = run / rows
    for side in (-1, 1):
        angle = -pitch * side
        c = (span * side * 0.5, (ridge + eave) * 0.5, -depth * 0.5)
        with g.local(c, (0, 0, angle)), detail.local(c, (0, 0, angle)):
            g.box((0, -0.075, 0), (run, 0.14, depth), "wood", DARK)
            for dz in (-0.5, 0.5):
                g.box((0, -0.04, depth * dz), (run + 0.135, 0.206, 0.095), "wood", OAK)
                detail.box((0, -0.005, (depth + 0.116) * dz), (run + 0.04, 0.052, 0.029), "wood", "c58c50")
            for j in range(6):
                detail.box(
                    (side * 0.091, -0.183, -depth * 0.45 + j * depth * 0.18),
                    (run * 0.984, 0.085, 0.106),
                    "wood",
                    OAK,
                )
        with tiles.local(c, (0, 0, angle)):
            for i in range(rows):
                x = (i + 0.5 - rows * 0.5) * th * side
                for j in range(columns + i % 2):
                    z = (j + 0.5 - 0.5 * (columns + i % 2)) * tw
                    w = tw
                    if i % 2 and j in (0, columns):
                        w *= 0.5
                        z -= (1 if j else -1) * tw * 0.25
                    a = x - (th * 0.52) * side
                    b = x + (th * 0.55 + rng.uniform(-0.007, 0.017)) * side
                    lip = 0.065 + rng.uniform(-0.006, 0.006)
                    pts = [(a, 0.007), (b, 0.024), (b, lip - 0.012), (b - 0.018 * side, lip), (a, 0.032)]
                    tiles.panel(pts if side > 0 else pts[::-1], z, w - 0.004, "tile", rng.choice(TERRA))
        gutter = span * side
        detail.rod(
            (gutter, eave - 0.114, 0.032), (gutter, eave - 0.114, -depth - 0.04), 0.067, "copper", COPPER, 10
        )
        for i in range(5):
            z = -0.12 - (depth - 0.24) * i / 4
            detail.rod(
                (gutter, eave - 0.114, z - 0.014), (gutter, eave - 0.114, z + 0.014), 0.078, "iron", IRON
            )
    for z in (0.13, -depth - 0.13):
        detail.sphere((0, ridge - 0.04, z), 0.092, "brass", "c89753", 10, 5)
    for j in range(columns):
        tiles.rod(
            (0, ridge + 0.03, -j * tw),
            (0, ridge + 0.03, -(j + 1) * tw + 0.005),
            0.088,
            "tile",
            rng.choice(TERRA),
            10,
        )


def belfry(g, detail):
    g.box((0, 1.7, 0), (1.04, 3.32, 1.16), "plaster", MORTAR)
    for y, s, h, tint in [
        (0.29, 1.14, 0.38, "9b745b"),
        (2.1, 1.18, 0.19, OAK),
        (2.25, 1.25, 0.083, "c28a56"),
        (3.32, 1.2, 0.16, DARK),
        (3.44, 1.29, 0.082, WALNUT),
        (4.12, 1.26, 0.137, DARK),
    ]:
        g.box((0, y, 0), (s, h, s + 0.105), "stone" if y < 1 else "wood", tint)
    for side in (-1, 1):
        for z in (-0.551, 0.551):
            g.box((side * 0.473, 2.28, z), (0.131, 3.73, 0.134), "wood", OAK)
    # A double-faced railway clock with an ivory dial and brass winding boss.
    for turn in (0, -pi / 2):
        with detail.local((0, 2.79, 0), (0, turn, 0)):
            with detail.local((0, 0, 0.63), (pi / 2, 0, 0)):
                detail.cyl(ORIGIN, 0.471, 0.107, "paint", "203f44", 28)
                detail.cyl((0, 0.064, 0), 0.383, 0.039, "paint", PALE, 28)
                detail.ring((0, 0.092, 0), 0.4, 0.026, "brass", BRASS, 28, 5)
            for i in range(12):
                with detail.local((0, 0, 0.721), (0, 0, i * tau / 12)):
                    detail.box((0, 0.312, 0), (0.024, 0.093 if i % 3 == 0 else 0.063, 0.013), "paint", DARK)
            for angle, length in ((0.9, 0.229), (-1.05, 0.313)):
                with detail.local((0, 0, 0.732), (0, 0, angle)):
                    detail.box((0, length * 0.4, 0), (0.038, length, 0.019), "iron", IRON)
            detail.sphere((0, 0, 0.762), 0.039, "brass", BRASS, 8, 4)
    detail.lathe(
        (0, 3.704, 0),
        [
            (0.328, -0.09),
            (0.309, -0.043),
            (0.251, 0.005),
            (0.184, 0.14),
            (0.148, 0.292),
            (0.105, 0.328),
            (0.073, 0.377),
            (0.04, 0.42),
        ],
        "brass",
        BRASS,
        24,
    )
    detail.ring((0, 3.726, 0), 0.245, 0.019, "brass", "fdd995", 18)
    detail.sphere((0, 3.589, 0), 0.059, "iron", IRON)
    # Pointed, gently bowed copper roof with four folded seams.
    with detail.local((0, 4.16, 0), (0, pi / 4, 0)):
        detail.lathe(
            ORIGIN, [(1.08, 0), (0.845, 0.126), (0.488, 0.456), (0.063, 1.07)], "copper", "438677", 4, False
        )
        detail.lathe(ORIGIN, [(1.081, -0.052), (1.081, 0.012)], "copper", "9b6338", 4, False)
        for j in range(4):
            with detail.local(ORIGIN, (0, j * pi * 0.5, 0)):
                points = [(1.08, 0.013, 0), (0.845, 0.14, 0), (0.49, 0.47, 0), (0.073, 1.08, 0)]
                for a, b in zip(points, points[1:]):
                    detail.rod(a, b, 0.019, "brass", "cea55f", 5)
    detail.sphere((0, 5.268, 0), 0.106, "brass", BRASS)
    detail.cyl((0, 5.51, 0), 0.021, 0.57, "brass", BRASS, 7)


def door(g, detail):
    # Rounded arched fanlight above a tongue-and-groove door.
    for radius, z, tint in [(0.588, 0.03, OAK), (0.517, 0.087, DARK), (0.467, 0.109, "cc4830")]:
        arch = [(-radius, 0.09), (radius, 0.09)] + [
            (radius * cos(i * pi / 14), 1.447 + radius * sin(i * pi / 14)) for i in range(15)
        ]
        g.panel(arch, z, 0.115, "wood", tint)
    for j in range(7):
        detail.box(
            ((j - 3) * 0.129, 0.805, 0.165),
            (0.12, 1.235, 0.023),
            "wood",
            rng.choice([RED, "ac291c", "b4281a", "ce4026"]),
        )
    detail.panel(
        [(0.4 * cos(i * pi / 14), 1.45 + 0.4 * sin(i * pi / 14)) for i in range(15)],
        0.17,
        0.021,
        "pane",
        PANE,
    )
    for i in range(1, 4):
        detail.rod(
            (0, 1.451, 0.192),
            (0.4 * cos(i * pi / 4), 1.45 + 0.4 * sin(i * pi / 4), 0.192),
            0.016,
            "wood",
            DARK,
            6,
        )
    for y in (0.215, 1.405):
        detail.box((0, y, 0.171), (0.966, 0.093, 0.051), "wood", "891d15")
    for s in (-1, 1):
        detail.box((s * 0.426, 0.826, 0.177), (0.072, 1.26, 0.046), "wood", "8a2918")
    for y in (0.432, 1.22):
        detail.box((0.35, y, 0.215), (0.295, 0.055, 0.025), "iron", IRON)
        detail.cyl((0.498, y, 0.201), 0.028, 0.18, "brass", BRASS, 7)
        for x in (0.237, 0.365, 0.454):
            detail.sphere((x, y, 0.23), 0.012, "brass", "d9a152", 6, 3)
    detail.box((0, 1.07, 0.2), (0.452, 0.131, 0.042), "brass", BRASS)
    detail.box((0, 1.088, 0.226), (0.337, 0.041, 0.016), "iron", DARK)
    detail.box((-0.322, 0.805, 0.191), (0.103, 0.213, 0.049), "brass", BRASS)
    detail.sphere((-0.322, 0.838, 0.262), 0.064, "brass", BRASS)
    g.box((0, 0.058, 0.13), (1.361, 0.115, 0.558), "stone", "baa186")


def mailbox(g):
    g.lathe(
        ORIGIN,
        [
            (0.246, 0),
            (0.246, 0.056),
            (0.216, 0.084),
            (0.197, 0.217),
            (0.195, 0.887),
            (0.218, 0.964),
            (0.243, 0.989),
            (0.243, 1.022),
            (0.198, 1.077),
            (0.043, 1.108),
        ],
        "paint",
        "bd291b",
        20,
    )
    g.cyl((0, 0.121, 0), 0.224, 0.227, "iron", IRON, 20)
    for y in (0.243, 0.801, 0.928):
        g.ring((0, y, 0), 0.202, 0.013, "brass", BRASS, 20, 5)
    g.box((0, 0.825, 0.19), (0.304, 0.127, 0.078), "paint", "d83d23")
    g.box((0, 0.817, 0.232), (0.245, 0.051, 0.022), "iron", "221e22")
    g.box((0, 0.896, 0.235), (0.313, 0.031, 0.111), "paint", RED, (0.196, 0, 0))
    g.box((0, 0.497, 0.183), (0.215, 0.321, 0.059), "paint", "951f16")
    g.box((0, 0.539, 0.212), (0.165, 0.165, 0.024), "brass", BRASS)
    g.box((0, 0.539, 0.224), (0.146, 0.139, 0.013), "paint", "fbe6b6")
    for j in range(4):
        g.box((0, 0.575 - j * 0.028, 0.233), (0.093 - 0.009 * j, 0.009, 0.01), "paint", DARK)
    g.sphere((0, 0.374, 0.233), 0.025, "brass", BRASS, 8, 4)
    g.sphere((0, 1.135, 0), 0.061, "brass", BRASS, 8, 4)


def enamel_lettering(g):
    """Hand-painted gold lines on both faces of the hanging office sign."""
    letters = [
        [(0, 0), (0, 1), (0.74, 1), (1, 0.84), (1, 0.63), (0.74, 0.47), (0, 0.47)],
        [(0.23, 0), (0, 0.18), (0, 0.82), (0.23, 1), (0.77, 1), (1, 0.82), (1, 0.18), (0.77, 0), (0.23, 0)],
        [
            (1, 0.82),
            (0.77, 1),
            (0.23, 1),
            (0, 0.85),
            (0, 0.67),
            (0.21, 0.56),
            (0.79, 0.45),
            (1, 0.33),
            (1, 0.16),
            (0.77, 0),
            (0.23, 0),
            (0, 0.17),
        ],
        [(0, 1), (1, 1)],
    ]

    def stroke(points, width, tint):
        # Mitre the joins, including the loop in the O.
        normals = []
        for (x, y), (u, v) in zip(points, points[1:]):
            length = hypot(u - x, v - y)
            normals.append(((v - y) / length, (x - u) / length))
        closed = points[0] == points[-1]
        verts, faces = [], []
        for i, (x, y) in enumerate(points):
            px, py = normals[i - 1 if i or closed else 0]
            nx, ny = normals[i if i < len(normals) else 0 if closed else -1]
            scale = width / (1 + px * nx + py * ny)
            dx, dy = (px + nx) * scale, (py + ny) * scale
            verts += [(x + dx, y + dy, 0.065), (x - dx, y - dy, 0.065)]
            if i:
                k = i * 2
                faces.append((k - 2, k, k + 1, k - 1))
        g.part(verts, faces, "paint", tint)

    for angle in (0, pi):
        with g.local((2.236, 1.652, 0.246), (0, angle, 0)):
            for i, letter in enumerate(letters):
                points = [((i - 1.5) * 0.151 + (x - 0.5) * 0.092, (y - 0.5) * 0.167) for x, y in letter]
                stroke(points, 0.010, "ffe4a8")
            stroke([(0.2265, 0.083), (0.2265, -0.093)], 0.011, "ffe4a8")
            stroke(
                [(-0.368, 0.145), (0.368, 0.145), (0.368, -0.145), (-0.368, -0.145), (-0.368, 0.145)],
                0.004,
                BRASS,
            )
            for side in (-1, 1):
                stroke([(0.328 * side, -0.012), (0.328 * side, 0.012)], 0.009, PALE)


def crest(g, x, y, z):
    with g.local((x, y, z)):
        for side in (-1, 1):
            for j in range(3):
                w = 0.48 - 0.065 * j
                g.box(
                    (side * (0.11 + w * 0.5), 0.143 - 0.094 * j, 0),
                    (w, 0.057, 0.055),
                    "brass",
                    BRASS,
                    (0, 0, side * 0.158),
                )
        g.box(ORIGIN, (0.526, 0.355, 0.069), "brass", BRASS)
        g.box((0, 0, 0.036), (0.483, 0.303, 0.034), "paint", "fbe0a6")
        for s in (-1, 1):
            g.rod((s * 0.238, 0.146, 0.055), (0, -0.044, 0.055), 0.018, "brass", "90551f", 6)


def build_post():
    root = empty("SkyPost", ORIGIN)
    g = Joinery("PostHouse", root, edge=0.012)
    d = Joinery("PostMetalwork", root)
    tiles = Joinery("PostRoof", root)
    g.box((0, 1.136, -1.316), (2.946, 2.208, 2.634), "plaster", MORTAR)
    g.panel([(-1.476, 2.161), (1.476, 2.161), (0, 3.631)], -1.315, 2.624, "plaster", MORTAR)
    g.box((0, 0.165, -1.316), (3.111, 0.337, 2.835), "stone", "78604f")
    for x in (-1.489, -0.581, 0.581, 1.489):
        g.box((x, 1.223, 0.03), (0.101, 2.066, 0.134), "wood", OAK)
    for y in (0.38, 2.187):
        g.box((0, y, -1.306), (3.103, 0.138, 2.842), "wood", OAK)
    for side in (-1, 1):
        g.beam((side * 1.439, 2.131, 0.025), (0.014 * side, 3.633, 0.025), 0.115, 0.136, "wood", OAK)
        g.box((0.56 * side, 2.617, 0.032), (0.091, 0.834, 0.111), "wood", WALNUT)
        g.beam((side * 0.569, 2.27, 0.058), (side * 1.051, 2.562, 0.058), 0.078, 0.103, "wood", OAK)
        with (
            g.local((side * 1.476, 0, -1.278), (0, side * pi / 2, 0)),
            d.local((side * 1.476, 0, -1.278), (0, side * pi / 2, 0)),
        ):
            for x in (-1.255, -0.036, 1.259):
                g.box((x, 1.258, 0.017), (0.118, 2.023, 0.131), "wood", OAK)
            for x in (-0.616, 0.605):
                if side > 0:
                    sash(g, d, x, 1.222, 0, 0.612, 0.837)
        sash(g, d, side * 1.018, 1.23, 0, 0.506, 0.869, False)
    door(g, d)
    # Sorting room windows on the uphill wall and a small operable gable vent.
    with d.local((0, 0, -2.639), (0, pi, 0)), g.local((0, 0, -2.639), (0, pi, 0)):
        for x in (-0.734, 0.734):
            sash(g, d, x, 1.223, 0.011, 0.642, 0.793)
        d.box((0, 1.264, 0.03), (0.11, 2.051, 0.1), "wood", OAK)
        d.box((0, 2.75, 0.045), (0.599, 0.542, 0.112), "wood", DARK)
        for j in range(5):
            d.box((0, 2.56 + j * 0.097, 0.11), (0.506, 0.085, 0.077), "wood", SHUTTER, (0.55, 0, 0))
        for side in (-1, 1):
            d.beam((side * 0.369, 2.239, 0.031), (side * 0.809, 2.798, 0.031), 0.073, 0.08, "wood", OAK)
    for j in range(2):
        for k in range(8):
            x = (-1.388 + 0.382 * k) + j * 0.07
            d.box((x, 0.075 + j * 0.154, 0.094), (0.366, 0.143, 0.063), "stone", rng.choice(STONE))
    for side in (-1, 1):
        for k in range(7):
            d.box(
                (1.545 * side, 0.163, -0.142 - k * 0.375), (0.056, 0.288, 0.352), "stone", rng.choice(STONE)
            )
    # House number, rivets and the little service bell beside the door.
    d.box((-0.67, 1.245, 0.122), (0.152, 0.227, 0.033), "brass", BRASS)
    d.sphere((-0.67, 1.243, 0.144), 0.044, "iron", IRON, 9, 4)
    for y in (0.395, 2.176):
        for x in (-1.455, -0.601, 0.601, 1.455):
            d.sphere((x, y, 0.12), 0.023, "brass", BRASS, 6, 4)

    with g.local((0, 0, 0.349)), d.local((0, 0, 0.349)), tiles.local((0, 0, 0.349)):
        pitched_roof(g, d, tiles, 1.783, 3.772, 2.043, 3.246, 10, 13)
    with g.local((-1.875, 0, -1.077)), d.local((-1.875, 0, -1.077)):
        belfry(g, d)
        sash(g, d, 0, 1.16, 0.603, 0.594, 0.982, False)
        with g.local((-0.531, 0, 0), (0, -pi / 2, 0)), d.local((-0.531, 0, 0), (0, -pi / 2, 0)):
            sash(g, d, 0, 1.16, 0, 0.605, 0.982, False)
    with d.local((0, 2.855, 0.064), (pi / 2, 0, 0)):
        d.cyl(ORIGIN, 0.431, 0.159, "wood", DARK, 28)
        d.cyl((0, 0.092, 0), 0.353, 0.064, "pane", "f5a042", 28)
        d.ring((0, 0.131, 0), 0.377, 0.036, "copper", COPPER, 24)
        for j in range(4):
            a = j * pi / 4
            d.rod(
                (-0.355 * cos(a), 0.138, -0.355 * sin(a)),
                (0.355 * cos(a), 0.138, 0.355 * sin(a)),
                0.021,
                "wood",
                OAK,
                6,
            )
        d.cyl((0, 0.145, 0), 0.087, 0.044, "brass", BRASS, 12)
    crest(d, 0, 2.226, 0.209)
    # Glazed brick chimney with capped pot. Smoke starts at this opening.
    g.box((0.817, 3.419, -2.073), (0.511, 1.223, 0.566), "stone", "ab5b3f")
    for j in range(6):
        d.box((0.817, 3.211 + 0.134 * j, -2.073), (0.52, 0.012, 0.582), "stone", "d7986a")
        d.box(
            (0.817 + (j % 2 - 0.5) * 0.19, 3.277 + 0.134 * j, -1.788), (0.017, 0.13, 0.016), "stone", "d7986a"
        )
    g.box((0.817, 4.033, -2.073), (0.631, 0.138, 0.69), "stone", "6d5545")
    d.lathe(
        (0.817, 4.084, -2.073),
        [(0.231, 0), (0.18, 0.215), (0.203, 0.261), (0.206, 0.319)],
        "tile",
        "a04629",
        12,
        False,
        False,
    )
    # Two clamped copper downpipes. The bell tower interrupts the left one.
    for side in (-1, 1):
        x = side * 1.62
        points = [
            (side * 1.778, 1.946, 0.242),
            (side * 1.778, 1.683, 0.242),
            (x, 1.529, 0.182),
            (x, 0.272, 0.182),
            (x, 0.135, 0.325),
        ]
        for a, b in zip(points, points[1:]):
            d.rod(a, b, 0.056, "copper", COPPER, 10)
            d.sphere(a, 0.061, "copper", COPPER, 8, 4)
        for y in (0.373, 0.922, 1.47):
            d.cyl((x, y, 0.182), 0.071, 0.059, "brass", BRASS, 8)
            d.box((x - side * 0.043, y, 0.084), (0.133, 0.057, 0.208), "iron", IRON)
    # Double-sided enamel bracket sign, keyed to a runtime print on its face.
    d.rod((1.407, 2.021, 0.246), (2.66, 2.021, 0.246), 0.039, "iron", IRON)
    d.rod((1.482, 1.644, 0.088), (1.873, 2.021, 0.246), 0.031, "iron", IRON)
    d.sphere((2.672, 2.021, 0.246), 0.067, "brass", BRASS, 8, 4)
    for x in (2.0, 2.47):
        d.rod((x, 1.81, 0.246), (x, 2.021, 0.246), 0.021, "brass", BRASS)
    g.box((2.236, 1.652, 0.246), (0.874, 0.411, 0.093), "brass", BRASS)
    g.box((2.236, 1.652, 0.246), (0.808, 0.355, 0.127), "paint", "193f44")
    enamel_lettering(d)
    with d.local((2.079, -0.002, 0.121), (0, -0.186, 0)):
        mailbox(d)
    for x in (-0.641, 0.641):
        d.rod((x, 1.818, 0.107), (x, 1.818, 0.323), 0.018, "iron", IRON)
        d.cyl((x, 1.648, 0.31), 0.077, 0.235, "lamp", "ffd386", 7, 0.098)
        d.cyl((x, 1.784, 0.31), 0.153, 0.083, "iron", IRON, 7, 0.068)
        d.cyl((x, 1.498, 0.31), 0.071, 0.057, "iron", IRON, 7, 0.081)
        for j in range(4):
            a = j * pi / 2
            d.rod(
                (x + 0.08 * sin(a), 1.52, 0.31 + 0.08 * cos(a)),
                (x + 0.098 * sin(a), 1.766, 0.31 + 0.098 * cos(a)),
                0.011,
                "iron",
                IRON,
                5,
            )
    vane = Joinery("PostVane", root, (-1.875, 5.58, -1.077))
    vane.rod((-0.639, 0, 0), (0.57, 0, 0), 0.021, "brass", BRASS, 6)
    vane.panel([(-0.677, 0), (-0.445, -0.114), (-0.445, 0.115)], 0, 0.026, "brass", BRASS)
    vane.panel(
        [(0.237, 0), (0.391, -0.115), (0.684, -0.115), (0.576, 0), (0.684, 0.115), (0.391, 0.115)],
        0,
        0.027,
        "brass",
        BRASS,
    )
    arrow = vane.build()
    arrow.rotation_euler.z = -0.242
    return [g.build(), d.build(), tiles.build(), arrow]

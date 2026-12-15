"""TITAN telescopic fender carriages, clamping presses and three-hook hands."""

from titan_stock import ORIGIN, Plate, X, Y, Z, bearing, pin, rim, sideplate, turned

PAIRS = (-1, 1)


def hose_link(p, length, i):
    # The cable carrier hinges about local X. Three flexible lines share
    # the same constant-length guards and saddle clamps.
    for j, mat in enumerate(("black", "accent", "rubber")):
        pin(p, mat, ((j - 1) * 0.054, length * 0.5, 0), Y, 0.026, length + 0.011, 7)
    pin(p, "iron", ORIGIN, X, 0.047, 0.19, 10)
    if p.rig.draft:
        return
    pin(p, "steel", ORIGIN, X, 0.028, 0.214, 8)
    p.box("titanium", (0, 0.043, 0.031), (0.191, 0.029, 0.024), 0.006, segments=1)
    for s in PAIRS:
        p.box(
            "iron" if i % 3 else "panel",
            (s * 0.082, length * 0.5, 0),
            (0.029, length - 0.021, 0.068),
            0.009,
            segments=1,
        )
    if i in (0, 8):
        p.box("black", (0, length * (i > 0), 0), (0.224, 0.117, 0.146), 0.017, segments=1)


def arm(a, s):
    # A crossbeam slides out before the twin guide rods can descend past
    # the front wheel. Both rods stay in view as the shoulder drops.
    rail = a.rail
    pin(rail, "iron", (0, 0.023, 0), X, 0.139, 1.39, 16)
    for z in (-0.191, 0.191):
        pin(rail, "steel", (0, 0, z), X, 0.086, 1.38)
        pin(rail, "black", (s * 0.635, 0, z), X, 0.119, 0.158)
        pin(a.elbow_link, "chrome", (0, -0.124, z), Y, 0.081, 1.561)
        pin(a.elbow_link, "black", (0, 0.366, z), Y, 0.113, 0.537)
        pin(a.elbow_link, "titanium", (0, -0.766, z), Y, 0.112, 0.286)
        pin(a.elbow_link, "panel", (0, 0.126, z), Y, 0.132, 0.077)
    rail.box("titanium", (s * 0.659, 0, 0), (0.205, 0.286, 0.629), 0.038)
    a.elbow_link.box("iron", (0, 0.522, 0), (0.248, 0.214, 0.632), 0.035)
    a.elbow_link.box("titanium", (0, -0.813, 0), (0.239, 0.173, 0.588), 0.031)
    b = a.b_rail
    b.box("black", (0, 0, 0.17), (0.227, 1.785, 0.446), 0.047)
    b.box("titanium", (0, 0.443, 0.438), (0.245, 0.319, 0.622), 0.046)
    for z in (0, 0.266):
        pin(b, "steel", (s * 0.099, -0.016, z), Y, 0.061, 1.617, 14)
        pin(b, "iron", (s * 0.099, 0.695, z), Y, 0.087, 0.22, 12)
    if not b.rig.draft:
        b.tube(
            "rubber",
            [
                (0, -0.679, 0.405),
                (-s * 0.122, -0.477, 0.513),
                (-s * 0.151, 0.115, 0.536),
                (-s * 0.048, 0.488, 0.587),
            ],
            0.041,
            7,
            3,
        )
    shoulder(a, s)
    shoulder_arm = a.upper
    pin(shoulder_arm, "black", ORIGIN, X, 0.271, 1.023, 20)
    pin(shoulder_arm, "titanium", (0, 0, -0.63), Z, 0.293, 0.964, 12)
    for h in range(4):
        pin(shoulder_arm, "iron", (0, 0, -0.535 - h * 0.119), Z, 0.335, 0.071, 16)
        pin(shoulder_arm, "alloy", (0, 0, -0.538 - h * 0.119), Z, 0.347, 0.019, 16)
    for dx in PAIRS:
        x = 0.279 * dx
        pin(shoulder_arm, "chrome", (x, 0.098, -0.968), Z, 0.116, 1.137, 14)
        pin(shoulder_arm, "titanium", (x, 0.098, -0.642), Z, 0.145, 0.391, 14)
        pin(shoulder_arm, "black", (x, 0.098, -0.836), Z, 0.164, 0.089, 14)
    side = sideplate(shoulder_arm, (s * 0.319, 0.011, -0.686), s)
    side.panel("iron", 0.597, 0.654, cut=(0.18, 0.096, 0.154, 0.178), thick=0.119, b=0.023)
    if not shoulder_arm.rig.draft:
        side.offset(z=0.111).panel("panel", 0.424, 0.478, cut=0.105, thick=0.061, b=0.015)
        side.offset(z=0.17).blades(0.306, 0.174, 3, 0.037)
        side.studs([(0, 0.178), (0, -0.178)], 0.171)
        for i, mat in enumerate(("rubber", "accent", "black")):
            y = 0.171 + 0.073 * i
            shoulder_arm.tube(
                mat,
                [
                    (-s * 0.264, y, -0.297),
                    (-s * 0.379, y + 0.091, -0.436),
                    (-s * 0.369, y + 0.124, -0.812),
                    (-s * 0.201, y + 0.033, -1.049),
                ],
                0.029,
                7,
                4,
            )
        shoulder_arm.box("iron", (-s * 0.361, 0.362, -0.589), (0.089, 0.263, 0.086), 0.014)
        shoulder_arm.box("panel", (0, -0.325, -0.659), (0.598, 0.159, 0.172), 0.037)
    press(a, s)
    hand(a.hand, s)


def shoulder(a, s):
    pivot, cap = a.shoulder, a.cap
    turned(
        pivot,
        "iron",
        ORIGIN,
        (s, 0, 0),
        [
            (-0.59, 0.315),
            (-0.514, 0.373),
            (-0.358, 0.373),
            (-0.284, 0.51),
            (0.369, 0.51),
            (0.405, 0.458),
            (0.524, 0.443),
        ],
        24,
    )
    bearing(pivot, (s * 0.505, 0, -0.029), (s, 0, 0), 0.433, "titanium", 10)
    # The shell has a bevelled wedge across its top and an open service side.
    hood = Plate(cap, (0, 0.017, 0.093))
    hood.poly(
        "paint",
        [
            (-0.57, -0.373),
            (-0.345, -0.545),
            (0.403, -0.545),
            (0.6, -0.327),
            (0.6, 0.344),
            (0.378, 0.575),
            (-0.386, 0.575),
            (-0.57, 0.39),
        ],
        0.524,
        0.044,
        back=0.071,
        segments=2,
    )
    cap.prism(
        "paint",
        [
            (0, 0.231, 0.414),
            (0, 0.556, 0.334),
            (0, 0.597, -0.314),
            (0, 0.392, -0.643),
            (0, 0.183, -0.664),
            (0, 0.081, 0.22),
        ],
        (1.159, 0, 0),
        0.047,
    )
    porthole = hood.offset(y=0.049, z=0.508)
    porthole.panel(
        "panel", 1.041, 0.785, thick=0.057, cut=(0.077, 0.164, 0.146, 0.131), b=0.014, back=0.031
    )
    if s > 0:
        porthole.offset(0, -0.026, 0.041).blades(0.869, 0.546, 9, 0.051, "iron")
    else:
        porthole.offset(0, -0.026, 0.041).panel("black", 0.869, 0.557, cut=0.092, thick=0.034)
    for x in PAIRS:
        pin(pivot, "iron", (x * 0.425, -0.378, 0.374), Y, 0.107, 0.542)
        pin(pivot, "steel", (x * 0.425, -0.59, 0.451), X, 0.099, 0.236)
    # Rolled mud flap on a diagonal anti-spray bracket. The edge lip
    # and access openings remain visible in both orientations.
    front = Plate(a.fender, (0, 0.025, -0.458), X, Z)
    base = [
        (-0.652, -0.421),
        (-0.563, -0.54),
        (-0.372, -0.661),
        (0.339, -0.616),
        (0.61, -0.387),
        (0.652, 0.193),
        (0.497, 0.561),
        (0.352, 0.668),
        (-0.446, 0.613),
        (-0.658, 0.438),
    ]
    front.poly("iron", [(x * s, y) for x, y in base], 0.118, 0.021, z=-0.043)
    shell = [
        (-0.603, -0.342),
        (-0.431, -0.459),
        (0.212, -0.377),
        (0.49, -0.224),
        (0.539, 0.407),
        (0.36, 0.565),
        (-0.287, 0.565),
        (-0.611, 0.394),
    ]
    front.poly("paint", [(s * x, y) for x, y in shell], 0.139, 0.021, z=0.071, back=0.06, segments=2)
    if cap.rig.draft:
        return
    face = front.offset(z=0.208)
    face.poly(
        "panel",
        [
            (s * x, y)
            for x, y in [
                (0.346, -0.351),
                (0.497, -0.272),
                (0.547, -0.121),
                (0.533, 0.379),
                (0.338, 0.542),
                (0.246, 0.511),
                (0.395, 0.361),
                (0.379, -0.114),
            ]
        ],
        0.049,
        0.009,
    )
    lip = front.offset(z=0.067)
    lip.poly(
        "titanium",
        [
            (s * x, y)
            for x, y in [
                (-0.593, -0.409),
                (-0.373, -0.622),
                (0.315, -0.584),
                (0.58, -0.383),
                (0.576, -0.214),
                (0.215, -0.404),
                (-0.361, -0.49),
            ]
        ],
        0.077,
        0.014,
    )
    lip.studs([(s * 0.456, -0.383), (s * 0.277, -0.506), (-s * 0.367, -0.539)], 0.077, 0.031)
    face.studs(
        [
            (-s * 0.511, 0.266),
            (-s * 0.331, 0.443),
            (s * 0.261, 0.448),
            (-s * 0.488, -0.302),
            (s * 0.251, -0.236),
        ],
        0.006,
        0.032,
        "titanium",
    )
    a.fender.tube(
        "black",
        [
            face.at(-s * 0.427, -0.288, -0.023),
            face.at(-s * 0.276, -0.385, 0.02),
            face.at(s * 0.077, -0.343, 0.019),
            face.at(s * 0.275, -0.314, -0.082),
        ],
        0.028,
        8,
        3,
    )
    for x, y in [(-0.36, -0.349), (0.125, -0.329)]:
        a.fender.box("titanium", face.at(s * x, y, 0.025), (0.068, 0.069, 0.117), 0.008, segments=1)
    if s > 0:
        face.offset(-0.054, 0.126).stamp("02", 0.525, 0.367, "ink", z=0.004)
        face.offset(-0.059, -0.187).strip("ink", 0.641, 0.077, thick=0.012)
        face.offset(-0.163, -0.187).bands(0.412, 0.058, 7, z=0.014, mat="yellow")
        face.offset(0.166, -0.187).stamp("TT", 0.12, 0.042, z=0.014)
        face.offset(-0.426, 0.041).strip("ink", 0.021, 0.319, thick=0.012)
    else:
        # An exposed quick-release manifold on the service side replaces
        # the unit number. The two hose sockets have separate dust caps.
        service = face.offset(0.046, 0.085)
        service.panel("panel", 0.771, 0.548, cut=(0.125, 0.083, 0.094, 0.184), thick=0.039, b=0.009)
        service.offset(z=0.034).panel(
            "black", 0.706, 0.476, cut=(0.085, 0.074, 0.07, 0.136), thick=0.033, b=0.011
        )
        for x, r, d in ((-0.169, 0.133, 0.017), (0.128, 0.192, -0.006)):
            here = service.offset(x, d, 0.054)
            rim(a.fender, "titanium", here.at(), here.n, r, 0.039, 0.049, 18)
            pin(a.fender, "iron", here.at(z=0.036), here.n, r - 0.043, 0.057, 12)
            pin(a.fender, "panel" if x > 0 else "steel", here.at(z=0.067), here.n, r - 0.077, 0.039, 8)
            here.offset(z=0.086).strip("ink", 0.093, 0.027)
        face.offset(0.041, -0.257).bands(0.556, 0.056, 6, z=0.004)
    edge = sideplate(a.fender, (s * 0.624, -0.044, -0.388), s)
    edge.panel("iron", 0.943, 0.159, thick=0.064, cut=0.041, b=0.011)
    edge.offset(z=0.05).strip("white", 0.787, 0.066, thick=0.021)
    edge.offset(z=0.071).bands(0.78, 0.065, 7, mat="red", left=s < 0)
    for y in (-0.289, 0.269):
        a.fender.cyl("titanium", front.at(s * 0.56, y, 0.131), front.at(s * 0.722, y, 0.148), 0.071, n=10)
        a.fender.cyl("black", front.at(s * 0.71, y, 0.148), front.at(s * 0.734, y, 0.148), 0.044, n=8)
    # Protective loop around the edge of the bearing.
    a.fender.tube(
        "paint",
        [
            front.at(s * 0.645, -0.282, 0.132),
            front.at(s * 0.73, -0.19, 0.241),
            front.at(s * 0.733, 0.28, 0.242),
            front.at(s * 0.524, 0.501, 0.146),
        ],
        0.031,
        8,
        3,
    )
    porthole.studs([(x * 0.46, y * 0.203) for x in PAIRS for y in PAIRS], 0.06, 0.026, "iron")
    porthole.offset(y=0.309, z=0.048).strip("black", 0.575, 0.071, thick=0.031)
    porthole.offset(y=0.312, z=0.068).strip("warning", 0.39, 0.032, thick=0.023)
    duct = porthole.offset(y=-0.026, z=0.075)
    if s > 0:
        for d in PAIRS:
            duct.poly(
                "titanium",
                [(x * d, y) for x, y in [(0.398, 0.279), (0.44, 0.258), (0.304, -0.26), (0.252, -0.26)]],
                0.081,
                0.007,
                -0.008,
            )
            duct.studs([(d * 0.285, -0.213), (d * 0.41, 0.218)], 0.074)
    else:
        for j in range(3):
            x = (j - 1) * 0.251
            pin(cap, "titanium", duct.at(x, 0, 0.013), Y, 0.099, 0.441, 12)
            for h in (-0.143, 0.143):
                pin(cap, "iron", duct.at(x, h, 0.013), Y, 0.108, 0.049)
            pin(cap, "black", duct.at(x, 0.186, 0.013), Y, 0.097, 0.038, 12)
        for j in PAIRS:
            duct.offset(y=j * 0.155, z=0.083).strip("iron", 0.798, 0.066, thick=0.038, b=0.007)
            duct.studs([(x * 0.338, j * 0.154) for x in PAIRS], 0.12, 0.021)
    top = Plate(cap, (0, 0.578, 0.009), X, (0, 0, -1))
    top.panel("titanium", 0.876, 0.791, thick=0.058, cut=0.081, b=0.014)
    top.offset(z=0.053).panel("panel", 0.723, 0.658, thick=0.034, cut=0.066, b=0.009)
    top.studs([(x * 0.371, y * 0.321) for x in PAIRS for y in PAIRS], 0.059, 0.026)
    # Left has a beacon, right carries a folded transfer eye.
    if s > 0:
        pin(cap, "black", (0.127, 0.69, -0.087), Y, 0.143, 0.077, 16)
        pin(cap, "warning", (0.127, 0.782, -0.087), Y, 0.099, 0.134, 16)
        pin(cap, "iron", (0.127, 0.858, -0.087), Y, 0.105, 0.029, 16)
    else:
        cap.tube(
            "iron",
            [(0.129, 0.666, 0.207), (0.137, 0.766, 0.168), (0.137, 0.766, -0.221), (0.134, 0.665, -0.267)],
            0.041,
            8,
            3,
        )
        top.offset(-0.14, -0.013, 0.089).warning(0.123)
    # Yellow guard rails run around the working side of the carrier, over
    # the drum. Angle them back to clear the telescoping shoulder guide.
    cap.tube(
        "paint",
        [
            (s * 0.484, 0.284, -0.47),
            (s * 0.606, 0.521, -0.456),
            (s * 0.616, 0.797, -0.333),
            (s * 0.616, 0.797, 0.282),
            (s * 0.568, 0.761, 0.436),
            (s * 0.497, 0.52, 0.49),
        ],
        0.027,
        8,
        3,
    )
    cap.tube(
        "paint",
        [(s * 0.608, 0.654, -0.368), (s * 0.608, 0.654, 0.329), (s * 0.552, 0.614, 0.45)],
        0.021,
        7,
        2,
    )
    shroud = sideplate(cap, (s * 0.569, 0.172, 0.278), s)
    shroud.panel("panel", 0.589, 0.665, cut=0.094, thick=0.077, b=0.018)
    shroud.offset(z=0.07).panel("paint", 0.492, 0.524, cut=0.066, thick=0.046, b=0.012)
    if s > 0:
        shroud.offset(z=0.117).stamp("8X8", 0.376, 0.138, "ink")
    else:
        shroud.offset(z=0.118).warning(0.135)
    shroud.studs([(0.164, -0.18), (0.164, 0.18), (-0.164, -0.18), (-0.164, 0.18)], 0.117, 0.023, "titanium")
    for x in PAIRS:
        cap.tube(
            "black",
            [
                (x * 0.332, 0.433, -0.408),
                (x * 0.322, 0.397, -0.701),
                (x * 0.28, 0.15, -0.718),
                (x * 0.262, 0.098, -0.491),
            ],
            0.049,
            8,
            4,
        )
    pivot.box("iron", (0, 0.022, -0.481), (0.874, 0.638, 0.189), 0.091)
    Plate(pivot, (0, -0.074, -0.574), (-1, 0, 0)).blades(0.731, 0.345, 5, 0.057)


def press(a, s):
    barrel, shell, cuff = a.lower, a.guard, a.cuff
    pin(barrel, "black", ORIGIN, X, 0.372, 1.047, 20)
    bearing(barrel, (s * 0.496, 0, 0), (s, 0, 0), 0.357, "panel", 9)
    bearing(barrel, (-s * 0.495, 0, 0), (-s, 0, 0), 0.281, "iron")
    turned(
        barrel,
        "titanium",
        ORIGIN,
        (0, 0, -1),
        [(0.101, 0.306), (0.287, 0.447), (0.936, 0.447), (1.103, 0.379), (1.24, 0.366)],
        12,
    )
    for dx in PAIRS:
        for dy in PAIRS:
            x, y = 0.301 * dx, 0.275 * dy
            pin(barrel, "steel", (x, y, -0.762), Z, 0.102, 1.082)
            pin(barrel, "black", (x, y, -0.496), Z, 0.139, 0.252)
    # A stepped shroud sits to one side of the pressure vessel. It leaves
    # a wedge open at the bottom for the return pipes and wrist guide.
    side = sideplate(shell, (s * 0.31, 0.028, -0.739), s)
    casting = [
        (-0.604, -0.348),
        (-0.327, -0.617),
        (0.473, -0.618),
        (0.648, -0.451),
        (0.648, 0.437),
        (0.343, 0.624),
        (-0.279, 0.623),
        (-0.608, 0.342),
    ]
    side.poly("iron", [(s * x, y) for x, y in casting], 0.229, 0.051, segments=2)
    outer = side.offset(z=0.206)
    casting = [
        (-0.578, 0.243),
        (-0.47, 0.363),
        (-0.171, 0.553),
        (0.369, 0.544),
        (0.522, 0.426),
        (0.58, 0.072),
        (0.414, -0.151),
        (0.073, -0.242),
        (-0.253, -0.123),
        (-0.508, -0.256),
        (-0.584, -0.177),
    ]
    outer.poly("paint", [(s * x, y) for x, y in casting], 0.204, 0.033, back=0.064, segments=2)
    lower = [
        (-0.417, -0.464),
        (-0.189, -0.197),
        (0.092, -0.302),
        (0.48, -0.202),
        (0.6, -0.266),
        (0.572, -0.434),
        (0.415, -0.553),
        (-0.283, -0.556),
    ]
    outer.poly("panel", [(s * x, y) for x, y in lower], 0.109, 0.017, z=0.009, back=0.047)
    shell.prism(
        "paint",
        [
            (0, 0.247, -0.223),
            (0, 0.517, -0.344),
            (0, 0.655, -0.592),
            (0, 0.66, -1.066),
            (0, 0.512, -1.268),
            (0, 0.212, -1.243),
        ],
        (1.05, 0, 0),
        0.062,
    )
    # The angle of this crosshead follows the cylinders under the elbow.
    plate = Plate(cuff, (0, 0.042, 0), X, Z)
    plate.panel("iron", 1.281, 0.89, thick=0.183, cut=(0.114, 0.172, 0.16, 0.19), b=0.046)
    blank = [
        (-0.618, -0.211),
        (-0.435, -0.36),
        (0.455, -0.382),
        (0.618, -0.196),
        (0.617, 0.192),
        (0.422, 0.263),
        (0.165, 0.418),
        (-0.269, 0.418),
        (-0.586, 0.287),
    ]
    plate.poly("paint", [(s * x, y) for x, y in blank], 0.154, 0.036, z=0.163, back=0.041, segments=2)
    if shell.rig.draft:
        return
    face = side.offset(z=0.408)
    # Split two-piece casting around an inclined, deeply recessed intake.
    channel = [
        (-0.452, 0.191),
        (-0.162, 0.459),
        (0.301, 0.421),
        (0.411, 0.158),
        (0.271, -0.068),
        (0.116, -0.114),
        (-0.127, -0.027),
        (-0.418, -0.05),
    ]
    face.poly("panel", [(s * x, y) for x, y in channel], 0.044, 0.011)
    face.poly("black", [(s * x * 0.91, y * 0.848 + 0.019) for x, y in channel], 0.034, 0.009, z=0.036)
    for i in range(6):
        x = -0.342 + 0.112 * i
        y = 0.151 + 0.105 * (i > 0) + 0.101 * (i > 1) - 0.089 * (i > 3)
        face.poly(
            "titanium",
            [(s * u, v) for u, v in [(x, 0.014), (x + 0.046, 0.014), (x + 0.136, y), (x + 0.09, y)]],
            0.033,
            0.005,
            z=0.061,
        )
    face.studs(
        [(s * 0.465, 0.077), (s * 0.36, 0.391), (-s * 0.447, 0.247), (-s * 0.482, -0.138)],
        0.004,
        0.031,
        "titanium",
    )
    for x in (-0.261, 0.441):
        pin(shell, "iron", outer.at(s * x, -0.414, 0.119), (s, 0, 0), 0.078, 0.054, 14)
        pin(shell, "alloy", outer.at(s * x, -0.414, 0.147), (s, 0, 0), 0.049, 0.024, 10)
        pin(shell, "ink", outer.at(s * x, -0.414, 0.162), (s, 0, 0), 0.029, 0.017, 6)
    outer.offset(s * 0.076, -0.408, 0.106).strip("ink", 0.453, 0.097, thick=0.021)
    outer.offset(s * 0.076, -0.408, 0.127).bands(0.421, 0.081, 6, mat="yellow")
    shell.tube(
        "black",
        [
            outer.at(-s * 0.454, -0.19, 0.08),
            outer.at(-s * 0.313, -0.238, 0.152),
            outer.at(s * 0.08, -0.3, 0.161),
            outer.at(s * 0.461, -0.153, 0.133),
            outer.at(s * 0.544, -0.173, 0.02),
        ],
        0.048,
        8,
        3,
    )
    # Both hoses remain inside the grab rail. The third run is the
    # articulated carrier whose first and last pins follow the two castings.
    for x in (-0.327, 0.16):
        barrel.tube(
            "black",
            [
                (x, 0.231, -0.135),
                (x, 0.492, -0.309),
                (x, 0.556, -0.367),
                (x, 0.556, -0.822),
                (x, 0.312, -1.015),
            ],
            0.047,
            8,
            3,
        )
    top = Plate(shell, (0, 0.649, -0.793), X, (0, 0, -1))
    top.panel("titanium", 0.776, 0.559, thick=0.047, cut=0.093, b=0.014)
    top.offset(z=0.044).panel("iron", 0.632, 0.466, thick=0.04, cut=0.082, b=0.009)
    top.offset(z=0.083).warning(0.136)
    top.studs([(0.327, 0.157), (-0.327, 0.157), (0.327, -0.157), (-0.327, -0.157)], 0.047)
    for x in PAIRS:
        shell.tube(
            "paint",
            [
                (x * 0.376, 0.496, -0.396),
                (x * 0.387, 0.835, -0.561),
                (x * 0.387, 0.857, -1.064),
                (x * 0.365, 0.543, -1.242),
            ],
            0.028,
            8,
            3,
        )
    # A small pressure gauge sits between two angle cleats on the cuff.
    edge = plate.offset(z=0.316)
    port = edge.offset(-s * 0.155, 0.015)
    rim(cuff, "panel", port.at(), port.n, 0.289, 0.093, 0.061, 22)
    pin(cuff, "black", port.at(z=0.029), port.n, 0.2, 0.067, 18)
    rim(cuff, "titanium", port.at(z=0.046), port.n, 0.165, 0.054, 0.052, 18)
    pin(cuff, "iron", port.at(z=0.067), port.n, 0.119, 0.053, 12)
    pin(cuff, "alloy", port.at(z=0.092), port.n, 0.076, 0.037, 8)
    pin(cuff, "ink", port.at(z=0.111), port.n, 0.041, 0.012, 6)
    light = edge.offset(0.294 * s, 0.031)
    light.panel("black", 0.255, 0.313, cut=0.053, thick=0.039, b=0.012)
    for i in range(3):
        light.offset(0, (i - 1) * 0.081, 0.038).strip("warning" if i == 2 else "iron", 0.186, 0.048)
    for x in PAIRS:
        edge.studs([(x * 0.512, 0.145), (x * 0.498, -0.171)], r=0.035, mat="titanium")
        cuff.tube(
            "iron",
            [
                edge.at(x * 0.521, -0.164),
                edge.at(x * 0.48, -0.259, 0.049),
                edge.at(x * 0.313, -0.384, -0.034),
                edge.at(x * 0.247, -0.345, -0.186),
            ],
            0.044,
            7,
            2,
        )
    for z in (-0.395, -0.73, -1.064):
        pin(barrel, "black", (0, 0, z), Z, 0.481, 0.067, 16)
        pin(barrel, "panel", (0, 0, z - 0.019), Z, 0.5, 0.024, 16)
    for y in (-0.216, 0.183):
        x = -s * 0.393
        pin(barrel, "iron", (x, y, -0.738), Z, 0.145, 0.842, 14)
        pin(barrel, "titanium", (x, y, -0.69), Z, 0.154, 0.571, 14)
        pin(barrel, "alloy", (x, y, -0.539), Z, 0.16, 0.051, 14)
        barrel.tube(
            "rubber",
            [
                (x, y, -0.395),
                (-s * 0.531, y, -0.339),
                (-s * 0.502, y * 0.463, -0.192),
                (-s * 0.338, 0, -0.138),
            ],
            0.04,
            7,
            3,
        )


def hand(p, s):
    # Each hand stores over the second tyre as a cast, enclosed hitch.
    pin(p, "black", (0, 0, 0.061), Z, 0.381, 0.242, 18)
    pin(p, "steel", (0, 0, 0.207), Z, 0.314, 0.382, 16)
    pin(p, "titanium", (0, 0, 0.215), Z, 0.346, 0.046, 16)
    palm = Plate(p, (0, 0.037, -0.026), X, (0, -1, 0))
    palm.panel("iron", 1.058, 0.669, thick=0.478, cut=0.127, b=0.048, back=-0.158, segments=2)
    knuckles = Plate(p, (0, -0.246, -0.301), X, Z)
    knuckles.panel(
        "titanium", 1.01, 0.539, thick=0.102, cut=(0.049, 0.049, 0.115, 0.115), b=0.028, segments=2
    )
    if p.rig.draft:
        return
    for i in (-1, 0, 1):
        y = -0.348 + 0.014 * abs(i)
        x = 0.294 * i
        p.prism(
            "panel" if i else "paint",
            [
                (x, y + 0.085, -0.13),
                (x, y - 0.021, -0.14),
                (x, y - 0.092, -0.259),
                (x, y - 0.092, -0.408),
                (x, y + 0.017, -0.534),
                (x, y + 0.091, -0.53),
            ],
            (0.256, 0, 0),
            0.026,
        )
        p.box("iron", (x, y - 0.086, -0.327), (0.14, 0.039, 0.138), 0.008)
        p.bolt((x, y - 0.104, -0.337), (0, -1, 0), 0.031)
        p.tube(
            "black",
            [
                (0.225 * i, 0.214, 0.008),
                (0.259 * i, 0.386, -0.134),
                (0.29 * i, 0.399, -0.312),
                (0.294 * i, 0.225, -0.423),
            ],
            0.044,
            7,
            3,
        )
    cap = sideplate(p, (s * 0.521, 0.027, -0.293), s)
    cap.panel("panel", 0.321, 0.416, -0.026, 0.104, cut=0.086, b=0.014)
    cap.offset(z=0.073).panel("paint", 0.218, 0.33, thick=0.044, cut=0.061, b=0.017)
    cap.studs([(0, 0.089), (0, -0.089)], 0.117, 0.034)
    pin(p, "titanium", (-s * 0.423, 0.041, -0.145), Y, 0.148, 0.448)
    pin(p, "black", (-s * 0.423, -0.187, -0.145), Y, 0.101, 0.038)


def finger(base, tip, s, i):
    thumb = i == 3
    length = 0.319 if thumb else 0.39
    w = 0.269 if thumb else 0.244
    pin(base, "black", ORIGIN, X, 0.142, w + 0.015, 14)
    pin(base, "alloy", ORIGIN, X, 0.082, w + 0.019, 12)
    base.prism(
        "titanium",
        [
            (0, -0.094, 0.016),
            (0, -0.121, -0.055),
            (0, -0.122, -length + 0.062),
            (0, -0.077, -length),
            (0, 0.094, -length),
            (0, 0.098, 0.018),
        ],
        (w, 0, 0),
        0.018,
    )
    pin(tip, "iron", ORIGIN, X, 0.125, w + 0.008, 14)
    pin(tip, "steel", ORIGIN, X, 0.071, w + 0.011, 12)
    tip.prism(
        "iron",
        [
            (0, -0.091, 0.023),
            (0, -0.107, -0.055),
            (0, -0.082, -0.238),
            (0, 0.014, -0.34),
            (0, 0.127, -0.352),
            (0, 0.103, -0.122),
            (0, 0.064, 0.012),
        ],
        (w * 0.97, 0, 0),
        0.023,
    )
    if base.rig.draft:
        return
    block = Plate(base, (0, -0.117, -length * 0.548), X, Z)
    block.panel("alloy", w * 0.836, 0.16, -0.011, 0.055, cut=0.036, b=0.009)
    block.offset(z=0.043).strip("black", w * 0.58, 0.041, thick=0.008)
    tip.box("rubber", (0, 0.107, -0.18), (w * 0.86, 0.056, 0.208), 0.014, rot=(0.131, 0, 0), segments=1)
    tip.box("titanium", (0, -0.037, -0.236), (w * 0.95, 0.068, 0.126), 0.013, rot=(0.618, 0, 0))
    for x in PAIRS:
        base.cyl("iron", (x * w * 0.51, 0, 0), (x * (w * 0.54 + 0.011), 0, 0), 0.037, n=6)
        tip.cyl("black", (x * w * 0.512, 0, 0), (x * (w * 0.512 + 0.016), 0, 0), 0.034, n=6)

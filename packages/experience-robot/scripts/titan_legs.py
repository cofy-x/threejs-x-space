"""TITAN load rails, eccentric wheel drives and split landing shoes."""

from titan_stock import ORIGIN, Plate, X, Y, Z, bearing, pin, sideplate, turned

PAIRS = (-1, 1)


def gaiter(p, length, r, i, count):
    """A pair of linked slides keeps the instep tied to the ankle."""
    if i == 0:
        pin(p, "black", ORIGIN, X, 0.082, 0.924)
    for j in PAIRS:
        x = j * 0.412
        if i == 0:
            pin(p, "iron", (x, length * 0.5, 0), Y, r, length)
            pin(p, "titanium", (x, 0.312, 0), Y, r + 0.012, 0.096)
            pin(p, "panel", (x, 0.394, 0), Y, r + 0.004, 0.046)
        else:
            pin(p, "chrome", (x, length * 0.5, 0), Y, r * 0.72, length)
            pin(p, "black", (x, length, 0), X, r + 0.014, 0.126)
    if i == count - 1:
        pin(p, "steel", (0, length, 0), X, r * 0.62, 0.934)
        p.box("black", (0, length - 0.102, 0), (0.743, 0.089, 0.075), 0.014, segments=1)


def tongue(p, length, r, i, count):
    """A telescoping kicker between the moving heel cover and toe beam."""
    y = length * 0.5
    if i == 0:
        pin(p, "titanium", (0, 0, 0), X, r, 0.931)
        p.box("iron", (0, y, 0), (0.763, length, 2 * r), 0.021)
        for j in PAIRS:
            x = j * 0.373
            p.box("black", (x, y, 0), (0.117, length, 0.212), 0.022)
            pin(p, "panel", (x, length - 0.063, 0), X, 0.058, 0.177, 12)
            pin(p, "iron", (x, length - 0.063, 0), X, 0.035, 0.185, 6)
        p.box("titanium", (0, length - 0.035, 0), (0.772, 0.07, 0.202), 0.011, segments=1)
    else:
        for j in PAIRS:
            x = j * 0.277
            pin(p, "alloy", (x, y, 0), Y, 0.078, length)
            pin(p, "black", (x, length, 0), X, 0.089, 0.193)
        p.box("black", (0, y, 0), (0.414, length, 0.126), 0.021)
        for j in range(4):
            p.box("titanium", (0, length - 0.093 - 0.059 * j, 0), (0.442, 0.039, 0.173), 0.012, segments=1)


def leg(bogie, s):
    # In transport the upper and lower beams run along the length of the frame.
    rail, knee = bogie.upper, bogie.lower
    for a in PAIRS:
        x = a * 0.289
        side = sideplate(rail, (x, 0, -0.772), a)
        side.panel("titanium", 1.553, 0.644, thick=0.119, cut=(0.186, 0.103, 0.131, 0.165), b=0.029)
        pin(rail, "steel", (x, 0.273, -0.722), Z, 0.071, 1.187)
        rail.box("iron", (x, -0.186, -0.754), (0.217, 0.153, 1.215), 0.032)
        if rail.rig.draft:
            continue
        side.offset(z=0.115).panel("iron", 0.989, 0.388, thick=0.049, cut=0.094, b=0.012)
        side.offset(z=0.164).blades(0.719, 0.232, 4, 0.052, "alloy")
        side.studs([(u * 0.589, v * 0.172) for u in PAIRS for v in PAIRS], 0.12, 0.034)
    pin(rail, "black", (0, 0, -0.766), Z, 0.259, 1.38, 16)
    pin(rail, "alloy", (0, 0, -0.988), Z, 0.273, 0.571, 16)
    pin(rail, "titanium", (0, 0, -0.681), Z, 0.291, 0.136, 16)
    pin(rail, "panel", (0, 0, -0.603), Z, 0.277, 0.058, 16)
    pin(rail, "iron", (0, 0, -0.183), X, 0.281, 0.924, 20)
    pin(rail, "titanium", (s * 0.431, -0.146, -0.928), X, 0.196, 0.213, 16)
    # Split thigh guard. The outer shell sits over the hub, leaving a deep
    # channel open around the tie rod and the oil feed on the inner rail.
    thigh = bogie.hip_plate
    guard = Plate(thigh, (0, 0.086, 0), X, Z)
    profile = [
        (-0.517, -0.28),
        (-0.376, -0.47),
        (0.186, -0.549),
        (0.483, -0.354),
        (0.477, 0.306),
        (0.154, 0.434),
        (-0.266, 0.388),
        (-0.448, 0.216),
    ]
    guard.poly("iron", [(s * x, y) for x, y in profile], 0.171, 0.028, back=-0.071)
    outer = [
        (s * x, y)
        for x, y in [
            (-0.103, 0.351),
            (0.141, 0.433),
            (0.497, 0.251),
            (0.526, -0.126),
            (0.277, -0.481),
            (0.098, -0.498),
            (-0.084, -0.366),
            (-0.013, 0.071),
        ]
    ]
    guard.poly("paint", outer, 0.143, 0.019, 0.163, back=0.057, segments=2)
    guard.poly(
        "titanium",
        [
            (s * x, y)
            for x, y in [
                (-0.488, -0.224),
                (-0.426, 0.138),
                (-0.264, 0.331),
                (-0.124, 0.29),
                (-0.179, -0.327),
                (-0.318, -0.378),
            ]
        ],
        0.088,
        0.014,
        0.169,
    )
    if not rail.rig.draft:
        guard.studs([(s * 0.168, 0.341), (s * 0.432, 0.166), (s * 0.168, -0.403)], 0.307, 0.032, "iron")
        guard.studs([(-s * 0.362, 0.199), (-s * 0.34, -0.302)], 0.257, 0.026, "black")
        guard.offset(s * 0.164, -0.018, 0.305).strip("panel", 0.134, 0.39, thick=0.013)
        guard.offset(s * 0.164, -0.018, 0.318).strip("iron", 0.073, 0.318, thick=0.022)
        guard.offset(s * 0.164, -0.069, 0.34).strip("ink", 0.034, 0.126)
        for i, mat in enumerate(("copper", "black")):
            x = -s * (0.087 + 0.084 * i)
            thigh.tube(
                mat,
                [
                    (x, -0.057, 0.292),
                    (x, -0.187, 0.281),
                    (x - 0.019 * s, -0.226, 0.154),
                    (x - 0.049 * s, -0.226, -0.209),
                    (x + 0.049 * s, -0.213, -0.322),
                    (x + 0.053 * s, -0.061, -0.423),
                ],
                0.037,
                8,
                2,
            )
        pin(thigh, "steel", (-s * 0.141, -0.244, -0.212), X, 0.047, 0.218, 10)
        for i in range(3):
            x = s * (0.097 + 0.075 * i)
            rail.tube(
                ("black", "copper", "black")[i],
                [
                    (x, 0.14, -0.086),
                    (x, 0.337, -0.198),
                    (x, 0.388, -0.488),
                    (x, 0.381, -1.114),
                    (x, 0.207, -1.401),
                ],
                0.031,
                7,
                2,
            )
        for h in (-0.351, -0.825):
            rail.box("iron", (s * 0.177, 0.362, h), (0.322, 0.126, 0.093), 0.011, segments=1)
            rail.bolt((s * 0.134, 0.424, h), Y, 0.025)
        rail.cyl("iron", bogie.knee_ram.origin, (-s * 0.203, 0.158, -0.751), 0.085, n=10)
    pin(knee, "black", ORIGIN, X, 0.413, 0.922, 24)
    for a in PAIRS:
        bearing(knee, (a * 0.438, 0, 0), (a, 0, 0), 0.365, "titanium", 9)
        # The accumulators sit behind the retracted guard. Their centre
        # channel carries two narrow rails and the anti-roll key.
        pin(knee, "chrome", (a * 0.27, 0.154, -0.917), Z, 0.121, 1.319, 16)
        pin(knee, "black", (a * 0.27, 0.154, -0.733), Z, 0.144, 0.796, 16)
        pin(knee, "panel", (a * 0.27, 0.154, -1.155), Z, 0.154, 0.088, 16)
        pin(knee, "alloy", (a * 0.27, 0.154, -0.556), Z, 0.154, 0.103, 16)
        side = sideplate(knee, (a * 0.326, 0.171, -0.912), a)
        side.panel(
            "titanium", 0.826, 0.337, thick=0.146, cut=(0.105, 0.108, 0.101, 0.119), b=0.021, back=0.042
        )
        if not knee.rig.draft:
            side.offset(z=0.143).panel("iron", 0.717, 0.293, thick=0.042, cut=0.084, b=0.014)
            side.offset(z=0.187).stamp("02", 0.216, 0.202, "alloy")
            side.studs([(x * 0.266, y * 0.112) for x in PAIRS for y in PAIRS], 0.185, 0.026)
    knee.box("titanium", (0, 0.106, -1.405), (0.862, 0.414, 0.202), 0.061)
    for j in PAIRS:
        knee.box("black", (j * 0.233, 0.154, -0.936), (0.252, 0.284, 1.122), 0.054)
    shin_slide(knee, bogie.guide, bogie.shield)
    # Rear manifold and armoured return loop join the rod end to a heel clevis.
    if not knee.rig.draft:
        for x, mat in ((0.235, "black"), (0.138, "rubber"), (0.045, "copper")):
            knee.tube(
                mat,
                [
                    (s * x, 0.177, -0.151),
                    (s * x, 0.424, -0.452),
                    (s * x, 0.448, -0.678),
                    (s * x, 0.384, -1.231),
                    (s * x, 0.18, -1.41),
                ],
                0.044,
                8,
                3,
            )
        for mount in (bogie.knee_ram.pin, bogie.achilles.origin):
            z = mount.z + 0.075
            knee.box("titanium", (0, 0.354, z), (0.742, 0.165, 0.122), 0.017, segments=1)
            pin(knee, "alloy", mount, X, 0.09, 0.14, 12)
            knee.bolt((s * 0.237, 0.434, z), Y, 0.033)
    shield(bogie.knee, bogie.shield, s)
    ankle(bogie, s)
    shoe(bogie.sole, bogie.toe, bogie.lugs, bogie.instep, s)


def shin_slide(bogie, slide, shin):
    """Twin rails guide a keyed plunger between the bogie beams."""
    for z in (-0.39, -1.04):
        bogie.box("iron", (0, 0.162, z), (0.613, 0.191, 0.102), 0.019, segments=1)
    slide.box("iron", (0, 0, 0), (0.052, 0.061, 0.149), 0.009, segments=1)
    for s in PAIRS:
        x = s * 0.053
        pin(bogie, "alloy", (x, 0.222, -0.715), Z, 0.023, 0.676)
        turned(
            slide,
            "titanium",
            (x, 0, 0),
            Z,
            [
                (-0.106, 0.038),
                (-0.1, 0.041),
                (0.1, 0.041),
                (0.106, 0.038),
                (0.106, 0.026),
                (0.074, 0.022),
                (-0.074, 0.022),
                (-0.106, 0.026),
            ],
            16,
            bore=True,
        )
    # Keep the socket open on the exposed end. A short guide pad takes
    # up the play inside the four faces of the rectangular sleeve.
    slide.box("chrome", (0, -0.278, 0), (0.051, 0.524, 0.092), 0.007, segments=1)
    for s in PAIRS:
        shin.box("titanium", (s * 0.035, 0.067, 0.096), (0.014, 0.254, 0.149), 0.003, segments=1)
        shin.box("titanium", (0, 0.067, 0.096 + s * 0.062), (0.071, 0.254, 0.025), 0.004, segments=1)
        shin.box("steel", (s * 0.035, 0.148, 0.096), (0.022, 0.045, 0.155), 0.004, segments=1)


def shield(cap, shin, s):
    # The knee has a raised rub bar. Deep keys are flush at the top and
    # project at the front to keep the optics away from the ground.
    top = Plate(cap, (0, 0.109, 0.053), X, Z)
    shape = [
        (-0.617, -0.109),
        (-0.357, -0.439),
        (0.231, -0.496),
        (0.556, -0.267),
        (0.622, 0.151),
        (0.413, 0.342),
        (0.147, 0.443),
        (-0.244, 0.438),
        (-0.558, 0.266),
    ]
    top.poly("iron", [(s * x, y) for x, y in shape], 0.221, 0.029, back=-0.11, segments=2)
    helmet = [
        (-0.501, 0.031),
        (-0.267, -0.131),
        (0.352, -0.076),
        (0.551, 0.178),
        (0.404, 0.309),
        (0.072, 0.414),
        (-0.318, 0.374),
        (-0.538, 0.198),
    ]
    top.poly("paint", [(s * x, y) for x, y in helmet], 0.209, 0.034, 0.201, back=0.116, segments=2)
    lower = [
        (-0.436, -0.213),
        (-0.326, -0.423),
        (0.182, -0.472),
        (0.457, -0.248),
        (0.509, -0.065),
        (0.306, -0.127),
        (-0.208, -0.188),
        (-0.482, -0.091),
    ]
    top.poly("titanium", [(s * x, y) for x, y in lower], 0.146, 0.023, 0.184, back=0.052, segments=2)
    if not cap.rig.draft:
        gauge = top.offset(-s * 0.061, 0.094, 0.404)
        gauge.poly(
            "panel",
            [
                (s * x, y)
                for x, y in [
                    (-0.357, 0.106),
                    (-0.042, 0.18),
                    (0.384, 0.109),
                    (0.261, -0.058),
                    (-0.162, -0.106),
                    (-0.346, -0.045),
                ]
            ],
            0.044,
            0.012,
        )
        gauge.offset(y=0.009, z=0.038).panel("black", 0.555, 0.138, cut=0.041, thick=0.046, b=0.009)
        gauge.offset(y=0.007, z=0.066).strip("warning", 0.374, 0.029, thick=0.026)
        gauge.studs([(-0.235, 0.004), (0.235, 0.004)], 0.085, 0.019)
        top.studs([(s * 0.407, 0.167), (-s * 0.337, 0.257)], 0.411, 0.031, "titanium")
        top.studs([(s * 0.291, -0.234), (-s * 0.273, -0.299)], 0.331, 0.035, "iron")
        cap.tube(
            "black",
            [
                top.at(-s * 0.509, -0.051, 0.196),
                top.at(-s * 0.472, -0.207, 0.333),
                top.at(-s * 0.344, -0.384, 0.372),
                top.at(s * 0.132, -0.437, 0.382),
                top.at(s * 0.267, -0.421, 0.322),
                top.at(s * 0.52, -0.172, 0.21),
            ],
            0.043,
            8,
            3,
        )
        for a in PAIRS:
            flange = sideplate(cap, (a * 0.501, -0.016, 0.097), a)
            flange.panel("titanium", 0.454, 0.245, thick=0.083, cut=0.063, b=0.014)
            flange.offset(z=0.081).strip("iron", 0.313, 0.093, thick=0.033)
            flange.studs([(0, 0)], 0.117, 0.031)
    shank = Plate(shin, (0, 0.064, -0.069), X, Z)
    shank.poly(
        "iron",
        [
            (-0.489, -0.242),
            (-0.329, -0.455),
            (0.314, -0.455),
            (0.492, -0.255),
            (0.5, 0.234),
            (0.334, 0.292),
            (-0.351, 0.292),
            (-0.49, 0.221),
        ],
        0.151,
        0.021,
        back=0.053,
        segments=2,
    )
    # A pair of arms protect the bright, recessed lower shock column.
    for j in PAIRS:
        cheek = [
            (j * x, y)
            for x, y in [
                (0.116, -0.387),
                (0.301, -0.463),
                (0.497, -0.273),
                (0.556, 0.223),
                (0.478, 0.303),
                (0.218, 0.296),
                (0.12, 0.136),
                (0.202, -0.147),
            ]
        ]
        shank.poly("paint" if s == j else "panel", cheek, 0.167, 0.027, 0.144, back=0.14, segments=2)
    pin(shin, "alloy", (0, -0.15, -0.122), Z, 0.134, 0.728, 16)
    if shin.rig.draft:
        return
    pin(shin, "iron", (0, -0.146, 0.053), Z, 0.168, 0.338, 16)
    pin(shin, "panel", (0, -0.15, -0.101), Z, 0.186, 0.082, 16)
    pin(shin, "black", (0, -0.15, -0.38), Z, 0.162, 0.12, 16)
    for j in range(4):
        pin(shin, "titanium", (0, -0.15, -0.021 + 0.068 * j), Z, 0.176, 0.033, 16)
    lip = shank.offset(y=-0.305, z=0.303)
    lip.poly(
        "titanium",
        [
            (-0.361, 0.012),
            (-0.138, -0.113),
            (0.135, -0.113),
            (0.363, 0.01),
            (0.334, 0.113),
            (0.09, 0.032),
            (-0.123, 0.032),
            (-0.33, 0.121),
        ],
        0.112,
        0.019,
        back=0.102,
    )
    lip.studs([(-0.303, 0.031), (0.303, 0.031)], 0.11, 0.027, "iron")
    for a in PAIRS:
        shank.studs([(a * 0.383, 0.245), (a * 0.301, 0.079)], 0.311, 0.027, "iron")
        shank.poly(
            "ink",
            [(a * x, y) for x, y in [(0.231, 0.183), (0.435, 0.235), (0.464, 0.168), (0.272, 0.119)]],
            0.008,
            z=0.308,
        )
        shin.box("titanium", (a * 0.505, -0.026, -0.138), (0.098, 0.162, 0.383), 0.029)
        shin.box("alloy", (a * 0.516, -0.101, -0.136), (0.052, 0.028, 0.327), 0.007, segments=1)
        shin.tube(
            "rubber",
            [
                (a * 0.267, -0.121, 0.229),
                (a * 0.19, -0.237, 0.224),
                (a * 0.179, -0.237, 0.116),
                (a * 0.184, -0.159, -0.092),
            ],
            0.023,
            7,
            2,
        )


def ankle(bogie, s):
    frame, lever = bogie.foot, bogie.crank
    pin(frame, "iron", ORIGIN, X, 0.338, 0.925, 22)
    frame.box("iron", (0, -0.219, -0.114), (0.866, 0.356, 0.847), 0.069)
    for j in range(4):
        pin(frame, "titanium", ((j - 1.5) * 0.182, 0, 0), X, 0.352, 0.031, 20)
    for dx in PAIRS:
        bearing(frame, (dx * 0.45, 0, 0), (dx, 0, 0), 0.297, "panel", 7)
        frame.box("titanium", (dx * 0.271, -0.136, -0.49), (0.188, 0.493, 0.316), 0.029)
        for z in (-0.322, 0.202):
            pin(frame, "chrome", (dx * 0.304, -0.396, z), Y, 0.117, 0.492)
            pin(frame, "black", (dx * 0.304, -0.299, z), Y, 0.143, 0.161)
    # Rear towing guard in vehicle pose, raised heel shield when standing.
    rear = Plate(frame, (0, -0.117, -0.573), (-1, 0, 0))
    rear.panel("black", 1.078, 1.079, thick=0.209, b=0.032, cut=(0.109, 0.165, 0.249, 0.129), back=-0.15)
    rear.offset(y=0.019, z=0.19).panel(
        "paint", 0.986, 0.961, thick=0.092, b=0.026, cut=(0.136, 0.122, 0.223, 0.159)
    )
    rear.offset(y=-0.054, z=0.273).blades(0.781, 0.463, 6, 0.063, "iron")
    frame.prism(
        "titanium",
        [
            (s * 0.335, 0.016, -0.454),
            (s * 0.335, 0.504, -0.26),
            (s * 0.335, 0.709, -0.064),
            (s * 0.335, 0.708, 0.093),
            (s * 0.335, 0.058, 0.238),
        ],
        (0.254, 0, 0),
        0.034,
    )
    pin(frame, "iron", (s * 0.365, 0.59, 0), X, 0.184, 0.271)
    pin(frame, "iron", bogie.achilles.pin, X, 0.087, 0.205)
    lever.prism(
        "panel",
        [
            (0, -0.693, -0.134),
            (0, -0.48, -0.172),
            (0, 0.021, -0.13),
            (0, 0.104, 0),
            (0, 0.041, 0.139),
            (0, -0.599, 0.136),
        ],
        (0.181, 0, 0),
        0.028,
    )
    pin(lever, "titanium", ORIGIN, X, 0.137, 0.258)
    pin(lever, "black", (0, -0.59, 0), X, 0.18, 0.347)
    if frame.rig.draft:
        return
    rear.offset(y=0.288, z=0.278).strip("ink", 0.634, 0.106, thick=0.02)
    rear.offset(y=0.288, z=0.297).bands(0.576, 0.089, 5, mat="yellow")
    rear.offset(y=-0.346, z=0.281).panel("titanium", 0.736, 0.098, cut=0.032, thick=0.036)
    rear.offset(y=-0.344, z=0.316).strip("tail", 0.488, 0.049, thick=0.016)
    rear.studs([(a * 0.439, h) for a in PAIRS for h in (0.09, -0.209)], 0.284, 0.027)
    frame.tube(
        "black",
        [(-s * 0.379, 0.222, -0.475), (-s * 0.276, 0.236, -0.282), (-s * 0.196, 0.103, -0.264)],
        0.046,
        8,
        3,
    )
    pin(lever, "steel", (s * 0.046, 0, 0), X, 0.091, 0.172, 12)
    bearing(lever, (-s * 0.11, 0, 0), (-s, 0, 0), 0.145, "iron", 4)
    bearing(lever, (s * 0.159, -0.59, 0), (s, 0, 0), 0.153, "iron", 4)


def shoe(heel, toe, lugs, instep, s):
    # The driving tyre occupies the outside edge. Store the wider heel
    # towards the centre line with a rectangular slide for the crosshead.
    x0 = -s * 0.059
    pad = Plate(heel, (x0, 0, -0.246), X, (0, 0, -1))
    pad.panel("rubber", 1.28, 1.142, thick=0.123, cut=0.116, b=0.022)
    pad.offset(y=0.094, z=0.109).panel(
        "iron", 1.284, 0.944, thick=0.246, cut=(0.104, 0.121, 0.148, 0.171), b=0.036, back=0.014, segments=2
    )
    heel.box("titanium", (x0, 0.176, 0.342), (0.808, 0.161, 0.868), 0.036)
    for a in PAIRS:
        x = x0 + 0.611 * a
        pin(heel, "steel", (x0 + a * 0.342, 0.206, 0.392), Z, 0.061, 0.708)
        pin(heel, "black", (x0 + a * 0.303, 0.394, -0.226), Y, 0.146, 0.184)
        pin(heel, "titanium", (x0 + a * 0.303, 0.433, -0.226), Y, 0.149, 0.026)
        pin(heel, "black", (a * 0.304, 0.278, 0.202), Y, 0.154, 0.242)
        pin(heel, "panel", (a * 0.304, 0.374, 0.202), Y, 0.162, 0.048, 14)
        side = sideplate(heel, (x, 0.204, -0.356), a)
        side.panel("panel", 0.816, 0.188, thick=0.058, cut=0.047, b=0.008)
        if not heel.rig.draft:
            side.offset(z=0.057).bands(0.526, 0.086, 6, left=s < 0)
            side.studs([(u * 0.345, 0.002) for u in PAIRS], 0.057, 0.026)
    heel.box("titanium", (x0, 0.247, -0.84), (1.279, 0.236, 0.118), 0.039)
    pad = Plate(heel, (x0, 0.287, -0.877), (-1, 0, 0))
    pad.panel("black", 1.08, 0.136, cut=0.046, thick=0.069, b=0.013)
    pad.offset(z=0.044).strip("tail", 0.605, 0.063, thick=0.032)
    bridge = Plate(instep, (0, 0, 0.306), X, (0, 0, -1))
    bridge.panel("iron", 1.103, 0.469, cut=(0.134, 0.134, 0.066, 0.066), thick=0.078, b=0.016)
    bridge.poly(
        "paint",
        [
            (-0.497, -0.067),
            (-0.311, -0.213),
            (0.333, -0.206),
            (0.508, -0.039),
            (0.477, 0.193),
            (0.147, 0.193),
            (0, 0.116),
            (-0.255, 0.187),
            (-0.459, 0.181),
        ],
        0.09,
        0.013,
        0.068,
        back=0.047,
        segments=2,
    )
    pin(instep, "titanium", (0, 0.007, 0.079), X, 0.079, 1.072)
    if not toe.rig.draft:
        bridge.offset(0.124 * s, -0.036, 0.153).strip("ink", 0.389, 0.092, thick=0.014)
        bridge.offset(0.124 * s, -0.036, 0.166).bands(0.359, 0.073, 5, mat="yellow")
        bridge.studs([(a * 0.412, y) for a in PAIRS for y in (0.13, -0.066)], 0.157, 0.022, "iron")
        for a in PAIRS:
            bearing(instep, (a * 0.522, 0.006, 0.081), (a, 0, 0), 0.096, "iron", 4)
            instep.tube(
                "black",
                [
                    (a * 0.393, -0.039, 0.199),
                    (a * 0.484, 0.026, 0.264),
                    (a * 0.474, 0.013, 0.411),
                    (a * 0.33, 0.032, 0.489),
                ],
                0.031,
                7,
                2,
            )
        for j in range(4):
            heel.box("tread", (x0, 0.066, -0.643 + 0.223 * j), (1.243, 0.121, 0.118), 0.026, segments=1)
    pin(toe, "iron", (0, 0.174, 0.317), X, 0.104, 1.076, 14)
    pin(toe, "alloy", (0, 0.174, 0.317), X, 0.071, 1.209, 14)
    for part in (toe, *lugs):
        sole = Plate(part, (0, 0, 0.704), X, (0, 0, -1))
        sole.panel("rubber", 0.413, 0.897, cut=(0.082, 0.082, 0.069, 0.069), thick=0.101, b=0.015)
        sole.offset(z=0.084).panel(
            "iron", 0.419, 0.875, cut=(0.095, 0.092, 0.069, 0.069), thick=0.134, b=0.018
        )
        # Each cast pad has a ramped toe and two replaceable wear bars.
        part.prism(
            "paint",
            [
                (0, 0.156, 0.552),
                (0, 0.291, 0.632),
                (0, 0.347, 0.807),
                (0, 0.347, 0.924),
                (0, 0.228, 1.092),
                (0, 0.14, 1.083),
            ],
            (0.388, 0, 0),
            0.028,
        )
        if part.rig.draft:
            continue
        top = sole.offset(y=-0.165, z=0.344)
        top.panel("panel", 0.302, 0.108, cut=0.034, thick=0.019, b=0.006)
        top.studs([(a * 0.089, 0) for a in PAIRS], 0.021, r=0.028, mat="iron")
        part.box("black", (0, 0.146, 1.14), (0.277, 0.104, 0.053), 0.011, segments=1)
        part.box("alloy", (0, 0.142, 1.164), (0.171, 0.021, 0.019), 0.004, segments=1)
        for x in PAIRS:
            part.box("titanium", (x * 0.186, 0.128, 0.697), (0.048, 0.088, 0.545), 0.014, segments=1)
            part.box("tread", (0, 0.041, 0.722 + x * 0.191), (0.418, 0.082, 0.179), 0.013, segments=1)

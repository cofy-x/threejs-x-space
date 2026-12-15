"""TITAN load handling equipment and articulated heat rejection rack."""

from math import cos, sin, tau

from titan_stock import ORIGIN, Plate, X, Y, Z, pin, rim, sideplate, turned

PAIRS = (-1, 1)
DOWN = (0, -1, 0)
REAR = (0, 0, -1)


def stay(p, length, radius, i, count):
    """C-channel bracing for the tilting cooling bed."""
    r = radius - 0.043 * i
    p.box(
        ("iron", "titanium", "steel")[i], (0, length * 0.5, 0), (1.76 * r, length, 2 * r), 0.021, segments=1
    )
    if i == 0 or i == count - 1:
        y = length if i else 0
        pin(p, "titanium", (0, y, 0), X, 0.142, 0.394, 14)
        pin(p, "steel", (0, y, 0), X, 0.091, 0.436, 12)
        pin(p, "iron", (0, y, 0), X, 0.05, 0.451, 8)
    if p.rig.draft:
        return
    for s in PAIRS:
        side = sideplate(p, (s * 0.85 * r, length * 0.49, 0), s)
        side.panel("black", 1.13 * r, length - 0.285, cut=0.039, thick=0.018)
        side.offset(z=0.016).strip("panel" if i == 0 else "alloy", 0.4 * r, length - 0.353, thick=0.008)
        p.box(
            "titanium",
            (0, length * 0.5, s * 0.992 * r),
            (1.45 * r, length - 0.154, 0.024),
            0.007,
            segments=1,
        )
    if i != count - 1:
        p.box(
            "panel" if i == 0 else "iron",
            (0, length - 0.069, 0),
            (1.94 * r, 0.107, 2.29 * r),
            0.016,
            segments=1,
        )
        for side in PAIRS:
            p.bolt((side * 0.963 * r, length - 0.068, 0), (side, 0, 0), 0.031)


def drop_slide(deck):
    """An underslung saddle drops on two pins, then receives the sliding beams."""
    # The forward posts clear both the fan casing and the sled's leading
    # edge at full retraction. A fork reaches back under the sliding deck.
    front, station = -1.48, -1.86
    deck.saddle.box("iron", (0, -0.209, station), (1.668, 0.086, 0.105), 0.013, segments=1)
    for s in PAIRS:
        x = s * 0.439
        # A blind guide doubles as a locator on the cargo deck. The
        # piston stops inside the column, below the fixed service cap.
        pin(deck.deck, "iron", (x, 0.093, front), Y, 0.069, 0.422)
        pin(deck.deck, "titanium", (x, -0.109, front), Y, 0.083, 0.039)
        pin(deck.deck, "steel", (x, 0.312, front), Y, 0.073, 0.032, 18)
        pin(deck.deck, "ink", (x, 0.325, front), Y, 0.026, 0.014, 6)
        pin(deck.saddle, "chrome", (x, 0.036, front), Y, 0.05, 0.486, 18)
        pin(deck.saddle, "titanium", (x, -0.194, front), Y, 0.076, 0.086)
        deck.saddle.box(
            "iron", (x, -0.209, (front + station) / 2), (0.106, 0.086, front - station), 0.013, segments=1
        )
        x = s * 0.887
        center = (x, -0.209, station)
        turned(
            deck.saddle,
            "titanium",
            center,
            Z,
            [
                (-0.091, 0.06),
                (-0.078, 0.075),
                (0.078, 0.075),
                (0.091, 0.06),
                (0.091, 0.048),
                (-0.091, 0.048),
            ],
            18,
            bore=True,
        )
        for j in PAIRS:
            axis = (0, 0, j)
            rim(deck.saddle, "rubber", (x, -0.209, station + j * 0.065), axis, 0.055, 0.014, 0.036, 16)
            rim(deck.saddle, "steel", (x, -0.209, station + j * 0.058), axis, 0.079, 0.012, 0.016, 16)
        pin(deck.sled, "alloy", (x, -0.209, -2.633), Z, 0.043, 1.81, 18)
        pin(deck.sled, "iron", (x, -0.209, -1.729), Z, 0.058, 0.049)
        pin(deck.sled, "titanium", (x, -0.209, -1.71), Z, 0.033, 0.027, 6)
        for z in (-2.531, -3.476):
            deck.sled.box("iron", (x, -0.13, z), (0.126, 0.171, 0.117), 0.016, segments=1)
            pin(deck.sled, "titanium", (x, -0.209, z), Z, 0.069, 0.144)


def platform(deck):
    # In driving position the fan bank cools a battery cassette from below.
    # Sliding the rear carriage under the fixed rails shortens it for storage.
    drop_slide(deck)
    for floor, z, length, fan, station in [
        (deck.deck, -0.994, 1.966, deck.lower_fan, -0.97),
        (deck.sled, -2.888, 1.767, deck.upper_fan, -3.022),
    ]:
        table = Plate(floor, (0, -0.076, z), X, REAR)
        # Narrow the moving rear casting to pass inside the fence knuckles.
        moving = floor is deck.sled
        table.panel("iron", 1.846 if moving else 1.992, length, thick=0.146, cut=0.088, b=0.024)
        table.offset(z=0.13).panel("titanium", 1.711, length - 0.124, thick=0.038, cut=0.078, b=0.009)
        cooler(floor, fan, station)
        for s in PAIRS:
            edge = s * (0.855 if moving else 0.912)
            table.offset(edge, 0, 0.126).panel(
                "alloy", 0.124, length - 0.172, thick=0.083, cut=0.044, b=0.012
            )
            if floor.rig.draft:
                continue
            # Paired slide rails with stop blocks, channels and sliding keys.
            track = table.offset(s * 0.64, 0, 0.165)
            track.panel("black", 0.254, length - 0.256, -0.017, 0.069, cut=0.05, b=0.008)
            track.offset(z=0.031).strip("steel", 0.165, length - 0.341, thick=0.034)
            track.offset(z=0.053).strip("ink", 0.06, length - 0.39, thick=0.021)
            for j in PAIRS:
                inset = 0.542 if moving and j < 0 else 0.267
                key = track.offset(0, j * (length * 0.5 - inset), 0.072)
                key.panel("panel", 0.264, 0.186, -0.026, 0.077, cut=0.039, b=0.008)
                key.studs([(-0.068, 0), (0.068, 0)], 0.05, 0.024, "titanium")
            for j in range(4):
                y = (j - 1.5) * (length - 0.28) / 3
                table.studs([(edge, y)], 0.21)
        if not floor.rig.draft:
            for j in range(8):
                grind = table.offset(y=(j - 3.5) * (length - 0.326) / 8, z=0.167)
                width = 0.704 if not moving and j == 6 else 0.955
                grind.strip("iron", width, 0.068, thick=0.011)
                grind.offset(y=0.025, z=0.006).strip("alloy", width - 0.086, 0.014, thick=0.011)
            for j in PAIRS:
                for x in (-0.323, -0.097, 0.097, 0.323):
                    table.offset(x, j * (length - 0.27) * 0.5, 0.166).strip("black", 0.122, 0.046)
            for s in PAIRS:
                # Protected lines run past the rotor on the underside.
                for i, mat in enumerate(("black", "copper", "black")):
                    x = 0.627 + 0.078 * i
                    floor.tube(
                        mat,
                        [
                            (s * x, -0.07, z - 0.75),
                            (s * x, -0.113 if moving else -0.095, z - 0.623),
                            (s * x, -0.127, z + 0.455),
                            (s * x, -0.082, z + 0.757),
                        ],
                        0.027,
                        7,
                        2,
                    )
                for y in (-0.449, 0.416):
                    floor.box(
                        "titanium", (s * 0.706, -0.111, z + y), (0.296, 0.081, 0.086), 0.014, segments=1
                    )
                    floor.bolt((s * 0.706, -0.149, z + y), DOWN, 0.027)
    for x in PAIRS:
        pin(deck.deck, "titanium", (x * 0.383, 0.039, -0.105), X, 0.145, 0.523)
        pin(deck.deck, "iron", (x * 0.394, 0.083, -0.459), X, 0.131, 0.228)
        deck.deck.box("iron", (x * 0.791, 0.013, -0.081), (0.346, 0.294, 0.291), 0.041)
    gate = Plate(deck.gate, (0, 0.299, 0.049), (-1, 0, 0))
    gate.panel("paint", 1.849, 0.677, thick=0.113, cut=(0.057, 0.057, 0.143, 0.143), b=0.023)
    for x in PAIRS:
        pin(deck.gate, "iron", (x * 0.58, 0, 0), X, 0.116, 0.447, 14)
    if deck.deck.rig.draft:
        return
    gate.offset(z=0.106).panel("panel", 1.706, 0.457, thick=0.041, cut=0.082, b=0.009)
    gate.offset(z=0.146).panel("iron", 1.54, 0.341, thick=0.046, cut=0.062, b=0.009)
    gate.offset(z=0.19).stamp("TT-02", 0.724, 0.166)
    for s in PAIRS:
        gate.offset(s * 0.593, 0, 0.19).bands(0.226, 0.159, 3, mat="yellow", left=s < 0)
        pin(deck.gate, "steel", (s * 0.661, 0, 0), X, 0.123, 0.033, 14)
        gate.studs([(s * 0.734, 0.085), (s * 0.734, -0.085)], 0.191)
    deck.gate.tube(
        "titanium",
        [(-0.696, 0.581, 0), (-0.629, 0.733, -0.008), (0.632, 0.733, -0.008), (0.715, 0.584, 0)],
        0.029,
        8,
        3,
    )


def cooler(base, fan, z):
    c = (0, -0.073, z)
    rim(base, "black", c, DOWN, 0.572, 0.091, 0.166, 32)
    pin(fan, "titanium", ORIGIN, Y, 0.142, 0.153, 18)
    if base.rig.draft:
        return
    rim(base, "titanium", (0, -0.226, z), DOWN, 0.558, 0.048, 0.044, 36)
    rim(base, "panel", (0, -0.232, z), DOWN, 0.509, 0.017, 0.024, 36)
    turned(
        fan, "black", ORIGIN, DOWN, [(-0.048, 0.467), (-0.034, 0.47), (-0.032, 0.368), (-0.048, 0.286)], 32
    )
    for i in range(13):
        a = tau * i / 13
        rows = []
        # Swept, twisted blades. Both broad faces retain thickness at the tip.
        for radius, offset, chord, pitch in [
            (0.107, -0.08, 0.247, 0.055),
            (0.25, 0.021, 0.314, 0.044),
            (0.418, 0.185, 0.263, 0.033),
            (0.459, 0.226, 0.217, 0.031),
        ]:
            rows.append(
                [
                    (
                        sin(a + offset + k * chord) * radius,
                        k * pitch + dy,
                        cos(a + offset + k * chord) * radius,
                    )
                    for k, dy in ((-0.5, 0.015), (0.5, 0.011), (0.5, -0.008), (-0.5, -0.012))
                ]
            )
        fan.loft("titanium" if i != 0 else "panel", rows, smooth=True)
    for i in range(6):
        a = tau * i / 6
        x, w = sin(a), cos(a)
        base.prism(
            "iron",
            [
                (r * x, -0.221 + v, z + r * w)
                for r, v in [(0.127, -0.037), (0.531, -0.037), (0.531, -0.009), (0.136, 0.008)]
            ],
            (0.049 * w, 0, -0.049 * x),
            0.006,
            1,
        )
        base.bolt((x * 0.533, -0.27, z + w * 0.533), DOWN, 0.023)
    rim(base, "iron", (0, -0.242, z), DOWN, 0.296, 0.02, 0.029, 32)
    pin(base, "black", (0, -0.251, z), Y, 0.152, 0.068, 18)
    rim(base, "panel", (0, -0.279, z), DOWN, 0.143, 0.033, 0.028, 20)
    Plate(base, (0, -0.283, z), X, Z).bands(0.152, 0.057, 3, mat="steel")


def fence(rail, blade, hook, s):
    ledge = Plate(rail, (s * 0.521, -0.054, -1.887), X, REAR)
    ledge.panel("panel", 1.05, 3.713, thick=0.151, cut=(0.175, 0.153, 0.083, 0.141), b=0.037)
    ledge.offset(z=0.131).panel("iron", 0.917, 3.556, thick=0.053, cut=0.131, b=0.019)
    pin(hook, "steel", (0, 0, -1.933), Z, 0.037, 2.388, 10)
    for h in (-0.74, -3.126):
        hook.box("titanium", (s * 0.064, 0.134, h), (0.201, 0.29, 0.146), 0.02)
        pin(hook, "iron", (0, 0, h), Z, 0.098, 0.261)
        pin(hook, "steel", (s * 0.125, 0.252, h), Z, 0.057, 0.207)
        pin(rail, "black", (s * 0.041, -0.025, h), Z, 0.113, 0.753)
        pin(rail, "titanium", (s * 0.046, -0.025, h), Z, 0.126, 0.423)
        pin(rail, "iron", (s * 1.03, 0.052, h), Z, 0.141, 0.517)
    for z in (-0.614, -1.775, -3.214):
        pin(blade, "iron", (0, 0.006, z), Z, 0.127, 0.426)
    # The rail's sweeping upper seam follows the outboard edge of the
    # carrier. The large triangular shear webs remain visible after folding.
    outer = sideplate(blade, (-s * 0.085, 0, 0), s)
    shape = [
        (s * x, y)
        for x, y in [
            (0.063, 0.049),
            (0.206, 0.443),
            (0.499, 0.878),
            (1.304, 1.123),
            (3.31, 1.123),
            (3.696, 0.839),
            (3.748, 0.301),
            (3.592, -0.041),
            (2.833, -0.08),
            (1.71, 0.068),
            (0.489, -0.031),
        ]
    ]
    outer.poly("paint", shape, 0.171, 0.024, segments=2)
    outer = outer.offset(z=0.155)
    skin = [
        (s * x, y)
        for x, y in [
            (0.42, 0.32),
            (0.617, 0.758),
            (1.388, 0.988),
            (3.29, 0.988),
            (3.502, 0.742),
            (3.498, 0.273),
            (3.279, 0.153),
            (1.602, 0.276),
            (0.71, 0.17),
        ]
    ]
    outer.poly("panel", skin, 0.082, 0.017, back=0.018)
    inner = sideplate(blade, (-s * 0.076, 0, 0), -s)
    inner.poly("iron", [(-x, y) for x, y in skin], 0.062, 0.011, back=0.022)
    if blade.rig.draft:
        return
    for i in range(5):
        tile = ledge.offset(y=(i - 2) * 0.661, z=0.182)
        tile.panel("titanium", 0.684, 0.592, thick=0.023, cut=0.058, b=0.009)
        tile.offset(z=0.022).panel("iron", 0.541, 0.426, thick=0.019, cut=0.067)
        for a in (-1, 0, 1):
            tile.offset(y=0.09 * a, z=0.032).strip("alloy", 0.426, 0.039, thick=0.024)
        tile.studs([(x * 0.286, y * 0.223) for x in PAIRS for y in PAIRS], 0.024, 0.026)
    road = sideplate(rail, (s * 1.023, 0.018, -1.949), s)
    road.panel("black", 3.353, 0.172, thick=0.102, cut=0.058, b=0.013)
    for j in PAIRS:
        road.offset(j * 0.996, 0, 0.098).strip("white", 1.015, 0.071, thick=0.012)
        road.offset(j * 0.996, 0, 0.108).bands(1.008, 0.067, 7, mat="red", left=s < 0)
    road.offset(z=0.099).strip("warning", 0.372, 0.049)
    # Rear light clusters, hinge collars and individual electrical sockets.
    end = Plate(rail, (s * 0.535, 0, -3.665), (-1, 0, 0))
    end.panel("iron", 0.99, 0.377, thick=0.224, cut=0.084, b=0.024)
    end.offset(z=0.207).panel("black", 0.827, 0.252, cut=0.062, thick=0.068, b=0.011)
    for j in range(4):
        c = end.offset((j - 1.5) * 0.181, 0, 0.269)
        c.panel("tail" if j != 3 else "led", 0.145, 0.149, cut=0.022, thick=0.023, b=0.007)
        c.strip("black", 0.154, 0.021, z=0.018, thick=0.009)
    # Two beam returns protect the removable charging port, one of them
    # deliberately stepped to keep a handhold above the terminal.
    blade.tube(
        "paint",
        [
            (0, 0.219, -0.114),
            (0, 0.926, -0.514),
            (0, 1.127, -1.347),
            (0, 1.154, -3.168),
            (0, 1.058, -3.403),
            (0, 0.862, -3.663),
        ],
        0.08,
        10,
    )
    for a in (-0.03, 0.03):
        blade.tube(
            "titanium",
            [(a, 1.12, -1.618), (a, 1.246, -1.724), (a, 1.246, -2.385), (a, 1.122, -2.498)],
            0.024,
            7,
            3,
        )
    outer.poly(
        "paint",
        [
            (s * x, y)
            for x, y in [
                (0.52, 0.322),
                (0.699, 0.688),
                (1.414, 0.902),
                (2.794, 0.902),
                (3.08, 0.313),
                (2.865, 0.271),
                (1.563, 0.351),
                (0.754, 0.236),
            ]
        ],
        0.063,
        0.017,
        0.065,
        segments=2,
    )
    plate = outer.offset(1.976 * s, 0.632, 0.118)
    plate.panel("iron", 1.084, 0.407, cut=0.055, thick=0.033, b=0.008)
    plate.offset(z=0.032).stamp("TT-02", 0.847, 0.208)
    plate.studs([(x * 0.467, y * 0.139) for x in PAIRS for y in PAIRS], 0.034, 0.018)
    tag = outer.offset(s * 0.945, 0.452, 0.13)
    tag.panel("panel", 0.307, 0.298, -0.03, 0.031, cut=0.037, b=0.007)
    tag.warning(0.139)
    outer.offset(s * 3.222, 0.618, 0.074).blades(0.33, 0.469, 6, 0.039, "black")
    for h in (0.731, 1.509, 2.71, 3.393):
        x = s * h
        outer.studs([(x, 0.121 + (0.048 if h > 1 else 0))], 0.034, 0.028, "titanium")
        outer.offset(x, 0.208, 0.036).panel("black", 0.101, 0.184, cut=0.031, thick=0.102, b=0.015)
        outer.studs([(x, 0.229)], 0.14, 0.028)
    # The inboard faces close on the fan stack to become the final rear shroud.
    for j in range(3):
        heatsink = inner.offset(-s * (1.032 + 0.903 * j), 0.574, 0.05)
        heatsink.panel("titanium", 0.778, 0.492, cut=0.081, thick=0.081, b=0.018)
        heatsink.offset(z=0.078).blades(0.618, 0.329, 5, 0.055, "black")
        for x in PAIRS:
            heatsink.studs([(x * 0.343, -0.116), (x * 0.343, 0.116)], 0.082, 0.021)
    inner.offset(-s * 2.178, 0.964, 0.059).strip("panel", 1.768, 0.115, thick=0.051, b=0.011)
    inner.offset(-s * 2.178, 0.964, 0.107).bands(1.663, 0.082, 13, mat="ink")
    for i, mat in enumerate(("black", "copper", "rubber")):
        y = 0.146 + 0.039 * i
        blade.tube(
            mat,
            [
                (-s * 0.079, y + 0.101, -0.587),
                (-s * 0.162, y, -0.827),
                (-s * 0.172, y, -1.221),
                (-s * 0.177, y + 0.065, -1.579),
                (-s * 0.176, y, -2.593),
                (-s * 0.152, y, -3.143),
                (-s * 0.067, y + 0.095, -3.393),
            ],
            0.017,
            7,
            2,
        )
    for h in (0.967, 1.827, 2.798):
        clip = inner.offset(-s * h, 0.201 + (0.037 if h == 1.827 else 0), 0.037)
        clip.panel("titanium", 0.097, 0.186, cut=0.023, thick=0.086, b=0.011)
        clip.studs([(0, -0.059), (0, 0.059)], 0.086, 0.017)
    for pos in (0.571, 1.48, 2.371, 3.279):
        z = -pos
        blade.tube(
            "paint",
            [
                (-s * 0.085, 0.011, z),
                (-s * 0.23, 0.167, z + 0.019),
                (-s * 0.24, 0.657, z + 0.115),
                (-s * 0.129, 0.861, z + 0.213),
            ],
            0.041,
            7,
            2,
        )
        pin(blade, "steel", (-s * 0.092, 0.196, z + 0.04), X, 0.068, 0.294, 10)
    side = Plate(rail, (s * 0.523, -0.054, -1.871), X, Z)
    for i in (-1, 0, 1):
        pocket = side.offset(y=i * 1.127)
        pocket.panel("iron", 0.863, 0.987, cut=0.103, thick=0.066, b=0.014)
        pocket.offset(z=0.064).panel("titanium", 0.715, 0.783, cut=0.075, thick=0.058, b=0.017)
        pocket.offset(z=0.122).blades(0.543, 0.498, 7, 0.046, "iron")
        pocket.studs([(x * 0.302, y * 0.305) for x in PAIRS for y in PAIRS], 0.124)
    for j in PAIRS:
        rail.tube(
            "black",
            [
                (s * (0.513 + j * 0.379), -0.086, -0.208),
                (s * (0.513 + j * 0.411), -0.146, -0.592),
                (s * (0.513 + j * 0.406), -0.141, -3.036),
                (s * (0.513 + j * 0.378), -0.074, -3.637),
            ],
            0.039,
            7,
        )

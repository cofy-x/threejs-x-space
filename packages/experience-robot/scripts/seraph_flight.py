"""SERAPH propulsion and wing assemblies. Each vane and hinge has solid thickness."""

from math import cos, pi, sin, tau

from forge import V
from seraph import FAN_ARM, FAN_PIN, FEATHERS, PITCH, WING_ARM
from seraph_parts import ORIGIN, X, Y, Z, hose, housing, journal, machined, pennant, serial


def ring_sector(p, mat, center, s, start, end, profile, steps, bevel=0):
    rows = []
    for i in range(steps + 1):
        a = start + (end - start) * i / steps
        d = V((s * cos(a), 0, sin(a)))
        rows.append([center + r * d + y * Y for r, y in profile])
    p.loft(mat, rows, bevel, segments=1, smooth=True)


def impeller(f):
    p, s = f.hub, f.s
    # Spanwise sections twist, sweep and broaden independently. The high lip
    # carries a second strip of polished metal to catch a moving highlight.
    stations = [
        (0.139, 0.000, 0.054, 0.91),
        (0.223, 0.029, 0.09, 0.797),
        (0.341, 0.023, 0.133, 0.692),
        (0.486, -0.049, 0.177, 0.579),
        (0.627, -0.109, 0.206, 0.474),
        (0.738, -0.119, 0.228, 0.376),
        (0.789, -0.111, 0.231, 0.336),
    ]
    airfoil = (
        (-0.54, 0.007),
        (-0.467, 0.059),
        (-0.17, 0.086),
        (0.17, 0.060),
        (0.488, -0.006),
        (0.49, -0.016),
        (0.16, 0.006),
        (-0.225, 0.012),
        (-0.492, -0.028),
    )
    count = 17
    for i in range(count):
        rows, edge = [], []
        for r, sweep, chord, twist in stations:
            a = tau * i / count + sweep

            def section(u, v):
                h = chord * (u * cos(twist) - v * sin(twist))
                d = a + h / r
                return V((s * r * cos(d), 0.009 + chord * (u * sin(twist) + v * cos(twist)), r * sin(d)))

            rows.append([section(u, v) for u, v in airfoil])
            edge.append(section(0.484, -0.003))
        p.loft("titanium", rows, smooth=True)
        p.tube("steel", edge, 0.0042, n=5)
        if i % 4 == 0:
            p.tube("accent", [rows[-1][j] for j in (0, 1, 2, 3, 4)], 0.004, n=4)
    machined(
        p,
        "black",
        ORIGIN,
        Y,
        ((0.051, -0.092), (0.156, -0.086), (0.173, -0.041), (0.166, 0.066), (0.148, 0.086), (0.061, 0.087)),
        36,
    )
    machined(
        p,
        "accent",
        ORIGIN,
        Y,
        ((0.132, 0.062), (0.159, 0.067), (0.157, 0.09), (0.14, 0.102), (0.131, 0.104)),
        36,
    )
    p.loft(
        "navy",
        [
            [(r * cos(i * tau / 36), y, r * sin(i * tau / 36)) for i in range(36)]
            for y, r in ((0.087, 0.141), (0.149, 0.123), (0.193, 0.096), (0.226, 0.053), (0.231, 0.031))
        ],
        smooth=True,
    )
    p.cyl("steel", (0, 0.226, 0), (0, 0.236, 0), 0.033, 0.022, n=20)
    p.cyl("light", (0, 0.235, 0), (0, 0.24, 0), 0.014, 0.012)
    # Single asymmetric rotor paint index. No symmetry jump on a paused frame.
    p.tube(
        "white",
        [(s * r, y, 0.003) for r, y in ((0.141, 0.089), (0.124, 0.15), (0.097, 0.194), (0.055, 0.226))],
        0.0053,
        n=5,
    )


def duct(f):
    p, s = f.ring, f.s
    c = X * (s * FAN_PIN)
    machined(
        p,
        "iron",
        c,
        Y,
        (
            (0.804, 0.116),
            (0.801, -0.157),
            (0.823, -0.213),
            (0.897, -0.207),
            (0.931, -0.175),
            (0.97, -0.115),
            (0.953, 0.118),
            (0.894, 0.143),
        ),
        64,
    )
    machined(
        p,
        "navy",
        c,
        Y,
        ((0.801, 0.096), (0.8, -0.133), (0.809, -0.162), (0.818, -0.124), (0.816, 0.092), (0.811, 0.110)),
        64,
    )
    machined(
        p,
        "chrome",
        c,
        Y,
        (
            (0.802, 0.094),
            (0.807, 0.127),
            (0.821, 0.158),
            (0.853, 0.182),
            (0.878, 0.187),
            (0.902, 0.179),
            (0.922, 0.156),
            (0.935, 0.125),
            (0.922, 0.115),
        ),
        72,
    )
    machined(
        p,
        "accent",
        c,
        Y,
        ((0.819, -0.198), (0.839, -0.229), (0.874, -0.23), (0.885, -0.213), (0.884, -0.199)),
        56,
    )
    # Fixed outlet stators have a different count and winding from the blades.
    for i in range(9):
        a = tau * i / 9
        rows = []
        for r, angle, width in ((0.11, 0.0, 0.048), (0.409, 0.151, 0.066), (0.812, 0.201, 0.045)):
            d = V((s * cos(a + angle), 0, sin(a + angle)))
            tangent = V((-s * sin(a + angle), 0, cos(a + angle)))
            rows.append(
                [
                    c + r * d + width * u * tangent + y * Y
                    for u, y in (
                        (-0.47, -0.136),
                        (-0.21, -0.118),
                        (0.54, -0.155),
                        (0.31, -0.199),
                        (-0.22, -0.179),
                    )
                ]
            )
        p.loft("alloy" if i % 3 else "carbon", rows, 0.005, 1)
    p.cyl("black", c - Y * 0.218, c - Y * 0.098, 0.134, 0.153, 28, 0.004)
    p.cyl("chrome", c - Y * 0.103, c + Y * 0.062, 0.043, n=24)
    journal(p, c - Y * 0.21, -Y, 0.12, 20, 5, "accent")
    for i in range(16):
        a = tau * i / 16
        ring_sector(
            p,
            "light" if i in (0, 3, 4, 7, 8, 11, 12, 15) else "titanium",
            c,
            s,
            a + 0.029,
            a + 0.358,
            ((0.801, 0.082), (0.794, 0.082), (0.794, 0.105), (0.802, 0.105)),
            4,
        )
        # Distinct wear strips on the exhaust side.
        ring_sector(
            p,
            "alloy" if i % 4 else "accent",
            c,
            s,
            a + 0.019,
            a + 0.37,
            ((0.875, -0.178), (0.874, -0.216), (0.895, -0.225), (0.949, -0.197), (0.968, -0.14)),
            4,
        )
        p.bolt(c + V((s * 0.872 * cos(a), 0.187, 0.872 * sin(a))), Y, 0.012)
    # Radial bearings support the hinged outer halves. The collar sits
    # entirely outside the blade-tip sweep.
    for angle in (0, pi):
        d = V((s * cos(angle), 0, sin(angle)))
        p.cyl("black", c + 0.938 * d, c + 1.039 * d, 0.142, 0.126, 24, 0.006)
        p.cyl("accent", c + 1.034 * d, c + 1.063 * d, 0.126, 0.116, 20, 0.004)
        if angle == 0:
            journal(p, c + d * 1.069, d, 0.113, 20, 6, "steel")
    for i, shell in enumerate(f.shells):
        a = i * pi
        # Pre-curved shells separate at spool-up to uncover a gold actuator.
        for j in range(3):
            start = a + (0.242 if j == 0 else pi * j / 3 + 0.009)
            stop = a + pi * (j + 1) / 3 - (0.242 if j == 2 else 0.009)
            ring_sector(
                shell,
                "paint",
                ORIGIN,
                s,
                start,
                stop,
                (
                    (0.914, 0.152),
                    (0.927, 0.166),
                    (0.981, 0.158),
                    (1.012, 0.127),
                    (1.026, 0.047),
                    (1.022, -0.054),
                    (0.994, -0.136),
                    (0.967, -0.163),
                    (0.914, -0.132),
                    (0.894, 0.022),
                ),
                11,
                0.0045,
            )
            for b in (start + 0.045, stop - 0.045):
                d = V((s * cos(b), 0, sin(b)))
                shell.bolt(0.958 * d + Y * 0.161, Y, 0.0134, "titanium")
                shell.bolt(d * 1.023, d, 0.0158, "titanium")
            if j != 1:
                ring_sector(
                    shell,
                    "navy",
                    ORIGIN,
                    s,
                    start + 0.092,
                    stop - 0.074,
                    ((1.014, 0.075), (1.026, 0.073), (1.033, 0.043), (1.029, -0.062), (1.01, -0.071)),
                    9,
                )
                ring_sector(
                    shell,
                    "accent",
                    ORIGIN,
                    s,
                    start + 0.114,
                    stop - 0.101,
                    ((1.028, -0.015), (1.034, -0.014), (1.035, 0.009), (1.03, 0.011)),
                    8,
                )
        for j in range(6):
            # Recessed-looking pressure relief fins along the outer arc.
            b = a + 1.229 + j * 0.12
            ring_sector(
                shell,
                "navy",
                ORIGIN,
                s,
                b,
                b + 0.093,
                ((1.017, 0.018), (1.032, 0.031), (1.028, -0.064), (1.018, -0.114), (1.000, -0.099)),
                2,
            )
            ring_sector(
                shell,
                "alloy",
                ORIGIN,
                s,
                b,
                b + 0.09,
                ((1.031, 0.032), (1.037, 0.024), (1.034, 0.011), (1.022, 0.017)),
                2,
            )
        ring_sector(
            shell,
            "tail" if i else "led",
            ORIGIN,
            s,
            a + 1.373,
            a + 1.766,
            ((1.017, 0.104), (1.023, 0.098), (1.03, 0.079), (1.012, 0.077)),
            4,
        )


def fan(f):
    s, p = f.s, f.boom
    impeller(f)
    duct(f)
    end = s * FAN_ARM
    # The lift carriages are hollow on the underside for the azimuth ram.
    p.cyl("titanium", (0, -0.177, 0), (0, 0.173, 0), 0.142, 0.15, 18, 0.008)
    journal(p, (0, 0.177, 0), Y, 0.122, pins=4, mat="steel")
    p.cyl("black", (s * 0.035, 0, 0), (end, 0, 0), 0.117, 0.088, 16)
    p.cyl("accent", (s * 0.736, 0, 0), (s * 0.811, 0, 0), 0.113, 0.116)
    p.cyl("alloy", (s * 0.821, 0, 0), (s * 1.051, 0, 0), 0.122, 0.129, n=20, bevel=0.005)
    p.cyl("titanium", (s * 0.742, -0.159, 0.026), (s * 0.742, 0, 0), 0.084, n=12)
    shape = ((-0.89, 0.8), (-0.35, 1), (0.61, 0.91), (1, 0.18), (0.59, -0.49), (-0.28, -1), (-0.83, -0.65))
    housing(
        p,
        "panel",
        [
            (s * x, y, z, 0.009, t)
            for x, y, z, t in (
                (0.071, 0.106, 0.259, 0.04),
                (0.28, 0.12, 0.212, 0.018),
                (0.714, 0.113, 0.163, 0),
            )
        ],
        0.008,
        shape,
        axis="x",
    )
    housing(
        p,
        "paint",
        [
            (s * x, y, z, t, length)
            for x, y, z, t, length in (
                (0.126, 0.052, 0.235, 0.08, 0.074),
                (0.427, 0.065, 0.215, 0.08, 0.029),
                (0.698, 0.04, 0.112, 0.081, 0.026),
            )
        ],
        0.007,
        shape,
        axis="x",
    )
    for i in range(6):
        p.box(
            "carbon",
            (0.183 * s, 0.024, -0.152 + 0.057 * i),
            (0.252, 0.146, 0.019),
            0.004,
            rot=(0, 0, -s * 0.28),
            segments=1,
        )
    hose(
        p,
        "black",
        [
            (s * 0.17, 0.044, -0.182),
            (s * 0.419, 0.091, -0.218),
            (s * 0.743, 0.042, -0.155),
            (s * 0.843, 0.041, -0.072),
        ],
        0.017,
    )


def feather(q, s, i, inner=False):
    # Closed, cambered wings. A second set sits under the ceramic panels
    # and opens into the negative space between their trailing edges.
    length = FEATHERS[i] * (0.967 if inner else 1.0)
    slope = 0.531 - 0.024 * (i - 0.5 if inner else i)
    stations = (0.052, 0.19, 0.37 * length, 0.75 * length, length - 0.129, length)

    def xyz(x, across, height):
        f = x / length
        camber = (0.015 if inner else 0.046) * f * f
        chord = (0.136 - 0.006 * x) if inner else (0.151 - 0.012 * x)
        taper = max(0.09, min(1.0, (length + 0.017 - x) / 0.263))
        tip = max(0.0, f - 0.81) ** 2
        z = chord * (across * taper) - x * slope - 2.483 * tip
        y = camber + height * (1.0 - 0.52 * f)
        return V((s * x, y, z))

    shape = (
        (-1, 0),
        (-0.69, 0.72),
        (0.093, 1),
        (0.707, 0.83),
        (1, 0.28),
        (0.943, -0.36),
        (0.67, -0.89),
        (-0.072, -1),
        (-0.774, -0.47),
    )
    thickness = 0.034 if inner else 0.056
    q.loft(
        "panel" if inner else "paint",
        [[xyz(x, u, v * thickness) for u, v in shape] for x in stations],
        0.0035,
        1,
        True,
    )
    # The spine and the outer ceramic slip plates stop independently.
    strips = [(-0.19, 0.42, 0.25, length * 0.851, "navy" if inner else "panel")]
    if not inner:
        strips += [
            (0.69, 0.897, 0.206, length - 0.075, "accent" if i in (0, 4, 7) else "titanium"),
            (-0.69, -0.191, length * 0.222, length * 0.821, "navy"),
        ]
    for a, b, start, stop, mat in strips:
        y = -thickness
        rows = []
        for x in (start, 0.35 * (stop - start) + start, 0.74 * stop + 0.26 * start, stop):
            rows.append(
                [
                    xyz(x, u, v * y)
                    for u, v in ((a, 0.52), (a, 0.891), ((a + b) * 0.5, 1.106), (b, 0.976), (b, 0.6))
                ]
            )
        q.loft(mat, rows, 0.002, 1, True)
    if not inner:
        # Slim upper louvers and aircraft tip marks.
        q.loft(
            "navy" if i in (0, 1, 6, 7) else "panel",
            [
                [
                    xyz(x, u, v * thickness)
                    for u, v in ((-0.62, 0.61), (-0.62, 0.804), (0.02, 1.122), (0.61, 0.92), (0.609, 0.51))
                ]
                for x in (0.267, 0.401, length * 0.62, length * 0.823)
            ],
            0.002,
            1,
            True,
        )
        for x, mat in ((0.349, "steel"), (length - 0.33, "accent")):
            q.loft(
                mat,
                [
                    [
                        xyz(t, u, v * thickness)
                        for u, v in (
                            (-0.95, 0.199),
                            (-0.674, 0.87),
                            (0.08, 1.137),
                            (0.841, 0.764),
                            (0.922, 0.174),
                        )
                    ]
                    for t in (x, x + 0.035)
                ],
                smooth=True,
            )
        if i in (0, 7):
            q.tube(
                "light",
                [xyz(x, 0.997, 0.006) for x in (length * 0.74, length * 0.891, length - 0.1)],
                0.009,
                5,
            )
    # Root knuckles terminate where the aerofoil begins.
    q.cyl("titanium", (0, 0, 0), xyz(0.273, 0, 0), 0.067 if inner else 0.082, 0.029 if inner else 0.052, 12)
    q.cyl("navy", (0, -0.058, 0), (0, 0.059, 0), 0.093 if inner else 0.113, n=16)
    journal(
        q,
        Y * (-0.058 if inner else 0.06),
        -Y if inner else Y,
        0.066 if inner else 0.089,
        12,
        mat="steel" if inner else "accent",
    )


def root_fairing(w):
    # Two hinge pins run along the chord. The lift deck can open this
    # clamshell before rolling the chord without uncoupling the tail fins.
    s, p = w.s, w.fillet
    p.cyl("titanium", -Z * 0.664, Z * 0.403, 0.04, n=12)
    for z in (-0.537, 0.324):
        w.chord.cyl(
            "titanium", (-s * 0.08, -0.038, z - 0.711), (-s * 0.219, -0.036, z - 0.711), 0.054, n=12
        )
        p.cyl("accent", (0, 0, z - 0.053), (0, 0, z + 0.053), 0.063, n=12)
        p.cyl("alloy", (0, 0, z), (-s * 0.237, 0.041, z - 0.073), 0.049, n=12)
    housing(
        p,
        "navy",
        [
            (0.749, 0.043, 0.024, -0.164, 0.03),
            (0.42, 0.108, 0.039, -0.192, 0.039),
            (0.142, 0.178, 0.046, -0.241, 0.044),
            (-0.411, 0.195, 0.051, -0.258, 0.033),
            (-1.133, 0.142, 0.039, -0.203, 0.019),
            (-1.435, 0.063, 0.023, -0.159, -0.011),
        ],
        0.007,
        s=s,
        axis="z",
    )
    housing(
        p,
        "paint",
        [
            (0.872, 0.032, 0.016, -0.153, 0.059),
            (0.637, 0.094, 0.053, -0.203, 0.061),
            (0.392, 0.187, 0.067, -0.231, 0.059),
            (0.164, 0.255, 0.069, -0.267, 0.061),
            (-0.474, 0.257, 0.073, -0.279, 0.061),
            (-0.902, 0.205, 0.058, -0.228, 0.057),
            (-1.233, 0.147, 0.044, -0.171, 0.029),
            (-1.417, 0.092, 0.033, -0.136, 0.014),
            (-1.755, 0.024, 0.016, -0.122, -0.016),
        ],
        0.011,
        s=s,
        axis="z",
        smooth=True,
    )
    housing(
        p,
        "panel",
        [
            (0.373, 0.031, 0.014, -0.354, 0.084),
            (0.131, 0.081, 0.032, -0.418, 0.087),
            (-0.493, 0.089, 0.032, -0.424, 0.089),
            (-0.987, 0.053, 0.019, -0.341, 0.071),
            (-1.298, 0.026, 0.016, -0.249, 0.044),
        ],
        0.006,
        s=s,
        axis="z",
    )
    p.prism(
        "navy",
        [
            (s * x, 0.13 + 0.018 * z, z)
            for x, z in (
                (-0.169, 0.192),
                (-0.266, 0.114),
                (-0.324, -0.311),
                (-0.225, -0.562),
                (-0.139, -0.279),
            )
        ],
        (0, 0.035, 0),
        0.007,
    )
    for j in range(6):
        z = 0.061 - 0.081 * j
        p.box(
            "steel",
            (-s * (0.213 + 0.006 * j), 0.148 + 0.018 * z, z),
            (0.093 + j * 0.006, 0.021, 0.028),
            0.003,
            (-0.181, -s * 0.243, 0),
            1,
        )
    p.tube(
        "accent",
        [
            (s * x, y, z)
            for x, y, z in (
                (-0.172, 0.114, 0.617),
                (-0.262, 0.129, 0.392),
                (-0.341, 0.132, 0.14),
                (-0.36, 0.135, -0.47),
                (-0.296, 0.116, -0.886),
                (-0.21, 0.079, -1.184),
            )
        ],
        0.007,
        7,
        smooth=2,
    )
    for z in (-0.531, 0.323):
        p.cyl("titanium", (-s * 0.066, 0.028, z), (-s * 0.066, 0.105, z), 0.043, n=12)
        journal(p, (-s * 0.066, 0.105, z), Y, 0.039, 12, mat="alloy")


def wing(w):
    s, p = w.s, w.pivot
    root_fairing(w)
    for i, q in enumerate(w.primary):
        feather(q, s, i)
        if i:
            feather(w.secondary[i - 1], s, i, True)
    # Fore and aft torque tubes join distinct hinge lines. Relief along the
    # centre permits the root knuckles to swing through their full travel.
    c = w.chord
    for x, y in ((-0.086, 0.016), (-0.054, -0.108)):
        c.cyl("carbon", (s * x, y, 0.024), (s * x, y, -2.31), 0.079, 0.054, 12)
    for i in range(16):
        z = -0.5 * i * PITCH
        c.cyl("titanium", (-0.13 * s, -0.094, z), (-0.13 * s, 0.072, z), 0.066, n=12)
        c.cyl(
            "alloy",
            (-0.14 * s, -0.127 if i % 2 else 0.012, z),
            (s * 0.188, -0.127 if i % 2 else 0.012, z),
            0.045,
            n=10,
        )
        c.bolt((-0.13 * s, 0.074, z), Y, 0.023, "accent" if i in (0, 7, 15) else "steel")
    housing(
        c,
        "paint",
        [
            (0.061, 0.102, 0.064, -0.131, 0.069),
            (-0.184, 0.117, 0.082, -0.147, 0.083),
            (-1.189, 0.094, 0.061, -0.139, 0.081),
            (-2.23, 0.075, 0.053, -0.123, 0.061),
            (-2.405, 0.031, 0.019, -0.073, 0.019),
        ],
        0.011,
        s=s,
        axis="z",
    )
    c.box(
        "navy", (-s * 0.167, 0.143, -0.803), (0.085, 0.029, 1.177), 0.01, rot=(0, -s * 0.015, 0), segments=1
    )
    for j in range(5):
        c.box(
            "steel",
            (-s * 0.166, 0.16, -0.295 - j * 0.064),
            (0.095, 0.009, 0.021),
            0.002,
            rot=(0, s * 0.243, 0),
            segments=1,
        )
    c.cyl("accent", (-s * 0.178, 0.142, -1.618), (s * 0.013, 0.142, -1.618), 0.085, n=16)
    hose(
        c,
        "black",
        [
            (-s * 0.21, 0.034, -0.138),
            (-s * 0.26, 0.025, -0.445),
            (-s * 0.208, 0.027, -1.32),
            (-s * 0.17, 0.031, -1.654),
        ],
        0.017,
    )
    p.cyl("titanium", (-s * 0.136, 0, 0), (s * 0.152, 0, 0), 0.144, n=18, bevel=0.008)
    journal(p, (s * 0.148, 0, 0), s * X, 0.133, 18, 6, "accent")
    p.cyl("carbon", (0, 0, -0.144), (0, 0, -WING_ARM), 0.127, 0.062, 16)
    p.cyl("titanium", (-s * 0.072, -0.056, -0.964), (-s * 0.221, -0.088, -0.964), 0.051, n=12)
    housing(
        p,
        "navy",
        [
            (-0.115, 0.123, 0.142),
            (-0.282, 0.191, 0.151),
            (-0.921, 0.143, 0.129),
            (-1.495, 0.102, 0.113),
            (-1.786, 0.071, 0.077),
        ],
        0.006,
        s=s,
        axis="z",
    )
    housing(
        p,
        "paint",
        [
            (-0.087, 0.091, 0.071, 0.032, 0.052),
            (-0.232, 0.164, 0.082, 0.034, 0.112),
            (-0.511, 0.168, 0.076, 0.019, 0.104),
            (-1.176, 0.126, 0.064, 0.007, 0.084),
            (-1.487, 0.07, 0.048, 0, 0.085),
        ],
        0.011,
        s=s,
        axis="z",
        smooth=True,
    )
    housing(
        p,
        "panel",
        [
            (-0.193, 0.045, 0.051, 0.125, -0.014),
            (-0.506, 0.071, 0.068, 0.146, -0.007),
            (-1.395, 0.038, 0.068, 0.102, -0.003),
            (-1.635, 0.027, 0.036, 0.071, 0),
        ],
        0.007,
        s=s,
        axis="z",
    )
    for i in range(6):
        p.box(
            "titanium",
            (s * (0.157 - 0.002 * i), 0.073, -0.321 - 0.078 * i),
            (0.049, 0.073, 0.039),
            0.005,
            rot=(0.182, 0, 0.131 * s),
            segments=1,
        )
    p.cyl("titanium", (-s * 0.17, 0, -WING_ARM), (s * 0.007, 0, -WING_ARM), 0.127, n=18)
    journal(p, -s * 0.161 * X - WING_ARM * Z, -s * X, 0.104, 18, 4, "alloy")
    hose(
        p,
        "black",
        [
            (s * 0.076, 0.053, -0.17),
            (s * 0.147, 0.049, -0.212),
            (s * 0.151, 0.045, -0.455),
            (s * 0.135, 0.035, -1.413),
            (s * 0.046, 0, -1.732),
        ],
        0.019,
    )
    # The tail is a canted, swept stabiliser in flight and a ventral
    # balance vane on landing. Both skins and the root tab are solid.
    tip = w.tip
    tip.prism(
        "titanium",
        [(0, 0, 0.282), (0, 0.387, -0.161), (0, 0.375, -0.921), (0, 0.029, -0.917)],
        (0.114, 0, 0),
        0.014,
    )
    tip.prism(
        "paint",
        [
            (0, 0.103, 0.196),
            (0, 1.102, -0.968),
            (0, 1.127, -1.396),
            (0, 0.878, -1.31),
            (0, 0.196, -0.896),
            (0, 0.075, -0.232),
        ],
        (0.085, 0, 0),
        0.012,
    )
    tip.prism(
        "navy",
        [(0, 0.224, 0.022), (0, 0.402, -0.189), (0, 0.462, -1.076), (0, 0.238, -0.901)],
        (0.093, 0, 0),
        0.004,
    )
    tip.prism(
        "accent",
        [(0, 1.123, -0.97), (0, 1.229, -1.08), (0, 1.254, -1.449), (0, 1.113, -1.399)],
        (0.061, 0, 0),
        0.006,
    )
    tip.prism(
        "tail",
        [(0, 0.963, -1.333), (0, 1.124, -1.388), (0, 1.124, -1.432), (0, 0.953, -1.374)],
        (0.038, 0, 0),
        0.002,
    )
    for f in (1, -1):
        tip.prism(
            "navy",
            [
                (f * 0.043, 0.525, -0.33),
                (f * 0.043, 0.821, -0.702),
                (f * 0.043, 0.807, -1.194),
                (f * 0.043, 0.49, -1.046),
            ],
            (0.006, 0, 0),
        )
        pennant(tip, (0.047 * f, 0.536, -0.686 if f == 1 else -1.015), -0.329 * f * Z, 0.291 * Y, "white")
        serial(tip, (0.043 * f, 0.865, -0.833 if f == 1 else -1.294), -0.099 * f * Z, 0.099 * Y)
        tip.box("accent", (f * 0.046, 0.257, -0.627), (0.007, 0.013, 0.463))
    journal(c, (-0.183 * s, 0.142, -1.618), -s * X, 0.083, 16, 4, "steel")

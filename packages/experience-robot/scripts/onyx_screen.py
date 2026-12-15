"""Nested flyscreen and pivoting light bridge on the ONYX steering head."""

from forge import V, ease, pulse, rot
from onyx_forms import CUT, axle, shell, stations


def surface(row, u):
    """Crowned section with swept corners, u from left to right."""
    z, y, w, drop, sweep = row
    return w * u, y - drop * u * u, z - sweep * u * u


def fair(part, mat, rows, thickness):
    rings = []
    for row in stations(rows, 3):
        ridge = [surface(row, i / 8) for i in range(-8, 9)]
        rings.append(ridge + [(x, y - thickness, z) for x, y, z in reversed(ridge)])
    part.loft(mat, rings, 0, 1, True)


def mount_screen(rig, brow):
    """The upper leaf slides down the side rails before the lower one tilts back."""
    shield = rig.part("flyscreen", brow, layer=0, explode=(0, 0.146, 0.079))
    glass = rig.part("flyscreen_slide", shield, layer=0, explode=(0, 0.126, -0.127))
    lower = [
        (-0.108, 0.264, 0.222, 0.127, -0.013),
        (-0.032, 0.243, 0.237, 0.144, -0.006),
        (0.089, 0.218, 0.251, 0.148, 0.024),
        (0.175, 0.188, 0.257, 0.117, 0.041),
        (0.262, 0.148, 0.247, 0.082, 0.046),
        (0.321, 0.119, 0.223, 0.054, 0.052),
        (0.355, 0.091, 0.141, 0.026, 0.031),
    ]
    upper = [
        (-0.361, 0.289, 0.154, 0.052, -0.068),
        (-0.289, 0.286, 0.183, 0.083, -0.036),
        (-0.191, 0.28, 0.211, 0.111, -0.021),
        (-0.083, 0.266, 0.223, 0.132, -0.012),
        (0.003, 0.245, 0.23, 0.134, -0.006),
    ]
    fair(shield, "window", lower, 0.017)
    fair(glass, "glass", upper, 0.007)
    for s in (1, -1):
        # Broad side cheeks turn the lower seam into a rolled intake lip.
        shell(
            shield,
            "paint",
            [
                (-0.106, 0.203 * s, 0.128, 0.016, 0.012),
                (-0.012, 0.22 * s, 0.104, 0.033, 0.034),
                (0.088, 0.231 * s, 0.092, 0.041, 0.041),
                (0.171, 0.228 * s, 0.091, 0.043, 0.038),
                (0.25, 0.208 * s, 0.08, 0.041, 0.031),
                (0.294, 0.175 * s, 0.063, 0.036, 0.026),
                (0.343, 0.105 * s, 0.053, 0.017, 0.021),
            ],
            profile=CUT,
            steps=3,
        )
        shell(
            shield,
            "panel",
            [
                (-0.063, 0.236 * s, 0.11, 0.008, 0.007),
                (0.052, 0.25 * s, 0.097, 0.022, 0.016),
                (0.147, 0.252 * s, 0.088, 0.025, 0.022),
                (0.222, 0.233 * s, 0.077, 0.02, 0.014),
                (0.3, 0.201 * s, 0.061, 0.008, 0.009),
            ],
            profile=CUT,
            steps=2,
        )
        shield.tube("titanium", [surface(row, 0.816 * s) for row in lower], 0.004, n=6, smooth=3)
        glass.tube("carbon", [surface(row, s) for row in upper], 0.009, n=7, smooth=3)
        glass.tube("alloy", [surface(row, 0.947 * s) for row in upper], 0.003, n=6, smooth=3)
        if not rig.draft:
            for row in lower[1:5]:
                shield.bolt(surface(row, s * 0.893), (s * 0.6, 0.7, 0.4), 0.006)
            for row in upper[2:4]:
                glass.bolt(surface(row, s * 0.98), (s * 0.65, 0.73, 0.22), 0.007)
            shield.tube(
                "accent",
                [
                    (s * x, y, z)
                    for x, y, z in (
                        (0.241, 0.119, -0.029),
                        (0.266, 0.11, 0.042),
                        (0.275, 0.106, 0.124),
                        (0.26, 0.099, 0.199),
                        (0.234, 0.09, 0.242),
                        (0.21, 0.071, 0.276),
                    )
                ],
                0.0046,
                n=6,
                smooth=3,
            )
    glass.tube("iron", [surface(upper[0], i / 9) for i in range(-9, 10)], 0.005, n=7)
    if not rig.draft:
        shield.tube("black", [surface(lower[0], i / 9) for i in range(-9, 10)], 0.009, n=7)
        # The inlets follow the compound curvature of the lower screen.
        vents = stations(lower, 5)[14:26]
        for s in (1, -1):

            def tap(i, u, h=0):
                x, y, z = surface(vents[i], s * u)
                return x, y + h, z

            shield.loft(
                "ink",
                [
                    [
                        tap(i, 0.087, 0.004),
                        tap(i, 0.221, 0.004),
                        tap(i, 0.355, 0.004),
                        tap(i, 0.49, 0.004),
                        tap(i, 0.49, -0.007),
                        tap(i, 0.087, -0.007),
                    ]
                    for i in range(len(vents))
                ],
                0.001,
                1,
                True,
            )
            for i in (2, 4, 6, 8, 10):
                shield.tube(
                    "titanium",
                    [tap(i, 0.1, 0.005), tap(i, 0.293, 0.006), tap(i - 1, 0.46, 0.005)],
                    0.004,
                    n=6,
                )
            shield.tube("steel", [tap(i, 0.495, 0.004) for i in range(len(vents))], 0.0024, n=5)

    def move(t):
        nest = ease(0.138, 0.329, t)
        tilt = ease(0.217, 0.426, t)
        glass.pose((0, -0.086 * nest + 0.017 * pulse(0.124, 0.327, t), 0.177 * nest), rot(x=0.239 * nest))
        shield.pose((0, 0.015 * pulse(0.195, 0.425, t) - 0.048 * tilt, -0.182 * tilt), rot(x=-0.263 * tilt))

    return move


def mount_beam(rig, guard):
    """Twin rockers peel the day lamp away before the head rises."""
    slide = rig.part("lamp_rail", guard, layer=2, explode=(0, 0.043, 0.08))
    rocker = rig.part("lamp_cradle", slide, layer=2, explode=(0, 0.048, 0.047))
    lamp = rig.part("day_lamp", rocker, pos=(0, 0.121, 0.225), layer=0, explode=(0, 0.076, 0.132))
    for s in (1, -1):
        shell(
            rocker,
            "carbon",
            [
                (-0.014, 0.222 * s, -0.002, 0.013, 0.009),
                (0.02, 0.223 * s, 0.008, 0.017, 0.022),
                (0.078, 0.224 * s, 0.035, 0.016, 0.025),
                (0.12, 0.205 * s, 0.071, 0.017, 0.025),
                (0.146, 0.177 * s, 0.103, 0.016, 0.018),
                (0.172, 0.173 * s, 0.12, 0.016, 0.015),
            ],
            profile=CUT,
            steps=2,
        )
        rocker.tube(
            "titanium",
            [
                (s * 0.218, 0, 0),
                (s * 0.231, 0.03, 0.069),
                (s * 0.218, 0.063, 0.112),
                (s * 0.189, 0.12, 0.167),
            ],
            0.012,
            n=8,
            smooth=3,
        )
        axle(rocker, s * 0.237, 0, 0, s, 0.026, "titanium")
        slide.cyl("iron", (s * 0.14, 0, 0), (s * 0.231, 0, 0), 0.01, n=14)
        slide.cyl("titanium", (s * 0.204, 0, 0), (s * 0.231, 0, 0), 0.022, n=14)
        # The sliding stem passes through the pin and remains visible at both
        # reduced detail levels. The outer sleeve keeps 16 mm of engagement.
        slide.cyl("steel", (s * 0.144, 0, -0.053), (s * 0.144, 0, 0.013), 0.006, n=12)
        guard.cyl("black", (s * 0.144, 0.039, 0.002), (s * 0.144, 0.039, 0.327), 0.009, n=12)
        guard.cyl("titanium", (s * 0.144, 0.039, 0.311), (s * 0.144, 0.039, 0.332), 0.011, n=12)
        lamp.cyl("black", (s * 0.123, 0, -0.058), (s * 0.205, 0, -0.058), 0.022, n=14)
        if not rig.draft:
            rocker.tube(
                "rubber",
                [
                    (s * 0.217, 0, 0),
                    (s * 0.218, 0.023, 0.081),
                    (s * 0.206, 0.057, 0.126),
                    (s * 0.159, 0.116, 0.166),
                ],
                0.008,
                n=6,
                smooth=3,
            )

    # The two ends sweep rearwards in plan. A shallow notch separates the
    # central day strip from the higher, outboard running lamps.
    def span(rows):
        return [(-x, *params) for x, *params in rows[:0:-1]] + rows

    shell(
        lamp,
        "paint",
        span(
            [
                (0, 0, 0.006, 0.056, 0.054),
                (0.105, -0.014, 0.004, 0.061, 0.061),
                (0.191, -0.045, -0.006, 0.068, 0.055),
                (0.258, -0.087, 0.016, 0.049, 0.052),
                (0.296, -0.153, 0.045, 0.022, 0.016),
            ]
        ),
        "x",
        steps=3,
    )
    shell(
        lamp,
        "carbon",
        span(
            [
                (0, 0.014, -0.062, 0.051, 0.022),
                (0.087, 0.012, -0.053, 0.057, 0.029),
                (0.152, -0.004, -0.06, 0.051, 0.025),
                (0.21, -0.038, -0.054, 0.053, 0.017),
                (0.275, -0.119, -0.003, 0.044, 0.012),
            ]
        ),
        "x",
        steps=2,
        profile=CUT,
    )
    outline = span(
        [
            (0, 0.05, 0.003, 0.022, 0.026),
            (0.087, 0.041, -0.003, 0.023, 0.026),
            (0.155, 0.014, -0.02, 0.027, 0.039),
            (0.207, -0.014, -0.009, 0.024, 0.039),
            (0.253, -0.051, 0.013, 0.021, 0.024),
            (0.286, -0.125, 0.041, 0.018, 0.006),
        ]
    )
    shell(lamp, "window", outline, "x", 0.002, 3, CUT)
    shell(
        lamp,
        "led",
        span(
            [
                (0, 0.074, 0.009, 0.006, 0.006),
                (0.087, 0.065, 0.004, 0.006, 0.007),
                (0.147, 0.046, -0.009, 0.006, 0.008),
                (0.172, 0.036, -0.013, 0.005, 0.003),
            ]
        ),
        "x",
        0.001,
        2,
        CUT,
    )
    for s in (1, -1):
        shell(
            lamp,
            "led",
            [
                (s * 0.158, 0.044, -0.027, 0.004, 0.002),
                (s * 0.186, 0.031, -0.019, 0.006, 0.009),
                (s * 0.219, 0.006, -0.006, 0.007, 0.011),
                (s * 0.25, -0.022, 0.017, 0.007, 0.009),
                (s * 0.277, -0.075, 0.033, 0.006, 0.004),
            ],
            "x",
            0.001,
            2,
            CUT,
        )
        if rig.draft:
            continue
        lamp.tube(
            "light",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.08, -0.019, 0.065),
                    (0.118, -0.027, 0.057),
                    (0.15, -0.04, 0.045),
                    (0.181, -0.034, 0.03),
                    (0.207, -0.024, 0.012),
                    (0.237, -0.004, -0.014),
                )
            ],
            0.0034,
            n=6,
            smooth=2,
        )
        for i in range(5):
            x = 0.094 + 0.017 * i
            y = -0.02 - 0.003 * i
            z = 0.059 - 0.004 * i - 0.0005 * i * i
            lamp.tube("alloy", [(s * x, y, z), (s * (x + 0.009), y + 0.002, z - 0.004)], 0.003, n=5)
        lamp.bolt((0.231 * s, 0.048, -0.049), (0.4 * s, 0.74, 0.56), 0.008)
        lamp.tube(
            "panel",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.066, -0.073, 0.051),
                    (0.116, -0.079, 0.05),
                    (0.161, -0.079, 0.025),
                    (0.218, -0.062, -0.008),
                    (0.261, -0.028, -0.05),
                    (0.29, 0.023, -0.139),
                )
            ],
            0.007,
            n=6,
            smooth=3,
        )
        # Small cheek vents and a folded carbon return soften the transition
        # between the side of the lamp and the narrow pivot on the fork.
        shell(
            lamp,
            "carbon",
            [
                (-0.203, s * 0.249, 0.022, 0.009, 0.014),
                (-0.176, s * 0.26, 0.017, 0.019, 0.022),
                (-0.119, s * 0.242, -0.005, 0.036, 0.031),
                (-0.048, s * 0.204, -0.021, 0.039, 0.029),
                (-0.011, s * 0.163, -0.039, 0.024, 0.024),
            ],
            profile=CUT,
            steps=2,
        )
        for i in range(4):
            x = 0.274 + 0.005 * i - 0.002 * i * i
            y = 0.019 - 0.009 * i
            z = -0.174 + 0.014 * i
            lamp.tube("titanium", [(s * x, y, z), (s * (x + 0.003), y - 0.014, z + 0.021)], 0.004, n=6)
        lamp.bolt((s * 0.251, 0.028, -0.189), (s * 0.516, 0.59, -0.62), 0.008)
    lamp.tube(
        "steel", [(x, y + h * 0.89, z + 0.39 * d) for x, z, y, d, h in outline], 0.0036, n=6, smooth=3
    )

    def move(t):
        open_up = ease(0.048, 0.168, t)
        pitch = ease(0.345, 0.526, t)
        # First duck under the rising muzzle. Then lift over both halves
        # of the front tyre as the right hub trails the left by 60 ms.
        drop = pulse(0.21, 0.418, t) ** 2 - 0.906 * pulse(0.35, 0.434, t) ** 2
        advance = 0.076 + 0.041 * open_up - 0.308 * ease(0.374, 0.526, t)
        slide.pose((0, 0.039, 0.247 + advance))
        rocker.pose(rot=rot(x=0.231 * open_up + 0.18 * pitch + 0.285 * drop))
        q = rot(x=-0.211 * open_up - 1.857 * pitch - 0.194 * drop)
        # Keep the lamp trunnions seated as the rocker sinks into the slider.
        lamp.pose(V((0, 0.121, 0.167)) + q @ V((0, 0, 0.058)), q)

    return move

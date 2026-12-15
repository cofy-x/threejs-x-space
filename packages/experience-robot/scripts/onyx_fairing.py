"""Folding shell panels for the ONYX motorcycle."""

from forge import V, ease, pulse, rot
from onyx_cruiser import mount_lights
from onyx_forms import CUT, axle, place, shell
from onyx_screen import mount_beam


def serial(link, side, x, y, z):
    """Small die-cut OX-04 stencil. No typeface dependency."""
    paths = (
        [
            (0, 0.14),
            (0.13, 0),
            (0.55, 0),
            (0.68, 0.13),
            (0.68, 0.83),
            (0.55, 1),
            (0.13, 1),
            (0, 0.83),
            (0, 0.14),
        ],
        [(0, 0), (0.68, 1)],
        [(0, 1), (0.68, 0)],
        [(0.1, 0.5), (0.58, 0.5)],
        [
            (0, 0.14),
            (0.13, 0),
            (0.55, 0),
            (0.68, 0.13),
            (0.68, 0.83),
            (0.55, 1),
            (0.13, 1),
            (0, 0.83),
            (0, 0.14),
        ],
        [(0.53, 0), (0.53, 1), (0.4, 1), (0, 0.39), (0.68, 0.39)],
    )
    scale = 0.024
    for path, spacing in zip(paths, (0, 1, 1, 2, 3, 4)):
        for (a, b), (c, d) in zip(path, path[1:]):
            u, v = c - a, d - b
            mag = (u * u + v * v) ** 0.5
            p, q = 0.055 * v / mag, -0.055 * u / mag
            link.prism(
                "alloy",
                [
                    (x, y + j * scale, z - side * (i + 0.9 * spacing) * scale)
                    for i, j in ((a + p, b + q), (a - p, b - q), (c - p, d + q), (c + p, d - q))
                ],
                (side * 0.0009, 0, 0),
            )


def fender(part, tongue):
    # The long nose slips under the outer shell. Its rails run parallel to
    # the crown before the entire assembly pitches down into the sternum.
    shell(
        part,
        "carbon",
        [
            (-0.081, 0, 0.026, 0.124, 0.036),
            (0.023, 0, 0.036, 0.163, 0.059),
            (0.139, 0, 0.037, 0.16, 0.04),
            (0.246, 0, 0.029, 0.153, 0.027),
            (0.324, 0, 0.023, 0.14, 0.019),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "paint",
        [
            (0.043, 0, 0.08, 0.069, 0.028),
            (0.156, 0, 0.059, 0.063, 0.033),
            (0.267, 0, 0.046, 0.057, 0.025),
            (0.336, 0, 0.034, 0.049, 0.021),
        ],
        steps=2,
        profile=CUT,
    )
    shell(
        tongue,
        "carbon",
        [
            (0.088, 0, -0.01, 0.094, 0.018),
            (0.217, 0, -0.011, 0.119, 0.024),
            (0.339, 0, -0.002, 0.129, 0.026),
            (0.514, 0, -0.019, 0.116, 0.032),
            (0.673, 0, -0.119, 0.028, 0.018),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        tongue,
        "paint",
        [
            (0.101, 0, -0.016, 0.046, 0.013),
            (0.275, 0, 0.007, 0.069, 0.023),
            (0.366, 0, 0.018, 0.053, 0.027),
            (0.541, 0, -0.014, 0.038, 0.02),
            (0.666, 0, -0.108, 0.009, 0.012),
        ],
        steps=3,
        profile=CUT,
    )
    for s in (1, -1):
        shell(
            part,
            "paint",
            [
                (-0.073, s * 0.093, 0.039, 0.041, 0.038),
                (0.053, s * 0.118, 0.017, 0.061, 0.087),
                (0.189, s * 0.129, 0.006, 0.052, 0.057),
                (0.306, s * 0.126, 0.002, 0.039, 0.038),
                (0.355, s * 0.121, -0.008, 0.033, 0.029),
            ],
            steps=3,
            profile=CUT,
        )
        shell(
            part,
            "panel",
            [
                (-0.087, s * 0.139, 0.019, 0.016, 0.061),
                (0.049, s * 0.147, 0.011, 0.052, 0.073),
                (0.183, s * 0.161, -0.016, 0.037, 0.051),
                (0.371, s * 0.156, -0.009, 0.011, 0.018),
            ],
            steps=2,
            profile=CUT,
        )
        shell(
            tongue,
            "paint",
            [
                (0.169, s * 0.109, -0.021, 0.018, 0.011),
                (0.304, s * 0.118, -0.013, 0.034, 0.024),
                (0.415, s * 0.124, -0.01, 0.046, 0.035),
                (0.51, s * 0.122, -0.024, 0.043, 0.033),
                (0.587, s * 0.094, -0.057, 0.026, 0.024),
                (0.666, s * 0.049, -0.128, 0.011, 0.015),
            ],
            steps=3,
            profile=CUT,
        )
        part.cyl("black", (s * 0.083, -0.017, -0.084), (s * 0.083, -0.017, 0.289), 0.022, n=12)
        tongue.cyl("titanium", (s * 0.083, -0.017, 0.127), (s * 0.083, -0.017, 0.432), 0.013, n=12)
        if part.rig.draft:
            continue
        part.tube(
            "steel",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.134, 0.073, -0.044),
                    (0.169, 0.057, 0.054),
                    (0.17, 0.027, 0.178),
                    (0.149, 0.019, 0.32),
                )
            ],
            0.004,
            n=6,
            smooth=3,
        )
        tongue.tube(
            "alloy",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.143, 0.003, 0.336),
                    (0.151, 0.014, 0.413),
                    (0.145, 0.001, 0.487),
                    (0.099, -0.032, 0.567),
                    (0.049, -0.099, 0.637),
                )
            ],
            0.0036,
            n=6,
            smooth=3,
        )
        tongue.tube(
            "led",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.158, 0.003, 0.388),
                    (0.165, -0.009, 0.445),
                    (0.143, -0.019, 0.516),
                    (0.113, -0.041, 0.561),
                )
            ],
            0.004,
            n=6,
            smooth=3,
        )
        part.tube(
            "black",
            [
                (s * 0.097, 0.096, -0.003),
                (s * 0.091, 0.087, 0.117),
                (s * 0.071, 0.056, 0.261),
                (s * 0.065, 0.036, 0.319),
            ],
            0.008,
            n=6,
            smooth=3,
        )
        for j in range(5):
            part.box(
                "titanium",
                (s * 0.195, -0.008 - j * 0.003, 0.074 + 0.023 * j),
                (0.014, 0.062, 0.009),
                0.002,
                rot=(0.467, 0, 0),
                segments=1,
            )
        axle(part, 0.19 * s, 0.039, 0.056, s, 0.032, "iron")
        part.bolt((s * 0.18, -0.021, 0.263), (s, 0, 0), 0.006)
        tongue.bolt((s * 0.166, -0.013, 0.455), (s, 0, 0), 0.006)


def tank(part, s):
    shell(
        part,
        "paint",
        [
            (-0.356, s * 0.119, -0.025, 0.051, 0.063),
            (-0.257, s * 0.161, 0.04, 0.076, 0.106),
            (-0.106, s * 0.192, 0.133, 0.091, 0.147),
            (0.037, s * 0.216, 0.175, 0.091, 0.164),
            (0.205, s * 0.212, 0.144, 0.104, 0.124),
            (0.374, s * 0.194, 0.093, 0.077, 0.089),
            (0.437, s * 0.198, 0.105, 0.043, 0.029),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "panel",
        [
            (-0.307, s * 0.177, -0.041, 0.046, 0.044),
            (-0.23, s * 0.217, 0.027, 0.067, 0.068),
            (-0.028, s * 0.274, 0.07, 0.064, 0.092),
            (0.166, s * 0.291, 0.071, 0.056, 0.081),
            (0.304, s * 0.263, 0.11, 0.036, 0.051),
            (0.422, s * 0.239, 0.153, 0.018, 0.019),
        ],
        steps=3,
        profile=CUT,
    )
    if part.rig.draft:
        return
    part.tube(
        "titanium",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.189, 0.003, -0.303),
                (0.23, 0.077, -0.226),
                (0.273, 0.159, -0.039),
                (0.294, 0.178, 0.126),
                (0.244, 0.167, 0.376),
            )
        ],
        0.005,
        n=7,
        smooth=3,
    )
    part.tube(
        "accent",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.193, -0.011, -0.291),
                (0.245, 0.066, -0.222),
                (0.297, 0.134, -0.047),
                (0.318, 0.128, 0.16),
                (0.263, 0.161, 0.339),
            )
        ],
        0.007,
        n=7,
        smooth=3,
    )
    part.tube(
        "carbon",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.131, 0.006, -0.292),
                (0.168, 0.178, -0.164),
                (0.181, 0.292, 0.009),
                (0.164, 0.271, 0.126),
                (0.163, 0.179, 0.334),
            )
        ],
        0.015,
        n=8,
        smooth=3,
    )
    part.prism(
        "black",
        [(s * 0.342, y, z) for y, z in ((0.032, -0.026), (0.036, 0.147), (0.11, 0.229), (0.102, 0.0))],
        (s * 0.019, 0, 0),
        0.003,
        1,
    )
    serial(part, s, s * 0.3517, 0.058, 0.132 if s == 1 else 0.026)
    for i in range(3):
        part.box(
            "titanium",
            (s * (0.319 - 0.007 * i), 0.071 - 0.008 * i, -0.101 - 0.025 * i),
            (0.026, 0.064, 0.011),
            0.003,
            rot=(0.481, 0, 0),
            segments=1,
        )
    for x, y, z in ((0.331, 0.073, -0.037), (0.334, 0.071, 0.175), (0.28, 0.126, 0.302)):
        part.bolt((s * x, y, z), (s, 0, 0), 0.007)


def deck(part, s):
    shell(
        part,
        "paint",
        [
            (0.359, s * 0.17, -0.044, 0.029, 0.046),
            (0.245, s * 0.157, 0.012, 0.082, 0.073),
            (0.091, s * 0.166, 0.052, 0.096, 0.123),
            (-0.086, s * 0.173, 0.126, 0.105, 0.131),
            (-0.241, s * 0.178, 0.194, 0.086, 0.107),
            (-0.387, s * 0.141, 0.264, 0.065, 0.064),
            (-0.455, s * 0.156, 0.296, 0.038, 0.029),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "carbon",
        [
            (0.208, s * 0.204, -0.013, 0.037, 0.024),
            (0.021, s * 0.222, 0.009, 0.065, 0.077),
            (-0.164, s * 0.238, 0.091, 0.051, 0.087),
            (-0.42, s * 0.183, 0.231, 0.027, 0.027),
        ],
        steps=2,
        profile=CUT,
    )
    shell(
        part,
        "panel",
        [
            (0.138, s * 0.221, 0.006, 0.044, 0.037),
            (-0.029, s * 0.251, 0.084, 0.052, 0.059),
            (-0.223, s * 0.229, 0.173, 0.039, 0.051),
            (-0.446, s * 0.169, 0.269, 0.018, 0.018),
        ],
        steps=2,
        profile=CUT,
    )
    if not part.rig.draft:
        part.tube(
            "alloy",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.192, 0.013, 0.142),
                    (0.271, 0.119, -0.001),
                    (0.25, 0.226, -0.166),
                    (0.207, 0.262, -0.325),
                    (0.155, 0.308, -0.443),
                )
            ],
            0.004,
            n=6,
            smooth=3,
        )
        part.tube(
            "tail",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.251, 0.179, -0.206),
                    (0.219, 0.231, -0.321),
                    (0.183, 0.262, -0.398),
                    (0.158, 0.294, -0.452),
                )
            ],
            0.006,
            n=6,
            smooth=3,
        )
        for i in range(3):
            part.box(
                "carbon",
                (s * 0.284, 0.044 - i * 0.017, -0.076 + i * 0.032),
                (0.017, 0.027, 0.057),
                0.004,
                rot=(0.395, 0, 0),
                segments=1,
            )
        axle(part, s * 0.289, 0.078, -0.042, s, 0.038, "iron")


def intake(part, s):
    # Small side radiators share a transverse guide below the saddle.
    shell(
        part,
        "carbon",
        [
            (-0.354, -0.055 * s, 0.087, 0.018, 0.032),
            (-0.263, -0.023 * s, 0.066, 0.034, 0.084),
            (-0.126, -0.006 * s, 0.012, 0.044, 0.124),
            (0.041, 0, -0.026, 0.049, 0.133),
            (0.174, -0.016 * s, -0.057, 0.037, 0.076),
            (0.27, -0.041 * s, -0.079, 0.024, 0.045),
            (0.326, -0.066 * s, -0.107, 0.009, 0.019),
        ],
        steps=2,
        profile=CUT,
    )
    shell(
        part,
        "paint",
        [
            (-0.329, -0.041 * s, 0.123, 0.011, 0.018),
            (-0.176, 0.006 * s, 0.1, 0.026, 0.054),
            (-0.067, 0.023 * s, 0.073, 0.036, 0.056),
            (0.066, 0.031 * s, 0.041, 0.037, 0.048),
            (0.148, 0.022 * s, 0.013, 0.031, 0.038),
            (0.286, -0.023 * s, -0.052, 0.011, 0.018),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "paint",
        [
            (-0.294, -0.012 * s, 0.022, 0.009, 0.016),
            (-0.156, 0.022 * s, -0.054, 0.025, 0.033),
            (-0.061, 0.031 * s, -0.102, 0.034, 0.041),
            (0.071, 0.03 * s, -0.113, 0.033, 0.049),
            (0.211, 0.012 * s, -0.103, 0.019, 0.03),
            (0.336, -0.051 * s, -0.118, 0.009, 0.013),
        ],
        bevel=0.0025,
        steps=3,
        profile=CUT,
    )
    if part.rig.draft:
        return
    part.prism(
        "black",
        [
            (0.044 * s, y, z)
            for y, z in (
                (0.061, -0.163),
                (0.016, 0.044),
                (-0.037, 0.178),
                (-0.073, 0.122),
                (-0.093, -0.016),
                (-0.063, -0.092),
            )
        ],
        (0.021 * s, 0, 0),
        0.004,
        1,
    )
    # Each vane overlaps the one behind it, so the vents read in silhouette.
    for i in range(7):
        h = 0.031 - 0.008 * i
        z = -0.136 + 0.033 * i
        y = -0.048 - 0.006 * i
        part.prism(
            "iron" if i % 2 else "titanium",
            [
                (s * 0.056, h, z),
                (s * 0.066, h + 0.004, z + 0.014),
                (s * 0.065, y + 0.009, z + 0.069),
                (s * 0.057, y, z + 0.055),
            ],
            (0.009 * s, 0, 0),
            0.002,
            1,
        )
    part.tube(
        "titanium",
        [
            (s * x, y, z)
            for x, y, z in (
                (-0.017, 0.05, -0.271),
                (0.033, 0.065, -0.131),
                (0.061, 0.037, 0.017),
                (0.036, -0.003, 0.171),
                (-0.013, -0.041, 0.259),
            )
        ],
        0.004,
        n=7,
        smooth=3,
    )
    part.tube(
        "panel",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.021, -0.038, -0.212),
                (0.05, -0.107, -0.119),
                (0.057, -0.147, 0.016),
                (0.047, -0.122, 0.117),
                (0.029, -0.114, 0.197),
                (-0.021, -0.114, 0.28),
            )
        ],
        0.009,
        n=8,
        smooth=3,
    )
    for y, z, x in ((-0.117, 0.084, 0.0629), (0.057, 0.043, 0.068), (0.098, -0.116, 0.05)):
        part.bolt((s * x, y, z), (s, 0, 0), 0.008)
    for j in range(3):
        part.box("accent", (s * 0.065, -0.104, 0.007 - 0.015 * j), (0.004, 0.011, 0.007), 0.001, segments=1)


def mount_shells(rig):
    guard = rig.part(
        "front_arch",
        rig.parts["frame_bow4"],
        layer=0,
        explode=(0, -0.054, 0.302),
        track=(
            "Front fairing",
            "Breastplate",
            "The steering arch clears the tyre before rotating under the head.",
        ),
    )
    tongue = rig.part("front_slider", guard, layer=0, explode=(0, -0.037, 0.193))
    fender(guard, tongue)
    beam = mount_beam(rig, guard)
    guide = rig.part("footing", rig.parts["frame_bow4"], layer=3, explode=(0, -0.05, 0.113))
    shell(
        guide,
        "black",
        [
            (0.058, 0, 0.024, 0.088, 0.058),
            (0.138, 0, 0.021, 0.101, 0.074),
            (0.254, 0, 0.023, 0.069, 0.025),
        ],
        profile=CUT,
    )
    for s in (-1, 1):
        guide.cyl("steel", (s * 0.08, 0.011, 0.05), (s * 0.072, 0.021, 0.219), 0.022, n=12)
        guard.cyl("black", (s * 0.066, 0, 0.03), (s * 0.066, 0, -0.164), 0.022, n=12)
    pairs = []
    for s, side in ((1, "left"), (-1, "right")):
        front = rig.part("tank_" + side, rig.parts["frame_bow2"], layer=0, explode=(s * 0.24, 0.221, 0))
        rear = rig.part(
            "deck_" + side, rig.parts["frame_stern2"], layer=0, explode=(s * 0.244, 0.238, -0.054)
        )
        tank(front, s)
        deck(rear, s)
        lamps = mount_lights(rig, rear, s, side)
        duct = rig.part("duct_" + side, rig.parts["frame_bow0"], layer=1, explode=(s * 0.166, -0.095, 0))
        cover = rig.part("cooler_" + side, duct, layer=0, explode=(s * 0.288, 0, 0))
        duct.cyl("iron", (s * 0.092, 0, 0), (s * 0.29, 0, 0), 0.05, n=14)
        duct.cyl("steel", (s * 0.263, 0, 0), (s * 0.291, 0, 0), 0.057, n=14)
        cover.cyl("titanium", (-s * 0.224, 0, 0), (s * 0.011, 0, 0), 0.031, n=12)
        intake(cover, s)
        pairs.append((s, front, rear, duct, cover, lamps))

    def pose(t, body):
        crack = pulse(0.104, 0.429, t) ** 2
        pitch = ease(0.347, 0.536, t)
        retract = ease(0.236, 0.418, t)
        mount = body.back[-1] + V((0, 0.123 + 0.027 * crack - 0.25 * pitch, 0.177 + 0.101 * pitch))
        place(guide, body.back[-1] + V((0, 0.102 + 0.024 * crack - 0.217 * pitch, 0)))
        clearance = pulse(0.25, 0.418, t) ** 2
        place(guard, mount, rot(x=-0.071 * crack - 0.147 * clearance + 1.64 * pitch))
        tongue.pose((0, 0, -0.189 * retract))
        beam(t)
        for s, front, rear, duct, cover, lamps in pairs:
            lamps(t)
            rise = body.rise
            slide = ease(0.464, 0.616, t)
            place(
                duct, body.back[4] + V((0, -0.206 + 0.056 * slide - 0.044 * crack, 0)), rot(x=0.13 * slide)
            )
            cover.pose((s * (0.476 - 0.218 * slide + 0.017 * crack), 0, 0), rot(x=-0.164 * slide))
            place(
                front,
                body.back[6] + V((s * (0.042 * crack - 0.025 * rise), 0.052 - 0.047 * rise, 0)),
                rot(x=0.18 * rise, y=-s * 0.073 * rise, z=-s * (0.184 * crack + 0.038 * rise)),
            )
            place(
                rear,
                body.back[2] + V((s * (0.051 * crack - 0.021 * rise), 0.037 - 0.116 * rise, -0.028)),
                rot(x=-0.168 * rise, y=s * 0.131 * rise, z=-s * 0.225 * crack),
            )

    return pose

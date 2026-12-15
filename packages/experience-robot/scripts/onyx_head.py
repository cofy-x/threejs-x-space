"""The headlamp, windscreen, steering cage and their feline configuration."""

from math import acos, pi, sqrt

from forge import Q, V, ease, pulse, rot
from onyx_controls import handle, instrument
from onyx_forms import CUT, axle, holes, place, shell
from onyx_motion import down, gaze
from onyx_screen import mount_screen


def face_panel(link, material, outline, z, depth, bevel=0.002):
    link.prism(material, [(x, y, z) for x, y in outline], (0, 0, depth), bevel, 1)


def cranium(skull, brow):
    shell(
        skull,
        "black",
        [
            (-0.251, 0, 0.017, 0.125, 0.121),
            (-0.16, 0, 0.008, 0.203, 0.158),
            (-0.028, 0, 0.004, 0.228, 0.164),
            (0.107, 0, -0.012, 0.18, 0.141),
            (0.173, 0, -0.034, 0.114, 0.113),
            (0.214, 0, -0.049, 0.063, 0.082),
        ],
        steps=2,
    )
    # A continuous brow beam is recessed beneath two mirror-finish nacelles.
    shell(
        brow,
        "paint",
        [
            (-0.223, 0, 0.086, 0.106, 0.032),
            (-0.163, 0, 0.115, 0.18, 0.053),
            (-0.064, 0, 0.128, 0.213, 0.061),
            (0.017, 0, 0.121, 0.206, 0.057),
            (0.103, 0, 0.104, 0.166, 0.051),
            (0.162, 0, 0.068, 0.064, 0.049),
            (0.21, 0, 0.037, 0.033, 0.024),
        ],
        steps=2,
    )
    shell(
        brow,
        "window",
        [
            (-0.225, 0, 0.132, 0.084, 0.018),
            (-0.154, 0, 0.167, 0.126, 0.026),
            (-0.052, 0, 0.18, 0.118, 0.031),
            (0.084, 0, 0.146, 0.082, 0.028),
            (0.171, 0, 0.094, 0.03, 0.009),
        ],
        steps=3,
    )
    if skull.rig.draft:
        return
    face_panel(
        skull,
        "ink",
        [
            (-0.069, 0.011),
            (0.069, 0.011),
            (0.072, -0.061),
            (0.046, -0.114),
            (-0.046, -0.114),
            (-0.072, -0.061),
        ],
        0.205,
        0.028,
        0.005,
    )
    for i in range(5):
        w = 0.067 - 0.007 * i
        y = -0.014 - i * 0.018
        skull.tube(
            "titanium" if i > 0 else "steel",
            [(-w, y, 0.213), (-w * 0.68, y, 0.223), (w * 0.68, y, 0.223), (w, y, 0.213)],
            0.004,
            n=6,
        )
    shell(
        brow,
        "glass",
        [
            (-0.244, 0, 0.147, 0.092, 0.007),
            (-0.16, 0, 0.184, 0.12, 0.018),
            (-0.047, 0, 0.196, 0.114, 0.022),
            (0.039, 0, 0.176, 0.097, 0.018),
            (0.117, 0, 0.141, 0.059, 0.008),
        ],
        steps=3,
    )
    for s in (-1, 1):
        shell(
            skull,
            "titanium",
            [
                (-0.246, s * 0.109, 0.023, 0.024, 0.086),
                (-0.17, s * 0.176, 0.007, 0.058, 0.12),
                (-0.074, s * 0.207, 0.004, 0.034, 0.122),
                (-0.026, s * 0.19, 0.001, 0.029, 0.091),
            ],
            bevel=0.005,
            steps=2,
            profile=CUT,
        )
        shell(
            brow,
            "panel",
            [
                (-0.182, s * 0.137, 0.123, 0.036, 0.016),
                (-0.072, s * 0.159, 0.137, 0.048, 0.024),
                (0.054, s * 0.152, 0.133, 0.053, 0.029),
                (0.117, s * 0.139, 0.118, 0.048, 0.027),
                (0.168, s * 0.082, 0.081, 0.044, 0.014),
            ],
            steps=2,
        )
        brow.tube(
            "titanium",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.12, 0.17, -0.195),
                    (0.126, 0.183, -0.113),
                    (0.113, 0.19, -0.045),
                    (0.096, 0.17, 0.051),
                    (0.055, 0.132, 0.134),
                    (0.027, 0.079, 0.188),
                )
            ],
            0.0035,
            n=6,
            smooth=3,
        )
        for x, y, z in ((0.171, 0.16, -0.059), (0.16, 0.156, 0.053), (0.136, 0.143, 0.107)):
            brow.bolt((s * x, y, z), (0, 1, 0.16), 0.006)
        # A sealed optical yaw bearing sits under the temple plates.
        skull.cyl("carbon", (s * 0.177, 0.011, -0.035), (s * 0.23, 0.011, -0.035), 0.091, n=22)
        axle(skull, s * 0.231, 0.011, -0.035, s, 0.071, "iron")
        holes(skull, s * 0.241, 0.011, -0.035, s, 0.056, 8, 0.005)
        for i in range(5):
            skull.tube(
                "alloy" if i == 0 else "rubber",
                [
                    (s * 0.113, -0.075, -0.224),
                    (s * 0.134 + i * s * 0.009, -0.109, -0.189),
                    (s * 0.134 + i * s * 0.012, -0.123, -0.089),
                    (s * 0.111, -0.136, -0.012),
                ],
                0.006,
                n=6,
                smooth=2,
            )


def optic(lamp, s):
    # Keep the cups of all three diodes underneath the always-visible lenses.
    lamp.trim_limit = 0.014

    def plate(material, outline, z, depth, bevel=0.002):
        face_panel(lamp, material, [(s * x, y) for x, y in outline], z, depth, bevel)

    plate(
        "carbon",
        [
            (-0.089, 0.02),
            (-0.058, 0.05),
            (0.074, 0.06),
            (0.117, 0.026),
            (0.093, -0.016),
            (0.031, -0.044),
            (-0.047, -0.042),
            (-0.087, -0.013),
        ],
        -0.005,
        0.062,
        0.006,
    )
    plate(
        "black",
        [
            (-0.087, 0.016),
            (0.075, 0.03),
            (0.102, 0.02),
            (0.036, -0.027),
            (-0.053, -0.023),
            (-0.087, -0.008),
        ],
        0.027,
        0.011,
    )
    plate(
        "light",
        [
            (-0.076, 0.012),
            (0.067, 0.019),
            (0.091, 0.016),
            (0.029, -0.016),
            (-0.052, -0.013),
            (-0.076, -0.006),
        ],
        0.034,
        0.004,
        bevel=0.0014,
    )
    plate(
        "led",
        [(-0.073, 0.011), (0.066, 0.016), (0.083, 0.014), (0.046, 0.008), (-0.045, 0.004)],
        0.036,
        0.004,
        0.001,
    )
    # The outer lid leads into the corner of the upper windscreen rail.
    shell(
        lamp,
        "paint",
        [
            (-0.096 * s, -0.009, 0.017, 0.02, 0.009),
            (-0.066 * s, -0.003, 0.035, 0.061, 0.014),
            (0.049 * s, -0.014, 0.051, 0.071, 0.028),
            (0.099 * s, -0.029, 0.049, 0.066, 0.026),
            (0.124 * s, -0.062, 0.032, 0.026, 0.017),
        ],
        axis="x",
        steps=2,
        profile=CUT,
    )
    if lamp.rig.draft:
        return
    for x, y, r in ((-0.022, -0.001, 0.016), (0.017, 0.002, 0.009), (0.045, 0.006, 0.005)):
        lamp.cyl("window", (s * x, y, 0.034), (s * x, y, 0.0435), r, n=16)
        lamp.cyl("eye", (s * x, y, 0.043), (s * x, y, 0.047), r * 0.81, r * 0.66, n=14)
        lamp.cyl("lens", (s * x, y, 0.0465), (s * x, y, 0.05), r * 0.84, r * 0.47, n=14)
    lamp.torus("steel", (-s * 0.022, -0.001, 0.044), (0, 0, 1), 0.015, 0.0014, n=18, sides=5)
    plate(
        "ink",
        [
            (-0.022, -0.012),
            (-0.025, -0.005),
            (-0.025, 0.005),
            (-0.022, 0.01),
            (-0.019, 0.005),
            (-0.019, -0.005),
        ],
        0.049,
        0.001,
        0.0003,
    )
    plate(
        "lens",
        [
            (-0.08, 0.016),
            (0.084, 0.023),
            (0.091, 0.014),
            (0.038, -0.022),
            (-0.055, -0.02),
            (-0.081, -0.006),
        ],
        0.05,
        0.003,
        0.001,
    )
    plate(
        "steel",
        [(-0.073, -0.021), (-0.023, -0.023), (0.067, -0.011), (0.016, -0.027), (-0.053, -0.029)],
        0.034,
        0.005,
        0.001,
    )
    for x, y in ((-0.071, 0.042), (0.074, 0.045)):
        lamp.bolt((s * x, y, 0.042), (0, 0, 1), 0.005)


def cheeks(link, s):
    # Independent sliding cover leaves room for the jaw hinge beneath it.
    shell(
        link,
        "paint",
        [
            (-0.181, s * 0.215, -0.021, 0.036, 0.044),
            (-0.098, s * 0.218, -0.044, 0.062, 0.085),
            (0.028, s * 0.214, -0.064, 0.061, 0.091),
            (0.126, s * 0.17, -0.074, 0.054, 0.069),
            (0.213, s * 0.124, -0.102, 0.031, 0.042),
        ],
        steps=2,
    )
    shell(
        link,
        "panel",
        [
            (-0.179, s * 0.232, 0.009, 0.027, 0.021),
            (-0.066, s * 0.253, -0.021, 0.038, 0.04),
            (0.025, s * 0.254, -0.039, 0.037, 0.038),
            (0.129, s * 0.194, -0.048, 0.031, 0.026),
            (0.198, s * 0.143, -0.068, 0.021, 0.014),
        ],
        bevel=0.0025,
        steps=2,
        profile=CUT,
    )
    if link.rig.draft:
        return
    shell(
        link,
        "carbon",
        [
            (-0.163, s * 0.206, -0.091, 0.032, 0.022),
            (-0.056, s * 0.221, -0.118, 0.054, 0.039),
            (0.082, s * 0.182, -0.131, 0.037, 0.031),
            (0.186, s * 0.124, -0.136, 0.031, 0.014),
        ],
        steps=2,
        profile=CUT,
    )
    for mat, y, r in (("steel", 0.0, 0.005), ("accent", -0.056, 0.006), ("black", -0.082, 0.009)):
        link.tube(
            mat,
            [
                (s * x, y + h, z)
                for x, h, z in (
                    (0.262, -0.006, -0.123),
                    (0.278, -0.047, -0.042),
                    (0.264, -0.061, 0.025),
                    (0.193, -0.076, 0.118),
                    (0.135, -0.101, 0.189),
                )
            ],
            r,
            n=6,
            smooth=3,
        )
    for i in range(4):
        u = i * 0.0135
        link.prism(
            "black",
            [
                (s * x, y, z + u)
                for x, y, z in (
                    (0.28, -0.012, -0.078),
                    (0.283, -0.019, -0.07),
                    (0.281, -0.071, -0.089),
                    (0.278, -0.069, -0.097),
                )
            ],
            (0.008 * s, 0, 0),
            0.001,
            1,
        )
    for x, y, z in ((0.288, -0.04, 0.022), (0.283, -0.024, -0.059), (0.255, -0.12, -0.057)):
        link.bolt((s * x, y, z), (s, 0, 0.1), 0.006)


def snout(nose, jaw):
    shell(
        nose,
        "carbon",
        [
            (-0.114, 0, 0.069, 0.072, 0.071),
            (-0.051, 0, 0.051, 0.066, 0.066),
            (0.023, 0, 0.023, 0.057, 0.061),
            (0.091, 0, 0, 0.054, 0.05),
            (0.114, 0, -0.016, 0.044, 0.032),
        ],
        steps=2,
        profile=CUT,
    )
    shell(
        nose,
        "titanium",
        [
            (-0.079, 0, 0.125, 0.034, 0.021),
            (0.021, 0, 0.084, 0.044, 0.017),
            (0.063, 0, 0.063, 0.047, 0.016),
            (0.107, 0, 0.027, 0.029, 0.012),
        ],
        steps=2,
    )
    for s in (-1, 1):
        shell(
            nose,
            "paint",
            [
                (-0.132, s * 0.09, -0.041, 0.067, 0.067),
                (-0.049, s * 0.085, -0.057, 0.069, 0.063),
                (0.026, s * 0.071, -0.062, 0.068, 0.054),
                (0.079, s * 0.057, -0.068, 0.054, 0.042),
                (0.099, s * 0.047, -0.06, 0.043, 0.028),
            ],
            bevel=0.003,
            steps=2,
        )
        shell(
            nose,
            "titanium",
            [
                (-0.105, s * 0.137, -0.02, 0.026, 0.028),
                (0.004, s * 0.124, -0.029, 0.023, 0.032),
                (0.075, s * 0.097, -0.048, 0.012, 0.021),
                (0.092, s * 0.071, -0.052, 0.005, 0.009),
            ],
            bevel=0.0005,
            steps=2,
            profile=CUT,
        )
    face_panel(
        nose,
        "black",
        [
            (-0.064, 0.011),
            (-0.033, 0.025),
            (0.033, 0.025),
            (0.064, 0.011),
            (0.027, -0.038),
            (0, -0.057),
            (-0.027, -0.038),
        ],
        0.105,
        0.039,
        0.006,
    )
    shell(
        jaw,
        "black",
        [
            (-0.107, 0, 0.05, 0.128, 0.036),
            (-0.03, 0, 0.024, 0.146, 0.047),
            (0.091, 0, -0.012, 0.139, 0.052),
            (0.207, 0, -0.015, 0.119, 0.049),
            (0.267, 0, -0.014, 0.083, 0.035),
        ],
        steps=2,
    )
    shell(
        jaw,
        "paint",
        [
            (0.031, 0, -0.02, 0.117, 0.046),
            (0.117, 0, -0.044, 0.126, 0.046),
            (0.233, 0, -0.041, 0.097, 0.041),
            (0.282, 0, -0.013, 0.08, 0.028),
        ],
        steps=2,
        profile=CUT,
    )
    if nose.rig.draft:
        return
    for s in (-1, 1):
        face_panel(
            nose,
            "ink",
            [(s * x, y) for x, y in ((0.039, 0.012), (0.055, 0.004), (0.029, -0.022), (0.021, -0.016))],
            0.125,
            0.003,
            0.001,
        )
        nose.tube(
            "alloy",
            [(s * 0.047, 0.013, 0.124), (s * 0.033, 0.019, 0.125), (s * 0.014, 0.014, 0.125)],
            0.002,
            n=6,
        )
        # Three recessed whisker channels read from the side as well as head-on.
        for i in range(3):
            u = 0.018 * i
            nose.tube(
                "ink",
                [
                    (s * 0.149, -0.047 - u, -0.033 + u),
                    (s * 0.135, -0.052 - u, 0.034 + u * 0.34),
                    (s * 0.107, -0.05 - u, 0.078),
                    (s * 0.072, -0.052 - u, 0.098),
                ],
                0.0035,
                n=5,
                smooth=2,
            )
            nose.bolt((s * 0.081, -0.051 - u, 0.097), (s * 0.44, 0, 1), 0.005)
            jaw.cyl(
                "titanium",
                (s * (0.113 - i * 0.013), 0.012, 0.152 + i * 0.033),
                (s * (0.106 - i * 0.012), 0.04, 0.152 + i * 0.033),
                0.011,
                0.004,
                n=7,
            )
        nose.cyl("steel", (s * 0.097, -0.086, 0.037), (s * 0.088, -0.165, 0.029), 0.018, 0.006, n=9)
        jaw.tube(
            "accent",
            [
                (s * 0.126, -0.042, 0.085),
                (s * 0.113, -0.06, 0.18),
                (s * 0.089, -0.053, 0.24),
                (s * 0.053, -0.027, 0.27),
            ],
            0.004,
            n=6,
            smooth=2,
        )
        axle(jaw, s * 0.143, 0.016, -0.005, s, 0.034, "alloy")
    face_panel(
        jaw,
        "titanium",
        [(-0.052, 0), (0, -0.019), (0.052, 0), (0.042, -0.025), (0, -0.034), (-0.042, -0.025)],
        0.2815,
        0.016,
    )


def receiver(ear, s):
    # A curved, hollow acoustic scoop, shallow in profile when folded.
    shape = [
        (-0.077, 0.015),
        (-0.073, 0.075),
        (-0.036, 0.131),
        (0.024, 0.175),
        (0.049, 0.169),
        (0.068, 0.141),
        (0.082, 0.078),
        (0.067, 0.023),
        (0.046, -0.017),
    ]

    def lip(size, z):
        return [(s * x * size, 0.069 + (y - 0.069) * size, z - 0.025 * y / 0.15) for x, y in shape]

    ear.loft(
        "paint",
        [
            lip(0.78, -0.033),
            lip(0.97, -0.008),
            lip(1, 0.011),
            lip(0.92, 0.028),
            lip(0.79, 0.022),
            lip(0.62, -0.008),
        ],
        0.004,
        1,
        True,
    )
    ear.loft("window", [lip(0.624, -0.009), lip(0.594, -0.004)], 0.001, 1)
    if ear.rig.draft:
        return
    ear.loft("iron", [lip(0.76, -0.032), lip(0.71, -0.041)], 0.002, 1)
    ear.loft("panel", [lip(0.687, -0.04), lip(0.469, -0.058)], 0.002, 1)
    ear.tube("led", lip(0.78, -0.0325)[1:4], 0.0034, n=6, smooth=3)
    ear.loft("glass", [lip(0.564, 0.003), lip(0.549, 0.005)], 0.001, 1)
    ear.cyl("titanium", (-0.077, 0, 0), (0.077, 0, 0), 0.031, n=12)
    axle(ear, s * 0.079, 0, 0, s, 0.027, "panel")
    ear.tube("accent", lip(0.83, 0.024)[1:-1], 0.004, n=6, smooth=2)
    ear.tube("steel", lip(0.97, 0.018)[1:5], 0.003, n=5, smooth=2)
    ear.cyl("black", (0, 0.055, -0.022), (0, 0.055, 0.002), 0.028, n=18)
    ear.torus("panel", (0, 0.055, 0.002), (0, 0, 1), 0.021, 0.004, n=16, sides=6)
    ear.cyl("light", (0, 0.055, 0.001), (0, 0.055, 0.006), 0.006, n=12)
    for i in range(3):
        h = 0.09 + 0.011 * i
        ear.tube(
            "titanium",
            [(s * -0.023, h, -0.017), (s * 0.004, h + 0.003, 0), (s * 0.029, h, -0.016)],
            0.0024,
            n=5,
        )


LEAD = 0.084
FERRULE = 0.163


def harness(rig, neck, extension, s, label):
    """Five fixed-length sheaths fan as the sliding column retracts."""
    nodes = []
    parent = neck
    for i in range(5):
        node = rig.part(
            "loom_" + label + str(i + 1),
            parent,
            layer=2,
            pos=(s * FERRULE, 0, 0.034) if not i else (0, -LEAD, 0),
            explode=(0.097 * s, 0, 0.035) if not i else (0, -0.009, 0),
        )
        node.cyl("rubber", (0, 0.005, 0), (0, -LEAD - 0.004, 0), 0.014, n=12)
        node.cyl("titanium", (0, 0.008, 0), (0, -0.011, 0), 0.018, 0.016, n=12)
        if not rig.draft:
            node.cyl("iron", (0, -0.012, 0), (0, -0.019, 0), 0.016, n=12)
            for j in range(5):
                y = -0.027 - 0.01 * j
                node.cyl("black", (0, y, 0), (0, y - 0.005, 0), 0.015, n=10)
            node.tube(
                "panel",
                [
                    (s * 0.009, 0, 0.011),
                    (s * 0.015, -0.031, 0.005),
                    (s * 0.016, -0.059, 0.003),
                    (s * 0.01, -LEAD, 0.007),
                ],
                0.003,
                n=6,
            )
        nodes.append(node)
        parent = node
    for p, y in ((neck, 0), (extension, -0.184)):
        p.cyl("iron", (s * 0.072, y, 0.034), (s * 0.177, y, 0.034), 0.026, n=12)
        axle(p, s * 0.178, y, 0.034, s, 0.021, "titanium")

    # Five equal chords span d = L(1 + 2 cos(a) + 2 cos(2a)).
    axis = V((-0.78, 0, s * 0.626)).normalized()

    def pose(span):
        angle = acos((sqrt(5 + 4 * span / LEAD) - 1) / 4)
        for i, node in enumerate(nodes):
            node.pose(rot=Q(axis, 2 * angle if i == 0 else -angle))

    return pose


def mount_head(rig):
    chest = rig.parts["frame_bow4"]
    neck = rig.part(
        "steering",
        chest,
        layer=3,
        explode=(0, 0.056, 0.062),
        track=(
            "Steering column",
            "Cervical column",
            "Two sleeved collars support the sensor head through its full arc.",
        ),
    )
    collar = rig.part("neck_collar", neck, layer=2, explode=(0, -0.073, 0))
    extension = rig.part("neck_slide", collar, layer=2, explode=(0, -0.079, 0))
    shell(
        neck,
        "carbon",
        [
            (0.055, 0, 0, 0.144, 0.139),
            (-0.034, 0, 0, 0.185, 0.174),
            (-0.109, 0, 0, 0.16, 0.16),
            (-0.157, 0, 0, 0.139, 0.13),
        ],
        "y",
        0.006,
        steps=2,
    )
    collar.cyl("black", (0, 0.012, 0), (0, -0.152, 0), 0.149, 0.128, n=24)
    collar.cyl("alloy", (0, -0.113, 0), (0, -0.122, 0), 0.134, n=24)
    collar.cyl("panel", (0, -0.132, 0), (0, -0.153, 0), 0.139, 0.131, n=24)
    for s in (-1, 1):
        collar.cyl("steel", (s * 0.136, -0.016, 0), (s * 0.123, -0.138, 0), 0.019, n=12)
    extension.cyl("titanium", (0, 0, 0), (0, -0.188, 0), 0.127, 0.094, n=20)
    for j in range(3):
        y = -0.036 - j * 0.044
        neck.cyl("iron", (0, y + 0.014, 0), (0, y - 0.01, 0), 0.181 - 0.011 * j, 0.179 - 0.011 * j, n=20)
        extension.cyl("black", (0, y, 0), (0, y - 0.041, 0), 0.127 - 0.013 * j, 0.119 - 0.012 * j, n=20)
    skull = rig.part(
        "head",
        extension,
        layer=1,
        explode=(0, 0.04, 0.087),
        track=(
            "Lamp carrier",
            "Panther head",
            "The steering cowl unfolds into a skull with a separate jaw and two swivelling receivers.",
        ),
    )
    brow = rig.part("windscreen", skull, layer=0, explode=(0, 0.223, -0.033))
    jaw = rig.part("jaw", skull, layer=1, explode=(0, -0.151, 0.056))
    nose = rig.part("nose", skull, layer=0, explode=(0, -0.031, 0.262))
    cranium(skull, brow)
    screen = mount_screen(rig, brow)
    instrument(skull)
    snout(nose, jaw)
    shutters = []
    for s, label in ((1, "left"), (-1, "right")):
        lamp = rig.part(
            "lamp_" + label,
            skull,
            layer=2,
            explode=(s * 0.169, 0.042, 0.217),
            track=(
                label.title() + " headlamp",
                "Binocular optics",
                "A pivoting lamp bezel exposes three glass-covered optical cells.",
            ),
        )
        cheek = rig.part("cheek_" + label, skull, layer=0, explode=(s * 0.261, -0.056, 0.081))
        ear = rig.part("mirror_" + label, skull, layer=0, explode=(s * 0.179, 0.19, -0.086))
        stem = rig.part("riser_" + label, chest, layer=2, explode=(s * 0.118, 0.095, -0.039))
        bar = rig.part("handle_" + label, stem, layer=1, explode=(s * 0.161, 0.136, 0))
        optic(lamp, s)
        cheeks(cheek, s)
        receiver(ear, s)
        skull.cyl("iron", (s * 0.117, 0.123, -0.114), (s * 0.223, 0.123, -0.114), 0.024, n=12)
        skull.cyl("panel", (s * 0.152, 0.123, -0.114), (s * 0.18, 0.123, -0.114), 0.031, n=12)
        handle(bar, stem, s)
        stem.cyl("black", (-s * 0.024, 0, 0), (s * 0.029, 0, 0), 0.039, n=16)
        axle(stem, s * 0.031, 0, 0, s, 0.029, "steel")
        stem.cyl("black", (0, 0, 0), (s * 0.053, 0.286, 0), 0.033, 0.019, n=14)
        stem.cyl("titanium", (s * 0.013, 0.077, 0), (s * 0.027, 0.153, 0), 0.031, 0.028, n=14)
        stem.cyl("panel", (s * 0.015, 0.286, 0), (s * 0.078, 0.286, 0), 0.035, n=16)
        if not rig.draft:
            stem.tube(
                "rubber",
                [
                    (s * 0.008, 0.031, -0.026),
                    (s * 0.051, 0.088, -0.009),
                    (s * 0.073, 0.182, -0.022),
                    (s * 0.068, 0.251, -0.038),
                    (s * 0.041, 0.281, -0.019),
                ],
                0.006,
                n=8,
                smooth=4,
            )
            axle(stem, s * 0.079, 0.286, 0, s, 0.027, "black")
            for i in range(2):
                y = 0.159 + i * 0.083
                stem.cyl(
                    "alloy", (s * y * 0.179, y, 0), (s * (y + 0.018) * 0.179, y + 0.018, 0), 0.026, n=12
                )
        neck.cyl("chrome", (s * 0.135, 0.051, 0), (s * 0.122, -0.162, 0), 0.013, n=12)
        if not rig.draft:
            neck.tube(
                "titanium",
                [
                    (s * 0.133, 0.011, -0.085),
                    (s * 0.177, -0.062, -0.064),
                    (s * 0.172, -0.117, -0.021),
                    (s * 0.123, -0.153, 0.069),
                ],
                0.012,
                n=8,
                smooth=3,
            )
            neck.tube(
                "rubber",
                [
                    (s * 0.134, 0.01, -0.123),
                    (s * 0.183, -0.069, -0.08),
                    (s * 0.177, -0.118, -0.058),
                    (s * 0.132, -0.152, 0.044),
                ],
                0.009,
                n=8,
                smooth=3,
            )
        cable = harness(rig, neck, extension, s, label)
        shutters.append((s, lamp, cheek, ear, stem, bar, cable))

    def pose(t, body):
        h = gaze(t, body)
        expose = ease(0.345, 0.54, t)
        scan = pulse(0.552, 0.793, t) ** 2
        hinge = h.center + h.rotation @ V((0, -0.058, -0.138))
        place(neck, h.mount, down(h.mount, hinge))
        stroke = 0.5 * ((hinge - h.mount).length - 0.184)
        collar.pose((0, -stroke, 0))
        extension.pose((0, -stroke, 0))
        place(skull, h.center, h.rotation)
        brow.pose((0, 0.034 * pulse(0.356, 0.567, t), -0.023 * expose), rot(x=-0.057 * expose))
        screen(t)
        jaw.pose(
            (0, -0.049 - 0.157 * expose, -0.116 + 0.159 * expose),
            rot(x=0.173 * pulse(0.469, 0.668, t) + 0.043 * scan),
        )
        nose.pose((0, -0.035 - 0.060 * expose, 0.058 + 0.161 * expose), rot(x=0.164 * (1 - expose)))
        for s, lamp, cheek, ear, stem, bar, cable in shutters:
            cable((hinge - h.mount).length)
            delay = 0.011 if s < 0 else 0
            slit = ease(0.412 + delay, 0.565 + delay, t)
            fan = ease(0.354 + delay, 0.598 + delay, t)
            fold = ease(0.091 + delay, 0.273 + delay, t)
            recline = ease(0.203 + delay, 0.464 + delay, t)
            lamp.pose(
                (s * (0.109 + 0.021 * slit), 0.034 - 0.005 * slit, 0.241 - 0.065 * slit),
                rot(x=-0.354 * (1 - slit), y=s * (0.077 + 0.285 * slit), z=s * (-0.104 + 0.407 * slit)),
            )
            lift = pulse(0.191, 0.447, t) ** 2
            cheek.pose(
                (
                    s * (-0.024 * (1 - expose) + 0.042 * pulse(0.287, 0.611, t) + 0.016 * lift),
                    0.024 * (1 - expose) + 0.056 * lift,
                    0.044 - 0.059 * expose,
                ),
                rot(x=0.21 * (1 - expose), y=s * 0.187 * (1 - expose), z=-s * 0.038 * scan),
            )
            mirror = rot(x=-0.152, y=s * 0.093, z=-s * 1.535) @ rot(y=s * pi)
            sensor = rot(x=-0.085, y=s * 0.23, z=-s * 0.355)
            swivel = rot(y=s * 0.285 * scan - 0.149 * body.lean, z=-s * 0.14 * scan)
            ear.pose((s * (0.229 - 0.056 * fan), 0.124, -0.115), swivel @ mirror.slerp(sensor, fan))
            foot = body.back[-1] + V((s * 0.16, 0.202, -0.092))
            arm = rot(x=-0.235 - 1.035 * recline)
            place(stem, foot, arm)
            place(
                bar,
                stem.world((s * 0.053, 0.286, 0)),
                rot(y=s * (0.278 + 1.16 * fold), z=-s * (0.112 + 0.093 * fold)),
            )

    return pose

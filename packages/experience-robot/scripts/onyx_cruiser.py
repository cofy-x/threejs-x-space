"""The underseat vents, split stop lamp and rear swingarm guards."""

from forge import ease, rot
from onyx_forms import CUT, shell, stations


def aft_shell(rear, s):
    """A slim rear quarter bridges the battery and the upper shock mount."""
    shell(
        rear,
        "carbon",
        [
            (0.35, 0.164 * s, 0.139, 0.053, 0.029),
            (0.253, 0.19 * s, 0.128, 0.084, 0.069),
            (0.117, 0.204 * s, 0.126, 0.087, 0.087),
            (-0.009, 0.219 * s, 0.152, 0.081, 0.102),
            (-0.151, 0.218 * s, 0.214, 0.082, 0.117),
            (-0.281, 0.187 * s, 0.271, 0.077, 0.08),
            (-0.449, 0.159 * s, 0.319, 0.058, 0.031),
        ],
        profile=CUT,
        steps=2,
    )
    shell(
        rear,
        "paint",
        [
            (0.297, 0.212 * s, 0.118, 0.023, 0.018),
            (0.211, 0.224 * s, 0.137, 0.063, 0.037),
            (0.038, 0.257 * s, 0.176, 0.064, 0.051),
            (-0.101, 0.245 * s, 0.217, 0.071, 0.063),
            (-0.26, 0.223 * s, 0.285, 0.063, 0.078),
            (-0.409, 0.178 * s, 0.326, 0.056, 0.061),
            (-0.454, 0.149 * s, 0.344, 0.054, 0.043),
        ],
        steps=3,
    )
    if rear.rig.draft:
        return
    # The bevelled return follows the lower edge of the padded bolster.
    rear.tube(
        "panel",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.217, 0.134, 0.296),
                (0.276, 0.147, 0.187),
                (0.307, 0.185, 0.074),
                (0.308, 0.214, -0.059),
                (0.293, 0.254, -0.167),
                (0.244, 0.326, -0.302),
                (0.218, 0.353, -0.405),
            )
        ],
        0.008,
        n=7,
        smooth=3,
    )
    rear.tube(
        "alloy",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.255, 0.113, 0.247),
                (0.298, 0.131, 0.147),
                (0.321, 0.163, 0.04),
                (0.316, 0.196, -0.079),
                (0.274, 0.226, -0.196),
            )
        ],
        0.0032,
        n=6,
        smooth=3,
    )
    for i in range(5):
        z = 0.129 - 0.041 * i
        y = 0.103 + 0.013 * i
        rear.tube(
            "titanium",
            [
                (s * 0.291, y + 0.012, z),
                (s * 0.295, y - 0.013, z - 0.027),
                (s * 0.287, y - 0.031, z - 0.056),
            ],
            0.007,
            n=6,
        )
    for x, y, z in ((0.291, 0.135, 0.184), (0.298, 0.208, -0.157), (0.214, 0.303, -0.409)):
        rear.bolt((x * s, y, z), (s, 0, 0), 0.008)


def mount_lights(rig, rear, s, side):
    """Two separate stop lamps clear the path of the unrolling mudguard."""
    aft_shell(rear, s)
    lift = rig.part("tail_guide_" + side, rear, layer=2, explode=(0, 0.047, -0.033))
    cap = rig.part("tail_lamp_" + side, lift, layer=0, explode=(0.119 * s, 0.097, -0.131))
    shell(
        cap,
        "carbon",
        [
            (-0.686, s * 0.072, 0.408, 0.061, 0.022),
            (-0.632, s * 0.111, 0.386, 0.102, 0.038),
            (-0.554, s * 0.117, 0.372, 0.112, 0.049),
            (-0.492, s * 0.133, 0.367, 0.101, 0.057),
            (-0.459, s * 0.149, 0.357, 0.076, 0.048),
        ],
        steps=2,
        profile=CUT,
    )
    shell(
        cap,
        "paint",
        [
            (-0.684, s * 0.076, 0.445, 0.065, 0.014),
            (-0.621, s * 0.106, 0.441, 0.099, 0.026),
            (-0.532, s * 0.118, 0.412, 0.116, 0.039),
            (-0.481, s * 0.134, 0.379, 0.095, 0.048),
            (-0.458, s * 0.149, 0.35, 0.056, 0.041),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        cap,
        "panel",
        [
            (-0.661, s * 0.139, 0.418, 0.027, 0.019),
            (-0.604, s * 0.186, 0.395, 0.036, 0.037),
            (-0.524, s * 0.205, 0.369, 0.041, 0.056),
            (-0.46, s * 0.198, 0.344, 0.022, 0.031),
        ],
        steps=2,
        profile=CUT,
    )
    # The inboard return is blacked out to make a single V when closed.
    spine = (
        (0.009, 0.412, -0.69),
        (0.109, 0.416, -0.688),
        (0.177, 0.403, -0.653),
        (0.212, 0.387, -0.586),
        (0.226, 0.377, -0.503),
        (0.219, 0.358, -0.48),
    )
    for mat, w, dz, dy in (
        ("ink", 0.023, 0, 0),
        ("red", 0.017, -0.008, 0.002),
        ("tail", 0.009, -0.014, 0.007),
    ):
        cap.tube(mat, [(s * (x - 0.5 * dz), y + dy, z + dz) for x, y, z in spine], w, n=8, smooth=3)
    # The horizontal rods clear the top of the deck. Their moving carrier
    # has to skirt both the swingarm and the raised tip of the mudguard.
    rear.box("carbon", (s * 0.164, 0.381, -0.426), (0.076, 0.045, 0.055), 0.009)
    for z in (-0.411, -0.443):
        rear.cyl("iron", (s * 0.121, 0.401, z), (s * 0.211, 0.401, z), 0.014, n=12)
        lift.cyl("titanium", (s * 0.039, 0.401, z), (s * 0.24, 0.401, z), 0.009, n=12)
    shell(
        lift,
        "carbon",
        [
            (0.417, s * 0.236, -0.43, 0.015, 0.024),
            (0.393, s * 0.24, -0.428, 0.023, 0.03),
            (0.339, s * 0.247, -0.44, 0.018, 0.017),
            (0.303, s * 0.253, -0.456, 0.019, 0.022),
            (0.266, s * 0.235, -0.498, 0.026, 0.047),
            (0.231, s * 0.224, -0.51, 0.021, 0.041),
        ],
        "y",
        profile=CUT,
        steps=2,
    )
    for z in (-0.486, -0.532):
        lift.cyl("iron", (s * 0.217, 0.177, z), (s * 0.217, 0.302, z), 0.016, n=12)
        cap.cyl("steel", (s * 0.217, 0.182, z), (s * 0.217, 0.356, z), 0.011, n=12)
        if not rig.draft:
            # Machined collars retain the plunger inside the forged carrier.
            lift.cyl("titanium", (s * 0.217, 0.286, z), (s * 0.217, 0.299, z), 0.019, 0.018, n=12)
            lift.cyl("black", (s * 0.217, 0.171, z), (s * 0.217, 0.191, z), 0.011, 0.018, n=12)
            lift.cyl("alloy", (s * 0.217, 0.19, z), (s * 0.217, 0.195, z), 0.017, n=12)
    if not rig.draft:
        shell(
            lift,
            "paint",
            [
                (0.409, s * 0.25, -0.43, 0.006, 0.016),
                (0.387, s * 0.256, -0.428, 0.013, 0.024),
                (0.339, s * 0.26, -0.44, 0.012, 0.012),
                (0.303, s * 0.267, -0.458, 0.012, 0.018),
                (0.268, s * 0.256, -0.504, 0.012, 0.033),
                (0.246, s * 0.242, -0.522, 0.004, 0.015),
            ],
            "y",
            bevel=0.001,
            profile=CUT,
            steps=2,
        )
        lift.bolt((s * 0.269, 0.388, -0.431), (s, 0.054, 0.1), 0.009, "titanium")
        lift.bolt((s * 0.269, 0.269, -0.515), (s, -0.45, -0.12), 0.008, "titanium")
        cap.tube("tail", [(s * x, y - 0.009, z - 0.017) for x, y, z in spine[:3]], 0.0033, n=6, smooth=3)
        cap.tube(
            "titanium",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.092, 0.45, -0.685),
                    (0.143, 0.452, -0.649),
                    (0.187, 0.449, -0.587),
                    (0.21, 0.424, -0.54),
                    (0.199, 0.397, -0.491),
                )
            ],
            0.0032,
            n=6,
            smooth=3,
        )
        cap.bolt((s * 0.214, 0.386, -0.536), (s, 0.07, -0.05), 0.008)

    def open_lights(t):
        split = ease(0.042, 0.161, t)
        lift.pose((0.136 * s * split, 0, 0))
        cap.pose((0, 0.094 * ease(0.438, 0.701, t), 0))

    return open_lights


def mount_guard(rig, arm, s, key):
    """The outer swingarm cover rolls out to sit beside the split wheel."""
    plate = rig.part("hip_plate_" + key, arm, layer=0, explode=(s * 0.152, 0.06, -0.115))
    shell(
        plate,
        "carbon",
        [
            (0.033, s * 0.024, -0.06, 0.041, 0.019),
            (-0.043, s * 0.034, -0.092, 0.048, 0.074),
            (-0.216, s * 0.035, -0.094, 0.062, 0.092),
            (-0.369, -s * 0.007, -0.156, 0.063, 0.096),
            (-0.48, -s * 0.048, -0.249, 0.033, 0.051),
        ],
        "y",
        profile=CUT,
        steps=2,
    )
    shell(
        plate,
        "paint",
        [
            (0.027, s * 0.027, -0.077, 0.021, 0.014),
            (-0.069, s * 0.047, -0.131, 0.053, 0.069),
            (-0.193, s * 0.039, -0.164, 0.062, 0.097),
            (-0.319, s * 0.012, -0.214, 0.072, 0.099),
            (-0.451, -s * 0.063, -0.262, 0.062, 0.071),
            (-0.527, -s * 0.129, -0.302, 0.022, 0.018),
        ],
        "y",
        profile=CUT,
        steps=3,
    )
    lip = [
        (-0.032, 0.077, -0.078, 0.009, 0.018),
        (-0.14, 0.087, -0.118, 0.029, 0.053),
        (-0.229, 0.076, -0.156, 0.031, 0.061),
        (-0.342, 0.034, -0.238, 0.027, 0.038),
        (-0.475, -0.05, -0.304, 0.019, 0.011),
    ]
    shell(plate, "panel", [(y, s * x, z, w, h) for y, x, z, w, h in lip], "y", profile=CUT, steps=3)
    if not rig.draft:
        ridge = stations(lip, 3)
        plate.tube("alloy", [(s * (x + w), y, z + 0.19 * h) for y, x, z, w, h in ridge], 0.004, n=6)
        # Rib ends follow the same chamfered wall as the service screws.
        for y, x, z, w, h in stations(lip, 6)[6:15]:
            plate.tube(
                "ink",
                [
                    (s * (x + w), y + 0.006, z - 0.56 * h),
                    (s * (x + w), y, z - 0.295 * h),
                    (s * (x + w), y - 0.009, z - 0.051 * h),
                ],
                0.004,
                n=6,
            )
        for i in (2, 8):
            y, x, z, w, h = ridge[i]
            plate.bolt((s * (x + w), y, z - 0.26 * h), (s, -0.21, 0), 0.0075)

    def fold(t):
        u = ease(0.347, 0.514, t)
        plate.pose((s * 0.036 * u, 0, 0.061 * u), rot(y=-s * 0.396 * u))

    return fold

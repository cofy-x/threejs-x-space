"""Digitigrade suspension, tangent toe pads and their hydro-mechanical returns."""

from forge import V, ease, pulse, rot
from onyx_forms import CUT, axle, holes, place, shell, stripes
from onyx_motion import FORE, HIND, PAD, down


SILL_STAGE = 0.108
SILL_PIN = 0.023


def sill_pivots(side, end):
    """Pins in shank and cover space. Opposed slides clear the two folding knees."""
    if end > 0:
        return V((side * 0.04, -0.354, -0.005)), V((side * 0.016, -0.235, -0.111))
    return V((side * 0.046, -0.123, 0.049)), V((side * 0.018, -0.29, 0.048))


def sill_slide(rig, key, lower, shroud, side, end):
    """A rocking, two-post carriage keeps the sill captive through its lateral lift."""
    pivot, pin = sill_pivots(side, end)
    guide = rig.part("sill_guide_" + key, lower, layer=2, explode=(side * 0.083, 0, -end * 0.038))
    slider = rig.part("sill_slide_" + key, guide, layer=2, explode=(0, -0.068, 0))
    for part in (guide, slider):
        part.cyl("iron", (0, 0, -0.031), (0, 0, 0.031), SILL_PIN, n=14, bevel=0.002)
        if not rig.draft:
            part.cyl("alloy", (0, 0, 0.029), (0, 0, 0.034), 0.018, n=14, bevel=0.001)
            part.bolt((0, 0, 0.034), (0, 0, 1), 0.011, "titanium")
    guide.box("black", (0, -0.054, 0), (0.03, 0.098, 0.051), 0.007)
    for z in (-0.014, 0.014):
        guide.cyl("titanium", (0, -0.023, z), (0, -SILL_STAGE, z), 0.016, 0.014, n=12)
        slider.cyl("chrome", (0, 0.013, z), (0, SILL_STAGE, z), 0.009, n=12)
    if not rig.draft:
        guide.box("steel", (0, -0.092, 0), (0.034, 0.009, 0.059), 0.003, segments=1)
        for z in (-0.014, 0.014):
            guide.cyl("rubber", (0, -0.098, z), (0, -0.104, z), 0.015, n=12)

    def pose():
        target = shroud.p + shroud.q @ pin
        guide.pose(pivot, down(pivot, target))
        slider.pose((0, -(target - pivot).length, 0))

    return pose


def knuckle(link, s, radius, half, y=0):
    link.cyl("iron", (-half, y, 0), (half, y, 0), radius, n=18, bevel=0.003)
    axle(link, s * half, y, 0, s, 0.874 * radius, "titanium")
    if not link.rig.draft:
        axle(link, -s * half, y, 0, -s, 0.636 * radius, "iron", False)
        holes(link, (half + 0.107 * radius) * s, y, 0, s, 0.572 * radius, 7, 0.0047)
        link.torus("accent", (s * (half - 0.0012), y, 0), (1, 0, 0), radius * 0.915, 0.003, n=18, sides=5)


def upper_frame(part, s, end, length):
    knuckle(part, s, 0.095, 0.085)
    part.cyl("carbon", (0, -0.032, 0), (0, 0.032 - length, 0), 0.074, 0.049, n=14)
    shell(
        part,
        "iron",
        [
            (-0.011, 0, -0.032 * end, 0.079, 0.073),
            (-0.118, 0, -0.028 * end, 0.074, 0.091),
            (-0.209, 0, -0.022 * end, 0.071, 0.098),
            (-length + 0.069, 0, -0.027 * end, 0.047, 0.062),
            (-length, 0, 0, 0.042, 0.039),
        ],
        "y",
        0.004,
        profile=CUT,
    )
    # The yoke and stator remain fixed to the upper link. The ram below
    # follows the bearing on the other side of the joint.
    part.prism(
        "iron",
        [
            (s * 0.039, y - length, z * end)
            for y, z in ((0.312, 0.026), (0.258, 0.115), (0.228, 0.116), (0.172, 0.041), (0.161, -0.007))
        ],
        (0.041 * s, 0, 0),
        0.006,
        1,
    )
    if part.rig.draft:
        return
    for x in (-0.042, 0.032):
        part.cyl(
            "titanium", (x, -0.048, -0.068 * end), (x, -length + 0.037, -0.057 * end), 0.028, 0.016, n=10
        )
        part.cyl(
            "chrome", (x, -0.211, -0.088 * end), (x, -length + 0.066, -0.071 * end), 0.013, 0.012, n=10
        )
    for i in range(4):
        y = -0.131 - 0.03 * i
        part.box("black", (0, y, -0.112 * end), (0.103, 0.014, 0.036), 0.003, segments=1)
    part.tube(
        "accent",
        [
            (s * 0.038, -0.006, -0.074 * end),
            (s * 0.042, -0.147, -0.123 * end),
            (s * 0.021, -0.259, -0.116 * end),
            (s * 0.017, -length + 0.017, -0.04 * end),
        ],
        0.008,
        n=7,
        smooth=3,
    )
    for i in range(2):
        x = s * (0.016 - 0.019 * i)
        part.tube(
            "rubber",
            [
                (x, -0.048, 0.067 * end),
                (x, -0.127, 0.087 * end),
                (x, -0.29, 0.062 * end),
                (x, -length + 0.052, 0.037 * end),
            ],
            0.008,
            n=6,
            smooth=3,
        )


def haunch(part, s, end, length):
    shell(
        part,
        "paint",
        [
            (-0.022, s * 0.047, -0.043 * end, 0.042, 0.081),
            (-0.122, s * 0.041, -0.039 * end, 0.053, 0.114),
            (-0.194, s * 0.037, -0.031 * end, 0.055, 0.111),
            (-length + 0.088, s * 0.04, -0.039 * end, 0.032, 0.064),
            (-length + 0.054, s * 0.037, -0.051 * end, 0.021, 0.028),
        ],
        "y",
        0.005,
        steps=2,
        profile=CUT,
    )
    if not part.rig.draft:
        shell(
            part,
            "panel",
            [
                (-0.042, s * 0.08, -0.087 * end, 0.013, 0.035),
                (-0.176, s * 0.085, -0.078 * end, 0.015, 0.042),
                (-length + 0.115, s * 0.066, -0.059 * end, 0.011, 0.027),
                (-length + 0.08, s * 0.052, -0.038 * end, 0.009, 0.019),
            ],
            "y",
            0.003,
            profile=CUT,
        )
        stripes(part, s * 0.093, -0.176, -0.018 * end, s, 0.047, 0.081 * end, "titanium")
        for y, x in ((-0.123, 0.097), (-0.226, 0.088)):
            part.bolt((x * s, y, -0.075 * end), (s, 0, 0), 0.007)


def shank(part, s, end, length):
    knuckle(part, s, 0.078, 0.076)
    part.cyl("iron", (0, -0.024, 0), (0, -length, 0), 0.046, 0.039, n=14)
    shell(
        part,
        "black",
        [
            (-0.025, 0, -0.028 * end, 0.058, 0.057),
            (-0.132, 0, -0.019 * end, 0.062, 0.071),
            (-0.228, 0, -0.01 * end, 0.051, 0.054),
            (0.054 - length, 0, 0, 0.042, 0.052),
        ],
        "y",
        0.005,
        profile=CUT,
    )
    part.prism(
        "iron",
        [
            (s * 0.038, y, z * end)
            for y, z in ((-0.05, 0.034), (-0.092, 0.118), (-0.139, 0.116), (-0.233, 0.025))
        ],
        (0.043 * s, 0, 0),
        0.005,
        1,
    )
    if part.rig.draft:
        return
    for x in (-0.034, 0.034):
        part.cyl("titanium", (x, -0.091, 0.051 * end), (x, -0.251, 0.064 * end), 0.022, 0.019, n=12)
        part.cyl("chrome", (x, -0.23, 0.062 * end), (x, 0.021 - length, 0.036 * end), 0.012, n=12)
        part.cyl("iron", (x, 0.062 - length, 0.039 * end), (x, 0.03 - length, 0.037 * end), 0.018, n=12)
        part.cyl("black", (x, -0.202, 0.067 * end), (x, -0.245, 0.064 * end), 0.025, n=12)
        part.cyl("steel", (x, -0.212, 0.066 * end), (x, -0.222, 0.065 * end), 0.027, n=12)
    for i in range(4):
        y = -0.276 - i * 0.025
        part.box("rubber", (0, y, 0), (0.097, 0.013, 0.105), 0.004, segments=1)
    part.tube(
        "black",
        [
            (s * 0.048, -0.032, -0.041 * end),
            (s * 0.055, -0.127, -0.072 * end),
            (s * 0.054, -0.269, -0.045 * end),
            (s * 0.036, 0.036 - length, -0.022 * end),
        ],
        0.012,
        n=8,
        smooth=3,
    )
    part.tube(
        "copper",
        [
            (-s * 0.042, -0.152, -0.068 * end),
            (-s * 0.037, -0.271, -0.072 * end),
            (-s * 0.031, 0.038 - length, -0.027 * end),
        ],
        0.005,
        n=6,
        smooth=3,
    )


def greave(part, s, end, length):
    """The lower side fairing rides on the slider behind the radial actuator."""
    L = length
    shell(
        part,
        "paint",
        [
            (-0.055, s * 0.039, -0.032 * end, 0.027, 0.072),
            (-0.111, s * 0.056, -0.053 * end, 0.042, 0.117),
            (-L * 0.46, s * 0.057, -0.059 * end, 0.05, 0.105),
            (-L * 0.684, s * 0.051, -0.057 * end, 0.042, 0.073),
            (-L + 0.086, s * 0.044, -0.046 * end, 0.035, 0.049),
            (-L + 0.05, s * 0.036, -0.046 * end, 0.027, 0.027),
        ],
        "y",
        0.005,
        steps=2,
        profile=CUT,
    )
    shell(
        part,
        "panel",
        [
            (-0.036, s * 0.043, -0.083 * end, 0.017, 0.038),
            (-0.103, s * 0.074, -0.111 * end, 0.026, 0.058),
            (-L * 0.58, s * 0.077, -0.109 * end, 0.024, 0.038),
            (-L * 0.869, s * 0.057, -0.083 * end, 0.017, 0.021),
        ],
        "y",
        0.004,
        steps=2,
        profile=CUT,
    )
    if part.rig.draft:
        return
    # Small inspection shutter over the hydraulic return.
    cut = [
        (s * x, y, z * end)
        for x, y, z in (
            (0.1, -0.114, -0.066),
            (0.1, -0.136, 0.006),
            (0.091, -0.289, -0.062),
            (0.099, -0.196, -0.082),
        )
    ]
    part.prism("carbon", cut, (s * 0.011, 0, 0), 0.003, 1)
    for i in range(3):
        part.box(
            "titanium",
            (s * (0.108 - i * 0.001), -0.156 - 0.027 * i, -0.04 * end),
            (0.007, 0.008, 0.046 - i * 0.004),
            0.002,
            rot=(0.315 * end, 0, 0),
            segments=1,
        )
    part.tube(
        "alloy",
        [
            (s * x, y, z * end)
            for x, y, z in (
                (0.069, -0.075, -0.145),
                (0.087, -0.116, -0.164),
                (0.097, -0.218, -0.152),
                (0.065, -L * 0.838, -0.103),
            )
        ],
        0.0035,
        n=6,
        smooth=3,
    )
    for y, x, z in ((-0.117, 0.1015, -0.10), (-0.249, 0.101, -0.094), (-L + 0.099, 0.068, -0.067)):
        part.bolt((s * x, y, z * end), (s, 0, 0), 0.0065)
    part.tube(
        "accent",
        [
            (s * 0.069, -0.27, -0.114 * end),
            (s * 0.077, -L * 0.8, -0.083 * end),
            (s * 0.056, -L + 0.069, -0.059 * end),
        ],
        0.004,
        n=6,
        smooth=3,
    )


def distal(part, s, length):
    knuckle(part, s, 0.059, 0.063)
    part.cyl("titanium", (0, -0.024, 0), (0, -length, 0), 0.047, 0.036, n=12)
    shell(
        part,
        "carbon",
        [
            (-0.015, 0, -0.029, 0.057, 0.052),
            (-length * 0.45, 0, -0.027, 0.059, 0.069),
            (-length * 0.71, 0, -0.022, 0.048, 0.051),
            (-length, 0, 0, 0.05, 0.049),
        ],
        "y",
        0.004,
        profile=CUT,
    )
    for x in (-0.032, 0.032):
        part.cyl("chrome", (x, -0.017, 0.041), (x, -length + 0.027, 0.036), 0.013, n=10)
        part.cyl("iron", (x, -length * 0.58, 0.045), (x, -length + 0.014, 0.039), 0.021, n=10)
    if not part.rig.draft:
        for k in range(3):
            y = -length * (0.307 + k * 0.124)
            part.box("titanium", (0, y, -0.08), (0.062, 0.011, 0.017), 0.003, segments=1)
        shell(
            part,
            "panel",
            [
                (-length * 0.169, 0.046 * s, -0.041, 0.005, 0.019),
                (-length * 0.33, 0.056 * s, -0.026, 0.016, 0.041),
                (-length * 0.826, 0.049 * s, -0.013, 0.009, 0.027),
            ],
            "y",
            0.003,
            profile=CUT,
        )
        part.tube(
            "black",
            [
                (-s * 0.034, -0.03, 0.04),
                (-s * 0.051, -length * 0.36, 0.062),
                (-s * 0.032, -length + 0.051, 0.048),
            ],
            0.008,
            n=6,
            smooth=3,
        )
        # The outboard hose and polished return rod are clamped to the same
        # moving block. A short compression boot protects the lower gland.
        part.tube(
            "rubber",
            [
                (s * x, -u * length, z)
                for x, u, z in (
                    (0.043, 0.09, 0.027),
                    (0.057, 0.269, 0.046),
                    (0.06, 0.58, 0.041),
                    (0.047, 0.777, 0.034),
                    (0.039, 0.934, 0.024),
                )
            ],
            0.006,
            n=7,
            smooth=2,
        )
        for x in (-0.032, 0.032):
            part.cyl("alloy", (x, -0.578 * length, 0.045), (x, -0.627 * length, 0.045), 0.022, n=10)
            part.cyl("iron", (x, -0.236 * length, 0.043), (x, -0.282 * length, 0.043), 0.016, n=10)
            for i in range(3):
                y = -(0.694 + i * 0.072) * length
                part.cyl("rubber", (x, y, 0.043), (x, y - 0.039 * length, 0.042), 0.023, n=10)
        for u, x in ((0.33, 0.071), (0.555, 0.0667), (0.688, 0.0628)):
            part.bolt((s * x, -length * u, -0.021), (s, 0, 0), 0.006, "titanium")


def palm(part, s):
    shell(
        part,
        "rubber",
        [
            (-0.087, 0, -0.053, 0.054, 0.031),
            (-0.054, 0, -0.053, 0.077, 0.035),
            (0.011, 0, -0.052, 0.099, 0.036),
            (0.069, 0, -0.052, 0.083, 0.03),
        ],
        bevel=0.004,
        profile=CUT,
    )
    shell(
        part,
        "carbon",
        [
            (-0.095, 0, -0.018, 0.032, 0.033),
            (-0.067, 0, -0.012, 0.073, 0.061),
            (0.021, 0, -0.009, 0.102, 0.067),
            (0.086, 0, -0.027, 0.083, 0.041),
        ],
        steps=2,
        profile=CUT,
    )
    # A pair of lobes flank the central support pad. The small slots remain
    # open at full load, including at the heel when the forelimb extends.
    for j in (-1, 0, 1):
        x = j * 0.049
        z = -0.016 + 0.009 * abs(j)
        w = 0.021 if j else 0.027
        h = 0.044 if j else 0.057
        tread(part, x, z, w, h)
    knuckle(part, s, 0.053, 0.092)
    shell(
        part,
        "paint",
        [
            (-0.047, 0, 0.022, 0.057, 0.034),
            (-0.005, 0, 0.029, 0.092, 0.047),
            (0.082, 0, 0.015, 0.103, 0.041),
            (0.115, 0, 0.003, 0.082, 0.021),
        ],
        profile=CUT,
    )
    if not part.rig.draft:
        part.tube(
            "panel",
            [(s * 0.073, 0.048, -0.011), (s * 0.093, 0.038, 0.067), (s * 0.071, 0.016, 0.099)],
            0.009,
            n=6,
            smooth=3,
        )
        for i in (-1, 0, 1):
            part.tube(
                "titanium",
                [(i * 0.033, 0.073, 0.012), (i * 0.041, 0.06, 0.061), (i * 0.043, 0.024, 0.104)],
                0.0032,
                n=5,
                smooth=3,
            )
        for j in (-1, 1):
            part.bolt((j * 0.057, 0.064, 0.007), (0, 1, 0.12), 0.008, "titanium")
            part.tube(
                "carbon",
                [(j * 0.029, 0.072, 0.015), (j * 0.035, 0.061, 0.056), (j * 0.042, 0.039, 0.084)],
                0.007,
                n=6,
                smooth=2,
            )
        for i in range(3):
            z = 0.039 + i * 0.013
            y = 0.07 - 0.006 * i
            part.tube("alloy", [(-0.022, y, z), (0, y + 0.002, z + 0.004), (0.022, y, z)], 0.003, n=6)


def heel_plate(part, side):
    # The rear edge of the paw is outboard in the folded position. A convex
    # impact shoe fills this gap in the lower motorcycle sill.
    rows = [
        (-0.138, -0.074, 0.031, 0.012, 0.011),
        (-0.084, -0.101, 0.014, 0.029, 0.039),
        (-0.024, -0.107, -0.003, 0.034, 0.051),
        (0.056, -0.102, -0.018, 0.026, 0.047),
        (0.102, -0.077, -0.024, 0.018, 0.033),
    ]
    shell(part, "paint", [(side * x, z, y, w, h) for x, z, y, w, h in rows], axis="x", steps=2, profile=CUT)
    if part.rig.draft:
        return
    part.tube(
        "panel",
        [
            (x * side, y, z)
            for x, y, z in (
                (-0.129, 0.032, -0.087),
                (-0.077, 0.049, -0.113),
                (-0.019, 0.037, -0.134),
                (0.048, 0.024, -0.119),
                (0.088, 0.007, -0.097),
            )
        ],
        0.008,
        n=7,
        smooth=3,
    )
    part.tube(
        "iron",
        [
            (x * side, y, z)
            for x, y, z in (
                (-0.077, -0.012, -0.124),
                (-0.043, -0.033, -0.132),
                (0.032, -0.051, -0.122),
                (0.081, -0.052, -0.097),
            )
        ],
        0.009,
        n=7,
        smooth=3,
    )
    for j in range(3):
        x = (0.017 * j - 0.023) * side
        part.tube("titanium", [(x, 0.017, -0.137), (x + 0.019 * side, -0.013, -0.138)], 0.0038, n=6)
    for x, y, z in ((-0.079, 0.021, -0.131), (0.071, -0.016, -0.123)):
        part.bolt((x * side, y, z), (0, 0, -1), 0.007)


def tread(part, x, z, w, h):
    # Flat soles with a radiused lead and a shallow V on the trailing edge.
    rim = (
        (0, -0.747),
        (-0.74, -1),
        (-1, -0.59),
        (-0.87, 0.592),
        (-0.422, 0.915),
        (0, 1),
        (0.422, 0.915),
        (0.87, 0.592),
        (1, -0.59),
        (0.74, -1),
    )
    part.loft(
        "tread",
        [
            [(x + u * w * f, y - PAD, z + v * h * f) for u, v in rim]
            for f, y in ((0.867, 0), (1, 0.004), (0.97, 0.014))
        ],
        smooth=True,
    )


def digit(part, outer):
    z = 0.139 if outer else 0.159
    # Three pressure lands sit beneath each rigid phalanx. They bear on the
    # same plane as the palm and roll off cleanly when the paw lifts.
    shell(
        part,
        "rubber",
        [
            (0.091 * z, 0, -0.068, 0.013, 0.011),
            (0.251 * z, 0, -0.072, 0.022, 0.014),
            (0.661 * z, 0, -0.071, 0.023, 0.014),
            (0.882 * z, 0, -0.069, 0.016, 0.011),
        ],
        bevel=0.002,
        profile=CUT,
    )
    for u, w in ((0.273, 0.018), (0.505, 0.022), (0.744, 0.019)):
        tread(part, 0, z * u, w, 0.115 * z)
    shell(
        part,
        "black",
        [
            (-0.006, 0, -0.03, 0.018, 0.036),
            (0.038, 0, -0.033, 0.025, 0.044),
            (z * 0.75, 0, -0.041, 0.024, 0.035),
            (z - 0.008, 0, -0.054, 0.013, 0.019),
        ],
        bevel=0.003,
        profile=CUT,
    )
    shell(
        part,
        "panel" if outer else "paint",
        [
            (0.031, 0, -0.009, 0.018, 0.031),
            (z * 0.526, 0, -0.006, 0.025, 0.039),
            (z * 0.73, 0, -0.018, 0.024, 0.029),
            (z * 0.857, 0, -0.032, 0.016, 0.016),
        ],
        bevel=0.003,
        profile=CUT,
    )
    shell(
        part,
        "titanium",
        [
            (z * 0.727, 0, -0.041, 0.018, 0.019),
            (z * 0.932, 0, -0.053, 0.016, 0.014),
            (z + 0.01, 0, -0.071, 0.007, 0.006),
        ],
        bevel=0.001,
        profile=CUT,
    )
    if not part.rig.draft:
        part.cyl("iron", (-0.024, -0.024, 0.017), (0.024, -0.024, 0.017), 0.019, n=10)
        part.cyl("steel", (-0.025, -0.024, 0.017), (0.025, -0.024, 0.017), 0.011, n=10)
        part.tube(
            "accent",
            [(-0.013, 0.013, z * 0.618), (0, 0.021, z * 0.683), (0.013, 0.013, z * 0.618)],
            0.003,
            n=5,
        )
        part.tube(
            "carbon",
            [(-0.017, 0.004, z * 0.686), (0, 0.011, z * 0.756), (0.017, 0.004, z * 0.686)],
            0.004,
            n=6,
        )
        part.tube(
            "alloy",
            [(-0.013, -0.034, z * 0.886), (0, -0.04, z * 0.932), (0.013, -0.034, z * 0.886)],
            0.0025,
            n=5,
        )
        for s in (-1, 1):
            part.cyl("ink", (s * 0.025, -0.024, 0.017), (s * 0.026, -0.024, 0.017), 0.007, n=6)
        part.bolt((0, 0.0301, z * 0.529), (0, 1, 0.16), 0.0058, "titanium")
        part.cyl("ink", (0, -0.044, z * 0.786), (0, -0.047, z * 0.831), 0.019, 0.018, n=10)


def damper(rig, key, upper, lower, side, end, length):
    socket = (0.057 * side, 0.244 - length, 0.108 * end)
    pin = (0.058 * side, -0.117, 0.108 * end)
    ram = rig.part("jack_" + key, upper, layer=2, explode=(side * 0.102, 0, 0.047 * end))
    sleeve = rig.part("seal_" + key, ram, layer=2, explode=(0, -0.044, 0))
    rod = rig.part("rod_" + key, sleeve, layer=2, explode=(0, -0.041, 0))
    for part in (ram, rod):
        part.cyl("titanium", (-0.022, 0, 0), (0.022, 0, 0), 0.024, n=12)
        part.bolt((0.022 * side, 0, 0), (side, 0, 0), 0.012)
    ram.cyl("black", (0, -0.011, 0), (0, -0.112, 0), 0.02, n=14)
    ram.cyl("steel", (0, -0.07, 0), (0, -0.089, 0), 0.023, n=14)
    sleeve.cyl("alloy", (0, 0.009, 0), (0, -0.109, 0), 0.015, n=12)
    sleeve.cyl("iron", (0, -0.089, 0), (0, -0.112, 0), 0.018, n=12)
    rod.cyl("chrome", (0, 0.019, 0), (0, 0.122, 0), 0.011, n=12)

    def position():
        a, b = upper.world(socket), lower.world(pin)
        place(ram, a, down(a, b))
        distance = (b - a).length
        sleeve.pose((0, -(distance - 0.10) * 0.5, 0))
        rod.pose((0, -(distance + 0.10) * 0.5, 0))

    return position


def mantle(part, s, end):
    """The inboard sliding yoke follows the fore scapula and the rear haunch."""
    a = 0.94 if end > 0 else 1.14
    shell(
        part,
        "carbon",
        [
            (-0.237 * end, -0.037 * s, 0.074 * a, 0.048, 0.021),
            (-0.159 * end, 0.018 * s, 0.122 * a, 0.084, 0.112),
            (-0.046 * end, 0.029 * s, 0.152 * a, 0.081, 0.139),
            (0.088 * end, 0.026 * s, 0.142 * a, 0.073, 0.119),
            (0.163 * end, -0.009 * s, 0.091 * a, 0.057, 0.079),
            (0.21 * end, -0.031 * s, 0.047 * a, 0.033, 0.021),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "paint",
        [
            (-0.217 * end, 0.011 * s, 0.104 * a, 0.044, 0.019),
            (-0.108 * end, 0.018 * s, 0.176 * a, 0.079, 0.107),
            (0.026 * end, 0.012 * s, 0.208 * a, 0.089, 0.094),
            (0.14 * end, 0.019 * s, 0.161 * a, 0.065, 0.073),
            (0.228 * end, -0.032 * s, 0.076 * a, 0.021, 0.019),
        ],
        steps=3,
        profile=CUT,
    )
    shell(
        part,
        "panel",
        [
            (-0.18 * end, 0.051 * s, 0.122 * a, 0.031, 0.024),
            (-0.087 * end, 0.082 * s, 0.153 * a, 0.033, 0.077),
            (0.054 * end, 0.088 * s, 0.132 * a, 0.029, 0.062),
            (0.148 * end, 0.056 * s, 0.115 * a, 0.021, 0.028),
        ],
        steps=2,
        profile=CUT,
    )
    if part.rig.draft:
        return
    part.tube(
        "alloy",
        [
            (s * x, y * a, z * end)
            for x, y, z in (
                (0.081, 0.206, -0.118),
                (0.098, 0.211, -0.046),
                (0.105, 0.19, 0.047),
                (0.074, 0.161, 0.106),
                (0.016, 0.123, 0.171),
            )
        ],
        0.0035,
        n=6,
        smooth=3,
    )
    axle(part, s * 0.108, 0.126 * a, 0.044 * end, s, 0.039, "black")
    for j in range(4):
        part.tube(
            "carbon",
            [
                (s * 0.11, 0.119 * a, (-0.055 - 0.021 * j) * end),
                (s * (0.117 - 0.005 * j), 0.165 * a, (-0.035 - 0.023 * j) * end),
                (s * 0.105, 0.188 * a, (-0.021 - 0.023 * j) * end),
            ],
            0.007,
            n=6,
        )


def mount_leg(rig, end, side, key):
    fore = end > 0
    label = "Left" if side > 0 else "Right"
    a, b, d = FORE if fore else HIND
    mount = rig.parts["frame_bow4" if fore else "frame_stern4"]
    blade = rig.part("carriage_" + key, mount, layer=3, explode=(side * 0.055, -0.021, 0))
    blade.cyl("titanium", (0.012 * side, 0, 0), (-0.123 * side, 0, 0), 0.067, n=16)
    shell(
        blade,
        "carbon",
        [
            (-0.039, 0, -0.024 * end, 0.061, 0.087),
            (0.041, 0, -0.03 * end, 0.076, 0.126),
            (0.171, -0.031 * side, -0.04 * end, 0.077, 0.121),
            (0.238, -0.042 * side, -0.082 * end, 0.056, 0.062),
        ],
        "y",
        0.006,
        profile=CUT,
    )
    hood = rig.part("mantle_" + key, blade, layer=0, explode=(side * 0.134, 0.214, 0))
    mantle(hood, side, end)
    upper = rig.part("upper_" + key, blade, layer=2, explode=(side * 0.071, 0, 0))
    lower = rig.part("lower_" + key, upper, layer=2, explode=(side * 0.053, -0.058, 0))
    heel = rig.part("heel_" + key, lower, layer=2, explode=(0, -0.04, 0))
    paw = rig.part(
        "paw_" + key,
        heel,
        layer=1,
        explode=(0, -0.033, 0),
        track=(
            label + (" fore pad" if fore else " hind pad"),
            "Forepaw" if fore else "Hind paw",
            "Four hinged digits spread under load. The central pad stays planted as the body advances.",
        ),
    )
    upper_plate = rig.part("thigh_" + key, upper, layer=0, explode=(side * 0.207, -0.018, -0.093 * end))
    shroud = rig.part(
        "sill_" + key,
        lower,
        layer=0,
        explode=(side * 0.231, 0.021, -0.098 * end),
        track=(
            label + (" forward sill" if fore else " rear sill"),
            "Forearm cover" if fore else "Shank cover",
            "The lower bodywork shifts on the suspension slide as the knee opens.",
        ),
    )
    upper_frame(upper, side, end, a)
    haunch(upper_plate, side, end, a)
    shank(lower, side, end, b)
    greave(shroud, side, end, b)
    slide = sill_slide(rig, key, lower, shroud, side, end)
    distal(heel, side, d)
    palm(paw, side)
    heel_plate(paw, side)
    extend = damper(rig, key, upper, lower, side, end, a)
    toes = []
    for j in range(4):
        toe = rig.part(
            "toe_" + key + str(j),
            paw,
            pos=((j - 1.5) * 0.052, 0, 0.042),
            layer=2,
            explode=((j - 1.5) * 0.037, 0.015, 0.105),
        )
        digit(toe, j in (0, 3))
        toes.append(toe)

    def pose(t, body, c):
        place(blade, c.root, rot(x=-end * (0.142 - 0.414 * c.blade), z=-side * 0.041))
        hood.pose(
            (-side * (0.012 + 0.015 * body.rise), -0.074 + 0.045 * body.rise, 0),
            rot(x=0.183 * end * (1 - body.rise) - 0.47 * c.blade),
        )
        place(upper, c.root, down(c.root, c.elbow))
        place(lower, c.elbow, down(c.elbow, c.wrist))
        place(heel, c.wrist, down(c.wrist, c.pad))
        turn = 1 - ease(0.084 if fore else 0.103, 0.184 if fore else 0.217, t)
        place(paw, c.pad, rot(x=c.pad_angle, y=-side * 1.59 * turn))
        extend()
        unlock = pulse(0.052, 0.249, t) ** 2
        deploy = ease(0.247, 0.463, t)
        upper_plate.pose((side * 0.027 * unlock, 0, -end * 0.025 * unlock))
        wing = pulse(0.17, 0.449, t) ** 2 if not fore else 0
        clearance = 0.012 if fore else 0.037
        shroud.pose(
            (
                side * (0.092 + clearance * unlock - 0.106 * deploy + 0.087 * wing),
                (-0.111 if fore else 0.034) * (1 - deploy) + 0.034 * wing,
                -end * 0.076 * (1 - deploy),
            ),
            rot(x=-end * 0.158 * (1 - deploy)),
        )
        slide()
        for j, toe in enumerate(toes):
            stagger = 0.007 * abs(j - 1.5) + (0 if fore else 0.032)
            fold = 1 - ease(0.106 + stagger, 0.188 + stagger, t)
            toe.pose(
                rot=rot(
                    x=0.06 * fold - 0.19 * c.swing + 0.012 * c.lift * abs(j - 1.5),
                    y=(j - 1.5) * (0.067 - 0.043 * fold - 0.048 * c.lift),
                )
            )

    return pose

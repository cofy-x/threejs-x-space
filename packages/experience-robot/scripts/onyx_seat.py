"""Seven upholstery stations define the released plates of the cruiser saddle."""

from math import atan2, cos, pi, sin

from onyx_forms import CUT, shell

# World height at the centreline and half width at the seam. Station pitch
# equals the separation of the nine crossheads in the parked motorcycle.
PITCH = 0.1315
SEAMS = (
    (0.977, 0.129),
    (1.023, 0.192),
    (0.934, 0.224),
    (0.854, 0.211),
    (0.847, 0.168),
    (0.889, 0.124),
    (0.967, 0.111),
)
FOAM = (
    (-0.784, -0.07),
    (-0.94, -0.061),
    (-1, -0.043),
    (-0.996, -0.03),
    (-0.958, -0.018),
    (-0.865, -0.009),
    (-0.7, -0.001),
    (-0.48, 0.003),
    (-0.22, 0.001),
    (0, 0),
    (0.22, 0.001),
    (0.48, 0.003),
    (0.7, -0.001),
    (0.865, -0.009),
    (0.958, -0.018),
    (0.996, -0.03),
    (1, -0.043),
    (0.94, -0.061),
    (0.784, -0.07),
)


def at(i, u):
    """An uninterrupted cushion contour across the independently sprung plates."""
    samples = (SEAMS[0], *SEAMS, SEAMS[-1])
    return tuple(
        b + 0.5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (3 * b - 3 * c + d - a)))
        for a, b, c, d in zip(*samples[i + 4 : i + 8])
    )


def centre(i):
    if i <= 1:
        return at(i, 0.5)[0] - 0.065
    return (0.941, 0.957, 0.939)[i - 2]


def rake(i):
    return atan2(at(i, 0.95)[0] - at(i, 0.05)[0], PITCH * 0.9) if i <= 1 else 0


def post(part):
    # The plated inner rod disappears into the spring cup when the back arches.
    part.cyl("iron", (0, -0.01, 0), (0, -0.119, 0), 0.069, 0.057, n=14)
    part.cyl("steel", (0, -0.074, 0), (0, -0.259, 0), 0.041, n=14)
    part.cyl("panel", (0, -0.107, 0), (0, -0.126, 0), 0.061, n=14)
    if not part.rig.draft:
        for s in (-1, 1):
            part.cyl("titanium", (s * 0.104, -0.013, 0), (s * 0.027, -0.091, 0), 0.016, n=10)


def cushion(part, i):
    def edge(u, side, fraction, dip):
        y, w = at(i, u)
        return (side * fraction * w, y - centre(i) - dip, (u - 0.5) * PITCH)

    # A narrow break in the upholstery exposes the black gasket at each seam.
    path = (
        (0.015, 0.974, 0.006),
        (0.047, 0.998, 0.001),
        (0.135, 1, 0),
        (0.35, 1, 0),
        (0.58, 1, 0),
        (0.79, 1, 0),
        (0.937, 0.998, 0.001),
        (0.984, 0.976, 0.006),
    )
    part.loft(
        "ink" if i == -4 else "tread",
        [[edge(u, 1, x * scale, drop - y) for x, y in FOAM] for u, scale, drop in path],
        smooth=True,
    )
    tray = []
    for u in (-0.076, 0.09, 0.49, 0.88, 1.045):
        y, w = at(i, u)
        tray.append(((u - 0.5) * PITCH, 0, y - centre(i) - 0.087, w * 0.963, 0.029))
    shell(part, "carbon", tray, profile=CUT, bevel=0.0025)
    post(part)
    if part.rig.draft:
        return
    for s in (-1, 1):
        # Double piping and individual crossed stitches in the side welt.
        for mat, fraction, dip, r in (("ink", 0.927, 0.013, 0.0038), ("accent", 0.958, 0.017, 0.002)):
            part.tube(mat, [edge(u, s, fraction, dip) for u in (0.064, 0.28, 0.5, 0.72, 0.928)], r, n=6)
        for j in range(8):
            u = 0.073 + j * 0.108
            part.tube("alloy", [edge(u, s, 0.846, 0.0079), edge(u + 0.069, s, 0.87, 0.0085)], 0.00132, n=5)
        part.tube(
            "rubber", [edge(u, s, 0.609, -0.001) for u in (0.021, 0.19, 0.5, 0.81, 0.983)], 0.0034, n=6
        )
        # The ends of these little carbon outriggers become visible as
        # separate clips on the dorsal plates.
        link = []
        for u, x, y, w, h in (
            (-0.14, 0.83, 0.091, 0.016, 0.01),
            (0.04, 0.956, 0.08, 0.031, 0.025),
            (0.59, 0.951, 0.103, 0.035, 0.04),
            (0.97, 0.802, 0.128, 0.019, 0.022),
        ):
            a, b, c = edge(u, s, x, y)
            link.append((c, a, b, w, h))
        shell(part, "paint", link, profile=CUT, bevel=0.002)
        part.bolt(edge(0.57, s, 1.106, 0.101), (s, 0, 0), 0.0065)


def tank_crown(part, i):
    """The centre console divides into three armoured plates behind the neck."""
    w = (0.169, 0.185, 0.149)[i - 2]
    shell(
        part,
        "paint",
        [
            (-0.079, 0, -0.029, w - 0.022, 0.057),
            (-0.049, 0, -0.004, w, 0.069),
            (0.016, 0, 0.002, w, 0.068),
            (0.066, 0, -0.006, w - 0.012, 0.059),
        ],
        bevel=0.005,
        steps=2,
    )
    shell(
        part,
        "carbon",
        [
            (-0.078, 0, -0.079, w * 0.816, 0.036),
            (-0.044, 0, -0.052, w, 0.071),
            (0.081, 0, -0.077, w * 0.96, 0.047),
        ],
        profile=CUT,
    )
    post(part)
    if part.rig.draft:
        return
    for s in (-1, 1):
        part.tube(
            "titanium",
            [
                (s * w * 0.64, 0.038, -0.061),
                (s * w * 0.66, 0.054, -0.022),
                (s * w * 0.65, 0.056, 0.011),
                (s * w * 0.597, 0.046, 0.054),
            ],
            0.003,
            n=6,
            smooth=2,
        )
    if i == 2:
        # Flush charge port, spring catch and six radial fasteners.
        for mat, y, r in (
            ("ink", 0.069, 0.064),
            ("titanium", 0.073, 0.057),
            ("black", 0.075, 0.049),
            ("steel", 0.076, 0.045),
            ("paint", 0.079, 0.039),
        ):
            part.cyl(mat, (0, y - 0.019, 0), (0, y, 0), r, n=28)
        part.box("alloy", (0, 0.079, 0.014), (0.052, 0.008, 0.016), 0.002, segments=1)
        for j in range(6):
            a = pi * j / 3
            part.bolt((0.053 * cos(a), 0.0732, 0.053 * sin(a)), (0, 1, 0), 0.0037, "iron")
    else:
        for j in range(3):
            z = -0.032 + j * 0.034
            part.tube(
                "carbon",
                [
                    (-0.077, 0.063, z),
                    (-0.039, 0.068, z - 0.008),
                    (0, 0.069, z - 0.014),
                    (0.039, 0.068, z - 0.008),
                    (0.077, 0.063, z),
                ],
                0.007,
                n=7,
            )


def saddle(part, i):
    if i <= 1:
        cushion(part, i)
    else:
        tank_crown(part, i)

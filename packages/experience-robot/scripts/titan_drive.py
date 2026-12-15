"""Direct-drive quarry wheels, ram tubes and landing columns."""

from math import cos, sin, tau

from titan_stock import ORIGIN, Plate, X, Y, pin, rim, sideplate, turned


def drive(housing, p, s):
    normal = (s, 0, 0)
    if p.rig.draft:
        p.cyl("rubber", (-0.32, 0, 0), (0.32, 0, 0), 0.86, n=32)
        p.cyl("titanium", (s * 0.319, 0, 0), (s * 0.35, 0, 0), 0.484)
        p.cyl("paint", (s * 0.348, 0, 0), (s * 0.36, 0, 0), 0.30)
        p.cyl("black", (s * 0.35, 0, 0), (s * 0.375, 0, 0), 0.157)
        housing.cyl("iron", (-s * 0.69, 0, 0), ORIGIN, 0.18)
        return

    # The carcass returns down the back of the rim. Sidewall beads keep the
    # tread visually separate from the machined wheel at glancing angles.
    turned(
        p,
        "rubber",
        ORIGIN,
        normal,
        [
            (-0.263, 0.434),
            (-0.318, 0.453),
            (-0.334, 0.535),
            (-0.329, 0.652),
            (-0.307, 0.723),
            (-0.273, 0.792),
            (-0.213, 0.802),
            (0.213, 0.802),
            (0.273, 0.792),
            (0.307, 0.723),
            (0.329, 0.652),
            (0.334, 0.551),
            (0.318, 0.47),
            (0.285, 0.434),
        ],
        48,
        True,
    )
    for r, x, b in [(0.497, 0.332, 0.011), (0.534, 0.336, 0.006), (0.664, 0.326, 0.011)]:
        start = x - (0.018 if r < 0.5 else 0.007)
        rim(p, "tread", (s * start, 0, 0), normal, r, b, x + 0.004 - start, 40)
    # Opposed, offset rock bars. The contact face has a clipped leading
    # shoulder and one flat across the centre to avoid a faceted tyre profile.
    for i in range(28):
        angle = tau * i / 28
        for side in (-1, 1):
            rows = []
            for radius, trim in [(0.755, 0), (0.845, 0.005), (0.86, 0.015)]:
                points = [
                    (0.012, -0.068 + trim),
                    (0.185, -0.108 + trim),
                    (0.252, -0.082 + trim),
                    (0.305 - trim, -0.065 + trim),
                    (0.316 - trim, 0.016 - trim),
                    (0.257, 0.046 - trim),
                    (0.145, 0.032 - trim),
                    (0.022, 0.073 - trim),
                ]
                row = []
                for x, delta in points:
                    r = radius - 0.051 * max(0, (x - 0.248) / 0.069)
                    a = angle + delta + 0.027 * side
                    row.append((side * x, -cos(a) * r, sin(a) * r))
                rows.append(row)
            p.loft("tread", rows)
        # Side shoulder pads protect the inner wall at the end of each lug.
        a = angle + 0.006
        p.prism(
            "rubber",
            [
                (s * 0.312, -cos(a + v) * r, sin(a + v) * r)
                for r, v in ((0.689, -0.032), (0.77, -0.055), (0.79, 0.029), (0.728, 0.046))
            ],
            (0.036, 0, 0),
        )
    turned(
        p,
        "iron",
        ORIGIN,
        normal,
        [
            (-0.289, 0.413),
            (-0.231, 0.447),
            (0.298, 0.447),
            (0.318, 0.419),
            (0.301, 0.384),
            (0.244, 0.366),
            (0.169, 0.358),
            (0.142, 0.328),
            (0.142, 0.11),
            (-0.206, 0.11),
            (-0.213, 0.34),
            (-0.289, 0.387),
        ],
        32,
        True,
    )
    rim(p, "titanium", (0.304 * s, 0, 0), normal, 0.451, 0.055, 0.036, 36)
    rim(p, "alloy", (0.331 * s, 0, 0), normal, 0.428, 0.016, 0.009, 36)
    rim(p, "black", (0.15 * s, 0, 0), normal, 0.345, 0.125, 0.019, 28)
    turned(
        p,
        "panel",
        ORIGIN,
        normal,
        [(0.155, 0.281), (0.214, 0.279), (0.231, 0.262), (0.232, 0.206), (0.277, 0.171)],
        24,
    )
    turned(p, "paint", ORIGIN, normal, [(0.272, 0.178), (0.315, 0.176), (0.331, 0.153), (0.332, 0.112)], 12)
    rim(p, "steel", (0.329 * s, 0, 0), normal, 0.119, 0.017, 0.012, 20)
    p.cyl("iron", (0.329 * s, 0, 0), (0.346 * s, 0, 0), 0.091, n=12)
    p.cyl("ink", (0.345 * s, 0, 0), (0.35 * s, 0, 0), 0.043, n=6)
    for i in range(12):
        y, z = cos(tau * i / 12), sin(tau * i / 12)
        p.cyl("black", (s * 0.222, y * 0.226, z * 0.226), (s * 0.244, y * 0.226, z * 0.226), 0.032, n=10)
        p.cyl("steel", (s * 0.24, y * 0.226, z * 0.226), (s * 0.261, y * 0.226, z * 0.226), 0.024, n=6)
        if i % 2 == 0:
            p.cyl(
                "titanium", (s * 0.168, y * 0.309, z * 0.309), (s * 0.203, y * 0.309, z * 0.309), 0.027, n=8
            )
        else:
            p.box(
                "iron", (s * 0.334, y * 0.593, z * 0.593), (0.009, 0.008, 0.058), rot=(tau * i / 12, 0, 0)
            )
    sideplate(p, (s * 0.333, 0.59, 0), s).stamp("8X8", 0.194, 0.062, "tread")
    sideplate(p, (s * 0.332, -0.594, 0), s).bands(0.124, 0.049, 3, mat="tread")
    # The fixed motor casing and the rotating drum are different rigid parts.
    turned(
        housing,
        "titanium",
        ORIGIN,
        normal,
        [
            (-0.726, 0.108),
            (-0.692, 0.139),
            (-0.5, 0.145),
            (-0.486, 0.185),
            (-0.414, 0.194),
            (-0.396, 0.265),
            (-0.327, 0.291),
            (-0.284, 0.291),
            (-0.257, 0.215),
        ],
        18,
    )
    rim(housing, "iron", (-s * 0.392, 0, 0), (-s, 0, 0), 0.262, 0.037, 0.034, 20)
    rim(housing, "steel", (-s * 0.307, 0, 0), normal, 0.296, 0.016, 0.03, 20)
    housing.cyl("black", (-s * 0.303, 0, 0), (-s * 0.226, 0, 0), 0.186, n=18)
    # The drive drum turns around a fixed journal. Leave running clearance
    # through the rim and stop short of the painted cap on the outside.
    turned(
        housing,
        "chrome",
        ORIGIN,
        normal,
        [(-0.253, 0.106), (0.106, 0.106), (0.118, 0.094)],
        24,
    )
    rim(housing, "steel", (-s * 0.237, 0, 0), normal, 0.154, 0.051, 0.018, 20)
    # Recessed grease plug in the end of the spindle.
    rim(housing, "titanium", (s * 0.107, 0, 0), normal, 0.077, 0.043, 0.023, 18)
    pin(housing, "ink", (s * 0.117, 0, 0), normal, 0.032, 0.017, 6)
    housing.cyl("alloy", (-s * 0.667, 0, 0), (-s * 0.527, 0, 0), 0.15, n=16)
    housing.box("accent", (-s * 0.374, 0.231, 0.043), (0.091, 0.083, 0.16), 0.013, segments=1)
    housing.tube(
        "rubber",
        [
            (-s * 0.376, 0.232, 0),
            (-s * 0.455, 0.224, -0.115),
            (-s * 0.511, 0.182, -0.156),
            (-s * 0.623, 0.054, -0.146),
        ],
        0.017,
        7,
        3,
    )


def ram(p, length, radius, i, count):
    r = radius * (1 - 0.46 * i / (count - 1))
    if p.rig.draft:
        p.cyl("paint" if i == 0 else "chrome", ORIGIN, (0, length, 0), r)
        return
    n = 16 if r > 0.104 else 12
    if i == 0:
        # The feed block and rigid oil line belong to the female sleeve.
        body = "paint" if "brace" not in p.name and "neck" not in p.name else "iron"
        turned(
            p,
            body,
            ORIGIN,
            Y,
            [
                (0, 0.69 * r),
                (0.98 * r, 0.84 * r),
                (1.17 * r, r),
                (length - 0.66 * r, r),
                (length - 0.57 * r, 1.141 * r),
                (length - 0.26 * r, 1.141 * r),
                (length - 0.17 * r, 0.948 * r),
            ],
            n,
        )
        pin(p, "iron", ORIGIN, X, 0.842 * r, 2.21 * r, n)
        pin(p, "alloy", ORIGIN, X, 0.498 * r, 2.34 * r, 10)
        p.cyl("titanium", (0, length - 0.19 * r, 0), (0, length, 0), 0.953 * r, n=n)
        p.cyl("rubber", (0, length - 0.043 * r, 0), (0, length + 0.024 * r, 0), 0.866 * r, n=n)
        if r > 0.115:
            for j in range(8):
                x, z = 0.995 * r * cos(j * tau / 8), 0.995 * r * sin(j * tau / 8)
                p.cyl("steel", (x, length - 0.31 * r, z), (x, length - 0.18 * r, z), 0.099 * r, n=6)
        if length > r * 3.2:
            p.box(
                "panel", (0, 1.549 * r, r * 1.047), (0.716 * r, 0.72 * r, 0.45 * r), 0.067 * r, segments=1
            )
            p.tube(
                "steel",
                [
                    (0, 1.56 * r, 1.03 * r),
                    (0, 1.72 * r, 1.29 * r),
                    (0, length - 0.853 * r, 1.29 * r),
                    (0, length - 0.49 * r, r),
                ],
                0.101 * r,
                6,
            )
            p.cyl("black", (0, 1.15 * r, 0), (0, 1.29 * r, 0), 1.014 * r, n=n)
    else:
        p.cyl("chrome", ORIGIN, (0, length, 0), r, n=n)
        p.cyl("iron", (0, length - 0.221 * r, 0), (0, length + 0.06 * r, 0), r * 1.139, n=n)
        if i == count - 1:
            pin(p, "titanium", (0, length, 0), X, r * 1.415, 3.155 * r, 12)
            pin(p, "steel", (0, length, 0), X, 0.762 * r, 3.24 * r, 10)


def column(p, i, s):
    r = 0.148 - 0.015 * i
    mat = "panel" if i == 0 else ("chrome" if i % 2 else "titanium")
    pin(p, mat, (0, -0.389, 0), Y, r, 0.778, 18 if i == 0 else 14)
    if p.rig.draft:
        return
    if i == 0:
        pin(p, "iron", (0, 0, -0.066), X, 0.17, 0.335, 12)
        pin(p, "steel", (0, 0, -0.066), X, 0.115, 0.367, 12)
        pin(p, "black", (0, 0, -0.066), X, 0.066, 0.378, 8)
        for h in (0.198, 0.632):
            pin(p, "titanium", (0, -h, 0), Y, 0.153, 0.063, 16)
        p.tube(
            "rubber",
            [
                (0, -0.105, 0.101),
                (0, -0.15, 0.179),
                (0, -0.263, 0.179),
                (0, -0.647, 0.158),
                (0, -0.675, 0.118),
            ],
            0.016,
            6,
            2,
        )
    pin(p, "black", (0, -0.751, 0), Y, r + 0.011, 0.059, 16)
    pin(p, "alloy", (0, -0.776, 0), Y, r + 0.014, 0.018, 16)


def stabiliser(p):
    p.box("rubber", (0, 0.031, 0), (0.411, 0.062, 0.509), 0.016, segments=1)
    p.box("paint", (0, 0.079, 0), (0.427, 0.075, 0.532), 0.019)
    pin(p, "iron", (0, 0.108, 0), X, 0.09, 0.327, 12)
    if not p.rig.draft:
        for x in (-0.147, 0.147):
            for z in (-0.201, 0.201):
                p.bolt((x, 0.115, z), Y, 0.029)
        Plate(p, (0, 0.077, 0.265)).bands(0.362, 0.049, 4)

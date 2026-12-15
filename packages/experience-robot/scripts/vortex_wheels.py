"""Forged ten-spoke centre-lock wheels on four independent knuckles."""

from math import cos, pi, sin, tau

from forge import V
from vortex_shop import X, Y, Z, band, bus, flange, lathe, mark


def wheel(p, rear):
    R, W = (0.433, 0.181) if rear else (0.408, 0.16)
    # A rounded sidewall flows into the shoulder. Two full negative rain grooves
    # divide the contact patch. Small directional lugs bridge the outer shoulder.
    section = [
        (W - 0.013, 0.285),
        (W + 0.003, 0.307),
        (W + 0.007, R - 0.064),
        (W + 0.005, R - 0.039),
        (W - 0.001, R - 0.024),
        (W - 0.012, R - 0.013),
        (W - 0.027, R - 0.009),
        (W - 0.065, R - 0.009),
        (W - 0.074, R - 0.011),
        (0.06, R - 0.009),
        (0.053, R - 0.012),
        (0.051, R - 0.021),
        (0.044, R - 0.021),
        (0.042, R - 0.009),
        (0.008, R - 0.008),
        (0.006, R - 0.015),
    ]
    lathe(p, "rubber", (0, 0, 0), X, section + [(-x, r) for x, r in reversed(section)], 64)
    for r in (R - 0.047, 0.315):
        p.torus("tread", (W + 0.006, 0, 0), X, r, 0.0026, n=52, sides=5)
    for i in range(48):
        a = i * tau / 48
        for s in (-1, 1):

            def lug(x, r, f):
                return (x * s, r * cos(a + f), r * sin(a + f))

            p.loft(
                "tread",
                [
                    [lug(x, r - 0.008, d), lug(x, r, d), lug(x, r, d + 0.105), lug(x, r - 0.008, d + 0.105)]
                    for x, r, d in [
                        (0.061, R - 0.001, -0.009),
                        (W - 0.034, R, 0.021),
                        (W - 0.013, R - 0.007, 0.052),
                    ]
                ],
            )
        if i % 2 == 0:
            y = V((0, cos(a), sin(a)))
            z = X.cross(y)
            p.prism(
                "tread",
                [
                    X * (W + 0.0052) + y * (R - 0.044) + r * y + u * z
                    for r, u in [(0, 0), (0.012, 0.003), (0.012, 0.015), (0, 0.012)]
                ],
                X * 0.0061,
            )
    for i, text in enumerate(("ASTER", "VX-01")):
        a = 1.26 + i * pi
        radial = cos(a) * Y + sin(a) * Z
        mark(
            p,
            text,
            (W + 0.009) * X + (R - 0.05) * radial,
            X.cross(radial),
            radial,
            0.019,
            "titanium",
            -0.008,
        )

    # Centre lock and bell. The brake disc and caliper don't rotate with the rim.
    lathe(
        p,
        "black",
        (0, 0, 0),
        X,
        [
            (-W + 0.023, 0.262),
            (-W + 0.011, 0.281),
            (W + 0.002, 0.288),
            (W + 0.003, 0.271),
            (W - 0.015, 0.256),
            (0.01, 0.258),
        ],
        48,
    )
    band(p, "titanium", (W + 0.003, 0, 0), X, 0.291, 0.021, 0.009, 56)
    band(p, "steel", (W + 0.009, 0, 0), X, 0.286, 0.004, 0.004, 56)
    band(p, "accent", (W + 0.009, 0, 0), X, 0.272, 0.004, 0.006, 56)
    for i in range(10):
        a = i * tau / 10
        y, z = Y * cos(a) + Z * sin(a), Z * cos(a) - Y * sin(a)

        def spoke(x, r, w):
            return X * x + y * r + z * w

        p.loft(
            "titanium",
            [
                [
                    spoke(x, r, w - h),
                    spoke(x + 0.013, r, w - h + 0.009),
                    spoke(x + 0.014, r, w + h - 0.008),
                    spoke(x, r, w + h),
                    spoke(x - 0.033, r, w + h),
                    spoke(x - 0.045, r, w - h),
                ]
                for x, r, w, h in [
                    (W - 0.029, 0.054, 0, 0.024),
                    (W - 0.022, 0.106, 0.008, 0.02),
                    (W - 0.01, 0.226, -0.018, 0.013),
                    (W - 0.021, 0.269, -0.026, 0.019),
                ]
            ],
            0.002,
            1,
        )
        p.prism(
            "black",
            [
                spoke(x, r, w)
                for x, r, w in [
                    (W - 0.026, 0.131, 0.008),
                    (W - 0.023, 0.263, 0.04),
                    (W - 0.027, 0.268, 0.059),
                    (W - 0.032, 0.18, 0.024),
                ]
            ],
            X * 0.024,
        )
        p.bolt(spoke(W - 0.002, 0.264, 0.019), X, 0.0058)
    p.cyl("iron", (-W + 0.03, 0, 0), (W - 0.013, 0, 0), 0.077, n=32, bevel=0.006)
    p.cyl("alloy", (W - 0.014, 0, 0), (W + 0.001, 0, 0), 0.058, n=12, bevel=0.004)
    p.cyl("accent", (W, 0, 0), (W + 0.017, 0, 0), 0.044, n=6, bevel=0.002)
    p.cyl("carbon", (W + 0.016, 0, 0), (W + 0.02, 0, 0), 0.027, n=16)
    p.cyl("steel", (W + 0.019, 0, 0), (W + 0.021, 0, 0), 0.013, n=6)


def brake(p, rear):
    band(p, "steel", (0.046, 0, 0), X, 0.235, 0.103, 0.022, 44)
    for r in (0.146, 0.193, 0.227):
        band(p, "titanium", (0.058, 0, 0), X, r, 0.003, 0.002, 36)
    for i in range(28):
        a = i * tau / 28
        for j in range(2):
            c = V(
                (0.0575, (0.207 - 0.025 * j) * cos(a + 0.077 * j), (0.207 - 0.025 * j) * sin(a + 0.077 * j))
            )
            p.cyl("iron", c - X * 0.001, c + X * 0.001, 0.005, n=6)
    p.cyl("black", (-0.13, 0, 0), (0.065, 0, 0), 0.143, n=24, bevel=0.007)
    for i in range(8):
        a = i * tau / 8
        p.bolt((0.066, 0.114 * cos(a), 0.114 * sin(a)), X, 0.009)
    p.loft(
        "accent",
        [
            [
                (x, y, z)
                for x, z in [
                    (-0.012, z0),
                    (0.092, z0),
                    (0.109, z0 + 0.028),
                    (0.108, z0 + 0.076),
                    (0.094, z0 + 0.09),
                    (-0.011, z0 + 0.09),
                ]
            ]
            for y, z0 in [(-0.122, -0.201), (-0.071, -0.231), (0.052, -0.238), (0.149, -0.181)]
        ],
        0.008,
        2,
    )
    for j in range(3):
        p.cyl("black", (0.105, 0.057 * j - 0.06, -0.181), (0.114, 0.057 * j - 0.06, -0.181), 0.016, n=10)
    # Splined inner stub axle and brake hose.
    flange(p, (-0.124, 0, 0), -X, 0.126, 0.059, "iron", 4)
    bus(
        p,
        [(-0.194, 0.032, 0), (-0.202, 0.06, -0.124), (-0.095, 0.131, -0.171), (-0.006, 0.111, -0.147)],
        0.011,
    )

"""Return side of the fastback. The radiators face out as the hatch turns over."""

from math import cos, sin, tau

from forge import V, rot
from vortex import BLOWER
from vortex_shop import X, Y, Z, band, bus, line, mark


def impeller(p, hand):
    p.cyl("iron", -0.026 * Y, 0.035 * Y, 0.055, 0.049, n=24, bevel=0.005)
    p.cyl("titanium", -0.03 * Y, -0.021 * Y, 0.044, n=24, bevel=0.002)
    p.cyl("accent", -0.032 * Y, -0.028 * Y, 0.021, n=8)
    p.cyl("black", -0.035 * Y, -0.031 * Y, 0.011, n=6)
    for j in range(13):
        angle = tau * j / 13
        x = X * cos(angle) + Z * sin(angle)
        z = hand * Y.cross(x)
        # Variable pitch between blade root and duct tip.
        p.loft(
            "alloy",
            [
                [
                    x * r + z * (u + off) + Y * (d + v)
                    for u, v in ((-w, -h), (w, h), (w, h + 0.004), (-w, -h + 0.004))
                ]
                for r, w, h, d, off in (
                    (0.048, 0.008, 0.012, -0.001, 0.0),
                    (0.091, 0.016, 0.013, -0.002, -0.016),
                    (0.14, 0.023, 0.01, 0, -0.011),
                    (0.164, 0.023, 0.007, -0.001, 0.011),
                )
            ],
            smooth=True,
        )
    band(p, "steel", V(), Y, 0.172, 0.005, 0.014, 40)


def pack(p):
    tilt = rot(x=-0.105)
    normal = tilt @ -Y
    for s in (-1, 1):
        c = V((s * BLOWER.x, BLOWER.y, BLOWER.z))
        # Embedded sockets allow axial extraction of the fan without
        # carrying the fixed duct, hinge or coarse debris guard with it.
        p.cyl("ink", c - 0.06 * normal, c - 0.022 * normal, 0.194, n=32)
        band(p, "iron", c - 0.007 * normal, normal, 0.208, 0.031, 0.104, 36)
        band(p, "steel", c + 0.046 * normal, normal, 0.187, 0.011, 0.007, 36)
        band(p, "accent", c + 0.045 * normal, normal, 0.203, 0.005, 0.005, 36)
        side = tilt @ Z
        for i in range(6):
            a = tau * i / 6
            ray = X * cos(a) + side * sin(a)
            p.bolt(c + 0.046 * normal + 0.193 * ray, normal, 0.008)
            p.cyl(
                "black",
                c + 0.044 * normal + 0.182 * ray,
                c + 0.047 * normal + 0.077 * ray + 0.032 * ray.cross(normal),
                0.006,
                n=6,
            )
        band(p, "titanium", c + 0.047 * normal, normal, 0.095, 0.01, 0.009, 24)
        bus(
            p,
            [
                (s * 0.166, -0.327, -0.985),
                (s * 0.112, -0.309, -0.904),
                (s * 0.067, -0.251, -0.666),
                (s * 0.146, -0.216, -0.544),
            ],
            0.016,
            "copper",
        )
        bus(
            p,
            [
                (s * 0.411, -0.315, -1.103),
                (s * 0.432, -0.322, -0.942),
                (s * 0.353, -0.206, -0.574),
                (s * 0.369, -0.144, -0.327),
            ],
            0.014,
            "rubber",
        )
        # Transverse header tank and two cast latch ears at the tail.
        p.box("titanium", (s * 0.213, -0.302, -1.411), (0.392, 0.075, 0.068), 0.012)
        p.box("black", (s * 0.244, -0.342, -1.412), (0.314, 0.024, 0.039), 0.008)
        p.box("tail", (s * 0.238, -0.355, -1.412), (0.239, 0.006, 0.012), 0.002, segments=1)
        p.prism(
            "iron",
            [
                (s * 0.157, -0.29, -1.435),
                (s * 0.421, -0.29, -1.435),
                (s * 0.443, -0.291, -1.505),
                (s * 0.247, -0.291, -1.499),
            ],
            (0, 0.057, 0),
            0.008,
        )
        for x in (0.26, 0.404):
            p.bolt((s * x, -0.320, -1.473), -Y, 0.012)
        line(
            p,
            "black",
            [
                (s * 0.085, -0.131, -0.316),
                (s * 0.205, -0.13, -0.328),
                (s * 0.414, -0.184, -0.535),
                (s * 0.438, -0.253, -0.804),
            ],
            0.02,
        )
    p.box("carbon", (0, -0.243, -0.678), (0.534, 0.071, 0.429), 0.018, (-0.261, 0, 0))
    for j in range(7):
        z = -0.537 - j * 0.051
        y = -0.256 - j * 0.014
        w = 0.43 - 0.035 * j
        p.box("black", (0, y, z), (w, 0.047, 0.044), 0.007, (-0.46, 0, 0), 1)
        p.box("alloy", (0, y - 0.024, z + 0.005), (w - 0.012, 0.009, 0.018), 0.003, (-0.46, 0, 0), 1)
    for s in (-1, 1):
        p.cyl("iron", (s * 0.162, -0.317, -1.526), (s * 0.162, -0.222, -1.526), 0.03, n=12, bevel=0.003)
    p.box("titanium", (0, -0.315, -1.526), (0.386, 0.054, 0.096), 0.011)
    p.box("black", (0, -0.343, -1.526), (0.276, 0.009, 0.079), 0.003)
    mark(p, "VX-01", (0.118, -0.35, -1.551), -X, -Z, 0.05, "white")
    for x in (-0.17, 0.17):
        p.bolt((x, -0.342, -1.527), -Y, 0.013)

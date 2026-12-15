"""Rider instruments, throttle grips, lever fulcrums and hydraulic lines."""

from math import cos, sin

from forge import rot
from onyx_forms import CUT, axle, shell


def instrument(skull):
    """Angled instrument pack on the occipital cover of the sensor head."""
    # A slightly recessed rim prevents the flyscreen from reflecting the LEDs.
    pitch = 0.172

    def shape(w, h, d):
        return [
            (x * w, 0.073 + y * h, -0.253 + pitch * y * h - d)
            for x, y in (
                (-0.82, -1),
                (0.82, -1),
                (1, -0.41),
                (1, 0.69),
                (0.873, 1),
                (-0.873, 1),
                (-1, 0.69),
                (-1, -0.41),
            )
        ]

    skull.loft(
        "carbon",
        [shape(0.112, 0.049, -0.046), shape(0.147, 0.071, 0.003), shape(0.142, 0.066, 0.023)],
        0.003,
        1,
        True,
    )
    skull.loft("titanium", [shape(0.128, 0.061, 0.022), shape(0.125, 0.059, 0.027)], 0.001, 1)
    skull.loft("window", [shape(0.118, 0.052, 0.026), shape(0.115, 0.049, 0.03)], 0.001, 1)
    if skull.rig.draft:
        return

    def point(x, y):
        return x, 0.073 + y, -0.2838 + pitch * y

    # The crescent gauge echoes the exposed bearing circles.
    for i in range(17):
        a = -0.612 + i * 0.273
        dx, dy = cos(a), sin(a)
        skull.tube(
            "light" if i < 12 else "panel",
            [point(-0.052 + dx * 0.036, dy * 0.036), point(-0.052 + dx * 0.042, dy * 0.042)],
            0.0018,
            n=5,
        )
    skull.tube(
        "led",
        [
            point(-0.052 + x, y)
            for x, y in (
                (-0.012, 0.014),
                (-0.007, 0.02),
                (0.007, 0.02),
                (0.012, 0.014),
                (0.012, -0.014),
                (0.007, -0.02),
                (-0.007, -0.02),
                (-0.012, -0.014),
                (-0.012, 0.014),
            )
        ],
        0.0029,
        n=6,
    )
    for i in range(7):
        x = 0.015 + i * 0.011
        skull.box("led" if i < 5 else "iron", point(x, 0.02), (0.008, 0.012, 0.002), rot=rot(x=pitch))
    for y, w in ((-0.002, 0.082), (-0.011, 0.048), (-0.021, 0.029)):
        skull.tube("light", [point(0.011, y), point(0.011 + w, y)], 0.0017, n=5)
    for s in (1, -1):
        skull.bolt((s * 0.134, 0.089, -0.274), (0.19 * s, 0.17, -1), 0.006)
        # Service covers beside the instrument pack are visible from the seat.
        shell(
            skull,
            "carbon",
            [
                (-0.257, 0.116 * s, 0.028, 0.016, 0.069),
                (-0.232, 0.133 * s, 0.023, 0.025, 0.091),
                (-0.193, 0.151 * s, 0.018, 0.031, 0.109),
                (-0.168, 0.177 * s, 0.029, 0.014, 0.072),
            ],
            profile=CUT,
            steps=2,
        )
        for i in range(5):
            y = 0.062 - i * 0.023
            skull.tube(
                "iron",
                [(s * 0.128, y, -0.257), (s * 0.145, y - 0.013, -0.246), (s * 0.161, y - 0.019, -0.225)],
                0.005,
                n=6,
            )


def handle(bar, stem, s):
    # The thumb-switch housing also seats the pilot light at distance.
    bar.trim_limit = 0.059
    bar.cyl("black", (-0.067 * s, 0, 0), (0.098 * s, 0, 0), 0.024, n=14)
    bar.cyl("rubber", (0.093 * s, 0, 0), (0.229 * s, 0, 0), 0.022, n=16)
    bar.box("paint", (0.054 * s, 0.004, 0.003), (0.086, 0.059, 0.073), 0.009)
    bar.box("carbon", (0.034 * s, 0.019, 0.042), (0.078, 0.049, 0.058), 0.008)
    # Lever pivot, forged dog-leg and ball end. The fingers fit between its
    # inner return and the soft sleeve even at the narrowest point.
    bar.cyl("titanium", (0.064 * s, -0.016, 0.057), (0.064 * s, 0.036, 0.057), 0.021, n=14)
    shell(
        bar,
        "alloy",
        [
            (0.049 * s, 0.058, 0.023, 0.009, 0.008),
            (0.064 * s, 0.061, 0.02, 0.018, 0.011),
            (0.093 * s, 0.072, 0.011, 0.014, 0.009),
            (0.135 * s, 0.076, 0.003, 0.009, 0.007),
            (0.186 * s, 0.072, -0.004, 0.008, 0.006),
            (0.233 * s, 0.054, -0.006, 0.007, 0.006),
        ],
        "x",
        0.0012,
        2,
        CUT,
    )
    bar.cyl("steel", (0.227 * s, -0.006, 0.057), (0.241 * s, -0.006, 0.05), 0.011, 0.008, n=10)
    if bar.rig.draft:
        return
    for i in range(10):
        a = 0.107 + i * 0.0114
        bar.cyl("tread", (a * s, 0, 0), ((a + 0.006) * s, 0, 0), 0.023, n=14)
    axle(bar, -0.067 * s, 0, 0, -s, 0.022, "titanium")
    bar.cyl("steel", (-0.051 * s, 0, 0), (-0.041 * s, 0, 0), 0.025, n=12)
    bar.cyl("iron", (0.092 * s, 0, 0), (0.106 * s, 0, 0), 0.028, n=16)
    bar.cyl("titanium", (0.102 * s, 0, 0), (0.106 * s, 0, 0), 0.0285, n=16)
    bar.cyl("steel", (0.219 * s, 0, 0), (0.231 * s, 0, 0), 0.024, n=16)
    axle(bar, 0.23 * s, 0, 0, s, 0.018, "black")
    bar.cyl("ink", (s * 0.064, 0.036, 0.057), (s * 0.064, 0.04, 0.057), 0.014, n=12)
    bar.bolt((s * 0.064, 0.04, 0.057), (0, 1, 0), 0.01)
    for i in range(3):
        x = 0.087 + 0.013 * i
        y = 0.022 - 0.003 * i
        z = 0.07 + 0.002 * i
        bar.cyl("ink", (s * x, y - 0.004, z), (s * x, y, z), 0.0036, n=7)
    # Independent brake and thumb switches. The right control has the
    # second hydraulic reservoir and a red kill switch.
    bar.box("black", (s * 0.074, 0.012, -0.027), (0.042, 0.04, 0.027), 0.004, segments=1)
    bar.box(
        "red" if s < 0 else "panel", (s * 0.074, 0.021, -0.044), (0.024, 0.015, 0.012), 0.003, segments=1
    )
    bar.box("light", (s * 0.074, 0.003, -0.039), (0.018, 0.005, 0.01), 0.001, segments=1)
    bar.box("light", (s * 0.045, 0.034, 0), (0.012, 0.003, 0.017), 0.001, segments=1)
    bar.bolt((s * 0.078, 0.034, 0.008), (0, 1, 0), 0.007)
    if s < 0:
        bar.cyl("black", (s * 0.023, 0.043, 0.038), (s * 0.023, 0.076, 0.038), 0.022, n=12)
        bar.cyl("glass", (s * 0.023, 0.053, 0.038), (s * 0.023, 0.069, 0.038), 0.023, n=12)
        bar.cyl("titanium", (s * 0.023, 0.071, 0.038), (s * 0.023, 0.079, 0.038), 0.025, n=14)
    # The lines meet at the steering swivel, so folding the grip never
    # stretches a hose. The short crossover follows the lever housing.
    bar.tube(
        "rubber",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.025, 0.025, 0.066),
                (-0.003, 0.012, 0.091),
                (-0.042, -0.027, 0.08),
                (-0.061, -0.026, 0.047),
                (-0.05, -0.011, 0),
                (0, 0, 0),
            )
        ],
        0.006,
        n=7,
        smooth=3,
    )
    bar.cyl("steel", (s * 0.028, 0.027, 0.064), (s * 0.014, 0.021, 0.079), 0.009, n=9)
    stem.tube(
        "rubber",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.053, 0.286, 0),
                (0.04, 0.26, 0.058),
                (0.069, 0.197, 0.082),
                (0.091, 0.118, 0.079),
                (0.076, 0.057, 0.042),
                (0.031, 0, 0),
            )
        ],
        0.009,
        n=8,
        smooth=3,
    )
    stem.tube(
        "titanium",
        [
            (s * x, y, z)
            for x, y, z in (
                (0.062, 0.282, 0.016),
                (0.055, 0.242, 0.065),
                (0.083, 0.178, 0.083),
                (0.106, 0.109, 0.074),
                (0.086, 0.049, 0.032),
                (0.036, 0.008, 0.004),
            )
        ],
        0.004,
        n=6,
        smooth=3,
    )
    for x, y, z in ((0.042, 0.255, 0.06), (0.089, 0.108, 0.076)):
        stem.cyl("iron", (s * x, y + 0.006, z + 0.003), (s * (x + 0.003), y - 0.006, z), 0.012, n=9)

"""Welded service trolley. Deliberately low to clear the inlet and overhead crane."""

from math import cos, pi, sin
from machining import Stock, assembly


FLOOR = -2.25
CASTERS = [(side * 1.047, FLOOR + 0.113, z) for side in (-1, 1) for z in (-1.908, 1.708)]


def caster(stand):
    wheel = Stock()
    for side in (-1, 1):
        def axial(material, start, stop, radius, n=28, bevel=0):
            wheel.cylinder(material, (side * start, 0, 0), (side * stop, 0, 0), radius, n, bevel)
        axial("Seal", 0.008, 0.071, 0.113, 32, 0.006)
        axial("Hub", 0.005, 0.073, 0.081)
        axial("Steel", 0.068, 0.077, 0.061)
        axial("Saffron", 0.071, 0.081, 0.052)
        axial("ColdEdge", 0.074, 0.105, 0.031)
        axial("Hub", 0.101, 0.118, 0.024, 6)
        wheel.plate("Steel", [
            (side * 0.089, y, z) for y, z in (
                (0.124, 0.102), (0.124, -0.043), (0.016, -0.052), (-0.033, -0.021), (-0.03, 0.023),
            )
        ], (0.018, 0, 0), 0.004)
    wheel.box("Steel", (0, 0.128, 0.03), (0.22, 0.018, 0.166), 0.003)
    wheel.cylinder("Graphite", (0, 0.137, 0.03), (0, 0.175, 0.03), 0.086, 24)
    wheel.box("Saffron", (0, 0.18, 0.033), (0.235, 0.022, 0.23), 0.004)
    wheel.box("Steel", (0, 0.098, -0.094), (0.143, 0.013, 0.14), 0.002, (-0.4, 0, 0))
    wheel.box("Vermilion", (0, 0.064, -0.174), (0.151, 0.017, 0.053), 0.004)
    wheel.finish(stand, "Swivels", positions=CASTERS)


def cradle(stand):
    base = Stock()
    for x in (-1.047, 1.047):
        base.box("Enamel", (x, -1.87, -0.075), (0.211, 0.146, 4.01), 0.014)
        base.box("Saffron", (x, -1.778, -0.16), (0.187, 0.046, 3.65), 0.006)
        base.box("Steel", (x, -1.746, -0.16), (0.117, 0.021, 3.46), 0.004)
        for z in (-1.783, -1.242, -0.532, 0.154, 0.796, 1.61):
            base.box("Enamel", (x, -1.744, z), (0.207, 0.071, 0.104), 0.008)
        for z in (-1.872, 1.736):
            base.box("Steel", (x, -1.947, z), (0.258, 0.041, 0.236), 0.005)
            for s in (-1, 1):
                base.box("Saffron", (x + 0.104 * s, -1.888, z), (0.022, 0.12, 0.213), 0.003)
                for dz in (-0.065, 0.065):
                    base.cylinder("ColdEdge", (x + 0.109 * s, -1.88, z + dz),
                                  (x + 0.126 * s, -1.88, z + dz), 0.018, 6)
        for z in (-1.412, -0.57, 0.39, 1.44):
            s = 1 if x > 0 else -1
            base.box("Graphite", (x + s * 0.111, -1.871, z), (0.025, 0.086, 0.171), 0.004)
            base.hose("Aluminium", [
                (x + s * dx, y, z + dz) for dx, y, dz in (
                    (0.121, -1.87, -0.045), (0.169, -1.907, -0.045), (0.169, -1.948, 0.0),
                    (0.169, -1.907, 0.045), (0.121, -1.87, 0.045),
                )
            ], 0.009, 7)
    for z in (-1.876, -1.22, 0.176, 1.274, 1.734):
        base.box("Enamel", (0, -1.864, z), (1.931, 0.112, 0.145), 0.008)
        for s in (-1, 1):
            base.box("Saffron", (s * 0.82, -1.862, z), (0.269, 0.133, 0.156), 0.006)
            base.cylinder("Steel", (s * 0.756, -1.862, z + 0.072), (s * 0.756, -1.862, z + 0.089), 0.021, 6)
    for x in (-0.52, 0.52):
        base.box("Saffron", (x, -1.873, 1.823), (0.257, 0.09, 0.025), 0.005)
        for k in range(3):
            base.box("Seal", (x - 0.08 + 0.081 * k, -1.873, 1.836), (0.035, 0.09, 0.003), 0, (0, 0, -0.51))
    base.box("Steel", (0, -1.881, 1.848), (0.23, 0.099, 0.174), 0.01)
    base.cylinder("Saffron", (0, -1.954, 1.891), (0, -1.805, 1.891), 0.031, 12)
    base.hose("Steel", [(-0.083, -1.869, 1.918), (-0.085, -1.869, 2.001),
                        (0, -1.869, 2.054), (0.085, -1.869, 2.001), (0.083, -1.869, 1.918)], 0.018)
    base.finish(stand, "Carriage", weighted=True)


def towers(stand):
    tower = Stock()
    for s in (-1, 1):
        # Outboard fan case trunnion, with oblique frame members and hydraulic ram.
        z = 1.357
        tower.box("Saffron", (s * 1.28, -1.727, z), (0.638, 0.128, 0.228), 0.014)
        tower.box("Enamel", (s * 1.521, -1.399, z), (0.143, 0.59, 0.183), 0.011)
        tower.box("Saffron", (s * 1.521, -1.169, z), (0.178, 0.124, 0.211), 0.012)
        tower.cylinder("Steel", (s * 1.521, -1.132, z), (s * 1.521, -0.998, z), 0.052, 20)
        tower.box("Saffron", (s * 1.557, -1.001, z), (0.187, 0.161, 0.196), 0.014)
        tower.cylinder("Hub", (s * 1.521, -1.123, z), (s * 1.521, -1.09, z), 0.076, 22)
        tower.cylinder("Steel", (s * 1.521, -1.092, z), (s * 1.521, -1.079, z), 0.065, 22)
        # Split bearing yoke, backplate and locking collar. Inner edge stays
        # clear of the rotating fan at all angles.
        tower.cylinder("Saffron", (s * 1.456, -0.931, z), (s * 1.566, -0.931, z), 0.151, 32, 0.005)
        for sign in (-1, 1):
            tower.plate("Saffron", [
                (s * x, y, z + sign * 0.087) for x, y in (
                    (1.052, -1.67), (1.409, -1.67), (1.5, -1.621), (1.5, -1.441),
                    (1.377, -1.518), (1.23, -1.593),
                )
            ], (0, 0, 0.021), 0.006)
            tower.cylinder("Steel", (s * 1.418, -0.93, z + sign * 0.1),
                           (s * 1.59, -0.93, z + sign * 0.1), 0.029, 16)
        for r, start, stop, stock in (
            (0.143, 1.329, 1.592, "Hub"), (0.121, 1.586, 1.608, "Steel"),
            (0.067, 1.593, 1.664, "ColdEdge"), (0.039, 1.655, 1.688, "Saffron"),
        ):
            tower.cylinder(stock, (s * start, -0.931, z), (s * stop, -0.931, z), r, 26, 0.004)
        for k in range(4):
            a = pi / 4 + k * pi / 2
            y, zz = -0.931 + 0.09 * sin(a), z + 0.09 * cos(a)
            tower.cylinder("ColdEdge", (s * 1.606, y, zz), (s * 1.625, y, zz), 0.015, 6)
        for dz in (-0.35, 0.35):
            tower.beam("Saffron", (s * 1.055, -1.742, z + dz), (s * 1.513, -1.33, z),
                       0.087, 0.074, 0.006)
        tower.hose("Seal", [
            (s * 1.54, -1.341, 1.26), (s * 1.542, -1.356, 1.083),
            (s * 1.345, -1.603, 0.813), (s * 1.109, -1.799, 0.912),
        ], 0.014, 9, "Brass")

        z = -1.855
        tower.box("Enamel", (s * 1.047, -1.621, z), (0.224, 0.25, 0.267), 0.011)
        tower.box("Saffron", (s * 1.047, -1.226, z), (0.163, 0.618, 0.172), 0.01)
        for y in (-1.466, -0.973):
            tower.box("Enamel", (s * 1.047, y, z), (0.198, 0.052, 0.185), 0.005)
            tower.cylinder("ColdEdge", (s * 1.135, y, z), (s * 1.157, y, z), 0.019, 6)
        tower.cylinder("Steel", (s * 1.047, -0.942, z), (s * 1.047, -0.618, z), 0.052, 24)
        # The jack bears on the outside of the turbine jacket.
        tower.box("Saffron", (s * 0.945, -0.626, z), (0.43, 0.167, 0.23), 0.012)
        tower.cylinder("Enamel", (s * 1.047, -0.78, z), (s * 1.047, -0.697, z), 0.074, 20)
        tower.cylinder("Steel", (s * 1.047, -0.935, z), (s * 1.047, -0.8, z), 0.066, 20)
        tower.box("Enamel", (s * 0.804, -0.508, z), (0.168, 0.256, 0.22), 0.012)
        for start, stop, radius, stock in (
            (0.704, 0.843, 0.136, "Hub"), (0.78, 0.908, 0.119, "Saffron"),
            (0.897, 0.926, 0.098, "Aluminium"), (0.916, 0.979, 0.061, "Hub"),
            (0.961, 0.995, 0.043, "Steel"),
        ):
            tower.cylinder(stock, (s * start, -0.439, z), (s * stop, -0.439, z), radius, 26, 0.005)
        for k in range(6):
            angle = pi * k / 3
            y, zz = -0.439 + 0.08 * sin(angle), z + 0.08 * cos(angle)
            tower.cylinder("ColdEdge", (s * 0.92, y, zz), (s * 0.94, y, zz), 0.013, 6)
        tower.cylinder("Hub", (s * 1.143, -0.626, z), (s * 1.179, -0.626, z), 0.054, 20)
        tower.cylinder("Steel", (s * 1.169, -0.626, z), (s * 1.198, -0.626, z), 0.031, 6)
        for sign in (-1, 1):
            tower.plate("Saffron", [
                (s * x, y, z + sign * 0.086) for x, y in (
                    (0.736, -0.546), (0.872, -0.434), (1.09, -0.561),
                    (1.05, -0.629), (0.793, -0.609),
                )
            ], (0, 0, 0.026), 0.004)
            for k in range(4):
                tower.box("Enamel", (s * 1.13, -1.085 - k * 0.094, z), (0.003, 0.044, 0.159), 0, (0.37, 0, 0))
        tower.hose("Seal", [
            (s * 1.104, -0.884, z), (s * 1.174, -0.872, z), (s * 1.181, -0.766, z),
            (s * 1.096, -0.702, z),
        ], 0.009, 7, "Brass")
        tower.beam("Saffron", (s * 1.047, -1.726, -1.227), (s * 1.047, -1.086, z), 0.065, 0.081, 0.007)
        tower.box("Hub", (s * 1.046, -1.712, -1.22), (0.186, 0.095, 0.221), 0.007)
        tower.hose("Seal", [
            (s * 1.138, -1.496, -1.857), (s * 1.214, -1.521, -1.873),
            (s * 1.223, -1.737, -1.819), (s * 1.145, -1.845, -1.637),
        ], 0.013, 8, "Brass")
    tower.finish(stand, "Lift", weighted=True)


def build_stand(root):
    stand = assembly(root, "Stand")
    caster(stand)
    cradle(stand)
    towers(stand)

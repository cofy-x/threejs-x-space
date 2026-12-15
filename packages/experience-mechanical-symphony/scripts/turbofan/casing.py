"""Split fairings, sliding outlet, hot case and service harness."""

from math import cos, pi, sin, tau
from machining import Stock, assembly, polar
from rotors import phase_ring
from stencils import service_marks


def intake(root):
    lip = assembly(root, "Inlet")
    rim = Stock()
    rolled = [(2.275 + 0.34 * sin(i * pi / 24), 1.604 + 0.14 * cos(i * pi / 24)) for i in range(25)]
    rolled += [(2.241, 1.465), (2.241, 1.536), (2.269, 1.582), (2.269, 1.714), (2.241, 1.726), (2.241, 1.744)]
    rim.lathe("Aluminium", rolled, 160)
    rim.band("Seal", 2.239, 1.743, 0.006, 1.732, 144)
    rim.lathe("Liner", [
        (2.241, 1.465), (2.158, 1.468), (1.986, 1.492), (1.913, 1.501),
        (1.913, 1.536), (2.241, 1.536),
    ], 144)
    rim.band("ColdEdge", 1.93, 1.531, 0.009, 1.5, 144)
    rim.finish(lip, "RolledLip")
    rivets = Stock()
    rivets.stud("Steel", 1.741, 0, 2.285, 0.0045, 0.007, 9)
    rivets.stud("Steel", 1.465, 0, 2.274, -0.002, 0.008, 9)
    rivets.finish(lip, "FlushFastener", phase_ring(72, 0.5))

    ring = assembly(root, "FanCase")
    case = Stock()
    case.lathe("Hub", [
        (1.912, 1.503), (1.094, 1.503), (1.043, 1.498), (1.043, 1.56), (1.913, 1.54),
    ], 144)
    case.band("Graphite", 1.089, 1.62, 0.035, 1.493, 144)
    case.lathe("Shell", [
        (2.235, 1.744), (2.185, 1.751), (1.793, 1.774), (1.413, 1.773),
        (1.074, 1.745), (1.071, 1.732), (1.071, 1.577), (1.109, 1.549),
        (1.913, 1.531), (2.233, 1.531),
    ], 144)
    for z, r, depth, stock in [
        (2.197, 1.751, 0.009, "ColdEdge"), (2.138, 1.757, 0.019, "Brass"),
        (2.105, 1.759, 0.004, "ColdEdge"), (1.244, 1.766, 0.012, "Seal"),
        (1.221, 1.764, 0.018, "Steel"), (1.164, 1.763, 0.021, "Steel"),
        (1.067, 1.752, 0.012, "Aluminium"), (1.05, 1.742, 0.025, "Seal"),
    ]:
        case.band(stock, z, r, depth, r - 0.066, 128)
    service_marks(case)
    case.finish(ring, "ContainmentRing")
    hatches = Stock()
    for z, r in ((2.167, 1.749), (1.13, 1.748)):
        for a in (0, 0.111, 0.222):
            hatches.stud("ColdEdge", r, a, z, 0.007, 0.008, 8)
    # Circumferential access hatch with a perimeter gasket, latches and captive bolts.
    hatches.sleeve("Seal", 1.779, 0.396, 1.616, 0.026, 0.0, 0.134, 6, 0.004)
    hatches.sleeve("Coating", 1.784, 0.381, 1.616, 0.014, 0.0, 0.127, 6, 0.004)
    for a in (-0.048, 0.048):
        for z in (1.46, 1.78):
            hatches.stud("ColdEdge", 1.783, a, z, 0.005, 0.011, 8)
    hatches.brick("Steel", 1.785, 0.0, 1.504, (0.064, 0.006, 0.043))
    hatches.brick("Seal", 1.788, 0.0, 1.504, (0.048, 0.004, 0.013))
    hatches.finish(ring, "FanCasePorts", phase_ring(6, 0.5))
    panel = Stock()
    panel.lathe("Graphite", [
        (1.913, 1.499), (1.986, 1.49), (2.158, 1.466), (2.241, 1.463),
        (2.241, 1.472), (2.158, 1.475), (1.986, 1.499), (1.913, 1.508),
    ], 1, 0, 0.005)
    for z, r in ((1.96, 1.497), (2.185, 1.47)):
        panel.stud("ColdEdge", r, 0.017, z, -0.006, 0.007, 10)
    panel.finish(lip, "AcousticSeam", phase_ring(24))


def cowl(parent, side):
    slat = assembly(parent, "NearCowl" if side > 0 else "FarCowl")
    start = 0.001 if side > 0 else pi + 0.001
    arc = pi - 0.002
    shell = Stock()
    shell.lathe("Shell", [
        (1.037, 1.739), (0.905, 1.724), (0.672, 1.683), (0.476, 1.642),
        (0.43, 1.626), (0.425, 1.569), (0.329, 1.541), (0.322, 1.601),
        (0.275, 1.589), (0.083, 1.536), (-0.175, 1.444), (-0.471, 1.319),
        (-0.752, 1.191), (-0.786, 1.165), (-0.786, 1.113),
        (-0.611, 1.155), (-0.18, 1.274), (0.251, 1.391), (0.674, 1.451),
        (0.873, 1.474), (1.037, 1.493),
    ], 72, start, arc)
    shell.lathe("Steel", [(-0.772, 1.18), (-0.817, 1.151), (-0.822, 1.106), (-0.77, 1.112)], 72, start, arc)
    for z, r, depth, material in (
        (0.984, 1.74, 0.018, "Steel"), (0.932, 1.729, 0.013, "Seal"),
        (0.456, 1.64, 0.021, "ColdEdge"), (0.31, 1.605, 0.017, "Steel"),
        (0.373, 1.562, 0.107, "Seal"), (-0.497, 1.316, 0.02, "Steel"),
        (-0.523, 1.302, 0.01, "Seal"), (-0.74, 1.21, 0.02, "Aluminium"),
    ):
        shell.band(material, z, r, depth, r - 0.031, 72, start, arc)
    for i in range(60):
        a = start + (i + 0.5) * arc / 60
        shell.brick("Hub", 1.569, a, 0.375, (0.012, 0.027, 0.123))
        if i % 2 == 0:
            shell.stud("ColdEdge", 1.726, a, 0.95, 0.006, 0.009, 6)
    for angle in (start + 0.012, start + arc - 0.012):
        shell.brick("Hub", 1.65, angle, 0.762, (0.056, 0.06, 0.428))
        shell.brick("Brass", 1.664, angle, 0.776, (0.072, 0.036, 0.111))
    for k in (0.32, 1.26, 1.89, 2.82):
        a = start + k
        shell.sleeve("Seal", 1.683, 0.172, 0.545, 0.07, a, 0.14, 6)
        shell.sleeve("Coating", 1.686, 0.157, 0.545, 0.026, a, 0.133, 6, 0.003)
        for offset in (-0.054, 0.054):
            shell.stud("Aluminium", 1.682, a + offset, 0.503, 0.009, 0.011, 8)
            shell.stud("Aluminium", 1.682, a + offset, 0.591, 0.009, 0.011, 8)
        shell.brick("Steel", 1.687, a, 0.536, (0.095, 0.008, 0.028))
    for a in (start + 0.525, start + 1.495, start + 2.54):
        # Hinged longitudinal seams follow the changing nacelle radii.
        shell.hose("Hub", [polar(r, a, z) for r, z in (
            (1.736, 1.032), (1.722, 0.905), (1.681, 0.672), (1.64, 0.476),
        )], 0.005, 6)
        shell.hose("Hub", [polar(r, a, z) for r, z in (
            (1.598, 0.321), (1.534, 0.083), (1.441, -0.175), (1.318, -0.471), (1.19, -0.752),
        )], 0.005, 6)
    shell.finish(slat, "Reverser" + str(side), weighted=True)


def casing(parent, side):
    half = assembly(parent, "NearSkin" if side > 0 else "FarSkin")
    start = 0.002 if side > 0 else pi + 0.002
    case = Stock()
    case.lathe("Aluminium", [
        (0.539, 0.838), (0.439, 0.818), (0.241, 0.754), (-0.029, 0.678),
        (-0.334, 0.657), (-0.339, 0.586), (0.541, 0.678),
    ], 48, start, pi - 0.004)
    case.lathe("Smoked", [
        (-0.337, 0.658), (-0.399, 0.688), (-0.538, 0.716), (-0.847, 0.719),
        (-1.12, 0.721), (-1.127, 0.654), (-0.86, 0.601),
        (-0.69, 0.679), (-0.516, 0.68), (-0.332, 0.568),
    ], 48, start, pi - 0.004)
    case.lathe("Oxide", [
        (-1.124, 0.724), (-1.38, 0.751), (-1.72, 0.797), (-1.98, 0.833), (-2.001, 0.765), (-1.121, 0.646),
    ], 48, start, pi - 0.004)
    for i, (z, r) in enumerate((
        (0.491, 0.851), (0.20, 0.773), (-0.061, 0.714), (-0.324, 0.708),
        (-0.482, 0.741), (-0.833, 0.766), (-1.104, 0.77),
        (-1.293, 0.772), (-1.51, 0.799), (-1.847, 0.839), (-1.98, 0.86),
    )):
        stock = "Steel" if i in (1, 2, 5, 8, 9) else "HotBlade" if i > 4 else "Hub"
        case.band(stock, z, r, 0.044, r - 0.067, 48, start, pi - 0.004)
        case.band("ColdEdge", z - 0.015, r + 0.003, 0.008, r - 0.01, 48, start, pi - 0.004)
        for k in range(16):
            case.stud("ColdEdge", r - 0.022, start + (k + 0.5) * pi / 16, z + 0.02, 0.018, 0.01, 6, True)
    for i in range(12):
        angle = start + pi / 12 * (i + 0.5)
        case.brick("Steel", 0.727, angle, -0.927, (0.036, 0.054, 0.412))
        for z in (-0.945, -0.715):
            case.stud("HotBlade", 0.75, angle, z, 0.026, 0.023, 6)
        case.hose("HotBlade", [
            polar(0.74, angle, -0.722), polar(0.816, angle, -0.674),
            polar(0.814, angle, -0.52), polar(0.677, angle, -0.441),
        ], 0.014, 8, "Brass")
    case.finish(half, "TurbineJacket" + str(side))


def accessories(root):
    parent = assembly(root, "Accessories")
    body = Stock()
    # The gearbox is mounted at the lower right flank on two machined saddle feet.
    a = 2.019
    for z in (-1.38, -0.992):
        body.brick("Hub", 0.814, a, z, (0.389, 0.237, 0.073), 0.011)
    body.brick("Aluminium", 0.904, a, -1.189, (0.524, 0.251, 0.529), 0.034)
    body.brick("Steel", 1.013, a, -1.189, (0.548, 0.048, 0.549), 0.009)
    body.brick("Aluminium", 1.059, a, -1.189, (0.516, 0.052, 0.518), 0.015)
    for x in (-0.197, 0.197):
        for k in range(4):
            body.stud("ColdEdge", 1.044, a + x, -1.39 + 0.132 * k, 0.078, 0.016, 6)
    for offset, z, r in ((-0.071, -1.131, 0.124), (0.118, -1.297, 0.072)):
        for base, width, scale, material in (
            (1.064, 0.142, 1, "Hub"), (1.196, 0.031, 1.07, "Aluminium"),
            (1.216, 0.056, 0.814, "Steel"), (1.268, 0.015, 0.697, "Brass"),
            (1.279, 0.011, 0.452, "Graphite"),
        ):
            body.stud(material, base, a + offset, z, width, r * scale, 32)
    for k in range(5):
        body.brick("ColdEdge", 1.099, a - 0.122 + k * 0.05, -1.36, (0.011, 0.068, 0.106), 0.004)
    for x in (-1, 1):
        for z in (-1.105, -1.342):
            body.brick("Vermilion", 0.994, a + x * 0.266, z, (0.056, 0.038, 0.061), 0.006)
    # Tube and wire trunks share rigid clamps running across the case.
    for s in (-1, 1):
        for i in range(3):
            z, r = -0.96 - i * 0.057, 0.813 + i * 0.021
            body.hose(("Steel", "ColdEdge", "Brass")[i], [
                polar(r, s * (0.782 + j * 0.084), z) for j in range(14)
            ], 0.016, 8, "Steel")
        for angle in (0.78, 1.38, 1.673, 2.395):
            body.brick("Hub", 0.801, angle * s, -1.02, (0.066, 0.161, 0.204), 0.008)
            body.brick("Steel", 0.786, s * angle, -1.534, (0.088, 0.1, 0.107), 0.007)
            body.stud("Brass", 0.877, s * angle, -1.045, 0.016, 0.019, 8)
        for j in range(7):
            angle = s * (0.751 + j * 0.044)
            body.hose("Graphite" if j % 3 else "Brass", [
                polar(0.717, angle, -0.929), polar(0.936, angle, -0.929),
                polar(0.94, angle, -1.284), polar(0.945, angle + 0.34, -1.517),
                polar(0.891, angle + 0.37, -1.766), polar(0.778, angle + 0.37, -1.746),
            ], 0.012 if j % 3 else 0.014, 7, "ColdEdge")
        for j in range(5):
            angle = s * (1.34 + 0.082 * j)
            body.hose(("Steel", "Aluminium", "Graphite", "ColdEdge", "Brass")[j], [
                polar(0.806, angle, 0.413), polar(0.86, angle, 0.318),
                polar(0.77, angle, -0.027), polar(0.781, angle, -0.376),
                polar(0.878, angle + 0.171 * s, -0.617), polar(0.878, angle + 0.171 * s, -0.887),
                polar(0.715, angle + 0.171 * s, -0.898),
            ], 0.015, 8, "Brass")
        for j in range(4):
            angle = s * (1.398 + 0.096 * j)
            body.hose(("ColdEdge", "Brass", "Steel", "Aluminium")[j], [
                polar(0.754, angle, -0.773), polar(0.955, angle, -0.923),
                polar(0.975 + j * 0.022, angle, -1.19), polar(0.975 + j * 0.022, angle, -1.379),
                polar(0.929, angle + 0.408 * s, -1.705), polar(0.795, angle + 0.408 * s, -1.772),
            ], 0.021, 9, "Brass")
        for j in (0, 1):
            angle = s * (1.038 + 0.107 * j)
            body.stud("Steel", 0.683, angle, -0.359, 0.132, 0.066, 16)
            body.stud("Vermilion", 0.808, angle, -0.359, 0.02, 0.046, 16)
    body.finish(parent, "PumpAndHarness", weighted=True)


def nozzle(root):
    mount = assembly(root, "Nozzle")
    end = Stock()
    end.lathe("Smoked", [
        (-1.998, 0.821), (-2.043, 0.841), (-2.267, 0.784), (-2.603, 0.656),
        (-2.607, 0.629), (-2.506, 0.63), (-2.211, 0.702), (-1.999, 0.738),
    ])
    end.band("HotBlade", -2.073, 0.852, 0.051, 0.805)
    end.band("Oxide", -2.108, 0.846, 0.013, 0.793)
    end.band("Aluminium", -2.588, 0.67, 0.034, 0.629)
    end.lathe("Hub", [
        (-2.003, 0.321), (-2.232, 0.302), (-2.361, 0.281), (-2.566, 0.214),
        (-2.776, 0.089), (-2.807, 0.055), (-2.807, 0.043), (-2.275, 0.043),
        (-2.118, 0.071), (-2.054, 0.132), (-2.005, 0.166),
    ])
    end.band("Steel", -2.274, 0.304, 0.034, 0.281)
    end.band("HotBlade", -2.794, 0.075, 0.02, 0.049)
    end.cylinder("Seal", (0, 0, -2.727), (0, 0, -2.733), 0.048, 24)
    end.finish(mount, "TailCone")

    petals = Stock()
    petals.lathe("HotBlade", [
        (-2.122, 0.838), (-2.219, 0.813), (-2.555, 0.686),
        (-2.564, 0.665), (-2.22, 0.784), (-2.122, 0.805),
    ], 6, 0.002, tau / 24 - 0.004)
    for a in (0.038, 0.224):
        petals.stud("Steel", 0.822, a, -2.165, 0.012, 0.014, 6)
    petals.finish(mount, "ThermalPetal", phase_ring(24))
    brace = Stock()
    brace.plate("Smoked", [
        (0, 0.288, -2.272), (0, 0.733, -2.186), (0, 0.748, -2.007), (0, 0.286, -2.032),
    ], (0.033, 0, 0), 0.008)
    brace.finish(mount, "AftStrut", phase_ring(10))


def build_shell(root):
    intake(root)
    for side in (1, -1):
        cowl(root, side)
        casing(root, side)
    accessories(root)
    nozzle(root)

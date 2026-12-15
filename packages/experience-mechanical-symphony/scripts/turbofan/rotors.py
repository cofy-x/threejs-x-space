"""A swept fan and four different axial stacks for an illustrative two-spool engine."""

from math import cos, pi, sin, tau

from machining import Stock, assembly, polar

FAN_COUNT = 18
TIP = 1.493
SPEED_RATIO = 17 / 4


def phase_ring(count, shift=0):
    return [tau * (i + shift) / count for i in range(count)]


def soften(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def foil(blank, face, leading, sections, n=12, pitch_sign=1):
    """Wrap cambered sections on concentric cylinders.

    Each station specifies radius, angle and Z of the leading edge, chord,
    stagger, thickness fraction and camber. Paired skin samples at identical
    chord fractions give closed root and tip caps even on a curved cylinder.
    """
    assert n % 2 == 0
    vertices, coords, faces, materials = [], [], [], []
    for r, angle, z, width, pitch, ratio, camber in sections:
        for i in range(n):
            u = (1 - cos(i * tau / n)) / 2
            x = u * width
            d = 5 * ratio * width * (
                0.2969 * u**0.5 - 0.126 * u - 0.3516 * u**2 + 0.2843 * u**3 - 0.1036 * u**4
            )
            h = camber * width * sin(pi * u) + (d if i < n // 2 else -d)
            sweep = (x * sin(pitch) + h * cos(pitch)) * pitch_sign
            vertices.append(polar(r, angle + sweep / r, z - x * cos(pitch) + h * sin(pitch)))
            coords.append((x, r))
    for row in range(len(sections) - 1):
        for i in range(n):
            a, b = row * n + i, row * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
            u = (1 - cos((i + 0.5) * tau / n)) / 2
            materials.append(leading if u < 0.105 else face)
    for end in (0, len(sections) - 1):
        j = end * n
        for k in range(n // 2):
            a, b = j + k, j + k + 1
            c, d = j + (-k - 1) % n, j + (-k) % n
            if b != c:
                faces.append((a, b, c))
                materials.append(leading)
            if d != a:
                faces.append((a, c, d))
                materials.append(leading)
    blank.add(materials, vertices, faces, uv=coords)


def fan_section(t):
    # A hooked outer span turns back toward the axis of its own platform.
    sweep = -0.175 * soften((t - 0.055) / 0.67) + 0.112 * soften((t - 0.67) / 0.4) + 0.025 * t
    front = 1.824 - 0.162 * t + 0.087 * sin(pi * t) - 0.024 * t**8
    width = 0.592 + 0.096 * sin(pi * 0.74 * t)
    pitch = 0.183 + 0.932 * t**0.89
    return (0.454 + (TIP - 0.454) * t, sweep, front, width, pitch, 0.087 - 0.055 * t, 0.048 - 0.022 * t)


def ogive(r):
    return 2.505 - 0.65 * (r / 0.466)**1.64


def spinner(parent):
    cone = Stock()
    cone.lathe("Spinner", [(ogive(0.466 * i / 36), 0.466 * i / 36) for i in range(1, 37)] +
               [(1.821, 0.466), (1.818, 0.446), (1.818, 0.01294)], 160)
    cone.cylinder("Spinner", (0, 0, 2.49), (0, 0, 2.504), 0.015, 32)
    cone.band("ColdEdge", 1.816, 0.467, 0.007, 0.42, 128)
    # High-visibility paint follows the ogive rather than projecting onto a plane.
    rows = []
    for i in range(220):
        t = i / 219
        r, a = 0.025 + t * 0.323, 0.7 - tau * 1.415 * t
        w = 0.006 + 0.012 * soften(t * 2)
        rows.append([polar(r + dr, a, ogive(r + dr) + dz) for dr, dz in
                     ((-w, 0.002), (0, 0.002), (w, 0.002), (w, -0.002), (0, -0.002), (-w, -0.002))])
    cone.loft("Porcelain", rows)
    cone.cylinder("Porcelain", (0, 0, 2.49), (0, 0, 2.506), 0.021, 40)
    cone.finish(parent, "NoseCone")

    fastening = Stock()
    angle = pi / FAN_COUNT
    p = polar(0.436, angle, ogive(0.436))
    normal = (polar(1.0, angle, 0.455)).normalized()
    fastening.cylinder("Seal", p - normal * 0.003, p + normal * 0.001, 0.0165, 18)
    fastening.cylinder("ColdEdge", p, p + normal * 0.003, 0.012, 18)
    fastening.cylinder("Graphite", p + normal * 0.0025, p + normal * 0.0034, 0.006, 6)
    fastening.finish(parent, "RecessedFastener", phase_ring(FAN_COUNT))


def fan(root):
    shaft = assembly(root, "Fan")
    spinner(assembly(shaft, "SpinnerAssembly"))
    rotor = assembly(shaft, "FanWheel")
    disk = Stock()
    disk.lathe("Hub", [
        (1.81, 0.448), (1.798, 0.459), (1.213, 0.459), (1.128, 0.435), (1.117, 0.423),
        (1.117, 0.31), (1.146, 0.284), (1.146, 0.16), (1.107, 0.15), (1.107, 0.083),
        (1.813, 0.083),
    ], 128)
    disk.band("ColdEdge", 1.135, 0.436, 0.014, 0.41)
    disk.band("Graphite", 1.22, 0.462, 0.024, 0.417)
    disk.finish(rotor, "FanDisk")

    shoe = Stock()
    angle = pi / FAN_COUNT
    shoe.sleeve("Graphite", 0.464, 0.61, 1.51, 0.05, angle, tau / FAN_COUNT - 0.006, 10, 0.002)
    # A tapered platform and the visible end of a dovetail foot.
    shoe.plate("ColdEdge", [
        polar(r, a, 1.81) for r, a in ((0.405, 0.03), (0.438, 0.063), (0.458, 0.03),
                                           (0.458, 0.282), (0.438, 0.249), (0.405, 0.282))
    ], (0, 0, 0.022))
    for z in (1.28, 1.75):
        shoe.stud("ColdEdge", 0.46, 0.281, z, 0.006, 0.009, 12)
    shoe.finish(rotor, "RootPlatform", phase_ring(FAN_COUNT))

    blade = Stock()
    foil(blade, "FanTitanium", "ErosionStrip", [fan_section(i / 64) for i in range(65)], 52)
    copies = blade.finish(rotor, "WideChord", phase_ring(FAN_COUNT)[1:])
    # The individual blade is selectable in the browser. It shares the same data.
    solo = copies[0].copy()
    solo.name = "FirstBlade"
    copies[0].users_collection[0].objects.link(solo)
    solo.parent = assembly(shaft, "Blade")
    solo.rotation_euler.y = 0


def guide(root):
    frame = assembly(root, "Bypass")
    vanes = Stock()
    foil(vanes, "Aluminium", "ColdEdge", [
        (0.795 + 0.695 * t, 0.12 * t**1.3, 1.084 - 0.05 * t, 0.255, 0.43 - 0.23 * t, 0.088, 0.056)
        for t in (i / 7 for i in range(8))
    ], 20, -1)
    vanes.finish(frame, "OutletGuide", phase_ring(32))
    carrier = Stock()
    carrier.lathe("ColdEdge", [
        (1.1, 0.765), (1.095, 0.779), (1.067, 0.796), (0.59, 0.837),
        (0.54, 0.764), (0.54, 0.649), (0.76, 0.697), (1.085, 0.751),
    ], 112)
    carrier.band("Graphite", 0.777, 0.823, 0.026, 0.799)
    carrier.band("Aluminium", 0.562, 0.838, 0.045, 0.64)
    carrier.finish(frame, "Splitter")
    ribs = Stock()
    foil(ribs, "Hub", "ColdEdge", [
        (0.79 + 0.597 * t, -0.046 * t, 0.72 - 0.1 * t, 0.25, 0.26, 0.22, 0.035)
        for t in (0, 0.35, 0.68, 1)
    ], 18)
    ribs.brick("Hub", 0.83, 0.025, 0.593, (0.118, 0.058, 0.286))
    for s in (-0.031, 0.087):
        for z in (0.49, 0.67):
            ribs.stud("ColdEdge", 0.854, s, z)
    ribs.finish(frame, "StructuralVane", phase_ring(8, 0.5))


# Name, inlet Z, outlet Z, stage count, hub radii, tip radii, first blade count.
STACKS = [
    ("Booster", 1.094, 0.555, 3, 0.423, 0.391, 0.751, 0.645, 28),
    ("Compressor", 0.54, -0.339, 8, 0.393, 0.452, 0.645, 0.54, 30),
    ("HighTurbine", -0.864, -1.123, 2, 0.428, 0.382, 0.573, 0.617, 42),
    ("LowTurbine", -1.131, -1.998, 5, 0.38, 0.324, 0.619, 0.733, 36),
]


def stack(root, name, start, stop, stages, ra, rb, ta, tb, count):
    hot = name.endswith("Turbine")
    lp = name in ("Booster", "LowTurbine")
    group = assembly(root, name)
    rotor, stator = assembly(group, name + "Rotor"), assembly(group, name + "Stator")
    rim, vaneband, restraint = Stock(), Stock(), Stock()
    pitch = (start - stop) / (2 * stages)
    axis = 0.083 if lp else 0.161
    end_plate = "Smoked" if hot else "Hub"
    for j in range(stages * 2):
        rotating = bool(j % 2) == hot
        t = (j + 0.5) / (2 * stages)
        a = start - j * pitch
        inner = ra + (rb - ra) * t
        outer = ta + (tb - ta) * t
        row = Stock()
        label = "Rotor" if rotating else "Stator"
        body = ("HotBlade" if hot else "Aluminium") if rotating else ("Smoked" if hot else "Hub")
        clearance = 0.004
        hub = inner - 0.002 if rotating else max(inner, inner + (rb - ra) / stages) + 0.009
        tip = outer - abs(tb - ta) / (4 * stages) - clearance if rotating else outer + 0.009
        chord = pitch * (0.92 if rotating else 0.84)
        foil(row, body, body, [
            (hub + (tip - hub) * u, 0.024 * u**1.5, a - 0.05 * pitch,
             chord * (0.88 + 0.12 * u), 0.31 + u * 0.43, 0.14 - 0.064 * u, 0.071)
            for u in (0, 0.38, 0.7, 1)
        ], 16, 1 if rotating else -1)
        blades = count + 2 * (j // 2) * (-1 if hot else 1) + (0 if rotating else 3)
        row.finish(rotor if rotating else stator, name + label + str(j // 2 + 1), phase_ring(blades, j * 0.13))

        if rotating:
            # A web tapers from the bearing to a thick platform under each row.
            left = a + (pitch if hot else 0)
            right = left - pitch * 2
            front, rear = a - 0.15 * pitch, a - 0.84 * pitch
            r = inner
            rim.lathe(end_plate, [
                (left - 0.002, r - 0.026), (left - 0.002, r), (right + 0.002, r), (right + 0.002, r - 0.026),
                (rear, r - 0.026), (rear, r - 0.058), (rear + 0.1 * pitch, axis + 0.095),
                (right + 0.002, axis + 0.06), (right + 0.002, axis), (left - 0.002, axis),
                (left - 0.002, axis + 0.06), (front - 0.1 * pitch, axis + 0.095),
                (front, r - 0.058), (front, r - 0.026),
            ], 56)
            rim.band(body, a - pitch * 0.38, inner + 0.0008, pitch * 0.77, inner - 0.006, 64)
        else:
            # A thin ring stays with the stationary vanes when a visitor
            # removes the wider shroud for the internal tracking shot.
            restraint.band(end_plate, a - pitch * 0.134, outer + 0.011, pitch * 0.175, outer - 0.002, 68)
            restraint.band(end_plate, a - pitch * 0.633, outer + 0.012, pitch * 0.095, outer - 0.002, 68)
            vaneband.band(end_plate, a - pitch * 0.444, outer + 0.023, pitch * 0.605, outer + 0.003, 56)
    rim.finish(rotor, name + "Drum")
    restraint.finish(stator, name + "StationaryRail")
    vaneband.finish(stator, name + "TipBand")


def shafts(root):
    inner = Stock()
    inner.band("Aluminium", -0.155, 0.0835, 3.85, 0.061, 48)
    for z in (-1.119, 0.546, 1.103):
        inner.band("Brass", z, 0.116, 0.026, 0.077, 48)
    inner.finish(assembly(root, "LowShaft"), "LowDrive")
    outer = Stock()
    outer.band("Steel", -0.29, 0.1614, 1.67, 0.128, 48)
    for z in (-0.83, -0.35):
        outer.band("Brass", z, 0.183, 0.019, 0.156, 48)
    outer.finish(assembly(root, "HighShaft"), "HighDrive")


def burner(root):
    chamber = assembly(root, "Burner")
    liner = Stock()
    liner.lathe("Oxide", [
        (-0.344, 0.448), (-0.35, 0.429), (-0.46, 0.344), (-0.536, 0.327), (-0.778, 0.366),
        (-0.863, 0.422), (-0.863, 0.437), (-0.757, 0.394), (-0.533, 0.36), (-0.47, 0.377),
    ])
    liner.lathe("HotBlade", [
        (-0.344, 0.544), (-0.35, 0.557), (-0.46, 0.637), (-0.686, 0.656),
        (-0.859, 0.582), (-0.859, 0.57), (-0.69, 0.625), (-0.482, 0.606),
    ])
    for i in range(5):
        z = -0.49 - i * 0.046
        r = 0.644 + 0.004 * i
        liner.band("Smoked", z, r + 0.01, 0.019, r - 0.015, 72)
        liner.band("Heat", z - 0.022, r + 0.001, 0.005, r - 0.012, 72)
    liner.band("Brass", -0.395, 0.598, 0.013, 0.565, 72)
    liner.finish(chamber, "AnnularLiner")
    cup = Stock()
    # Each cup retains a physical support when the outer jacket lifts away.
    cup.stud("Oxide", 0.347, 0, -0.489, 0.079, 0.032, 16)
    cup.stud("Brass", 0.373, 0, -0.489, 0.015, 0.04, 16)
    cup.cylinder("Oxide", (0, 0.502, -0.426), (0, 0.502, -0.555), 0.087, 24, 0, 0.106)
    cup.cylinder("Smoked", (0, 0.502, -0.424), (0, 0.502, -0.416), 0.068, 24)
    cup.cylinder("Heat", (0, 0.502, -0.418), (0, 0.502, -0.413), 0.03, 20)
    cup.cylinder("Heat", (0, 0.502, -0.554), (0, 0.502, -0.56), 0.088, 24)
    for i in range(8):
        a = i * tau / 8
        cup.box("HotBlade", (0.051 * sin(a), 0.502 + 0.051 * cos(a), -0.412),
                (0.007, 0.036, 0.011), 0, (0.09, 0.4, 0.28 - a))
    cup.hose("Brass", [(0, 0.65, -0.577), (0, 0.587, -0.548), (0, 0.568, -0.5)], 0.011, 8, "HotBlade")
    cup.finish(chamber, "SwirlCup", phase_ring(14))
    holes = Stock()
    for i in range(4):
        holes.stud("Graphite", 0.636 + i * 0.004, (i % 2) * 0.05,
                   -0.474 - i * 0.046, 0.005, 0.009, 8)
    holes.finish(chamber, "FilmCooling", phase_ring(56))


def build_rotors(root):
    fan(root)
    guide(root)
    for parameters in STACKS:
        stack(root, *parameters)
    shafts(root)
    burner(root)

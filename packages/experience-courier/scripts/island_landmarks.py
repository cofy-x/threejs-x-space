"""The Wind Garden mill and Clockwork Observatory. Parts pivot in the browser."""

from math import asin, cos, pi, sin, tau

from island_post import BRASS, COPPER, DARK, IRON, MORTAR, OAK, PALE, RED, SHUTTER, WALNUT
from island_workshop import ORIGIN, Joinery, empty, rng

LIMESTONE = ["d2b68b", "f2d8ad", "cebb97", "d2c3a7", "e5c99e", "ddc197"]
VERDIGRIS = ["498981", "5a9789", "3d7b78", "638e7a", "4e8e81", "4a8f85", "478079"]


def radial_wall(g, start, end, height, bottom_radius, top_radius, rows, columns, tint):
    for j in range(rows):
        h = height / rows
        a, b = j * h, (j + 1) * h - 0.014
        radius = bottom_radius + (top_radius - bottom_radius) * (j + 0.5) / rows
        step = (end - start) / columns
        for k in range(columns):
            offset = start + step * (k + (0.5 if j % 2 else 0))
            depth = rng.uniform(0.052, 0.086)
            width = 2 * radius * sin(0.5 * step) - 0.011
            with g.local(ORIGIN, (0, offset, 0)):
                g.box(
                    (0, (a + b) * 0.5, radius - 0.015),
                    (width, b - a, depth),
                    "stone",
                    rng.choice(tint),
                    (asin((top_radius - bottom_radius) / height), 0, 0),
                )


def railing(g, y, r, steps, material="wood", tone=WALNUT):
    for i in range(steps):
        a = i * tau / steps
        b = (i + 1) * tau / steps
        with g.local(ORIGIN, (0, a, 0)):
            g.box((0, y + 0.207, r), (0.048, 0.492, 0.045), material, tone)
            g.beam((0, y - 0.026, r - 0.051), (0, y - 0.493, r - 0.517), 0.061, 0.062, material, tone)
        for dy in (0.176, 0.414):
            g.rod(
                (sin(a) * r, y + dy, cos(a) * r),
                (sin(b) * r, y + dy, cos(b) * r),
                0.025 if dy < 0.2 else 0.034,
                material,
                tone if dy < 0.2 else "b37645",
                5,
            )


def wheel(g, teeth, pitch_radius, phase=0):
    """Milled rim, root and top land, six spokes and a keyed bearing."""
    step = tau / teeth
    profile = []
    for i in range(teeth):
        for u, delta in [(-0.302, -0.03), (-0.156, 0.029), (0.156, 0.029), (0.302, -0.03)]:
            a = (i + u) * step + phase
            profile.append((a, pitch_radius + delta))
    count = len(profile)
    inner = pitch_radius - 0.089
    vertices = [
        (r * cos(a), r * sin(a), z)
        for a, outer in profile
        for r, z in [(inner, -0.04), (outer, -0.04), (outer, 0.04), (inner, 0.04)]
    ]
    faces = []
    for i in range(count):
        j = (i + 1) % count
        faces.extend(
            [
                (4 * i + 2, 4 * j + 2, 4 * j + 3, 4 * i + 3),
                (4 * j, 4 * j + 1, 4 * i + 1, 4 * i),
                (4 * i + 1, 4 * j + 1, 4 * j + 2, 4 * i + 2),
                (4 * i + 3, 4 * j + 3, 4 * j, 4 * i),
            ]
        )
    g.part(vertices, faces, "brass", BRASS)
    for i in range(3):
        g.box(ORIGIN, (inner * 2.06, 0.058, 0.061), "brass", BRASS, (0, 0, i * pi / 3))
    with g.local(ORIGIN, (pi / 2, 0, 0)):
        g.cyl(ORIGIN, 0.115, 0.165, "iron", IRON, 12)
        g.cyl((0, 0.086, 0), 0.089, 0.056, "brass", BRASS, 9)


def blades(g):
    for i in range(4):
        with g.local((0, 0, 0.582), (0, 0, i * pi / 2 + 0.385)):
            # The sailcloth is tensioned over a tapered lattice of ash spars.
            g.box((0, 1.206, 0), (0.114, 2.484, 0.126), "wood", OAK)
            g.box((-0.192, 1.48, -0.021), (0.029, 1.95, 0.069), "wood", WALNUT)
            g.box((0.381, 1.544, -0.024), (0.034, 1.775, 0.055), "wood", WALNUT)
            for j in range(11):
                y = 0.602 + 0.178 * j
                g.box((0.083, y, -0.021), (0.612, 0.031, 0.057), "wood", WALNUT)
                if j == 10:
                    continue
                a = 0.055 * sin(j * pi * 0.18)
                b = 0.055 * sin((j + 1) * pi * 0.18)
                color = RED if j in (1, 9) else rng.choice(["ffe4a2", "f4dcae", "ead09c", "ffe5af"])
                w = 0.358 - (0.083 if i == 1 and j == 5 else 0)
                cloth = [
                    (0.056, y, 0.039),
                    (w, y + 0.003, 0.042),
                    (w, y + 0.182, 0.042),
                    (0.056, y + 0.182, 0.039),
                    (0.215, y, a + 0.042),
                    (0.215, y + 0.182, b + 0.042),
                ]
                # The sailcloth is thin and double-sided in the browser.
                g.part(cloth, [(0, 4, 5, 3), (4, 1, 2, 5)], "fabric", color)
            g.box((0, 0.415, 0), (0.143, 0.134, 0.153), "brass", BRASS)
            if i == 3:
                g.box((0.21, 1.488, 0.087), (0.146, 0.196, 0.019), "fabric", "c49e71", (0, 0, 0.237))
    with g.local((0, 0, 0.683), (pi / 2, 0, 0)):
        g.cyl((0, -0.041, 0), 0.244, 0.171, "paint", "95261b", 16)
        g.ring((0, 0.039, 0), 0.237, 0.027, "brass", BRASS, 18, 5)
        g.cyl((0, 0.064, 0), 0.167, 0.057, "brass", BRASS, 12)
        g.cyl((0, 0.117, 0), 0.076, 0.105, "iron", IRON, 6)
        for i in range(6):
            g.cyl((0.134 * cos(i * tau / 6), 0.098, 0.134 * sin(i * tau / 6)), 0.017, 0.038, "iron", IRON, 5)


def build_mill():
    root = empty("WindGarden", (8, 0, 0))
    g = Joinery("MillHouse", root)
    g.lathe(ORIGIN, [(1.214, 0), (0.921, 2.74), (0.776, 3.85)], "stone", "8e7864", 32)
    radial_wall(g, 0, tau, 2.65, 1.243, 0.976, 12, 18, LIMESTONE)
    g.cyl((0, 0.075, 0), 1.312, 0.187, "stone", "857563", 24)
    g.cyl((0, 2.466, 0), 1.449, 0.143, "wood", WALNUT, 28)
    g.cyl((0, 2.957, 0), 0.986, 0.961, "plaster", MORTAR, 24, 0.894)
    for j in range(12):
        with g.local(ORIGIN, (0, j * tau / 12, 0)):
            g.beam((0, 2.463, 1.001), (0, 3.451, 0.925), 0.084, 0.082, "wood", OAK)
    railing(g, 2.506, 1.408, 16)
    # A bell-shaped copper weather cap and listening windows.
    g.lathe(
        ORIGIN,
        [(1.04, 3.386), (1.073, 3.518), (1.031, 3.962), (0.894, 4.308), (0.635, 4.536), (0.126, 4.773)],
        "paint",
        "214747",
        22,
    )
    g.ring((0, 3.54, 0), 1.087, 0.054, "copper", COPPER, 24, 5)
    g.ring((0, 4.314, 0), 0.895, 0.041, "brass", BRASS, 22, 5)
    for j in range(14):
        with g.local(ORIGIN, (0, j * tau / 14, 0)):
            g.rod((0, 4.306, 0.904), (0, 4.55, 0.638), 0.018, "copper", COPPER, 5)
            g.rod((0, 4.55, 0.638), (0, 4.803, 0.092), 0.018, "copper", COPPER, 5)
    g.cyl((0, 4.813, 0), 0.072, 0.157, "brass", BRASS, 10)
    g.sphere((0, 4.975, 0), 0.126, "brass", BRASS)
    for i in range(6):
        with g.local(ORIGIN, ((-0.087 if not i else 0), i * tau / 6, 0)):
            if i == 0:
                g.box((0, 0.841, 1.271), (0.84, 1.651, 0.111), "wood", DARK)
                g.box((0, 0.833, 1.325), (0.67, 1.501, 0.077), "wood", SHUTTER)
                for j in range(5):
                    g.box((0.127 * j - 0.254, 0.83, 1.362), (0.116, 1.438, 0.026), "wood", "4b7364")
                for y in (0.323, 1.422):
                    g.box((0, y, 1.399), (0.711, 0.095, 0.063), "wood", DARK)
                g.beam((-0.304, 0.338, 1.412), (0.304, 1.412, 1.415), 0.076, 0.053, "wood", OAK)
                g.sphere((-0.253, 0.891, 1.433), 0.057, "brass", BRASS, 8, 4)
                continue
            with g.local((0, 1.298, 1.159), (-0.094, 0, 0)):
                g.box(ORIGIN, (0.533, 0.865, 0.097), "wood", DARK)
                g.box((0, 0, 0.061), (0.39, 0.72, 0.074), "pane", "ffaf52")
                g.box((0, -0.43, 0.058), (0.586, 0.092, 0.21), "stone", MORTAR)
                g.box((0, 0, 0.113), (0.428, 0.043, 0.029), "wood", PALE)
                g.box((0, 0, 0.113), (0.043, 0.751, 0.029), "wood", PALE)
    # The two spur gears turn on fixed parallel shafts. A leather belt from
    # the driven pinion brings torque to the lower drum inside the mill.
    g.rod((0, 4.105, 0.776), (0, 4.105, 1.928), 0.127, "iron", IRON, 12)
    g.rod((0, 3.385, 0.812), (0, 3.385, 1.608), 0.078, "iron", IRON)
    g.rod((0, 2.648, 0.778), (0, 2.648, 1.643), 0.081, "iron", IRON)
    for x in (-0.406, 0.406):
        g.beam((x, 3.588, 1.055), (x * 0.36, 4.044, 1.222), 0.116, 0.121, "wood", OAK)
    rotor = Joinery("MillRotor", root, (0, 4.105, 1.36))
    wheel(rotor, 24, 0.432)
    blades(rotor)
    pinion = Joinery("MillPinion", root, (0, 3.385, 1.36))
    wheel(pinion, 16, 0.288, pi / 16)
    drum = Joinery("MillDrum", root, (0, 2.648, 1.575))
    for k, r, depth in ((drum, 0.295, 0), (pinion, 0.176, 0.215)):
        with k.local((0, 0, depth), (pi / 2, 0, 0)):
            k.cyl(ORIGIN, r, 0.101, "wood", WALNUT, 18)
            k.cyl((0, 0.063, 0), r * 0.812, 0.047, "brass", "c28238", 12)
            k.box((0, 0.096, 0), (0.057, 0.027, r * 1.253), "iron", IRON)
    angle = asin((0.295 - 0.176) / (3.385 - 2.648))
    for s in (-1, 1):
        g.beam(
            (s * 0.295 * cos(angle), 2.648 + 0.295 * sin(angle), 1.575),
            (s * 0.176 * cos(angle), 3.385 + 0.176 * sin(angle), 1.575),
            0.029,
            0.087,
            "wood",
            DARK,
        )
    return [g.build(), rotor.build(), pinion.build(), drum.build()]


def arch(g, y, width, height, z, depth, mat, tint):
    radius = width * 0.5
    cap = y + height - radius
    points = [(-radius, y), (radius, y)] + [
        (radius * cos(i * pi / 10), cap + radius * sin(i * pi / 10)) for i in range(11)
    ]
    g.panel(points, z, depth, mat, tint)


def clock_face(g):
    with g.local((0, 1.281, 1.467), (pi * 0.5, 0, 0)):
        g.cyl(ORIGIN, 0.621, 0.203, "iron", IRON, 32)
        g.cyl((0, 0.115, 0), 0.562, 0.061, "brass", BRASS, 32)
        g.cyl((0, 0.153, 0), 0.523, 0.029, "paint", "fae6bc", 32)
        g.cyl((0, 0.167, 0), 0.337, 0.02, "paint", "132939", 32)
        g.ring((0, 0.174, 0), 0.34, 0.019, "brass", BRASS, 24, 5)
    for i in range(60):
        with g.local((0, 1.281, 1.648), (0, 0, i * tau / 60)):
            if i % 5 == 0:
                g.box((0, 0.428, 0), (0.028, 0.108, 0.012), "iron", IRON)
                g.box((0, 0.264, 0), (0.027, 0.027, 0.012), "brass", BRASS, (0, 0, 0.79))
            else:
                g.box((0, 0.471, 0), (0.012, 0.03, 0.011), "iron", IRON)
    # The two pointers sit on independent bushes above the sunburst.
    for i in range(12):
        with g.local((0, 1.281, 1.651), (0, 0, i * tau / 12)):
            g.panel([(0.039, 0.067), (0, 0.175), (-0.039, 0.067)], 0, 0.019, "brass", BRASS)
    g.rod((0, 1.281, 1.636), (0, 1.281, 1.723), 0.106, "brass", BRASS, 16)


def dome_section(g, left, right, start, stop, radius, strips, rows, cap=False):
    """Longitudinal gores leave a fixed-width track for a sliding shutter."""

    def skin(u, v, r):
        return (r * sin(u), r * cos(u) * sin(v), r * cos(u) * cos(v))

    for j in range(strips):
        a = left + (right - left) * j / strips
        b = left + (right - left) * (j + 1) / strips
        ring = []
        faces = []
        for i in range(rows + 1):
            t = start + (stop - start) * i / rows
            ring += [skin(a, t, radius), skin(b, t, radius)]
            if i < rows:
                k = 2 * i
                faces.append((k, k + 1, k + 3, k + 2))
        g.part(ring, faces, "copper", rng.choice(VERDIGRIS), True)
    for j in range(strips + 1):
        if j % 2 == 1 and not cap:
            continue
        u = left + (right - left) * j / strips
        outer = j in (0, strips)
        for i in range(rows):
            p = skin(u, start + (stop - start) * i / rows, radius + 0.009)
            q = skin(u, start + (stop - start) * (i + 1) / rows, radius + 0.009)
            g.rod(
                p,
                q,
                0.029 if outer else 0.014,
                "brass" if outer else "copper",
                BRASS if outer else "854c2f",
                5,
            )


def build_observatory():
    root = empty("Observatory", (16, 0, 0))
    g = Joinery("ObservatoryMasonry", root)
    # A sandstone drum supports a rotating, copper-clad dome.
    g.lathe(
        ORIGIN,
        [(1.632, 0), (1.632, 0.178), (1.483, 0.296), (1.468, 0.542), (1.389, 0.631), (1.389, 2.136)],
        "stone",
        "947d62",
        28,
    )
    radial_wall(g, 0, tau, 0.487, 1.537, 1.477, 3, 18, LIMESTONE)
    g.cyl((0, 0.566, 0), 1.512, 0.128, "iron", "2a4650", 32)
    g.cyl((0, 1.397, 0), 1.406, 1.53, "plaster", "be875b", 32)
    g.cyl((0, 2.151, 0), 1.776, 0.133, "wood", WALNUT, 32)
    g.cyl((0, 2.034, 0), 1.552, 0.122, "copper", "22585c", 32)
    g.cyl((0, 2.292, 0), 1.522, 0.182, "iron", IRON, 32)
    g.ring((0, 2.309, 0), 1.537, 0.034, "brass", BRASS, 32, 5)
    railing(g, 2.203, 1.719, 18, "iron", IRON)
    for j in range(8):
        with g.local(ORIGIN, (0, (j + 0.36) * tau / 8, 0)):
            if j == 0:
                arch(g, 0.055, 0.91, 1.908, 1.524, 0.225, "iron", "2c484a")
                arch(g, 0.087, 0.746, 1.778, 1.635, 0.085, "brass", BRASS)
                arch(g, 0.111, 0.677, 1.703, 1.683, 0.052, "paint", "295254")
                for x in (-0.322, 0, 0.322):
                    g.box((x, 0.844, 1.706), (0.047, 1.407, 0.052), "brass", BRASS)
                g.rod((0, 1.483, 1.691), (0, 1.483, 1.763), 0.184, "brass", BRASS, 20)
                g.rod((0, 1.483, 1.753), (0, 1.483, 1.781), 0.13, "pane", PALE, 18)
                g.box((0, 0.031, 1.678), (1.057, 0.099, 0.677), "stone", "af9a78")
            elif j == 7:
                clock_face(g)
            else:
                arch(g, 0.663, 0.669, 1.232, 1.393, 0.133, "wood", DARK)
                arch(g, 0.733, 0.537, 1.083, 1.459, 0.042, "brass", "b79352")
                arch(g, 0.765, 0.478, 0.99, 1.481, 0.021, "pane", "ffc875")
                g.box((0, 1.248, 1.498), (0.039, 1.019, 0.036), "iron", IRON)
                for y in (1.114, 1.503):
                    g.box((0, y, 1.494), (0.549, 0.042, 0.038), "iron", IRON)
                g.box((0, 0.705, 1.452), (0.741, 0.107, 0.219), "stone", "ceb282")
        with g.local(ORIGIN, (0, (j + 0.86) * tau / 8, 0)):
            g.box((0, 1.281, 1.436), (0.139, 1.471, 0.179), "iron", "254045")
            for dy in (0.662, 1.917):
                g.box((0, dy, 1.483), (0.203, 0.115, 0.183), "brass", "cd9142")
            g.rod((0, 0.23, 1.582), (0, 2.072, 1.582), 0.058, "copper", "b26134")
            for dy in (0.258, 0.86, 1.637, 1.948):
                g.cyl((0, dy, 1.582), 0.084, 0.065, "brass", BRASS, 9)
    dome = Joinery("TransitDome", root, (0, 2.383, 0))
    aperture = 0.254
    for a, b in ((-0.5 * pi + 0.01, -aperture), (aperture, 0.5 * pi - 0.01)):
        dome_section(dome, a, b, 0, pi, 1.483, 8, 16)
    dome_section(dome, -aperture, aperture, pi / 2, pi, 1.481, 4, 8)
    dome.lathe(ORIGIN, [(1.531, -0.027), (1.531, 0.096), (1.479, 0.179)], "brass", "b57b40", 32)
    for i in range(32):
        with dome.local(ORIGIN, (0, i * tau / 32, 0)):
            dome.box((0, -0.071, 1.5), (0.171, 0.078, 0.147), "brass", BRASS)
    shutter = Joinery("TransitShutter", root, (0, 2.383, 0))
    dome_section(shutter, -0.266, 0.266, 0, pi * 0.501, 1.538, 4, 10, True)
    shutter.box((0, 0.023, 1.494), (0.876, 0.071, 0.133), "brass", BRASS)
    scope = Joinery("Refractor", root, (0, 2.383, 0))
    # Optical axis along +Z. The whole barrel tilts up around its X trunnion.
    with scope.local(ORIGIN, (pi / 2, 0, 0)):
        scope.lathe(
            ORIGIN,
            [
                (0.157, -0.892),
                (0.203, 0.371),
                (0.224, 1.79),
                (0.271, 1.84),
                (0.291, 2.247),
                (0.325, 2.287),
                (0.342, 2.804),
            ],
            "paint",
            "234553",
            24,
        )
        for y, r, depth in (
            (0.12, 0.224, 0.217),
            (1.641, 0.258, 0.147),
            (1.816, 0.298, 0.123),
            (2.129, 0.314, 0.097),
            (2.285, 0.352, 0.139),
            (2.793, 0.388, 0.193),
        ):
            scope.cyl((0, y, 0), r, depth, "brass", BRASS, 24)
        scope.cyl((0, 2.891, 0), 0.334, 0.056, "iron", "202e3a", 26)
        scope.cyl((0, 2.934, 0), 0.289, 0.043, "paint", "193953", 26)
        scope.ring((0, 2.952, 0), 0.309, 0.015, "copper", COPPER, 22, 5)
        scope.lathe((0, 2.956, 0), [(0.277, 0), (0.208, 0.035), (0.059, 0.048)], "glass", "6daca8", 22)
        scope.rod((0, 1.791, -0.319), (0, 2.678, -0.389), 0.019, "brass", BRASS, 7)
        scope.cyl((0, 2.465, 0), 0.374, 0.019, "brass", BRASS, 28)
    # Preserve the rest pose in Blender and pivot values in the GLB.
    parts = [g.build(), dome.build(), shutter.build(), scope.build()]
    parts[2].rotation_euler.x = -0.952
    parts[3].rotation_euler.x = -0.392
    return parts

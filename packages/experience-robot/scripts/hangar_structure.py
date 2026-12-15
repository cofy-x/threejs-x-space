"""Eighteen-metre half spans and six-metre crane bays at the Aster test dock."""

from math import cos, sin, tau

from forge import V, aim
from vortex_shop import X, Y, Z, line, mark


def span(p, mat, a, b, width=0.087, depth=None, bevel=0):
    a, b = V(a), V(b)
    p.box(mat, (a + b) / 2, (width, (b - a).length, depth or width), bevel, aim(a, b), 1)


def stripe(p, a, b, size=0.078, mat="strip"):
    span(p, "iron", a, b, size * 1.9)
    a, b = V(a), V(b)
    p.cyl(mat, a, b, size * 1.12, n=6)


def rail(p, a, b, stock="signal", height=1.02):
    a, b = V(a), V(b)
    run = b - a
    n = max(1, round(run.length / 1.67))
    for i in range(n + 1):
        start = a + run * i / n
        span(p, stock, start, start + Y * height, 0.041)
    for f in (0.49, 1):
        span(p, stock, a + Y * height * f, b + Y * height * f, 0.045)
    span(p, "iron", a + 0.06 * Y, b + 0.06 * Y, 0.113)


def stairs(p, x, z, base=0, rise=4, sign=1):
    count = round(rise / 0.19)
    for i in range(count):
        p.box("darkSteel", (x, base + rise * (i + 1) / count, z + sign * i * 0.276), (1.14, 0.067, 0.281))
    for s in (-1, 1):
        start = V((x + 0.56 * s, base, z - sign * 0.18))
        stop = V((x + 0.56 * s, base + rise, z + sign * count * 0.276))
        span(p, "steel", start, stop, 0.12, 0.194)
        rail(p, start, stop)


def overhead(p):
    for side in (-1, 1):
        for i in range(8):
            p.box(
                "sheet" if i % 2 else "skin",
                (side * 9, 16.45, -21 + i * 6),
                (18.56, 0.22, 6.03),
                rot=(0, 0, -side * 0.136),
            )
        for j in range(9):
            x = side * (1 + 2 * j)
            y = 17.51 - abs(x) * 0.136
            p.box("iron", (x, y, 0), (0.14, 0.18, 48.2))
        x = side * 13.67
        for h, w in [(10.47, 0.82), (10.81, 0.308), (11.25, 0.917), (11.37, 0.24)]:
            p.box("darkSteel" if h < 11.3 else "steel", (x, h, 0), (w, 0.115 if w != 0.308 else 0.82, 47.2))
        for k in range(8):
            z = -21 + 6 * k
            p.box("shadow", (x, 10.85, z), (0.39, 0.428, 4.9))
            for j in range(3):
                z1 = z - 3 + j * 2
                span(p, "titanium", (x - side * 0.21, 10.54, z1), (x - side * 0.21, 11.1, z1 + 1), 0.066)
                span(
                    p, "titanium", (x - side * 0.21, 11.1, z1 + 1), (x - side * 0.21, 10.54, z1 + 2), 0.066
                )
            for x1 in (side * 4.19, side * 10.04):
                for s in (-1, 1):
                    span(p, "black", (x1, 14.22, z + s * 1.76), (x1, 12.65, z + s * 1.76), 0.033)
                p.box("iron", (x1, 12.712, z), (0.72, 0.281, 4.38))
                for s in (-1, 1):
                    p.box("strip", (x1 + s * 0.154, 12.554, z), (0.155, 0.058, 3.97))
            p.box("shadow", (side * 17.54, 11.02, z), (0.74, 6.48, 5.7))
            for i in range(5):
                p.box("clerestory", (side * 17.12, 12.34, z - 2.34 + i * 1.161), (0.04, 1.72, 1.11))
            p.box("darkSteel", (side * 17.02, 12.26, z), (0.125, 0.092, 5.88))
        # Trunk ventilation, pipe supports and curved cable bundles in the gallery.
        p.cyl("titanium", (side * 15.82, 9.75, -23.15), (side * 15.82, 9.75, 23.15), 0.591, n=20)
        for n in range(29):
            z = -22.8 + 1.61 * n
            p.cyl("iron", (side * 15.82, 9.75, z - 0.043), (side * 15.82, 9.75, z + 0.043), 0.632, n=16)
        for x1 in (14.56, 14.84, 15.15):
            p.cyl(
                "iron" if x1 < 15 else "oxide",
                (side * x1, 9.29, -23.55),
                (side * x1, 9.29, 23.55),
                0.112,
                n=8,
            )
    for i in range(9):
        z = -23.82 + i * 5.959
        p.box("darkSteel", (0, 13.788, z), (35.81, 0.49, 0.33))
        for s in (-1, 1):
            span(p, "iron", (0, 17.44, z), (s * 17.6, 15.039, z), 0.36, 0.325)
            for j in range(8):
                x = s * j * 2.176
                span(p, "iron", (x, 13.85, z), (x, 17.46 - 0.136 * abs(x), z), 0.138)
                span(p, "titanium", (x, 13.857, z), (x + s * 2.176, 17.164 - 0.136 * abs(x), z), 0.167)
            p.box("iron", (s * 16.744, 7.281, z), (0.643, 14.563, 0.581))
            span(p, "iron", (s * 16.684, 9.467, z), (s * 12.885, 13.673, z), 0.451)
            p.box("darkSteel", (s * 15.074, 10.25, z), (3.61, 0.38, 0.83))
            span(p, "darkSteel", (s * 16.682, 7.169, z), (s * 13.615, 10.288, z), 0.39)
            if i and i < 8:
                for j in range(2):
                    path = [(s * (12.57 - 0.2 * j), 13.493, z + a * 5.959) for a in (0, 0.14, 0.5, 0.86, 1)]
                    sag = [0, 0.442, 1.34 + j * 0.33, 0.44, 0]
                    line(p, "black", [(x, y - s, z1) for (x, y, z1), s in zip(path, sag)], 0.039, 3, 5)


def walls(p, side):
    for j in range(8):
        z = -21 + j * 6
        x = side * 17.56
        p.box("sheet" if j % 2 else "skin", (x, 4.42, z), (0.31, 8.84, 6.018))
        p.box("base", (side * 17.327, 1.105, z), (0.183, 2.21, 5.992))
        for k in range(11):
            p.box("iron", (side * 17.371, 5.717, z - 2.685 + k * 0.533), (0.133, 7.23, 0.071))
        p.box("shadow", (side * 17.18, 4.522, z), (0.32, 0.314, 5.98))
        for y in (2.31, 6.92):
            p.box("oxide", (side * 17.17, y, z), (0.215, 0.167, 6.018))
        for k in range(2):
            p.box("black", (side * 17.158, 6.175, z + (k - 0.5) * 2.575), (0.136, 1.685, 2.316))
            for n in range(7):
                p.box(
                    "titanium",
                    (side * 17.076, 5.536 + 0.205 * n, z + (k - 0.5) * 2.575),
                    (0.091, 0.067, 2.25),
                )
        # Service doors and narrow lightboxes on the lower level.
        p.box("black", (side * 17.029, 1.254, z + 1.534), (0.349, 2.51, 1.559))
        p.box("darkSteel", (side * 16.828, 1.182, z + 1.537), (0.067, 2.368, 1.367))
        p.box("window", (side * 16.776, 1.688, z + 1.531), (0.069, 0.473, 0.527))
        p.box("strip", (side * 16.707, 2.688, z + 1.521), (0.098, 0.123, 1.297))
        for n in range(9):
            p.box("titanium", (side * 16.937, 1.378 + n * 0.176, z - 1.321), (0.34, 0.107, 2.493))
        # Walkways, toe boards, handrail and alternating utility lights.
        for level in (3.57, 7.739):
            p.box("iron", (side * 15.97, level - 0.111, z), (2.35, 0.233, 6.013))
            p.box("titanium", (side * 14.75, level - 0.11, z), (0.16, 0.277, 5.99))
            rail(p, (side * 14.87, level, z - 2.99), (side * 14.87, level, z + 2.99))
            for k in (-1, 1):
                span(
                    p,
                    "darkSteel",
                    (side * 15.09, level - 0.224, z + k * 2.137),
                    (side * 16.901, level - 1.61, z + k * 2.137),
                    0.142,
                )
            p.box("black", (side * 15.215, level - 0.328, z), (0.316, 0.239, 3.861))
            p.box("strip" if j % 4 else "sodium", (side * 15.041, level - 0.389, z), (0.132, 0.122, 3.372))
        if j % 3 == 1:
            stairs(p, side * 14.034, z - 2.81, rise=3.57)
            stairs(p, side * 14.034, z + 2.49, base=3.57, rise=4.169, sign=-1)
            p.box("iron", (side * 14.15, 3.461, z + 2.731), (1.48, 0.214, 1.25))
        if j in (1, 4, 6):
            c = V((side * 16.948, 6.032, z))
            p.cyl("black", c, c - side * X * 0.182, 1.05, n=24)
            p.torus("steel", c - side * X * 0.215, X, 1.04, 0.079, 24, 6)
            for i in range(9):
                a = tau * i / 9
                y = Y * cos(a) + Z * sin(a)
                z1 = Z * cos(a) - Y * sin(a)
                p.prism(
                    "titanium",
                    [
                        c - side * X * 0.196 + r * y + u * z1
                        for r, u in [
                            (0.12, -0.049),
                            (0.519, -0.119),
                            (0.94, -0.457),
                            (0.93, -0.209),
                            (0.25, 0.088),
                        ]
                    ],
                    X * 0.057,
                )
            p.cyl("alloy", c - X * side * 0.16, c - X * side * 0.337, 0.207, n=12)
            for i in range(8):
                span(
                    p,
                    "black",
                    c - X * side * 0.319 - Y * 0.747 + Z * (i - 3.5) * 0.213,
                    c - X * side * 0.319 + Y * 0.747 + Z * (i - 3.5) * 0.213,
                    0.039,
                )
        x = side * 16.34
        z -= 2.917
        p.box("darkSteel", (x, 5.1, z), (0.47, 10.2, 0.813))
        for k in (-1, 1):
            p.box("steel", (x - 0.198 * side, 5.1, z + k * 0.31), (0.167, 10.2, 0.109))
        p.box("signal", (x - 0.335 * side, 0.862, z), (0.189, 1.723, 0.893))
        for i in range(4):
            p.box("black", (x - 0.437 * side, 0.226 + i * 0.39, z), (0.03, 0.201, 0.932), rot=(0.31, 0, 0))
        p.box("warm", (x - 0.281 * side, 3.08, z), (0.142, 0.548, 0.127))
        p.box("strip", (x - 0.28 * side, 6.059, z), (0.157, 2.619, 0.194))


def number(p, center, right, at, scale=1.0):
    # Cut stencil for 04 with actual voids between the strokes.
    n = V(at) * 0.013
    c = V(center)

    def paint(points):
        p.prism("mark", [c + (Y * y + V(right) * x) * scale for x, y in points], n)

    paint([(-2.82, -1.73), (-2.43, -2.1), (-2.043, -2.1), (-2.043, 2.1), (-2.43, 2.1), (-2.82, 1.73)])
    paint([(-1.18, -2.1), (-0.758, -2.1), (-0.381, -1.73), (-0.381, 1.73), (-0.758, 2.1), (-1.18, 2.1)])
    for y in (1.772, -1.772):
        paint([(-1.969, y - 0.325), (-1.259, y - 0.325), (-1.259, y + 0.325), (-1.969, y + 0.325)])
    paint([(0.125, -0.32), (0.96, -0.32), (1.946, 2.1), (1.033, 2.1)])
    paint([(0.126, -0.409), (1.653, -0.409), (1.653, -1.069), (0.126, -1.069)])
    paint([(1.73, 1.255), (2.018, 2.1), (2.557, 2.1), (2.557, -2.1), (1.73, -2.1)])
    paint([(2.626, -1.069), (3.023, -1.069), (3.023, -0.409), (2.626, -0.409)])


def doors(p):
    for front in (True, False):
        side = 1 if front else -1
        z = -23.868 * side
        p.box("sheet", (0, 13.875, z), (36.1, 6.84, 0.372))
        for i in range(33):
            p.box("iron", (-17.496 + i * 1.094, 13.522, z + 0.282 * side), (0.084, 5.9, 0.238))
        for i in range(12):
            x = -16.339 + i * 2.969
            p.box("clerestory", (x, 11.806, z + 0.422 * side), (2.76, 1.711, 0.039))
            for h in (11.43, 12.031):
                p.box("iron", (x, h, z + 0.456 * side), (2.77, 0.073, 0.079))
        p.box("darkSteel", (0, 10.509, z + 0.616 * side), (35.95, 0.636, 1.103))
        for h in (10.19, 10.79):
            p.box("titanium", (0, h, z + 1.137 * side), (35.94, 0.123, 0.198))
        for i in range(6):
            p.box("strip", (-15 + 6 * i, 10.105, z + 1.01 * side), (3.998, 0.081, 0.229))
        ends = [(-18, -14.43), (-1.067, 18)] if front else [(-18, -0.1), (-0.1, 18)]
        for a, b in ends:
            width = b - a
            center = (a + b) / 2
            service_bay(p, side, center, z, width)
            p.box("skin", (center, 5.137, z), (width, 10.274, 0.32))
            for i in range(round(width / 0.369)):
                x = a + 0.167 + i * 0.369
                p.box("rib", (x, 5.44, z + 0.223 * side), (0.087, 9.138, 0.142))
            for y in (0.37, 2.21, 8.722, 9.937):
                p.box("iron", (center, y, z + 0.325 * side), (width, 0.172, 0.24))
            p.box("oxide", (center, 1.91, z + 0.278 * side), (width, 0.41, 0.084))
            p.box("base", (center, 0.825, z + 0.278 * side), (width, 1.519, 0.086))
            for x in (a + 0.3, b - 0.3):
                p.box("darkSteel", (x, 5.095, z + 0.31 * side), (0.556, 10.19, 0.737))
                p.box("strip", (x, 5.791, z + 0.686 * side), (0.117, 6.322, 0.063))
                for i in range(6):
                    p.box(
                        "signal" if i % 2 else "black",
                        (x, 0.278 + 0.43 * i, z + 0.735 * side),
                        (0.473, 0.331, 0.046),
                        rot=(0, 0, 0.175),
                    )
                p.box("warm", (x, 2.815, z + 0.739 * side), (0.217, 0.215, 0.062))
            for j in range(int(width // 2.7)):
                x = a + 1.54 + j * 2.643
                p.box("black", (x, 9.438, z + 0.311 * side), (2.504, 0.898, 0.131))
                for k in (-1, 0, 1):
                    p.box("window", (x + k * 0.789, 9.422, z + 0.397 * side), (0.721, 0.614, 0.054))
        if front:
            access(p)
            number(p, (3.316, 5.726, z + 0.357), X, Z, 1.16)
            p.box("mark", (3.26, 2.982, z + 0.357), (6.87, 0.065, 0.037))
            mark(p, "ASTER", (8.022, 7.432, z + 0.38), X, Y, 0.59, "mark", inset=0)
            for h in (2.79, 3.25):
                p.box("darkSteel", (11.931, h, z + 0.387), (8.139, 0.124, 0.27))
            rail(p, (7.894, 3.376, z + 1.125), (15.98, 3.376, z + 1.125))
            p.box("iron", (11.943, 3.244, z + 0.919), (8.133, 0.234, 0.891))
            for i in range(3):
                p.box("sodium", (8.321 + i * 3.265, 2.891, z + 0.83), (1.61, 0.099, 0.132))
        else:
            number(p, (-6.3, 5.734, z - 0.411), -X, -Z)
            number(p, (6.3, 5.734, z - 0.411), -X, -Z)


def service_bay(p, side, x, z, width):
    """End-frame seals, roller bogies and service feed for each sliding leaf."""
    if width < 4:
        return

    def local(u, h, d):
        return (x + u * side, h, z + d * side)

    span(p, "steel", local(-width / 2, 0.048, 0.494), local(width / 2, 0.048, 0.494), 0.048)
    for s in (-1, 1):
        u = s * (width / 2 - 0.689)
        p.box("black", local(u, 5.168, 0.4), (0.152, 9.819, 0.164))
        span(p, "steel", local(u, 0.591, 0.497), local(u, 9.763, 0.497), 0.041)
        for i in range(9):
            y = 0.748 + i * 1.073
            p.box("titanium", local(u, y, 0.49), (0.219, 0.138, 0.136))
        p.box("iron", local(u - s * 0.502, 0.513, 0.578), (1.071, 0.477, 0.434))
        for v in (u - s * 0.156, u - s * 0.852):
            p.cyl("black", local(v, 0.26, 0.399), local(v, 0.26, 0.815), 0.217, n=14)
            p.cyl("titanium", local(v, 0.26, 0.808), local(v, 0.26, 0.821), 0.148, n=10)
            p.cyl("iron", local(v, 0.26, 0.817), local(v, 0.26, 0.848), 0.085, n=6)
        for v in (0.31, 0.481, 0.652):
            p.box("signal", local(u - s * v, 0.563, 0.801), (0.075, 0.252, 0.023), rot=(0, 0, 0.521))
    # Recessed personnel hatch. The steel roller track passes below its sill.
    u = width * 0.304
    p.box("black", local(u, 1.366, 0.396), (1.624, 2.637, 0.24))
    p.box("oxide", local(u, 1.352, 0.528), (1.378, 2.413, 0.089))
    p.box("iron", local(u, 1.379, 0.579), (1.319, 2.328, 0.04))
    p.box("titanium", local(u, 1.641, 0.634), (0.609, 0.513, 0.075))
    p.box("window", local(u, 1.646, 0.677), (0.511, 0.421, 0.056))
    p.box("black", local(u, 1.037, 0.638), (0.939, 0.083, 0.099))
    p.box("signal", local(u, 1.037, 0.707), (0.794, 0.055, 0.044))
    p.box("steel", local(u, 2.734, 0.713), (1.843, 0.136, 0.709))
    p.box("sodium", local(u, 2.651, 0.785), (0.842, 0.067, 0.106))
    for v in (-0.878, 0.878):
        p.box("iron", local(u + v, 1.344, 0.526), (0.079, 2.563, 0.105))
    for a, b in ((-1.0, -0.238), (0.238, 1.0)):
        span(
            p,
            "darkSteel",
            local(a * width * 0.414, 8.59, 0.397),
            local(b * width * 0.414, 8.59, 0.397),
            0.076,
        )
    u = -width * 0.272
    p.box("shadow", local(u, 1.382, 0.449), (1.379, 1.173, 0.209))
    for i in range(7):
        p.box("titanium", local(u, 0.99 + i * 0.124, 0.573), (1.187, 0.049, 0.135), rot=(0.284, 0, 0))
    p.box("signal", local(u, 2.061, 0.507), (1.416, 0.089, 0.113))


def access(p):
    """Service access down to the gate. Fixed grab rails, cable brackets and steps."""
    z = -23.868
    for x in (7.96, 9.92, 11.955, 13.99, 15.94):
        span(p, "darkSteel", (x, 2.348, z + 0.365), (x, 3.141, z + 1.219), 0.14)
        p.box("steel", (x, 3.341, z + 1.32), (0.145, 0.091, 0.1))
        p.box("iron", (x, 0.513, z + 0.375), (0.187, 0.29, 0.325))
    for s in (-1, 1):
        x = 14.786 + 0.31 * s
        line(
            p,
            "signal",
            [
                (x, 0.137, z + 1.419),
                (x, 3.751, z + 1.419),
                (x, 4.09, z + 1.391),
                (x, 4.125, z + 1.003),
                (x, 3.924, z + 0.947),
            ],
            0.043,
            2,
            6,
        )
        for y in (0.21, 1.672, 3.034):
            span(p, "iron", (x, y, z + 0.457), (x, y, z + 1.395), 0.058)
    for i in range(11):
        y = 0.241 + i * 0.291
        span(p, "titanium", (14.47, y, z + 1.424), (15.103, y, z + 1.424), 0.069)
    # Heavier service runs over the personnel gallery. Short links terminate at the valves.
    for y in (4.825, 5.072):
        p.cyl("oxide", (8.234, y, z + 0.445), (15.661, y, z + 0.445), 0.091, n=8)
        for j in range(6):
            at = 8.259 + j * 1.469
            p.cyl("steel", (at - 0.058, y, z + 0.445), (at + 0.058, y, z + 0.445), 0.104, n=8)
    for x in (9.534, 13.48):
        p.box("iron", (x, 5.141, z + 0.53), (0.418, 1.012, 0.249))
        p.box("titanium", (x, 5.364, z + 0.669), (0.301, 0.396, 0.048))
        p.torus("signal", (x, 4.905, z + 0.735), Z, 0.178, 0.029, 12, 5)
        for n in range(3):
            a = n * tau / 3
            span(
                p,
                "oxide",
                (x, 4.905, z + 0.737),
                (x + 0.18 * sin(a), 4.905 + 0.18 * cos(a), z + 0.737),
                0.031,
            )
    mark(p, "14", (12.972, 7.439, z + 0.42), X, Y, 0.341, "signal", inset=0)
    mark(p, "LIFT", (13.962, 7.439, z + 0.42), X, Y, 0.276, "mark", inset=0)
    for i in range(7):
        p.box("iron", (12.396 + i * 0.027, 7.116, z + 0.421), (0.014, 0.774, 0.073))

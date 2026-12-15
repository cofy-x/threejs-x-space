"""The tidal basin outside the north gate. All fittings share the baked harbour mesh."""

from math import cos, sin
from random import Random

from forge import V, rot
from hangar_structure import span
from vortex_shop import X, Y, Z

TIDE = -0.4375
WHARF = 0.37


def skyline(p):
    # Most of the view through the opening is between x = -57 and -11 at
    # this distance. Keep a valley in the skyline behind the loading boom.
    rng = Random(1927)
    p.box("distant", (-18.9, 1.49, -99.72), (103, 2.98, 3.118))
    p.box("distant", (-32.8, 2.465, -99.72), (14.673, 4.93, 3.613))
    p.box("darkSteel", (-32.8, 5.192, -99.72), (6.13, 0.554, 1.838))
    for x, width, height in (
        (-78, 10, 9),
        (-70, 5, 13),
        (-63, 6, 11),
        (-57, 5.7, 16.3),
        (-52, 3.4, 13.2),
        (-48.3, 3.1, 17.4),
        (-44, 4.9, 10),
        (-38, 6.2, 8.2),
        (-32.7, 4.1, 6.9),
        (-27.3, 5.8, 9.6),
        (-22, 3.8, 12.3),
        (-17.6, 3.7, 16.6),
        (-14.2, 2.6, 14),
        (-10, 4.5, 9.4),
        (-3, 8, 7),
        (5, 6, 9),
        (11, 5, 14),
        (17, 7, 10),
    ):
        z = rng.uniform(-119.1, -105.4)
        p.box("distant", (x, height / 2, z), (width, height, 4.8))
        p.box("distant", (x + width * 0.1, height + 0.39, z - 0.48), (width * 0.61, 0.78, 2.9))
        if height > 15:
            p.box("distant", (x, height + 1.55, z), (0.115, 1.75, 0.115))
            p.box("pilot", (x, height + 2.42, z), (0.14, 0.138, 0.14))
        if height > 12:
            p.box(
                "distant",
                (x - width * 0.348, height * 0.422, z + 2.53),
                (width * 0.378, height * 0.844, 1.536),
            )
            p.box("office", (x - width * 0.349, height * 0.806, z + 3.319), (width * 0.301, 0.181, 0.073))
        for i in range(4, int(height / 1.26) + 1):
            if rng.random() < 0.28:
                continue
            for k in range(int(height > 12) * 2, int(width / 0.72)):
                if rng.random() < 0.474:
                    continue
                mat = rng.choice(("shoreIce", "office", "office", "berth"))
                p.box(
                    mat,
                    (x - width * 0.5 + 0.39 + k * 0.72, i * 1.26 - 0.26, z + 2.413),
                    (rng.uniform(0.225, 0.497), 0.206, 0.054),
                )

    # Sheds, stacks and a bank of low storage tanks on the nearer shore.
    for x, h, width in (
        (-59, 4.7, 18),
        (-44, 5.64, 10),
        (-33, 4.1, 11),
        (-22, 3.3, 9),
        (-4, 4.7, 12),
        (8, 4.1, 11),
        (19, 6.3, 11),
    ):
        z = rng.uniform(-93, -84)
        p.prism(
            "distant",
            [(x + dx * width, y, z) for dx, y in ((-0.5, 0), (-0.5, h), (0, h + 1.1), (0.5, h), (0.5, 0))],
            Z * 7,
        )
        p.box("black", (x, h - 0.224, z + 3.51), (width - 0.275, 0.395, 0.083))
        for i in range(int(width / 0.75)):
            if rng.random() < 0.26:
                p.box(
                    "office", (x - width * 0.5 + 0.5 + i * 0.75, h - 0.213, z + 3.572), (0.52, 0.247, 0.041)
                )
    for x, z, h in ((-40.14, -80, 9.4), (-38.47, -80, 11.7), (-6.42, -83, 8.5)):
        p.cyl("distant", (x, 0, z), (x, h, z), 0.65, 0.34, n=8)
        p.cyl("iron", (x, h - 0.43, z), (x, h, z), 0.429, n=8)
        p.box("pilot", (x, h + 0.069, z), (0.153, 0.15, 0.149))
    for x in (-16.22, -13.13, -10.04):
        p.cyl("distant", (x, 0, -81), (x, 5.68, -81), 1.463, n=12)
        p.cyl("darkSteel", (x, 5.66, -81), (x, 6.1, -81), 1.5, 0.51, n=12)
    p.box("iron", (-13.13, 6.26, -81), (7.2, 0.32, 0.643))
    p.box("portLamp", (-15.7, 6.134, -80.657), (0.245, 0.109, 0.123))


def crane(p, origin, yaw, scale, incline, hoist):
    """Two portal frames carry a luffing lattice jib and travelling block."""
    across = X * cos(yaw) + Z * sin(yaw)
    depth = Z * cos(yaw) - X * sin(yaw)

    def at(x, y, z=0):
        return origin + scale * (x * across + y * Y + z * depth)

    def plate(mat, loc, size):
        p.box(mat, at(*loc), V(size) * scale, rot=(0, -yaw, 0))

    def beam(a, b, w, mat="distant"):
        span(p, mat, at(*a), at(*b), w * scale)

    # Rail trucks, legs with knee bracing and two load paths to the mast.
    for s in (-1, 1):
        x = s * 3.21
        plate("black", (x, 0.321, 0), (0.831, 0.643, 3.129))
        for j in (-1, 1):
            beam((x, 0.488, j * 1.23), (s * 1.459, 7.22, j * 0.96), 0.414)
            beam((s * 2.792, 2.23, j * 1.166), (s * 0.682, 6.961, j * 0.96), 0.154)
            beam((s * 1.459, 7.21, j * 0.96), (-0.372, 13.73, j * 0.58), 0.25)
            beam((-0.372, 13.7, j * 0.58), (-4.28, 8.411, j * 0.769), 0.072, "black")
            for end in (5.04, 10.51):
                beam((-0.372, 13.7, j * 0.58), (end, 8.4 + incline * end, j * 0.769), 0.066, "black")
            plate("iron", (x, 0.543, j * 1.26), (0.924, 0.473, 0.846))
            p.cyl(
                "black", at(x - 0.52, 0.294, j * 1.048), at(x + 0.52, 0.294, j * 1.048), 0.294 * scale, n=10
            )
        beam((x, 0.59, -1.263), (s * 2.019, 5.1, 1.038), 0.149)
        beam((x, 0.59, 1.263), (s * 2.019, 5.1, -1.038), 0.149)
        beam((s * 2.019, 5.1, -1.08), (s * 2.019, 5.1, 1.08), 0.19)
    plate("distant", (0, 6.977, 0), (4.55, 0.426, 3.33))
    plate("darkSteel", (-0.368, 13.723, 0), (0.74, 0.492, 1.66))
    plate("pilot", (-0.368, 14.078, 0), (0.169, 0.229, 0.178))
    plate("distant", (-2.707, 7.692, 0), (3.426, 1.703, 2.773))
    plate("black", (-2.707, 8.627, 0), (3.71, 0.181, 2.963))
    plate("distant", (0.468, 7.864, 1.31), (1.641, 1.42, 1.1))
    plate("iron", (0.468, 8.663, 1.325), (1.843, 0.19, 1.32))
    for i in (-1, 0, 1):
        plate("berth" if i else "office", (0.468 + i * 0.466, 8.034, 1.873), (0.359, 0.435, 0.054))
    for x in (-3.722, -2.966, -2.21):
        plate("office", (x, 7.86, 1.399), (0.579, 0.26, 0.069))
    # Walkway and ladder alongside the drives, with a roof-mounted winch.
    plate("distant", (-2.626, 6.886, 1.596), (4.182, 0.135, 0.914))
    for i in range(6):
        plate("black", (-4.666 + i * 0.813, 7.202, 2), (0.048, 0.608, 0.048))
    plate("black", (-2.638, 7.494, 2), (4.144, 0.054, 0.054))
    for x in (-0.295, 0.295):
        beam((-3.031 + x, 0.983, 1.517), (-1.522 + x, 6.914, 1.517), 0.076)
    for i in (0, 6, 12):
        x, y = -2.977 + i * 0.087, 1.19 + i * 0.342
        beam((x, y, 0.995), (x, y, 1.542), 0.104)
    for i in range(17):
        plate("black", (-2.977 + i * 0.087, 1.19 + i * 0.342, 1.517), (0.58, 0.056, 0.058))
    p.cyl("distant", at(-2.535, 8.86, -0.698), at(-2.535, 8.86, 0.698), 0.416 * scale, n=12)

    # The heel is horizontal. Two offset rows of diagonals run to the tip.
    cuts = [-4.33, -3.269, -2.162, -1.081] + [1.051 * i for i in range(11)]

    def chord(x, top, side):
        return x, 7.522 + max(0, x) * incline + top * 0.884, side * 0.769

    for s in (-1, 1):
        for top in (0, 1):
            size = 0.121 if top else 0.221
            beam(chord(-4.33, top, s), chord(0, top, s), size)
            beam(chord(0, top, s), chord(10.51, top, s), size)
        for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
            beam(chord(a, i % 2, s), chord(b, 1 - i % 2, s), 0.087)
            if i % 2 == 0:
                beam(chord(a, 0, s), chord(a, 1, s), 0.075)
        beam(chord(10.51, 0, s), chord(10.51, 1, s), 0.169)
    for x in cuts[::2]:
        beam(chord(x, 0, -1), chord(x, 0, 1), 0.119)
    for s in (-1, 1):
        p.cyl(
            "black",
            at(10.42, 7.968 + 10.51 * incline, s * 0.688),
            at(10.42, 7.968 + 10.51 * incline, s * 0.919),
            0.297 * scale,
            n=10,
        )
    plate("pilot", (10.51, 8.521 + 10.51 * incline, 0), (0.133, 0.17, 0.171))
    plate("shoreIce", (1.156, 6.736, 1.47), (0.366, 0.095, 0.164))
    plate("portLamp", (-1.899, 6.735, 1.47), (0.357, 0.106, 0.159))
    # Two falls run to either side of a suspended container spreader.
    t = 7.265 + hoist * incline
    plate("black", (hoist, t, 0), (1.427, 0.512, 2.076))
    plate("berth", (hoist, t - 0.243, 0.95), (0.384, 0.14, 0.243))
    for s in (-1, 1):
        for j in (-1, 1):
            beam((hoist + s * 0.55, t, j * 0.742), (hoist + s * 0.282, t - 2.67, j * 0.493), 0.042, "black")
        plate("black", (hoist + s * 1.032, t - 2.798, 0), (0.233, 0.209, 1.733))
    plate("iron", (hoist, t - 2.693, 0), (2.276, 0.244, 1.7))
    plate("darkSteel", (hoist, t - 2.475, 0), (0.823, 0.31, 1.319))


def pier(p):
    p.box("black", (-11, -0.824, -81.5), (114, 2.05, 43))
    p.box("darkSteel", (-11, 0.275, -81.5), (114, 0.19, 43.14))
    p.box("iron", (-11, 0.078, -59.924), (114, 0.201, 0.364))
    for i in range(26):
        x = -48.2 + 2.47 * i
        p.box("black", (x, -0.17, -59.68), (0.547, 1.046, 0.428))
        if i % 3 == 1:
            p.box("office", (x, 0.257, -59.449), (0.232, 0.103, 0.071))
    # The spacing of the lamps also determines their reflected positions.
    for i in range(7):
        x = -37.6 + i * 8.4
        p.box("distant", (x, 2.469, -60.316), (0.121, 4.21, 0.124))
        p.box("black", (x, 4.54, -60.014), (0.204, 0.16, 0.864))
        p.box("portLamp", (x, 4.464, -59.66), (0.366, 0.143, 0.266))
        p.box("iron", (x, 4.602, -59.676), (0.439, 0.151, 0.341))
        p.box("black", (x, 0.92, -60.329), (0.298, 1.127, 0.325))
        span(p, "black", (x, 4.132, -60.316), (x, 4.51, -59.734), 0.065)
        p.box("darkSteel", (x + 0.953, 0.626, -60.177), (0.513, 0.51, 0.412))
        p.box("shoreIce", (x + 0.953, 0.792, -59.969), (0.186, 0.091, 0.07))
    # A few short container stacks leave a clear gap on the waterline.
    for x, count in ((-42.7, 1), (-36.41, 2), (-30.13, 1), (-4.37, 1), (2.14, 2)):
        for j in range(count):
            y = WHARF + 1.179 + j * 2.363
            p.box("distant" if j else "black", (x, y, -70.12), (6.114, 2.354, 2.512))
            for i in range(12):
                p.box("iron", (x - 2.882 + i * 0.52, y, -68.863), (0.084, 2.343, 0.061))
    crane(p, V((-25.92, WHARF, -63.59)), 0.373, 1.08, 0.318, 6.77)
    crane(p, V((-8.461, WHARF, -65.14)), 0.661, 0.834, 0.751, 5.143)
    crane(p, V((-45.13, WHARF, -76.51)), 0.186, 0.791, 0.128, 3.974)


def launch(p):
    """A ten-metre pilot boat with a high bow, raked glass and a low aft deck."""
    first = len(p.shapes)
    # Hull stations define length, half beam and the height of the sheer.
    sections = [
        (-6.46, 0.143, 1.132),
        (-5.174, 1.139, 1.012),
        (-3.681, 1.593, 0.84),
        (-1.75, 1.817, 0.724),
        (1.792, 1.801, 0.638),
        (4.96, 1.686, 0.594),
        (5.46, 1.373, 0.59),
    ]
    p.loft(
        "distant",
        [
            [
                (u + du, y, sign * width * k)
                for du, y, k, sign in (
                    (0.543, -1.19, 0.612, -1),
                    (0.543, -1.19, 0.612, 1),
                    (0.117, -0.144, 0.962, 1),
                    (0, top - 0.206, 1, 1),
                    (0, top, 0.969, 1),
                    (0, top, 0.969, -1),
                    (0, top - 0.206, 1, -1),
                    (0.117, -0.144, 0.962, -1),
                )
            ]
            for u, width, top in sections
        ],
    )
    for side in (-1, 1):
        for i, (a, b) in enumerate(zip(sections, sections[1:])):
            u, w, h = a
            v, t, g = b
            span(p, "rubber", (u, h - 0.171, side * w), (v, g - 0.171, side * t), 0.147)
            span(p, "railPaint", (u, h, side * w * 0.966), (v, g, side * t * 0.966), 0.071)
            if i < 3:
                span(p, "iron", (u, h + 0.583, side * w * 0.911), (v, g + 0.583, side * t * 0.911), 0.058)
                span(p, "iron", (u, h - 0.022, side * w * 0.911), (u, h + 0.583, side * w * 0.911), 0.061)
        for i in range(5):
            p.box("iron", (1.829 + i * 0.756, 0.979, side * 1.499), (0.049, 0.796, 0.049))
        p.box("iron", (3.337, 1.351, side * 1.499), (3.145, 0.07, 0.07))
    for u, t in ((-3.592, 1.593), (-2.13, 1.776), (1.24, 1.801), (3.639, 1.73)):
        p.torus("black", (u, 0.183, t + 0.105), Z, 0.298, 0.102, 10, 5)
    p.box("darkSteel", (-0.741, 1.042, 0), (4.813, 1.057, 2.827))
    p.prism(
        "iron",
        [(u, h, 0) for u, h in ((-2.489, 1.476), (-2.74, 2.669), (1.148, 2.669), (1.475, 1.476))],
        Z * 2.676,
    )
    p.box("ink", (-0.787, 2.71, 0), (4.238, 0.192, 3.13))
    p.box("railPaint", (-0.781, 2.827, 0), (4.216, 0.044, 3.089))
    p.box("railPaint", (-0.772, 1.639, 1.36), (3.442, 0.069, 0.071))
    for i in range(5):
        p.box(
            ("office", "window", "shoreIce", "office", "window")[i],
            (-2.201 + i * 0.681, 2.199, 1.34),
            (0.526, 0.436, 0.071),
        )
    for i in (-1, 0, 1):
        p.box(
            "office" if i else "window", (-2.65, 2.168, i * 0.816), (0.058, 0.55, 0.697), rot=(0, 0, 0.207)
        )
    for side in (-1, 1):
        p.box("black", (1.915, 1.567, side * 0.878), (0.416, 2.065, 0.566), rot=(0, 0, -0.166))
        p.box("iron", (2.082, 2.597, side * 0.878), (0.526, 0.136, 0.654))
        span(p, "black", (-0.66, 4.042, 0.03), (-0.253, 2.801, side * 0.71), 0.043)
    p.cyl("black", (-0.794, 2.745, 0), (-0.591, 4.551, 0), 0.097, 0.048, n=6)
    p.box("iron", (-0.694, 3.561, 0), (1.425, 0.088, 0.093))
    p.box("black", (-0.448, 4.019, 0), (0.944, 0.089, 0.078))
    p.cyl("iron", (0.427, 2.823, 0.068), (0.427, 3.102, 0.068), 0.132, n=8)
    p.box("darkSteel", (0.427, 3.105, 0.068), (0.849, 0.121, 0.24))
    p.box("berth", (-0.591, 4.584, 0), (0.143, 0.133, 0.148))
    p.box("pilot", (-2.51, 2.859, 1.375), (0.164, 0.13, 0.133))
    p.box("shoreIce", (-4.936, 1.061, 0), (0.227, 0.147, 0.315))
    p.box("darkSteel", (3.15, 0.929, 0), (0.932, 0.72, 1.528))
    # Turn the bow into the basin, clear of the quay's vertical fenders.
    turn = rot(y=0.53)
    for _, points, *_ in p.shapes[first:]:
        for i, point in enumerate(points):
            points[i] = V((-11.493, TIDE, -54.538)) + turn @ ((point - Y * TIDE) * 0.827)


def seaport(p):
    p.rig.swatches.update(
        {
            "office": ["#c6b694", 0.07, 0.53, 0.07, 1.674],
            "shoreIce": ["#96c5e6", 0.1, 0.39, 0.05, 1.683],
            "portLamp": ["#ffae52", 0.1, 0.44, 0.09, 3.84],
            "berth": ["#fcc688", 0.1, 0.42, 0.07, 1.58],
            "pilot": ["#ff3524", 0.1, 0.44, 0.08, 2.95],
            "railPaint": ["#91aabf", 0.09, 0.41, 0.18, 0.821],
        }
    )
    # The waterline falls on the exporter's position grid.
    p.box("water", (-13, TIDE - 0.25, -43.5), (118, 0.5, 39))
    p.box("darkSteel", (-9, -0.304, -25.94), (46, 0.52, 4.12))
    p.box("iron", (-9, -0.133, -28.078), (46, 0.185, 0.226))
    for x in (-14.173, -1.43):
        p.cyl("black", (x, -0.06, -27.331), (x, 0.388, -27.331), 0.179, n=10)
        p.cyl("iron", (x, 0.388, -27.331), (x, 0.476, -27.331), 0.24, n=10)
        p.box("portLamp", (x, 0.462, -27.136), (0.173, 0.096, 0.088))
    skyline(p)
    pier(p)
    launch(p)

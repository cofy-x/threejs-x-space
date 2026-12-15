"""Outer surfaces of the VX-01, drawn in the parked vehicle station frame."""

from math import cos, pi, sin

from forge import V, ease
from vortex import motion
from vortex_shop import X, Y, Z, band, crest, curve, flange, line, shell, socket, stamp
from vortex_wheels import brake, wheel


def arch(p, rear):
    z0, h, f, w = (-1.537, 0.433, 0.466, 1.194) if rear else (1.508, 0.408, 0.439, 1.159)
    # Radial wheelhouse. Each section rolls over a defined outer shoulder,
    # then flattens and sweeps inboard to the engine cover / bonnet cut.
    rows, liner, lip = [], [], []
    for i in range(37):
        a = (-0.165 + 1.33 * i / 36) * pi
        sn, cs = sin(a), cos(a)
        top = max(sn, 0)
        oy, oz = h + f * sn, z0 + f * cs
        x = w - 0.032 * cs * cs
        points = [
            (x - 0.005, oy, oz),
            (x + 0.002, oy + 0.016 * sn, oz + 0.016 * cs),
            (x - 0.002, oy + 0.033 * sn, oz + 0.036 * cs),
            (x - 0.025, oy + 0.061 * sn, oz + 0.063 * cs),
            (x - 0.075, oy + 0.084 * sn, oz + 0.083 * cs),
            (x - 0.135, oy + 0.093 * sn, oz + 0.092 * cs),
            (x - 0.242, oy + 0.088 * sn, oz + 0.09 * cs),
            (0.731, oy + 0.036 * sn, oz + 0.09 * cs),
            (0.618, oy + 0.01 * sn - 0.062 * top, oz + 0.071 * cs),
            (0.603, oy - 0.041 * sn - 0.091 * top, oz + 0.061 * cs),
        ]
        inside = [
            (0.616, oy - 0.021 * sn - 0.016 * top, oz + 0.039 * cs),
            (0.732, oy + 0.008 * sn, oz + 0.012 * cs),
            (x - 0.242, oy - 0.003 * sn, oz + 0.002 * cs),
            (x - 0.09, oy - 0.004 * sn, oz - 0.004 * cs),
            (x - 0.024, oy - 0.005 * sn, oz - 0.004 * cs),
        ]
        # Leave a throat for the upper arm on the trailing side. The rear
        # wheelhouse keeps a deeper return to meet the diffuser cassette.
        aft = ease(0.475, 0.869, -cs) if not rear else 0
        fore = ease(0.54, 0.87, cs) if not rear else 0
        inset = 0.287 * aft + 0.192 * fore

        def narrow(hit):
            xx, yy, zz = hit
            return (xx + inset * max(0, (1.084 - xx) / 0.481), yy, zz)

        rows.append([narrow(v) for v in points + inside])
        lip.append((x - 0.001, oy + 0.009 * sn, oz + 0.009 * cs))
        liner.append(
            [
                (0.716 + 0.205 * aft + 0.137 * fore, h + (f - 0.007) * sn, z0 + (f - 0.007) * cs),
                (x - 0.009, h + (f - 0.007) * sn, z0 + (f - 0.007) * cs),
            ]
        )
    p.loft("paint", rows, smooth=True)
    shell(p, "rubber", liner, (-0.005, 0.005, 0.002), 0, steps=1)
    line(p, "carbon", lip, 0.009, 1)
    # Cooling slots in the top of each fender, with a small extraction blade.
    for i in range(5):
        t = (0.623 + i * 0.036 if not rear else 0.359 + i * 0.036) * pi
        pts = []
        for x, offset, extra in [
            (0.831, 0.07, 0),
            (0.909, 0.09, 0.009),
            (1.018, 0.095, 0.016),
            (1.067, 0.086, 0.018),
        ]:
            pts.append(
                (x, h + (f + offset + 0.009) * sin(t + extra), z0 + (f + offset + 0.009) * cos(t + extra))
            )
        shell(
            p,
            "black",
            [[v, V(v) + V((0, 0.035 * cos(t), -0.035 * sin(t)))] for v in pts],
            (0, -0.016, 0),
            0.001,
            2,
        )
        line(p, "titanium", pts, 0.005, 2, 5)
    # A thin flying vane reminds the viewer where the arch came from on the shoulder.
    if rear:
        shell(
            p,
            "panel",
            [
                [(0.607, 0.803, -1.122), (0.712, 0.859, -1.096), (0.775, 0.891, -1.207)],
                [(0.598, 0.887, -1.422), (0.742, 0.934, -1.326), (0.784, 0.946, -1.407)],
                [(0.566, 0.817, -1.925), (0.721, 0.852, -1.691), (0.799, 0.927, -1.691)],
                [(0.553, 0.751, -2.207), (0.665, 0.772, -1.988), (0.756, 0.816, -1.931)],
            ],
            (0, -0.043, 0),
            0.006,
        )
    if not rear:
        # A short swept cooling outlet bridges the camber slot at the sill.
        shell(
            p,
            "paint",
            [
                [
                    (0.796, 0.715, 1.011),
                    (0.865, 0.717, 1.019),
                    (1.003, 0.681, 1.049),
                    (1.091, 0.674, 1.106),
                ],
                [(0.907, 0.621, 1.039), (0.953, 0.644, 1.049), (1.081, 0.583, 1.0), (1.125, 0.568, 1.043)],
                [(0.942, 0.409, 0.99), (1.058, 0.381, 0.973), (1.107, 0.344, 0.98), (1.115, 0.35, 1.023)],
                [(0.984, 0.179, 0.931), (1.086, 0.141, 0.969), (1.11, 0.169, 1.044), (1.112, 0.211, 1.083)],
            ],
            (-0.041, 0, 0),
            0.004,
            3,
        )
        line(p, "black", [(1.114, 0.241, 1.021), (1.135, 0.423, 0.997), (1.125, 0.579, 1.009)], 0.014)
    # Caliper service screws.
    for a in (0.105, 0.33, 0.68, 0.895):
        angle = a * pi
        p.bolt(
            (
                w - 0.033 * cos(angle) ** 2 + 0.003,
                h + (f + 0.021) * sin(angle),
                z0 + (f + 0.021) * cos(angle),
            ),
            X,
            0.007,
        )


def carrier(p, rear):
    # Inboard fork on a splined collar. The knuckle stays inside the brake
    # bell while the tyre spins and the fairing sweeps around the axle.

    angle = 0.687 if rear else 0.493
    normal = Y * cos(angle) + Z * sin(angle)
    tangent = -Y * sin(angle) + Z * cos(angle)
    rim = 0.311 if rear else 0.235
    rise = 0.476 if rear else 0.451
    band(p, "steel", (-0.134, 0, 0), X, 0.138, 0.036, 0.038, 24)
    band(p, "accent", (-0.144, 0, 0), X, 0.142, 0.016, 0.009, 24)
    rows = []
    for y, x, span, half in [
        (0.099, 0.126, 0.018, 0.046),
        (0.176, 0.144, 0.018, 0.06),
        (0.244, rim, 0.024, 0.071),
        (0.347, rim, 0.022, 0.054),
        (rise, rim, 0.03, 0.068),
    ]:
        rows.append(
            [
                normal * y - X * (x + dx) + tangent * dz
                for dx, dz in [
                    (-span, -half + 0.009),
                    (-span + 0.009, -half),
                    (span - 0.009, -half),
                    (span, -half + 0.009),
                    (span, half - 0.009),
                    (span - 0.009, half),
                    (-span + 0.009, half),
                    (-span, half - 0.009),
                ]
            ]
        )
    p.loft("iron", rows, 0.004, 1)
    p.cyl(
        "titanium",
        normal * 0.347 - X * (rim + 0.031),
        normal * 0.347 - X * (rim - 0.026),
        0.035,
        n=12,
        bevel=0.003,
    )
    for y in (0.274, 0.347, rise - 0.054):
        socket(p, normal * y - X * (rim + 0.031), -X, 0.012, 0.019)
    for s in (-1, 1):
        a = normal * (rise - 0.073) - X * rim + tangent * (s * 0.041)
        p.cyl("steel", a, a + normal * 0.092, 0.015, n=10)


def lamp(p):
    # Retain each mounting cup behind the LED rows.
    p.trim_limit = 0.041
    # A blunt splitter, a pinched waist at the inlet and a rising outer fender.
    # Each row starts at the inner cheek and returns toward the tyre.
    p.loft(
        "paint",
        [
            [(x, y, z) for x, y, z in section]
            for section in [
                [
                    (0.249, 0.479, 2.408),
                    (0.516, 0.472, 2.433),
                    (0.913, 0.505, 2.369),
                    (1.102, 0.559, 2.275),
                    (1.119, 0.526, 2.255),
                    (1.098, 0.368, 2.24),
                    (0.991, 0.374, 2.291),
                    (0.611, 0.365, 2.352),
                    (0.282, 0.356, 2.357),
                ],
                [
                    (0.217, 0.597, 2.27),
                    (0.536, 0.588, 2.292),
                    (0.928, 0.627, 2.228),
                    (1.109, 0.656, 2.171),
                    (1.126, 0.601, 2.119),
                    (1.111, 0.377, 2.111),
                    (0.984, 0.347, 2.153),
                    (0.609, 0.374, 2.222),
                    (0.261, 0.381, 2.233),
                ],
                [
                    (0.168, 0.697, 2.034),
                    (0.563, 0.707, 2.062),
                    (0.911, 0.768, 2.013),
                    (1.093, 0.731, 1.976),
                    (1.121, 0.591, 1.946),
                    (1.091, 0.453, 2.031),
                    (0.981, 0.435, 2.038),
                    (0.58, 0.388, 2.059),
                    (0.181, 0.409, 2.067),
                ],
            ]
        ],
        0.014,
        3,
        True,
    )
    # Three-dimensional lamp recess, chips, specular cover and kinked running light.
    paths = [
        (0.366, 0.481, 2.446),
        (0.495, 0.477, 2.472),
        (0.701, 0.485, 2.457),
        (0.911, 0.52, 2.401),
        (1.013, 0.586, 2.331),
        (1.087, 0.654, 2.213),
    ]
    shell(
        p,
        "black",
        [
            [
                V(v) + V((0, 0.031, -0.022)),
                V(v) + V((0, 0.001, 0.009)),
                V(v) + V((0, -0.062, 0.006)),
                V(v) + V((0, -0.094, -0.008)),
            ]
            for v in paths
        ],
        (0, 0, -0.054),
        0.005,
        3,
    )
    path = curve(paths, 3)
    line(p, "accent", [(x, y + 0.008, z + 0.013) for x, y, z in path], 0.018, 1)
    line(p, "light", [(x, y + 0.011, z + 0.022) for x, y, z in path], 0.0108, 1)
    line(p, "light", [(x, y - 0.064, z + 0.017) for x, y, z in path[2:12]], 0.0054, 1)
    for i in (3, 5, 7, 9, 11, 13):
        x, y, z = path[i]
        c = V((x, y - 0.028, z + 0.014))
        p.cyl("steel", c - 0.005 * Z, c + 0.005 * Z, 0.024, n=12, bevel=0.002)
        p.cyl("window", c + 0.005 * Z, c + 0.009 * Z, 0.018, n=12)
        p.cyl("led", c + 0.009 * Z, c + 0.014 * Z, 0.011, n=12)
        p.cyl("lens", c + 0.014 * Z, c + 0.016 * Z, 0.015, n=12)
    shell(
        p,
        "lens",
        [
            [
                V(v) + V((0, 0.031, 0.001)),
                V(v) + V((0, 0.012, 0.038)),
                V(v) + V((0, -0.042, 0.039)),
                V(v) + V((0, -0.079, 0.022)),
            ]
            for v in paths
        ],
        (0, 0, -0.005),
        0,
        4,
    )
    for a, b in zip(path[10:15], path[11:16]):
        here = V((0, -0.039, 0.021))
        p.cyl("warning", a.lerp(b, 0.09) + here, a.lerp(b, 0.82) + here, 0.006, n=6)
    # The front face is an actual inlet with a recessed radiator and angled blades.
    p.prism(
        "iron",
        [(0.252, 0.403, 2.151), (0.998, 0.446, 2.151), (1.068, 0.144, 2.151), (0.427, 0.151, 2.151)],
        (0, 0, 0.068),
        0.011,
    )
    p.box("ink", (0.69, 0.264, 2.189), (0.643, 0.225, 0.016), 0.007)
    for i in range(23):
        x = 0.384 + i * 0.028
        p.box("titanium", (x, 0.269, 2.204), (0.006, 0.216, 0.018), 0.001, (0, 0.24, 0.068), 1)
    for i in range(7):
        p.box("black", (0.704, 0.18 + i * 0.028, 2.216), (0.618, 0.005, 0.008))
    for i in range(4):
        y = 0.166 + i * 0.051
        line(
            p,
            "iron",
            [(0.425, y - 0.033, 2.362), (0.683, y - 0.012, 2.351), (1.014, y + 0.011, 2.314)],
            0.006,
            2,
            6,
        )
        p.prism(
            "carbon",
            [
                (0.375 - 0.021 * i, y, 2.277),
                (0.765, y + 0.022, 2.264),
                (1.057, y + 0.058, 2.18),
                (1.014, y + 0.013, 2.314),
                (0.422, y - 0.031, 2.363),
            ],
            (0, 0.013, 0),
            0.003,
            1,
        )
    shell(
        p,
        "paint",
        [
            [(1.031, 0.145, 2.259), (1.153, 0.164, 2.221), (1.159, 0.236, 2.032)],
            [(1.026, 0.272, 2.329), (1.137, 0.324, 2.252), (1.143, 0.421, 2.031)],
            [(1.051, 0.435, 2.326), (1.138, 0.47, 2.209), (1.139, 0.544, 2.018)],
        ],
        (-0.037, 0, -0.023),
        0.009,
    )
    shell(
        p,
        "carbon",
        [
            [(0.297, 0.103, 2.552), (0.312, 0.135, 2.49), (0.29, 0.186, 2.154)],
            [(0.701, 0.104, 2.512), (0.669, 0.129, 2.436), (0.644, 0.145, 2.103)],
            [(1.024, 0.115, 2.402), (1.007, 0.128, 2.317), (0.999, 0.164, 2.07)],
            [(1.166, 0.146, 2.247), (1.167, 0.163, 2.17), (1.163, 0.18, 1.986)],
        ],
        (0, -0.033, 0),
        0.006,
    )
    shell(
        p,
        "panel",
        [
            [(0.232, 0.52, 2.36), (0.362, 0.417, 2.459), (0.356, 0.37, 2.491)],
            [(0.228, 0.403, 2.306), (0.318, 0.278, 2.382), (0.392, 0.263, 2.47)],
            [(0.258, 0.184, 2.194), (0.393, 0.168, 2.317), (0.507, 0.126, 2.447)],
        ],
        (0.039, 0, -0.039),
        0.006,
    )
    line(
        p,
        "accent",
        [(0.515, 0.108, 2.54), (0.798, 0.11, 2.486), (1.027, 0.127, 2.396), (1.157, 0.157, 2.259)],
        0.0075,
    )
    for i in range(2):
        y = 0.225 + i * 0.072
        p.prism(
            "carbon",
            [
                (1.131, y, 2.285),
                (1.191, y + 0.011, 2.24),
                (1.184, y + 0.097, 2.021),
                (1.121, y + 0.067, 2.11),
            ],
            (0, 0.014, 0),
            0.004,
        )
    for x, z in [(0.486, 2.44), (0.872, 2.376), (1.093, 2.229)]:
        socket(p, (x, 0.14, z), Y, 0.008, 0.031)


def hood(p):
    # Side skins crown over the folded sensor. The central groove is the split.
    shell(
        p,
        "paint",
        [
            [(0.005, 0.72, 0.931), (0.167, 0.731, 0.941), (0.434, 0.738, 0.938), (0.581, 0.727, 0.937)],
            [(0.005, 0.776, 1.216), (0.191, 0.779, 1.218), (0.416, 0.793, 1.191), (0.59, 0.782, 1.2)],
            [(0.005, 0.798, 1.564), (0.203, 0.805, 1.526), (0.401, 0.784, 1.496), (0.588, 0.763, 1.508)],
            [(0.005, 0.743, 1.883), (0.239, 0.755, 1.836), (0.423, 0.745, 1.803), (0.575, 0.722, 1.868)],
            [(0.005, 0.674, 2.073), (0.192, 0.702, 2.041), (0.394, 0.72, 2.035), (0.555, 0.716, 2.044)],
        ],
        (0, -0.054, 0),
        0.007,
        4,
        2,
    )
    shell(
        p,
        "carbon",
        [
            [(0.379, 0.788, 1.266), (0.474, 0.795, 1.19), (0.55, 0.787, 1.187)],
            [(0.376, 0.796, 1.493), (0.47, 0.794, 1.415), (0.528, 0.777, 1.355)],
            [(0.421, 0.759, 1.753), (0.456, 0.755, 1.73), (0.472, 0.753, 1.696)],
        ],
        (0, -0.019, 0),
        0.003,
        4,
    )
    for j in range(5):
        z = 1.259 + j * 0.082
        y = 0.795 - j * j * 0.0016
        line(
            p, "titanium", [(0.404 + 0.007 * j, y, z), (0.541 - 0.016 * j, y - 0.008, z - 0.059)], 0.006, 1
        )
    line(
        p,
        "black",
        [(0.016, 0.718, 1.017), (0.016, 0.758, 1.38), (0.016, 0.735, 1.846), (0.016, 0.683, 2.03)],
        0.014,
    )
    for z, y in [(1.059, 0.761), (1.909, 0.742)]:
        p.bolt((0.248, y, z), Y, 0.013, "titanium")
    # Inner pressed reinforcing rib and the roll-axis drive.
    p.prism(
        "iron",
        [(0.092, 0.676, 1.071), (0.42, 0.679, 1.109), (0.47, 0.676, 1.85), (0.178, 0.676, 1.901)],
        (0, 0.02, 0),
        0.008,
    )
    # Hinge the inboard corner across the dashboard. The drive stays
    # aft of the rolling blade and leaves the head cradle free.
    p.cyl("steel", (0.085, 0.699, 0.927), (0.178, 0.699, 0.927), 0.024, n=12, bevel=0.003)
    p.cyl("steel", (0.472, 0.666, 1.238), (0.472, 0.666, 1.678), 0.039, n=12)


def nose(p):
    # The cheeks of the two intakes slide past this narrow, separate centre spine.
    shell(
        p,
        "panel",
        [
            [
                (-w, y - 0.009, z - 0.029),
                (-w * 0.6, y, z),
                (0, y + 0.017, z + 0.012),
                (w * 0.6, y, z),
                (w, y - 0.009, z - 0.029),
            ]
            for y, z, w in [
                (0.692, 2.081, 0.152),
                (0.594, 2.284, 0.184),
                (0.477, 2.455, 0.219),
                (0.39, 2.489, 0.224),
            ]
        ],
        (0, -0.053, -0.029),
        0.007,
        4,
    )
    p.prism(
        "black",
        [(-0.194, 0.375, 2.266), (0.194, 0.375, 2.266), (0.228, 0.119, 2.266), (-0.228, 0.119, 2.266)],
        (0, 0, 0.1),
        0.012,
    )
    # The intake crown seats on the radiator crosspiece. The side webs
    # form a clevis around the centre intake instead of covering the fins.
    for s in (-1, 1):
        p.prism(
            "iron",
            [
                (s * 0.13, 0.317, 2.236),
                (s * 0.13, 0.32, 2.304),
                (s * 0.13, 0.466, 2.422),
                (s * 0.13, 0.534, 2.315),
                (s * 0.13, 0.469, 2.239),
            ],
            (0.037, 0, 0),
            0.007,
        )
        p.cyl("alloy", (s * 0.13, 0.36, 2.277), (s * 0.13, 0.512, 2.346), 0.022, n=12, bevel=0.002)
        p.cyl("steel", (s * 0.144, 0.147, 2.258), (s * 0.144, 0.147, 2.193), 0.031, n=12, bevel=0.003)
    for i in range(-6, 7):
        p.box("titanium", (i * 0.029, 0.257, 2.325), (0.009, 0.228, 0.022), 0.003, (0.42, 0, 0), 1)
    for i in range(5):
        p.box("black", (0, 0.168 + i * 0.041, 2.315 + i * 0.019), (0.384, 0.015, 0.045), 0.003, segments=1)
    p.prism(
        "carbon",
        [(-0.285, 0.095, 2.563), (0.285, 0.095, 2.563), (0.253, 0.156, 2.137), (-0.253, 0.156, 2.137)],
        (0, 0.044, 0),
        0.008,
    )
    line(p, "titanium", [(-0.214, 0.392, 2.49), (0, 0.431, 2.512), (0.214, 0.392, 2.49)], 0.016)
    crest(p, (0, 0.582, 2.346), X, V((0, 0.499, -0.867)), 0.134, 0.011)
    p.cyl("steel", (0, 0.266, 2.358), (0, 0.266, 2.391), 0.065, n=24, bevel=0.007)
    p.cyl("window", (0, 0.266, 2.393), (0, 0.266, 2.406), 0.048, n=24)
    p.cyl("light", (0, 0.266, 2.403), (0, 0.266, 2.409), 0.021, n=12)


def finish(p):
    from vortex_glass import cockpit, corner, door, glazing, hatch, sill, stop

    motion(p, 0)
    stamp(p["canopy"], glazing, parked=True)
    # Seat the roof lift ram and door drive on the same roll hoop. The
    # casting follows the canopy while the bucket seats stay with the tub.
    roof = p["canopy"]
    for s in (-1, 1):
        line(
            roof,
            "titanium",
            [
                (0.512 * s, 0.04, 0.096),
                (0.496 * s, 0.206, 0.052),
                (0.511 * s, 0.405, 0.016),
                (0.547 * s, 0.523, 0.024),
            ],
            0.034,
            3,
            10,
        )
        roof.cyl("black", (0.512 * s, 0.04, 0.096), (0.554 * s, 0.009, -0.342), 0.027, n=10)
        roof.cyl("iron", (0.554 * s, 0.009, -0.342), (0.508 * s, 0.41, 0.012), 0.022, n=10)
        flange(roof, (0.475 * s, 0.04, 0.096), s * X, 0.058, 0.061, "iron", 4, 14)
        flange(roof, (0.47 * s, 0.206, 0.052), s * X, 0.049, 0.04, "steel", 3, 12)
    stamp(p["tub"], cockpit, parked=True)
    stamp(p["hatch"], hatch, parked=True)
    from vortex_cooling import impeller, pack

    pack(p["hatch"])
    stamp(p["nose"], nose, parked=True)
    for s in (-1, 1):
        tag = "_l" if s > 0 else "_r"

        def body(key, shape, *args):
            stamp(p[key + tag], shape, *args, parked=True, mirror=s < 0)

        for rear, w, hub, cover in [(False, "front", "hub", "fender"), (True, "rear", "bogie", "haunch")]:
            stamp(p[w + tag], wheel, rear, mirror=s < 0)
            stamp(p[hub + tag], brake, rear, mirror=s < 0)
            body(cover, arch, rear)
        impeller(p["blower" + tag], s)
        body("lamp", lamp)
        for _, vertices, *_ in p["lamp" + tag].shapes:
            for v in vertices:
                if v.z < -0.087:
                    v.z += (0.023 + 0.042 * max(0.0, min(1.0, (s * v.x + 0.18) * 6))) * min(
                        1.0, (-v.z - 0.087) / 0.088
                    )
        body("hood", hood)
        for _, vertices, *_ in p["hood" + tag].shapes:
            for v in vertices:
                # Follow the wedge on the centre spine and leave a shut line.
                offset = max(0.0, min(1.0, (v.z - 0.25) * 3))
                v.z -= max(0.021, 0.057 - 0.122 * abs(s * v.x + 0.294)) * offset
        body("haunch", corner)
        # Clear the tyre shoulders on both the lower return of the quarter
        # panel and the inboard lip as the bearing rolls into the calf.
        for _, vertices, *_ in p["haunch" + tag].shapes:
            for v in vertices:
                if s * v.x > -0.26:
                    f = max(1.0, 0.448 / max(1.0e-8, (v.y * v.y + v.z * v.z) ** 0.5))
                    v.y *= f
                    v.z *= f
        stamp(p["haunch" + tag], carrier, True, mirror=s < 0)
        stamp(p["fender" + tag], carrier, False, mirror=s < 0)
        body("heel", stop)
        body("door", door)
        body("sill", sill)
    import vortex_frame
    import vortex_legs

    vortex_frame.build(p)
    vortex_legs.build(p)
    import vortex_arms

    vortex_arms.build(p)
    import vortex_mask

    vortex_mask.build(p)

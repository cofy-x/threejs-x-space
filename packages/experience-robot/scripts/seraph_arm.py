"""Split flight-deck nose, dorsal air scoops, wrist slides and manipulators."""

from forge import V
from seraph import HUMERUS, ULNA, shoulders
from seraph_parts import ORIGIN, X, Y, Z, hose, housing, journal, machined, serial


def skin(part, s, mat, rows, profile, bevel=0.008, smooth=True):
    """Cut matched fairings in the common aircraft frame, then freeze them
    in their respective moving joint frames. No target hull is exported."""

    def ring(z, left, right, base, height):
        return [part.local((s * (left + u * (right - left)), base + v * height, z)) for u, v in profile]

    part.loft(mat, [ring(*row) for row in rows], bevel, 2, smooth)


def socket(a):
    s, p = a.s, a.socket
    # Sliding yoke reaches out from the deck before the upper arm can turn.
    p.cyl("titanium", (-s * 0.485, 0, 0), ORIGIN, 0.138, 0.102, 16, 0.006)
    p.cyl("chrome", (-s * 0.443, 0.063, 0.069), (-s * 0.2, 0.063, 0.069), 0.071, n=12)
    p.cyl("chrome", (-s * 0.443, -0.061, 0.07), (-s * 0.2, -0.061, 0.07), 0.065, n=12)
    p.cyl("accent", (-s * 0.343, 0, 0), (-s * 0.292, 0, 0), 0.151, 0.147, 16)
    p.cyl("carbon", (-s * 0.271, 0, 0), (-s * 0.163, 0, 0), 0.145, 0.176, 16)
    p.cyl("alloy", (-s * 0.207, -0.152, 0), (-s * 0.207, 0.139, 0), 0.144, 0.13, 16)
    for i in (-1, 1):
        p.bolt((-s * 0.214, 0.098, 0.092 * i), Y, 0.027)
    p = a.humerus
    p.cyl("iron", (-s * 0.21, 0, 0), (s * 0.221, 0, 0), 0.202, 0.231, 20, 0.01)
    p.cyl("navy", (-s * 0.161, 0, 0), (s * 0.163, 0, 0), 0.245, 0.26, 22, 0.012)
    p.cyl("black", (0, -0.073, 0), (0, -HUMERUS, 0), 0.14, 0.117, 16)
    housing(
        p,
        "panel",
        [(-0.099, 0.182, 0.201), (-0.332, 0.221, 0.213), (-0.676, 0.204, 0.192), (-0.804, 0.141, 0.159)],
        0.013,
        s=s,
    )
    # Underside of the intake and elbow yoke.
    for f in (-1, 1):
        p.cyl("titanium", (f * 0.081, -0.473, -0.096), (f * 0.091, -1.013, -0.102), 0.058, n=12)
        p.cyl("chrome", (f * 0.084, -0.614, -0.127), (f * 0.092, -0.938, -0.128), 0.048, n=12)
        p.cyl("accent", (f * 0.083, -0.68, -0.121), (f * 0.083, -0.714, -0.121), 0.065, n=12)
        p.prism(
            "alloy",
            [
                (f * 0.156, y, z)
                for y, z in (
                    (-0.747, -0.108),
                    (-0.799, 0.135),
                    (-1.071, 0.156),
                    (-1.221, 0.036),
                    (-1.182, -0.115),
                    (-1.015, -0.182),
                )
            ],
            (0.059, 0, 0),
            0.009,
        )
    p.cyl("black", (-0.206, -HUMERUS, 0), (0.206, -HUMERUS, 0), 0.15, n=16)
    p.cyl("iron", (s * 0.103, -0.787, -0.125), (s * 0.413, -0.787, -0.186), 0.057, n=12)
    p.cyl("iron", (s * 0.166, 0, 0.081), (s * 0.241, 0, 0.127), 0.097, n=12)
    p.cyl("carbon", (-s * 0.126, -0.407, -0.149), (-s * 0.18, -0.438, -0.367), 0.073, n=12)
    p.cyl("alloy", (-s * 0.154, -0.244, -0.114), shoulders(s)[1], 0.036, n=10)
    hose(
        p,
        "black",
        [
            (-s * 0.081, -0.484, 0.171),
            (-s * 0.064, -0.639, 0.217),
            (-s * 0.033, -0.864, 0.194),
            (-s * 0.079, -0.962, 0.122),
        ],
        0.025,
    )
    # Inner leading edge closes around the transparent canopy.
    p = a.rim
    skin(
        p,
        s,
        "paint",
        [
            (0.286, 0.700, 0.886, 0.0, 0.203),
            (0.422, 0.681, 0.9, -0.021, 0.276),
            (0.621, 0.567, 0.899, -0.027, 0.282),
            (0.976, 0.535, 0.867, -0.055, 0.297),
            (1.16, 0.514, 0.862, -0.046, 0.294),
            (1.302, 0.468, 0.817, -0.023, 0.272),
        ],
        (
            (0, 0),
            (0.09, 0.605),
            (0.37, 1),
            (0.732, 0.822),
            (1, 0.36),
            (0.926, -0.427),
            (0.614, -0.732),
            (0.213, -0.681),
        ),
        0.009,
    )
    skin(
        p,
        s,
        "navy",
        [
            (0.455, 0.605, 0.69, 0.145, 0.087),
            (0.799, 0.563, 0.643, 0.151, 0.074),
            (1.123, 0.535, 0.613, 0.142, 0.059),
            (1.279, 0.51, 0.556, 0.124, 0.046),
        ],
        ((0, 0), (0.22, 0.926), (0.66, 1), (1, 0.451), (0.732, -0.237), (0.328, -0.32)),
        0.006,
    )


def shoulder(a):
    s, p = a.s, a.shoulder
    p.cyl("titanium", (-s * 0.049, 0, 0), (s * 0.181, 0, 0), 0.106, n=14)
    shape = (
        (0.012, -0.42),
        (0.077, 0.602),
        (0.297, 0.974),
        (0.604, 1),
        (0.884, 0.671),
        (1, 0.262),
        (0.921, -0.637),
        (0.712, -0.873),
        (0.292, -0.822),
    )
    skin(
        p,
        s,
        "navy",
        [
            (-0.02, 0.808, 1.124, 0.02, 0.115),
            (0.224, 0.697, 1.296, 0.036, 0.221),
            (0.531, 0.752, 1.337, 0.028, 0.244),
            (0.867, 0.761, 1.204, 0.04, 0.213),
            (1.032, 0.801, 1.109, 0.044, 0.146),
        ],
        shape,
        0.009,
    )
    # A sharp leading lip, white cheek and separate tip plate.
    skin(
        p,
        s,
        "paint",
        [
            (-0.095, 0.813, 1.092, 0.145, 0.053),
            (0.002, 0.699, 1.271, 0.095, 0.211),
            (0.18, 0.678, 1.331, 0.105, 0.267),
            (0.424, 0.684, 1.419, 0.056, 0.343),
            (0.704, 0.726, 1.341, 0.042, 0.31),
            (0.884, 0.777, 1.221, 0.058, 0.245),
            (1.042, 0.811, 1.113, 0.092, 0.149),
        ],
        (
            (0, 0.18),
            (0.02, 0.531),
            (0.128, 0.899),
            (0.326, 1),
            (0.643, 0.979),
            (0.841, 0.818),
            (0.937, 0.499),
            (1, 0.144),
            (0.966, -0.512),
            (0.817, -0.694),
            (0.766, 0.056),
            (0.541, 0.21),
            (0.262, 0.197),
        ),
        0.009,
    )
    panel = (
        (0.017, 0.416),
        (0.177, 1),
        (0.532, 0.817),
        (0.85, 0.56),
        (1, 0.13),
        (0.896, -0.468),
        (0.551, -0.744),
        (0.173, -0.691),
    )
    skin(
        p,
        s,
        "panel",
        [
            (0.012, 1.091, 1.268, -0.056, 0.078),
            (0.284, 1.145, 1.39, -0.044, 0.115),
            (0.524, 1.170, 1.382, -0.066, 0.141),
            (0.88, 1.074, 1.245, -0.077, 0.102),
            (1.077, 0.867, 1.072, -0.047, 0.051),
        ],
        panel,
    )

    def c(x, y, z):
        return p.local((s * x, y, z))

    p.prism(
        "black",
        [
            c(x, y, 1.045)
            for x, y in (
                (0.831, 0.053),
                (0.856, 0.199),
                (1.022, 0.202),
                (1.088, 0.119),
                (1.052, 0.008),
                (0.927, -0.014),
            )
        ],
        p.q.inverted() @ V((0, -0.056, 0)),
        0.009,
    )
    for j in range(4):
        p.tube(
            "alloy",
            [c(0.862 + 0.015 * j, 0.158 - 0.034 * j, 1.081), c(1.047, 0.15 - 0.034 * j, 1.076)],
            0.009,
            n=6,
        )
    for mat, r, dy in (("navy", 0.033, 0), ("light", 0.012, 0.024)):
        p.tube(
            mat,
            [
                c(x, y + dy, z)
                for x, y, z in (
                    (0.786, 0.313, 0.087),
                    (0.761, 0.378, 0.305),
                    (0.806, 0.382, 0.497),
                    (0.871, 0.32, 0.827),
                    (0.893, 0.248, 1.005),
                )
            ],
            r,
            n=7,
            smooth=3,
        )
    # The outer point conceals a second release hinge.
    p.cyl("titanium", c(1.222, 0.141, 0.323), c(1.396, 0.141, 0.323), 0.13, n=20)
    axis = p.rotation.inverted() @ (s * X)
    journal(p, c(1.401, 0.141, 0.323), axis, 0.129, 20, 6, "accent")
    insert = [
        (0.211, 0.682, 1.344, 0.102, 0.279),
        (0.424, 0.684, 1.419, 0.056, 0.343),
        (0.689, 0.723, 1.345, 0.044, 0.312),
    ]
    skin(
        p,
        s,
        "navy",
        insert,
        ((0.45, 0.936), (0.483, 1.034), (0.67, 1.031), (0.744, 0.972), (0.738, 0.914), (0.524, 0.916)),
        0.004,
    )
    for u in (0.331, 0.748, 1.193, 1.614):
        k = int(u)
        section = [
            [a + (b - a) * (u + t - k) for a, b in zip(insert[k], insert[k + 1])] for t in (0, 0.085)
        ]
        skin(p, s, "alloy", section, ((0.516, 0.982), (0.512, 1.065), (0.68, 1.066), (0.693, 0.961)), 0.002)
    p.prism(
        "panel",
        [c(0.881, 0.406, 0.286), c(0.975, 0.406, 0.279), c(0.986, 0.406, 0.557), c(0.899, 0.406, 0.562)],
        p.rotation.inverted() @ Y * 0.027,
        0.006,
    )
    serial(
        p,
        c(0.911, 0.42, 0.319 if s == 1 else 0.54),
        p.rotation.inverted() @ (Z * 0.047 * s),
        p.rotation.inverted() @ (s * X * 0.047),
        "white",
    )


def forearm(a):
    s, p = a.s, a.forearm
    p.cyl("iron", (-s * 0.195, 0, 0), (s * 0.229, 0, 0), 0.168, 0.189, 18, 0.009)
    journal(p, s * X * 0.226, s * X, 0.17, 20, 6, "alloy")
    journal(p, -s * X * 0.194, -s * X, 0.133, 16, mat="titanium")
    p.cyl("titanium", ORIGIN, -Y * 0.908, 0.168, 0.134, n=16)
    p.cyl("titanium", -Y * 0.91, -Y * ULNA, 0.059, 0.052, n=16)
    p.cyl("iron", (s * 0.192, -0.232, -0.135), (s * 0.418, -0.232, -0.192), 0.051, n=12)
    housing(
        p,
        "carbon",
        [(-0.138, 0.145, 0.132), (-0.261, 0.21, 0.187), (-0.596, 0.205, 0.161), (-0.866, 0.164, 0.133)],
        s=s,
    )
    p.cyl("accent", -Y * 0.861, -Y * 0.909, 0.176, 0.173, n=18)
    p.cyl("alloy", -Y * 0.909, -Y * 0.931, 0.125, 0.095, n=18)
    p = a.guard
    shape = (
        (0, 0),
        (0.031, 0.571),
        (0.149, 0.842),
        (0.383, 0.973),
        (0.733, 0.917),
        (0.97, 0.523),
        (1, -0.022),
        (0.969, -0.602),
        (0.644, -0.863),
        (0.213, -0.971),
        (0.031, -0.694),
    )
    rows = [
        (1.319, 0.474, 0.892, 0.008, 0.207),
        (1.431, 0.458, 0.991, 0.008, 0.254),
        (1.66, 0.365, 0.971, 0.005, 0.278),
        (1.892, 0.273, 0.887, -0.004, 0.273),
        (2.078, 0.166, 0.779, -0.013, 0.244),
        (2.17, 0.118, 0.725, -0.012, 0.225),
    ]

    def shroud(rows, mat):
        # Cut the trailing edge on a plane normal to the forearm spar so
        # neither skin sweeps across the wrist carriage when the elbow bends.
        def trim(x, y, z):
            point = p.local((s * x, y, z))
            point.y = max(point.y, -0.928)
            return point

        p.loft(
            mat,
            [
                [trim(left + u * (right - left), base + height * v, z) for u, v in shape]
                for z, left, right, base, height in rows
            ],
            0.007,
            2,
            True,
        )

    shroud(rows, "paint")
    # Dark insert defines the shear line between fairing and flight surface.
    shroud(
        [
            (1.43, 0.818, 1.031, -0.093, 0.142),
            (1.593, 0.828, 1.038, -0.081, 0.151),
            (1.881, 0.716, 0.926, -0.099, 0.143),
            (2.124, 0.61, 0.773, -0.108, 0.126),
            (2.286, 0.532, 0.669, -0.111, 0.112),
        ],
        "panel",
    )

    def c(x, y, z):
        return p.local((s * x, y, z))

    p.tube(
        "navy",
        [
            c(x, y, z)
            for x, y, z in (
                (0.602, 0.215, 1.349),
                (0.576, 0.261, 1.604),
                (0.497, 0.249, 1.827),
                (0.295, 0.225, 2.149),
            )
        ],
        0.023,
        7,
        smooth=3,
    )
    p.tube(
        "accent",
        [
            c(x, y, z)
            for x, y, z in (
                (0.601, 0.233, 1.349),
                (0.576, 0.284, 1.604),
                (0.497, 0.271, 1.827),
                (0.295, 0.245, 2.149),
            )
        ],
        0.0065,
        6,
        smooth=3,
    )
    skin(
        p,
        s,
        "navy",
        rows[1:4],
        ((0.482, 0.927), (0.503, 1.005), (0.697, 0.976), (0.749, 0.939), (0.745, 0.812), (0.574, 0.889)),
        0.003,
    )
    for i in range(5):
        section = []
        for j in (0, 1):
            u = 0.245 + 0.336 * i + 0.115 * j
            a0 = min(1, int(u))
            section.append([lo + (hi - lo) * (u - a0) for lo, hi in zip(rows[1 + a0], rows[2 + a0])])
        skin(p, s, "alloy", section, ((0.523, 0.978), (0.529, 1.045), (0.68, 1.023), (0.702, 0.924)), 0.002)
    hose(
        a.forearm,
        "black",
        [
            (s * 0.154, -0.115, -0.12),
            (s * 0.251, -0.257, -0.133),
            (s * 0.253, -0.459, -0.121),
            (s * 0.191, -0.528, -0.14),
        ],
        0.015,
    )


def glove(a):
    s, p = a.s, a.glove
    p.cyl("titanium", -0.093 * X, 0.093 * X, 0.088, n=16)
    p.cyl("iron", Y * 0.054, Y * 0.102, 0.063, n=16)
    p.cyl("accent", -Y * 0.029, -Y * 0.066, 0.11, n=14)
    housing(
        p,
        "iron",
        [(-0.029, 0.104, 0.057), (-0.083, 0.169, 0.076), (-0.173, 0.171, 0.077), (-0.211, 0.153, 0.061)],
        0.009,
        s=s,
    )
    housing(
        p,
        "paint",
        [
            (-0.048, 0.094, 0.013, 0, 0.061),
            (-0.096, 0.133, 0.021, 0, 0.072),
            (-0.183, 0.139, 0.023, 0, 0.062),
            (-0.222, 0.108, 0.012, 0, 0.058),
        ],
        0.005,
        s=s,
    )
    p.box("navy", (0, -0.136, 0.091), (0.168, 0.044, 0.008), 0.003, segments=1)
    p.box("light", (0, -0.136, 0.096), (0.09, 0.011, 0.003), 0.001, segments=1)
    p.box("navy", (0, -0.123, -0.069), (0.276, 0.153, 0.042), 0.013)
    for i in range(4):
        x = s * 0.071 * (i - 1.5)
        p.cyl("titanium", (x, -0.064, -0.082), (x, -0.143, -0.091), 0.021, n=10)
        p.cyl("accent", (x, -0.135, -0.091), (x, -0.151, -0.091), 0.022, n=10)
        p.cyl("steel", (x, -0.151, -0.091), (x, -0.188, -0.089), 0.013, n=10)
        p.cyl("black", (x, -0.186, -0.089), (x * 1.071, -0.212, -0.021), 0.018, n=8)
        p.bolt((x, -0.059, -0.092), -Z, 0.009)
    for i, (k, t) in enumerate(a.fingers):
        dist = 0.146 if i == 3 else 0.171
        r = 0.032 if i < 4 else 0.037
        for joint, length in ((k, dist), (t, 0.14 if i != 3 else 0.118)):
            joint.cyl("iron", X * (-r - 0.001), X * (r + 0.001), r, n=10)
            joint.cyl("accent", -s * X * (r + 0.003), s * X * (r + 0.003), 0.626 * r, n=8)
            for f in (-1, 1):
                joint.bolt(f * X * (r + 0.003), f * X, 0.008)
            joint.cyl("black", -0.58 * r * Y, -Y * length, 0.789 * r, 0.644 * r, n=8)
            joint.box(
                "panel" if joint == k else "steel",
                (0, -length * 0.466, 0.004),
                (r * 1.82, length * 0.595, r * 1.772),
                0.009,
                segments=1,
            )
            joint.box(
                "rubber",
                (0, -length * 0.528, -0.021),
                (r * 1.592, length * 0.632, 0.022),
                0.005,
                segments=1,
            )
            for j in (-1, 0, 1):
                joint.box(
                    "tread",
                    (0, -length * (0.511 + 0.139 * j), -0.034),
                    (r * 1.44, 0.009, 0.006),
                    0.001,
                    segments=1,
                )
            joint.cyl("chrome", (0, -length * 0.675, 0.013), (0, -length + 0.014, 0.013), 0.009, n=7)
        t.box("navy", (0, -(0.131 if i != 3 else 0.109), -0.003), (0.053, 0.048, 0.052), 0.009, segments=1)
        t.box("paint", (0, -0.067, 0.031), (0.044, 0.076, 0.013), 0.004, segments=1)


def wrist_carriage(p, s):
    # The nose leaves slide in opposite directions. Two cast webs tie their
    # guide bores into the wrist, with open slots for all four moving rods.
    p.cyl("titanium", Y * 0.113, Y * 0.157, 0.112, 0.119, n=16)
    for j in (-1, 1):
        p.prism(
            "alloy",
            [
                (j * x, y, 0)
                for x, y in (
                    (0.075, 0.154),
                    (0.076, 0.116),
                    (0.111, 0.093),
                    (0.126, 0.043),
                    (0.139, 0.044),
                    (0.139, 0.148),
                    (0.113, 0.166),
                )
            ],
            (0, 0, 0.121),
            0.005,
            1,
        )
        for f, depth in ((1, 0.168), (-1, 0.207)):
            p.cyl("iron", (j * 0.091, 0.137, 0), (j * 0.098, 0.14, depth * f), 0.023, n=10)
            p.cyl(
                "alloy", (j * 0.098, 0.14, depth * f), (j * 0.098, 0.14, (depth - 0.032) * f), 0.026, n=10
            )
    for f, mat, height in ((1, "paint", 0.177), (-1, "panel", 0.218)):
        housing(
            p,
            mat,
            [
                (0.053, 0.092, 0.021, 0, f * (height - 0.011)),
                (0.078, 0.118, 0.035, 0, f * (height - 0.013)),
                (0.185, 0.123, 0.031, 0, f * (height - 0.014)),
                (0.228, 0.104, 0.021, 0, f * (height - 0.013)),
            ],
            0.004,
            s=s,
            smooth=True,
        )
        for j in (-1, 1):
            p.cyl(
                "alloy",
                (j * 0.089, 0.139, (height - 0.003) * f),
                (j * 0.089, 0.139, (height + 0.011) * f),
                0.015,
                n=10,
            )
            p.bolt((j * 0.089, 0.139, (height + 0.011) * f), f * Z, 0.009)
        p.box("navy", (0, 0.145, f * (height + 0.013)), (0.092, 0.085, 0.015), 0.005)
        for i in range(3):
            p.box(
                "titanium",
                (0, 0.12 + i * 0.023, f * (height + 0.02)),
                (0.074, 0.009, 0.009),
                0.002,
                segments=1,
            )
    # Side guards flank the apertures. Polished steel columns remain visible
    # down the seams as the two leaves come away.
    for j in (-1, 1):
        p.cyl("iron", (j * 0.199, 0.072, 0), (j * 0.249, 0.072, 0), 0.044, n=12)
        p.cyl("titanium", (j * 0.196, 0.131, 0), (j * 0.247, 0.131, 0), 0.037, n=12)
        rail = [
            (0.039, 0.017, 0.071, 0.242, -0.037),
            (0.059, 0.031, 0.126, 0.245, -0.041),
            (0.117, 0.034, 0.149, 0.247, -0.024),
            (0.147, 0.021, 0.102, 0.243, -0.013),
        ]
        housing(p, "paint", rail, 0.005, s=j, smooth=True)
        p.box("navy", (j * 0.274, 0.083, -0.054), (0.012, 0.056, 0.071), 0.004)
        p.bolt((j * 0.28, 0.083, -0.054), j * X, 0.014)


def hinged_leaf(p, s, rows, upper):
    # Two slots in the root of each leaf clear the guide posts after the
    # half turn. Match each outer (u, v) to its inner return and set the
    # cut depth from the hinge in local Y. This closes both slot walls.
    slot = -0.19 if upper else -0.104
    contour = (
        (0.000, 0.838, 0.024, 0.736, 0.034),
        (0.074, 0.895, 0.073, 0.766, 0.034),
        (0.119, 0.928, 0.119, 0.791, slot),
        (0.151, 0.951, 0.151, 0.807, slot),
        (0.312, 0.987, 0.312, 0.864, slot),
        (0.336, 0.992, 0.336, 0.867, -0.059),
        (0.373, 1.000, 0.373, 0.869, -0.059),
        (0.683, 0.992, 0.683, 0.848, -0.059),
        (0.751, 0.967, 0.751, 0.826, slot),
        (0.804, 0.951, 0.804, 0.810, slot),
        (0.920, 0.860, 0.920, 0.593, slot),
        (0.941, 0.801, 0.938, 0.485, 0.031),
        (0.961, 0.711, 0.950, 0.310, 0.025),
        (0.996, 0.371, 0.966, 0.204, 0.019),
        (1.000, 0.057, 0.974, 0.057, 0.019),
    )
    vertices, faces = [], []
    count = len(contour)
    span = 2 * count
    for i, (z, left, right, base, height) in enumerate(rows):
        for a, b, c, d, limit in contour:
            for u, v in ((a, b), (c, d)):
                pt = p.local((s * (left + u * (right - left)), base + v * height, z))
                if i == 0:
                    pt.y = limit
                vertices.append(pt)
        for j in range(count - 1):
            k = i * span + 2 * j
            if i in (0, len(rows) - 1):
                faces.append((k, k + 1, k + 3, k + 2))
            if i:
                for q in (k, k + 1):
                    faces.append((q, q + 2, q + 2 - span, q - span))
        if i:
            for q in (i * span, (i + 1) * span - 2):
                faces.append((q, q + 1, q + 1 - span, q - span))
    # At the last station the returned lip is only 1.4 mm across.
    p.mesh("paint" if upper else "panel", vertices, faces, 0.00035, 2, True)
    # The barrel turns about the pawl axle. A lug on each side seats
    # the barrel into the central strip between the slots.
    machined(
        p,
        "steel",
        ORIGIN,
        X,
        (
            (0.024, -0.095),
            (0.037, -0.095),
            (0.041, -0.082),
            (0.041, 0.082),
            (0.037, 0.095),
            (0.024, 0.095),
        ),
        20,
    )
    for j in (-1, 1):
        # The lower skin curves away from the inboard lug. Extend its
        # hidden mounting face by 8 mm to follow the underside of the nose.
        reach = 0.008 if not upper and j == -s else 0
        p.prism(
            "alloy",
            [
                (j * 0.073, y, z)
                for y, z in (
                    (-0.032, -0.023),
                    (-0.115, -0.026 - reach),
                    (-0.149, -0.014 - reach),
                    (-0.149, 0.023),
                    (-0.043, 0.027),
                    (-0.031, 0.019),
                )
            ],
            (0.033, 0, 0),
            0.004,
        )


def nose(a):
    s = a.s
    # Split conformal shell with room for the folded knuckles. Each row
    # sets the station, inner and outer edges, split line and skin heights.
    stations = (
        (2.39, 0.007, 0.548, -0.017, 0.253, 0.245),
        (2.632, 0.007, 0.548, -0.023, 0.252, 0.25),
        (2.712, 0.007, 0.517, -0.024, 0.245, 0.248),
        (2.844, 0.007, 0.48, -0.029, 0.205, 0.231),
        (2.978, 0.007, 0.454, -0.041, 0.16, 0.184),
        (3.137, 0.007, 0.37, -0.057, 0.127, 0.151),
        (3.284, 0.007, 0.253, -0.072, 0.093, 0.096),
        (3.408, 0.007, 0.104, -0.083, 0.062, 0.051),
        (3.439, 0.007, 0.061, -0.086, 0.039, 0.035),
    )
    wrist_carriage(a.rack, s)
    for index, p in enumerate((a.bow, a.shutter)):
        rail = a.rails[index]
        f = 1 if index == 0 else -1
        rail.cyl("titanium", (-0.194, 0, 0), (0.194, 0, 0), 0.02, n=12)
        # Separate bores hold the two slides. The rods remain engaged at
        # their full stroke and pass each other inside the wrist at rest.
        for j in (-1, 1):
            x = j * 0.168
            y = 0.092 + 0.039 * f
            machined(
                a.rack,
                "titanium",
                (x, y, 0),
                f * Z,
                ((0.026, -0.113), (0.038, -0.113), (0.038, 0.105), (0.026, 0.105)),
                12,
            )
            machined(
                a.rack,
                "accent",
                (x, y, 0),
                f * Z,
                ((0.026, 0.104), (0.04, 0.104), (0.039, 0.124), (0.035, 0.128), (0.026, 0.128)),
                12,
            )
            rail.cyl("chrome", (x, y, 0), (x, y, -0.307 * f), 0.023, n=10)
            rail.cyl("carbon", (x, y, 0), (x, y, -0.037 * f), 0.034, n=10)
            rail.box("alloy", (x, y / 2, 0), (0.058, y + 0.029, 0.066), 0.008, segments=1)
            rail.bolt((x, y, 0.033 * f), Z * f, 0.014)
            rail.cyl("accent", j * X * 0.104, j * X * 0.163, 0.036, n=12)
            journal(rail, j * 0.194 * X, j * X, 0.039, 12, mat="accent")
        rows = [(z, left, r, b, h if f == 1 else -d) for z, left, r, b, h, d in stations]
        hinged_leaf(p, s, rows, index == 0)

        def c(x, y, z):
            return p.local((s * x, y, z))

        if index == 1:
            edge = [c(r - 0.009, b - 0.006, z) for z, left, r, b, h, d in stations[:-2]]
            p.tube("carbon", edge, 0.011, n=6, smooth=2)
        p.tube("navy", [c(0.018, b + 0.851 * h, z) for z, left, r, b, h in rows], 0.012, n=6, smooth=2)
        # Inner rebates face outwards once folded over the forearm.
        p.tube(
            "accent",
            [c(left + 0.504 * (r - left), b + 0.862 * h, z) for z, left, r, b, h in rows[2:-1]],
            0.006,
            n=6,
        )
        skin(
            p,
            s,
            "navy",
            rows[2:-2],
            ((0.107, 0.834), (0.124, 0.787), (0.331, 0.827), (0.339, 0.888)),
            0.0014,
        )
        for z, left, r, b, h in rows[2:6]:
            p.bolt(
                c(left + 0.219 * (r - left), b + 0.801 * h, z),
                p.rotation.inverted() @ (-f * Y),
                0.011,
                "accent",
            )
        if index == 0:
            edge = [
                c(0.54, 0.065, 2.501),
                c(0.539, 0.061, 2.622),
                c(0.512, 0.059, 2.716),
                c(0.463, 0.034, 2.916),
                c(0.389, 0.001, 3.104),
                c(0.249, -0.018, 3.282),
                c(0.119, -0.051, 3.388),
            ]
            p.tube("navy", edge, 0.029, 7, smooth=3)
            p.tube(
                "light",
                [v + p.rotation.inverted() @ V((s * 0.017, 0.016, 0.014)) for v in edge[2:]],
                0.011,
                6,
                smooth=3,
            )
            # Retain the short mounting post under the optical barrel at distance.
            p.trim_limit = 0.05
            p.cyl("navy", c(0.037, -0.078, 3.427), c(0.037, -0.041, 3.427), 0.013, 0.015, n=10)
            p.cyl("titanium", c(0.037, -0.086, 3.372), c(0.037, -0.086, 3.47), 0.022, 0.016, n=12)
            p.cyl("lens", c(0.037, -0.086, 3.469), c(0.037, -0.086, 3.49), 0.016, 0.01, n=10)


def arm(a):
    a.pose(0)
    socket(a)
    shoulder(a)
    forearm(a)
    glove(a)
    nose(a)

"""Bridge cranes, service vehicles, mobile kit and distant harbour silhouettes."""

from random import Random

from hangar_structure import rail, span
from vortex_shop import X, Y, line, mark


def bridge(p, z, x, down):
    for s in (-1, 1):
        y = 11.79
        a = z + s * 0.917
        p.box("oxide", (0, y, a), (27.9, 1.047, 0.451))
        for h in (11.281, 12.314):
            p.box("signal", (0, h, a), (27.93, 0.137, 0.611))
        for i in range(21):
            p.box("signal", (-13.323 + i * 1.326, y, a), (0.12, 1.039, 0.613))
        p.box("iron", (13.69 * s, 11.42, z), (1.126, 0.487, 3.752))
        for side in (-1, 1):
            p.cyl(
                "black",
                (s * 13.192, 11.412, z + 1.467 * side),
                (s * 14.01, 11.412, z + 1.467 * side),
                0.348,
                n=12,
            )
        rail(p, (-13.3, 12.374, a + s * 0.248), (13.3, 12.374, a + s * 0.248))
        for i in range(6):
            p.box("sodium", (-11.323 + i * 4.45, 11.108, a), (1.71, 0.161, 0.212))
        p.box("darkSteel", (x, 11.933, z + 1.213 * s), (2.547, 0.988, 0.331))
        p.box("black", (x, 11.887, z + 1.404 * s), (1.956, 0.541, 0.113))
        for k in range(6):
            p.box(
                "signal",
                (x - 0.744 + 0.289 * k, 11.89, z + 1.48 * s),
                (0.122, 0.458, 0.04),
                rot=(0, 0, -0.44),
            )
    for k in range(14):
        a = x if k == 0 else -12.98 + k * 1.937
        p.box("iron", (a, 11.501, z), (0.137, 0.314, 1.611))
    p.box("iron", (x, 11.183, z), (2.343, 0.653, 1.818))
    p.box("steel", (x, 10.889, z), (1.819, 0.268, 1.186))
    p.cyl("black", (x - 0.78, 10.681, z), (x + 0.78, 10.681, z), 0.319, n=20)
    # Sheaves and brake stacks share the transverse drive shaft.
    for s in (-1, 1):
        p.cyl("iron", (x + s * 0.731, 10.681, z), (x + s * 0.894, 10.681, z), 0.361, n=14)
        p.cyl("signal", (x + s * 0.89, 10.681, z), (x + s * 0.919, 10.681, z), 0.199, n=12)
        p.box("darkSteel", (x + s * 0.953, 10.881, z), (0.115, 0.858, 0.473))
        for i in range(4):
            u = x + s * (0.29 + 0.102 * i)
            p.cyl("titanium", (u - 0.019, 10.681, z), (u + 0.019, 10.681, z), 0.338, n=18)
        for i in range(7):
            a = x + s * (2.53 + 1.499 * i)
            span(p, "titanium", (a, 11.477, z - 0.897), (a + s * 0.736, 11.477, z + 0.897), 0.138)
        # A catenary power loom hung on the back of the cross beam.
        for i in range(3):
            u = -12.674 + i * 2.676
            sag = 0.414 + i * 0.143
            line(
                p,
                "black",
                [
                    (u, 11.251, z + s * 1.192),
                    (u + 0.517, 11.15 - sag * 0.79, z + s * 1.193),
                    (u + 1.258, 11.122 - sag, z + s * 1.209),
                    (u + 2.103, 11.155 - sag * 0.82, z + s * 1.193),
                    (u + 2.676, 11.251, z + s * 1.192),
                ],
                0.026,
                2,
                6,
            )
    p.box("signal", (x - 1.759, 10.413, z + 0.484), (1.152, 1.821, 1.344))
    p.box("window", (x - 1.76, 10.616, z + 1.172), (1.05, 0.928, 0.073))
    p.box("window", (x - 2.344, 10.616, z + 0.491), (0.072, 0.926, 1.11))
    p.box("warm", (x - 1.759, 11.149, z + 1.178), (0.27, 0.164, 0.098))
    for side in (-1, 1):
        for o in (-1, 1):
            span(
                p,
                "black",
                (x + side * 0.562, 10.56, z + o * 0.18),
                (x + side * 0.32, down, z + o * 0.059),
                0.026,
            )
    p.cyl("iron", (x, down, z - 0.15), (x, down, z + 0.15), 0.417, n=20)
    p.box("signal", (x, down, z), (0.854, 0.574, 0.389), 0.063, segments=1)
    for i in range(3):
        p.box("black", (x + 0.239 * (i - 1), down, z + 0.207), (0.104, 0.49, 0.057), rot=(0, 0, -0.294))
    for s in (-1, 1):
        u = x + s * 0.457
        p.box("iron", (u, down, z), (0.103, 0.456, 0.382))
        p.cyl("titanium", (u, down, z - 0.249), (u, down, z + 0.245), 0.116, n=12)
        p.cyl("black", (u, down, z - 0.273), (u, down, z + 0.261), 0.052, n=8)
        p.box("black", (x, down - 0.372, z + 0.044 * s), (0.351, 0.193, 0.084))
    p.box("iron", (x, down - 0.012, z - 0.217), (0.539, 0.237, 0.032))
    mark(p, "04", (x + 0.155, down + 0.059, z - 0.239), -X, Y, 0.149, "mark", inset=0)
    p.cyl("steel", (x, down - 0.46, z), (x, down - 0.21, z), 0.128, n=12)
    line(
        p,
        "titanium",
        [
            (x, down - 0.442, z),
            (x - 0.159, down - 0.579, z),
            (x - 0.239, down - 0.72, z),
            (x - 0.185, down - 0.921, z),
            (x + 0.037, down - 0.965, z),
            (x + 0.196, down - 0.785, z),
        ],
        0.071,
        4,
        10,
    )
    mark(p, "04", (x - 1.96, 10.022, z + 1.171), X, Y, 0.294, "ink", inset=0)


def cart(p, x, z):
    from hangar_service import tug

    if x < 0:
        # Pull clear of the tall tool cabinet and leave a path for the cable.
        tug(p, x - 0.34, z + 1.31, -0.128, 0)
    elif z < -10:
        tug(p, x, z, -0.904, 1)
    else:
        tug(p, x, z - 0.16, -0.276, 2)


def case(p, x, y, z, mat, width):
    p.box(mat, (x, y + 0.414, z), (width, 0.83, 0.836), 0.047, segments=1)
    p.box("darkSteel", (x, y + 0.805, z), (width + 0.028, 0.086, 0.888))
    for i in (-1, 1):
        for side in (-1, 1):
            p.box("iron", (x + i * (width / 2 - 0.052), y + 0.383, z + side * 0.402), (0.147, 0.821, 0.104))
        p.box("titanium", (x + i * width * 0.29, y + 0.744, z + 0.451), (0.099, 0.186, 0.065))
    p.box("mark", (x, y + 0.486, z + 0.426), (0.272, 0.167, 0.014))


def fittings(p):
    rng = Random(712)
    for side in (-1, 1):
        for k in range(7):
            x = side * rng.uniform(11.89, 13.87)
            z = -20.917 + k * 6 + rng.uniform(-1.27, 1.33)
            if k == 3 and side == 1 or k == 1 and side == -1:
                cart(p, x, z)
            else:
                width = rng.choice([1.202, 1.433, 2.37])
                case(p, x, 0, z, rng.choice(["iron", "oxide", "base", "signal"]), width)
                if k % 2:
                    case(p, x, 0.861, z, "darkSteel", width - 0.216)
                case(p, x, 0, z + 1.101, "iron", 1.021)
            if k % 3:
                p.box("darkSteel", (x, 0.954, z - 1.286), (1.137, 1.906, 0.623), 0.039, segments=1)
                for i in range(6):
                    p.box(
                        "titanium", (x - 0.564 * side, 0.431 + i * 0.239, z - 1.286), (0.037, 0.044, 0.492)
                    )
                p.box("warm", (x - side * 0.591, 1.721, z - 1.201), (0.037, 0.078, 0.113))
        from hangar_service import work_light

        for i in range(3):
            work_light(p, side * (10.527 + i * 0.754), 15 * i - 14.21, side, i)
        for z in (-22.78, 22.76):
            for j in range(9):
                x = side * (1.08 + 1.68 * j)
                if z < 0 and side < 0:
                    continue
                p.cyl("signal", (x, 0, z), (x, 0.928, z), 0.086, n=10)
                p.cyl("black", (x, 0.563, z), (x, 0.792, z), 0.09, n=10)
                p.cyl("mark", (x, 0.816, z), (x, 0.898, z), 0.091, n=10)
    cart(p, 3.729, -19.108)
    for i in range(4):
        case(p, -15.007 + i * 0.819, 0, -20.361, "iron" if i % 2 else "oxide", 0.811)
    # Recessed tracks, drain bars and service hatch rims.
    for s in (-1, 1):
        x = s * 8.151
        for side in (-1, 1):
            p.box("titanium", (x + side * 0.18, 0.012, 0), (0.03, 0.024, 47.14))
            p.box("black", (x + side * 0.139, 0.01, 0), (0.047, 0.022, 47.14))
        for i in range(218):
            z = -23.427 + 0.216 * i
            p.box("iron", (x, 0.021, z), (0.266, 0.038, 0.094))
        for z in (-9.307, 7.217):
            p.cyl("darkSteel", (s * 5.366, 0, z), (s * 5.366, 0.015, z), 0.582, n=28)
            p.torus("titanium", (s * 5.366, 0.014, z), Y, 0.535, 0.021, 28, 5)
            for n in range(9):
                p.box("iron", (s * 5.366, 0.021, z + 0.096 * (n - 4)), (0.553, 0.016, 0.041))


def harbour(p):
    from hangar_harbor import seaport

    seaport(p)

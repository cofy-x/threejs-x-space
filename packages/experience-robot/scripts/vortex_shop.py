"""Vortex plate tools, revolved profiles and the small set of milled markings."""

from math import cos, sin, tau

from forge import V, basis

X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def stamp(part, make, *args, parked=False, mirror=False):
    """Design one half from station drawings, then cut into the moving frame."""
    start = len(part.shapes)
    make(part, *args)
    q = part.rotation.inverted()
    c = part.world()
    for _, verts, *_ in part.shapes[start:]:
        for i, v in enumerate(verts):
            if mirror:
                v.x *= -1
            if parked:
                verts[i] = q @ (v - c)


def curve(points, n=3):
    pts = [V(p) for p in points]
    out = []
    for i, b in enumerate(pts[:-1]):
        a, c, d = pts[max(0, i - 1)], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for j in range(n):
            t = j / n
            out.append(
                b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a + d - 3 * c)))
            )
    return out + [pts[-1]]


def shell(part, mat, rows, offset, r=0.003, steps=3, cross=1):
    """Skin through paired keel, chine and shoulder curves with a solid return."""
    rows = [curve(row, cross) for row in rows]
    sections = list(zip(*(curve(v, steps) for v in zip(*rows))))
    part.loft(mat, [list(row) + [v + V(offset) for v in reversed(row)] for row in sections], r, 1, True)


def line(part, mat, path, r=0.005, n=3, sides=7):
    part.tube(mat, path, r, n=sides, smooth=n)


def lathe(p, mat, at, axis, profile, sides=36):
    """Revolve a closed axial / radial cross-section about an arbitrary axle."""
    x, y, z = basis(axis)
    verts, faces = [], []
    m = len(profile)
    for i in range(sides):
        angle = tau * i / sides
        radial = x * cos(angle) + y * sin(angle)
        a, b = i * m, (i + 1) % sides * m
        for j, (depth, r) in enumerate(profile):
            verts.append(V(at) + depth * z + r * radial)
            k = (j + 1) % m
            faces.append((a + j, b + j, b + k, a + k))
    p.mesh(mat, verts, faces, smooth=True)


def band(p, mat, at, axis, r, width, height, n=24):
    h = height * 0.5
    lathe(p, mat, at, axis, [(-h, r - width), (-h, r), (h, r), (h, r - width)], n)


def flange(p, center, axis, r, width=0.045, stock="iron", bolts=6, n=20):
    a, c = V(axis).normalized(), V(center)
    v = c + a * width
    p.cyl(stock, c - a * 0.009, v, r, n=n, bevel=min(0.009, width * 0.24))
    p.cyl("black", v, v + a * 0.009, r * 0.82, n=n)
    p.cyl("titanium", v + a * 0.007, v + a * 0.023, r * 0.628, n=n, bevel=0.006)
    if r > 0.077:
        p.torus("steel", v + a * 0.012, a, r * 0.733, 0.0055, n=n, sides=5)
    x, y, _ = basis(axis)
    for i in range(bolts):
        angle = i * tau / bolts
        p.bolt(v + a * 0.023 + r * 0.48 * (x * cos(angle) + y * sin(angle)), a, r * 0.085)
    p.cyl("black", v + a * 0.022, v + a * 0.03, r * 0.29, n=12)
    p.cyl("chrome", v + a * 0.03, v + a * 0.034, r * 0.19, n=6)


def bus(p, points, r=0.016, mat="black", count=5):
    line(p, mat, points, r, 3, 8)
    for i in (0, -1):
        at = V(points[i])
        axis = (V(points[1 if i == 0 else -2]) - at).normalized()
        p.cyl("steel", at - r * 0.66 * axis, at + r * 1.09 * axis, r * 1.34, n=8)
        p.cyl("iron", at + r * 1.06 * axis, at + r * 1.72 * axis, r * 1.19, n=10)
    if count:
        path = curve(points, count)
        for i in range(count, len(path) - count, count):
            axis = (path[i + 1] - path[i - 1]).normalized()
            p.cyl("black", path[i] - r * 0.49 * axis, path[i] + r * 0.49 * axis, r * 1.21, n=8)


def box_section(y, x, z, w, d, cut):
    return [
        (x + a, y, z + b)
        for a, b in [
            (-w + cut, d),
            (w - cut, d),
            (w, d - cut),
            (w, -d + cut),
            (w - cut, -d),
            (-w + cut, -d),
            (-w, -d + cut),
            (-w, d - cut),
        ]
    ]


def hull(p, mat, sections, bevel=0.009):
    p.loft(mat, [box_section(*k) for k in sections], bevel, 2)


# Stroke coordinates, no external font file. Used for the laser index on the rim,
# hatch, undertray, actuators and the left cheek of the mask.
GLYPHS = {
    "A": ("0611203146", "1434"),
    "S": ("400003434606",),
    "T": ("0040", "2026"),
    "E": ("40000646", "0333"),
    "R": ("06003041533303", "2346"),
    "V": ("002640",),
    "X": ("0046", "4006"),
    "O": ("103041453616050110",),
    "1": ("122026", "1636"),
    "0": ("103041453616050110", "0531"),
    "4": ("3036", "300343"),
    "2": ("011030414213054646",),
    "8": ("103041423313020110", "133344453616050413"),
    "5": ("400003334445361605",),
    "P": ("06003041423303",),
    "F": ("060040", "0333"),
    "L": ("000646",),
    "I": ("0040", "2026", "0646"),
    "-": ("0333",),
}


def socket(p, at, normal, radius, reach, mat="steel"):
    """A socket screw and a drilled mounting boss down to the casting."""
    point = V(at)
    p.cyl(
        "titanium",
        point - reach * normal,
        point - radius * 0.11 * normal,
        1.13 * radius,
        n=10,
        bevel=radius * 0.088,
    )
    p.bolt(point, normal, radius, mat)


def mark(p, text, at, right, up, height, mat="white", inset=0.005):
    right, up = V(right).normalized(), V(up).normalized()
    scale = height / 6
    for i, ch in enumerate(text):
        for chain in GLYPHS.get(ch, ()):
            points = [
                V(at) + scale * ((6 * i + int(a)) * right - int(b) * up)
                for a, b in zip(chain[::2], chain[1::2])
            ]
            for a, b in zip(points, points[1:]):
                if (a - b).length < 0.00001:
                    continue
                w = (a - b).cross(right.cross(up)).normalized() * scale * 0.446
                # Stroke bottoms follow the part in both normal directions.
                n = right.cross(up)
                p.prism(
                    mat,
                    [q - n * (inset * 0.5) for q in (a + w, a - w, b - w, b + w)],
                    n * (0.001 + abs(inset)),
                )


def crest(p, at, right, up, size=0.067, relief=0.005):
    x, y = V(right) * size, V(up) * size
    n = x.cross(y).normalized()
    for i in (-1, 1):
        p.prism(
            "steel",
            [
                V(at) + x * (a * i) + y * b
                for a, b in [(0.084, -0.396), (0.63, 0.313), (0.424, 0.313), (0.08, -0.096)]
            ],
            n * relief,
        )
    p.prism(
        "accent",
        [V(at) + a * x + b * y for a, b in [(0, 0.068), (0.143, 0.315), (-0.143, 0.315)]],
        n * (relief - 0.001),
    )

"""Folded sheet, turned stock and original cut stencils for TITAN."""

from math import cos, sin, tau

from forge import V, basis

X = (1, 0, 0)
Y = (0, 1, 0)
Z = (0, 0, 1)
ORIGIN = (0, 0, 0)


def outline(w, h, cuts):
    """Octagonal blank. Chamfers start at the lower left, counterclockwise."""
    a, b, c, d = (cuts,) * 4 if isinstance(cuts, (int, float)) else cuts
    u, v = w / 2, h / 2
    return [
        (-u + a, -v),
        (u - b, -v),
        (u, -v + b),
        (u, v - c),
        (u - c, v),
        (-u + d, v),
        (-u, v - d),
        (-u, -v + a),
    ]


def turned(p, mat, center, axis, profile, n=24, bore=False):
    """Revolve a radial profile including chamfers and optional return bore."""
    u, v, a = basis(axis)
    c = V(center)
    rays = [cos(tau * i / n) * u + sin(tau * i / n) * v for i in range(n)]
    levels = [[c + z * a + r * d for d in rays] for z, r in profile]
    if not bore:
        p.loft(mat, levels, smooth=True)
        return
    count = n * len(levels)
    quads = []
    for i in range(count):
        j = i + 1 if (i + 1) % n else i + 1 - n
        quads.append([i, j, (j + n) % count, (i + n) % count])
    p.mesh(mat, [v for ring in levels for v in ring], quads, smooth=True)


def rim(p, mat, c, normal, radius, width, height, n=20):
    """Outer dimensions measured from the recess floor."""
    b = min(width, height) * 0.28
    r, d, h = radius, radius - width, height
    turned(p, mat, c, normal, [(0, r), (h - b, r), (h, r - b), (h, d + b), (h - b, d), (0, d)], n, True)


def pin(p, mat, c, axis, r, span, n=14):
    a = V(axis).normalized() * span * 0.5
    p.cyl(mat, V(c) - a, V(c) + a, r, n=n)


def bearing(p, c, axis, r, mat="titanium", studs=6):
    """Flush circular reduction cover with a smaller retaining ring and grease plug."""
    a = V(axis).normalized()
    c = V(c)
    if p.rig.draft:
        p.cyl("black", c - 0.16 * r * a, c + 0.15 * r * a, r, n=12)
        return
    turned(
        p, "black", c, a, [(-0.19 * r, 0.96 * r), (-0.11 * r, r), (0.03 * r, r), (0.05 * r, 0.97 * r)], 22
    )
    rim(p, mat, c + 0.038 * r * a, a, 0.918 * r, 0.246 * r, 0.127 * r, 24)
    turned(p, "iron", c, a, [(-0.046 * r, 0.62 * r), (0.164 * r, 0.605 * r), (0.196 * r, 0.553 * r)], 16)
    p.cyl("steel", c + 0.112 * r * a, c + 0.214 * r * a, 0.414 * r, n=16)
    p.cyl("titanium", c + 0.148 * r * a, c + 0.238 * r * a, 0.27 * r, n=8)
    p.cyl("ink", c + 0.237 * r * a, c + 0.24 * r * a, 0.122 * r, n=6)
    if studs:
        u, v, _ = basis(axis)
        for i in range(studs):
            angle = tau * i / studs
            h = c + 0.79 * r * (cos(angle) * u + sin(angle) * v) + 0.163 * r * a
            p.cyl("steel", h, h + 0.04 * r * a, r * 0.056, n=6)


class Plate:
    """Planar stock. The two in-plane axes define the outward face."""

    def __init__(self, part, center, u=X, v=Y):
        self.p = part
        self.c = V(center)
        self.u = V(u).normalized()
        self.v = V(v).normalized()
        self.n = self.u.cross(self.v).normalized()

    def at(self, x=0, y=0, z=0):
        return self.c + x * self.u + y * self.v + z * self.n

    def offset(self, x=0, y=0, z=0):
        return Plate(self.p, self.at(x, y, z), self.u, self.v)

    def poly(self, mat, points, h=0.016, b=0, z=0, back=0, segments=1):
        """Extrude from z to z+h. Back expands the profile at the root."""
        if back:
            mean = sum((V(xy) for xy in points), V((0, 0))) / len(points)
            root = [self.at(*(mean + (V(p) - mean) * (1 + back)), z) for p in points]
            top = [self.at(x, y, z + h) for x, y in points]
            self.p.loft(mat, (root, top), b, segments)
        else:
            self.p.prism(mat, [self.at(x, y, z + h * 0.5) for x, y in points], self.n * h, b, segments)

    def panel(self, mat, w, h, z=0, thick=0.016, cut=0.01, b=0, back=0, segments=1):
        self.poly(mat, outline(w, h, cut), thick, b, z, back, segments)

    def strip(self, mat, w, h, z=0, thick=0.008, b=0):
        self.poly(mat, [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], thick, b, z)

    def studs(self, coords, z=0, r=0.023, mat="steel"):
        if not self.p.rig.draft:
            for x, y in coords:
                self.p.bolt(self.at(x, y, z), self.n, r, mat)

    def stencil(self, mat, islands):
        """Keep each printed mark intact when the distance mesh drops microdetail."""
        vertices, faces = [], []
        for outline, z, depth in islands:
            start, n = len(vertices), len(outline)
            # Key the stencil into its backing while retaining the printed face.
            vertices.extend(self.at(x, y, h) for h in (z - 0.004, z + depth) for x, y in outline)
            for i in range(n):
                a, b = start + i, start + (i + 1) % n
                faces.append((a, b, b + n, a + n))
            faces.append(tuple(reversed(range(start, start + n))))
            faces.append(tuple(range(start + n, start + 2 * n)))
        self.p.mesh(mat, vertices, faces)

    def bands(self, width, height, n, z=0.001, mat="ink", left=False):
        """Alternating safety hashes with staggered ends."""
        step = width / (n + 0.5)
        skew = step * (0.53 if not left else -0.53)
        strokes = []
        for i in range(n):
            x = (i - n / 2) * step - skew / 2 + 0.21 * step
            y, w = height / 2, step * 0.558
            strokes.append(([(x, -y), (x + w, -y), (x + w + skew, y), (x + skew, y)], z, 0.002))
        self.stencil(mat, strokes)

    def stamp(self, text, w, h, mat="white", z=0):
        if self.p.rig.draft:
            return
        pitch = w / len(text)
        strokes = []
        for i, char in enumerate(text):
            for glyph in GLYPHS[char]:
                coords = [
                    (pitch * (i - len(text) / 2 + 0.082 + 0.14 * x), h * (0.1 * y - 0.5)) for x, y in glyph
                ]
                strokes.append((coords, z, 0.002))
        self.stencil(mat, strokes)

    def blades(self, w, h, n, depth=0.032, mat="titanium", z=0):
        self.panel("ink", w, h, z, 0.019, cut=min(0.05, h * 0.12))
        if self.p.rig.draft:
            return
        pitch = h / n
        for i in range(n):
            y = (i + 0.5 - n * 0.5) * pitch
            span = (0.9 if i in (0, n - 1) else 0.964) * w
            edge = [
                self.at(x, y + dy * pitch, z + dz)
                for x in (-span / 2,)
                for dy, dz in [(-0.26, depth), (-0.13, depth + 0.008), (0.25, 0.014), (0.06, 0.014)]
            ]
            self.p.prism(mat, [v + self.u * span * 0.5 for v in edge], self.u * span)

    def warning(self, r=0.07, z=0):
        self.stencil(
            "ink",
            [
                ([(-r, -0.78 * r), (r, -0.78 * r), (0, 0.97 * r)], z - 0.019, 0.022),
                (
                    [
                        (x * r, y * r)
                        for x, y in [(-0.07, -0.25), (0.07, -0.25), (0.07, 0.32), (-0.07, 0.32)]
                    ],
                    z + 0.005,
                    0.001,
                ),
                (
                    [
                        (x * r, y * r)
                        for x, y in [(-0.07, -0.52), (0.07, -0.52), (0.07, -0.38), (-0.07, -0.38)]
                    ],
                    z + 0.005,
                    0.001,
                ),
            ],
        )
        self.poly(
            "yellow", [(-r * 0.77, -0.646 * r), (r * 0.77, -0.646 * r), (0, 0.69 * r)], 0.022, z=z - 0.017
        )


def sideplate(p, center, side):
    return Plate(p, center, (0, 0, -side))


# Single-use stencil alphabets. The split zero leaves bridges for a physical mask.
GLYPHS = {
    "T": [[(0, 10), (6, 10), (6, 8), (4, 8), (4, 0), (2, 0), (2, 8), (0, 8)]],
    "0": [
        [
            (2.68, 0),
            (1, 0),
            (0, 1),
            (0, 9),
            (1, 10),
            (2.68, 10),
            (2.68, 8.2),
            (1.9, 8.2),
            (1.9, 1.8),
            (2.68, 1.8),
        ],
        [
            (3.32, 0),
            (5, 0),
            (6, 1),
            (6, 9),
            (5, 10),
            (3.32, 10),
            (3.32, 8.2),
            (4.1, 8.2),
            (4.1, 1.8),
            (3.32, 1.8),
        ],
    ],
    "2": [
        [
            (0, 7),
            (0, 9),
            (1, 10),
            (5, 10),
            (6, 9),
            (6, 5.4),
            (2.1, 2.25),
            (2.1, 1.86),
            (6, 1.86),
            (6, 0),
            (0, 0),
            (0, 3.21),
            (4.11, 6.37),
            (4.11, 8.13),
            (1.87, 8.13),
            (1.87, 7),
        ]
    ],
    "8": [
        [
            (0, 1),
            (1, 0),
            (2.7, 0),
            (2.7, 1.7),
            (1.79, 1.7),
            (1.79, 4.14),
            (2.7, 4.14),
            (2.7, 5.86),
            (1.79, 5.86),
            (1.79, 8.3),
            (2.7, 8.3),
            (2.7, 10),
            (1, 10),
            (0, 9),
            (0, 5.66),
            (0.74, 5),
            (0, 4.34),
        ]
    ],
    "X": [
        [
            (0, 10),
            (1.92, 10),
            (3, 6.95),
            (4.08, 10),
            (6, 10),
            (4.02, 5),
            (6, 0),
            (4.08, 0),
            (3, 3.05),
            (1.92, 0),
            (0, 0),
            (1.98, 5),
        ]
    ],
    "-": [[(0.6, 4.2), (0.6, 5.8), (5.4, 5.8), (5.4, 4.2)]],
}
GLYPHS["8"].append([(6 - x, y) for x, y in GLYPHS["8"][0]])

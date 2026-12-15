"""Local SERAPH tooling for machined profiles, markings, journals and actuators."""

from math import cos, sin, tau

from forge import V, basis
from mathutils import Matrix

X = V((1, 0, 0))
Y = V((0, 1, 0))
Z = V((0, 0, 1))
ORIGIN = V((0, 0, 0))
TREAD_STATIONS = 32
CABLE_LINKS = 8
LINK_LENGTH = 0.086

# Seven outer creases and a clipped chin. Coordinates run around the section.
FAIRING = (
    (-0.74, 0.87),
    (-0.35, 1),
    (0.38, 1),
    (0.75, 0.87),
    (1, 0.34),
    (0.94, -0.43),
    (0.57, -0.92),
    (0.14, -1),
    (-0.41, -0.96),
    (-0.89, -0.65),
    (-1, 0.32),
)


def housing(part, mat, rows, bevel=0.008, shape=FAIRING, s=1, axis="y", segments=2, smooth=False):
    """Loft cross-sections (distance, span, thickness, lateral offset, camber)."""

    def section(d, width, depth, side=0, rise=0):
        for u, v in shape:
            a, b = s * (side + u * width), rise + v * depth
            yield (a, d, b) if axis == "y" else ((a, b, d) if axis == "z" else (d, a, b))

    part.loft(mat, [section(*row) for row in rows], bevel, segments, smooth)


def machined(part, mat, center, axis, profile, n=24):
    """Turn a closed list of (radius, distance) pairs on a lathe."""
    c = V(center)
    x, y, z = basis(axis)
    verts, faces = [], []
    m = len(profile)
    for i in range(n):
        d = cos(tau * i / n) * x + sin(tau * i / n) * y
        verts.extend(c + r * d + u * z for r, u in profile)
        a, b = m * i, m * ((i + 1) % n)
        for j in range(m):
            f = (j + 1) % m
            faces.append((a + j, a + f, b + f, b + j))
    part.mesh(mat, verts, faces, smooth=True)


def journal(p, center, axis, r, n=16, pins=0, mat="titanium"):
    """Recessed bearing cap. Centre is the face of its mounting bracket."""
    c = V(center)
    x, y, z = basis(axis)
    p.cyl("iron", c - z * 0.17 * r, c + z * 0.035 * r, r, 0.976 * r, n)
    machined(
        p,
        mat,
        c,
        z,
        [
            (r * u, r * v)
            for u, v in ((0.93, 0), (0.93, 0.097), (0.854, 0.175), (0.69, 0.175), (0.65, 0.135), (0.65, 0))
        ],
        n,
    )
    p.cyl("black", c, c + z * 0.107 * r, 0.645 * r, n=n)
    p.cyl("chrome", c + z * 0.096 * r, c + z * 0.153 * r, 0.491 * r, 0.442 * r, n)
    p.cyl("titanium", c + z * 0.151 * r, c + z * 0.184 * r, 0.35 * r, 0.313 * r, 8)
    p.cyl("ink", c + z * 0.183 * r, c + z * 0.188 * r, 0.181 * r, n=6)
    for i in range(pins):
        a = tau * i / pins
        p.bolt(c + (x * cos(a) + y * sin(a)) * (r * 0.79) + z * 0.176 * r, z, r * 0.082)


def vector_plate(part, mat, origin, u, v, polygon, thickness=0.002):
    """A small raised marking on a flat mounting plane."""
    x, y = V(u), V(v)
    n = x.cross(y).normalized()
    part.prism(mat, [V(origin) + x * a + y * b for a, b in polygon], n * thickness)


def pennant(part, origin, u, v, mat="accent"):
    """SERAPH's three swept vanes. Fitted to a unit square."""
    for i in range(3):
        b, a = 0.285 * i, 0.088 * i
        vector_plate(
            part,
            mat if i != 1 else "panel",
            origin,
            u,
            v,
            [(a, b), (0.61 - 0.08 * i, b), (1 - a, b + 0.182), (0.25 + a, b + 0.182)],
        )


def serial(part, origin, u, v, mat="ink"):
    """SR-03 in a locally constructed aircraft stencil. Origin is bottom left."""
    glyphs = [
        [
            (1, 1),
            (0.19, 1),
            (0, 0.82),
            (0, 0.59),
            (0.18, 0.5),
            (0.82, 0.5),
            (1, 0.37),
            (1, 0.13),
            (0.83, 0),
            (0, 0),
        ],
        [(0, 0), (0, 1), (0.83, 1), (1, 0.81), (1, 0.635), (0.79, 0.48), (0, 0.48)],
        [(0.21, 0.5), (0.87, 0.5)],
        [(0, 0.16), (0, 0.84), (0.19, 1), (0.81, 1), (1, 0.84), (1, 0.16), (0.81, 0), (0.19, 0), (0, 0.18)],
        [(0, 1), (0.88, 1), (1, 0.84), (1, 0.62), (0.79, 0.5), (1, 0.38), (1, 0.15), (0.83, 0), (0, 0)],
    ]
    for i, path in enumerate(glyphs):
        paths = [path]
        if i == 1:
            paths.append([(0.49, 0.48), (1, 0)])
        if i == 4:
            paths.append([(0.79, 0.5), (0.26, 0.5)])
        base = V(origin) + i * 0.992 * V(u)
        for stroke in paths:
            for a, b in zip(stroke, stroke[1:]):
                a, b = (V((0.688 * x, y)) for x, y in (a, b))
                d = (b - a).normalized()
                h = V((d.y, -d.x)) * 0.064
                vector_plate(
                    part,
                    mat,
                    base,
                    u,
                    v,
                    (a + h - d * 0.024, b + h + d * 0.024, b - h + d * 0.024, a - h - d * 0.024),
                    0.0014,
                )


def hose(p, mat, points, r=0.012):
    p.tube(mat, points, r, 7, smooth=3)
    for a, b in ((0, 1), (-1, -2)):
        v = (V(points[b]) - V(points[a])).normalized()
        c = V(points[a])
        p.cyl("titanium", c - r * 0.5 * v, c + r * 2.3 * v, r * 1.48, n=8)
        p.cyl("accent", c + r * 2.32 * v, c + r * 3.06 * v, r * 1.34, n=8)


class Ram:
    """Two independent constant-length pieces. The rod slides inside a bore."""

    def __init__(self, rig, name, root, a, driven, b, r, length, shaft, offset, pin=X):
        self.root = root
        self.driven = driven
        self.a, self.b = V(a), V(b)
        self.travel = (length, shaft)
        self.pin = V(pin)
        self.barrel = rig.part(name + "_case", root, a, layer=2, explode=offset)
        self.ram = rig.part(name + "_rod", driven, b, layer=2, explode=V(offset) * 1.15)
        for mat, lo, hi, radius in (
            ("titanium", 0, r, 1.0),
            ("alloy", r, length - 1.08 * r, 1.07),
            ("navy", length - 1.08 * r, length - 0.42 * r, 1.19),
            ("accent", length - 0.42 * r, length - 0.18 * r, 1.14),
            ("titanium", length - 0.18 * r, length, 1.00),
            ("rubber", length, length + 0.093 * r, 0.835),
        ):
            machined(
                self.barrel,
                mat,
                ORIGIN,
                Y,
                [(0.671 * r, lo), (radius * r, lo), (radius * r, hi), (0.671 * r, hi)],
                12,
            )
        self.ram.cyl("chrome", ORIGIN, -shaft * Y, 0.602 * r, n=12)
        self.ram.cyl("iron", ORIGIN, -0.74 * r * Y, 0.903 * r, n=12)
        for node, center in ((root, self.a), (driven, self.b)):
            node.cyl("iron", center - r * 1.46 * self.pin, center + r * 1.46 * self.pin, r * 1.39, n=12)
            node.cyl("accent", center - r * 1.49 * self.pin, center + r * 1.49 * self.pin, r * 0.72, n=8)
            for face in (-1, 1):
                node.bolt(center + face * r * 1.49 * self.pin, face * self.pin, r * 0.434)

    def pose(self, _):
        other = self.root.local(self.driven.world(self.b))
        span = other - self.a
        if not max(self.travel) < span.length < sum(self.travel):
            raise ValueError(f"{self.ram.name} is outside its stroke at {span.length:.4f} m")
        # Project the clevis pin onto the plane perpendicular to the slide.
        # This keeps the barrel roll stable as the rod moves through -Y.
        axis = span.normalized()
        normal = self.pin.cross(axis).normalized()
        q = Matrix((axis.cross(normal), axis, normal)).transposed().to_quaternion()
        self.barrel.pose(rot=q)
        self.ram.pose(rot=self.driven.rotation.inverted() @ self.barrel.rotation)


class Conduit:
    """A fixed length cable carrier bent into equal angular increments."""

    def __init__(self, rig, name, start, a, end, b, bow, explode):
        self.start, self.end = start, end
        self.a, self.b, self.bow = V(a), V(b), V(bow).normalized()
        self.links = []
        self.length = LINK_LENGTH
        for i in range(CABLE_LINKS):
            terminal = i in (0, CABLE_LINKS - 1)
            p = rig.part(
                name + str(i),
                self.links[-1] if i else start,
                self.length * Y if i else a,
                layer=2,
                explode=ORIGIN if i else explode,
            )
            self.links.append(p)
            p.cyl("rubber", ORIGIN, self.length * Y, 0.018, n=9)
            p.cyl("alloy" if terminal else "carbon", -0.009 * Y, 0.014 * Y, 0.021, 0.022, 10)
            p.cyl("accent" if terminal else "titanium", 0.014 * Y, 0.021 * Y, 0.021, 0.019, 10)
        for node, center in ((start, self.a), (end, self.b)):
            node.cyl("black", center - 0.028 * X, center + 0.028 * X, 0.034, n=12)
            node.cyl("accent", center - 0.03 * X, center + 0.03 * X, 0.021, n=10)

    def pose(self, _):
        ray = self.start.local(self.end.world(self.b)) - self.a
        count = len(self.links)
        ratio = ray.length / self.length
        if not count * 0.45 < ratio < count:
            raise ValueError(f"{self.links[0].name} cable travel {ray.length:.4f} m")
        ray.normalize()
        axis = ray.cross(self.bow).normalized()
        bow = axis.cross(ray)
        # The distance along the chord in link lengths is
        # sin(n * half_angle) / sin(half_angle).
        lo, hi = 0.0, 0.5 * tau / count
        for _ in range(22):
            half = (lo + hi) * 0.5
            if sin(count * half) > ratio * sin(half):
                lo = half
            else:
                hi = half
        parent = None
        for i, p in enumerate(self.links):
            a = (count - 1 - 2 * i) * half
            tangent = ray * cos(a) + bow * sin(a)
            q = Matrix((axis, tangent, axis.cross(tangent))).transposed().to_quaternion()
            p.pose(rot=parent.inverted() @ q if parent else q)
            parent = q
        last = self.links[-1]
        if (last.world(Y * self.length) - self.end.world(self.b)).length > 0.00001:
            raise ValueError(f"Unseated cable ferrule at {last.name}")


def wheel(p, center, radius, outer=1):
    """Grooved high-pressure tyre with a separate rim, spokes and brake cover."""
    c, r = V(center), radius

    def turn(mat, profile, n=TREAD_STATIONS):
        machined(p, mat, c, X, [(u * r, v * r) for u, v in profile], n)

    turn(
        "rubber",
        (
            (0.586, -0.293),
            (0.674, -0.361),
            (0.807, -0.369),
            (0.931, -0.288),
            (0.987, -0.213),
            (1, -0.155),
            (0.979, -0.129),
            (1, -0.096),
            (1, -0.041),
            (0.965, 0),
            (1, 0.041),
            (1, 0.096),
            (0.979, 0.129),
            (1, 0.155),
            (0.987, 0.213),
            (0.931, 0.288),
            (0.807, 0.369),
            (0.674, 0.361),
            (0.586, 0.293),
        ),
    )
    turn("tread", ((0.73, 0.359), (0.755, 0.381), (0.772, 0.38), (0.786, 0.348)))
    turn(
        "alloy",
        (
            (0.568, -0.321),
            (0.624, -0.311),
            (0.614, 0.317),
            (0.632, 0.327),
            (0.631, 0.371),
            (0.56, 0.379),
            (0.517, 0.318),
            (0.516, -0.235),
            (0.45, -0.259),
        ),
    )
    p.cyl("iron", c - X * 0.224 * r, c + X * 0.224 * r, r * 0.541, n=24)
    for f in (-1, 1) if outer == 0 else (outer,):
        for j in range(7):
            a = tau * j / 7
            d = Y * cos(a) + Z * sin(a)
            g = Z * cos(a) - Y * sin(a)
            p.prism(
                "steel",
                [
                    c + (0.311 * f * X + d * u + g * v) * r
                    for u, v in (
                        (0.124, -0.071),
                        (0.463, -0.124),
                        (0.568, -0.094),
                        (0.549, 0.036),
                        (0.171, 0.098),
                    )
                ],
                X * 0.077 * r,
            )
        journal(p, c + X * r * 0.302 * f, X * f, r * 0.298, 14, mat="accent")

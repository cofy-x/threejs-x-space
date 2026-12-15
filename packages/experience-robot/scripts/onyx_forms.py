"""Profiles, turned details and local assembly helpers for ONYX."""

from math import cos, pi, sin

from forge import Q


def place(part, p, q=None):
    """Bake parent-local hinges after solving a mechanism in world coordinates."""
    if q is None:
        q = Q()
    if part.parent:
        part.pose(part.parent.local(p), part.parent.rotation.inverted() @ q)
    else:
        part.pose(p, q)


def stations(control, steps):
    """Cardinal interpolation between loft stations, with clamped tangents."""
    if steps <= 1:
        return control
    rows = [control[0], *control, control[-1]]
    out = []
    for i in range(len(control) - 1):
        section = list(zip(*rows[i : i + 4]))
        for j in range(steps):
            u = j / steps
            out.append(
                tuple(
                    b
                    + 0.5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (3 * b - 3 * c + d - a)))
                    for a, b, c, d in section
                )
            )
    return [*out, control[-1]]


# The wider upper bevel catches the overhead strip. The narrower lower land
# leaves room for seam gaskets under adjacent panels.
CAP = (
    (-0.58, -1),
    (-0.87, -0.79),
    (-1, -0.27),
    (-0.96, 0.39),
    (-0.7, 0.78),
    (-0.37, 0.95),
    (0, 1),
    (0.37, 0.95),
    (0.7, 0.78),
    (0.96, 0.39),
    (1, -0.27),
    (0.87, -0.79),
    (0.58, -1),
)
CUT = (
    (-0.72, -1),
    (-1, -0.6),
    (-1, 0.31),
    (-0.69, 0.81),
    (0, 1),
    (0.69, 0.81),
    (1, 0.31),
    (1, -0.6),
    (0.72, -1),
)


def shell(link, mat, control, axis="z", bevel=0.004, steps=1, profile=CAP, smooth=True):
    """(station, centre U/V, half width/height[, roll]) section loft."""
    rings = []
    for k, u, v, w, h, *roll in stations(control, steps):
        angle = roll[0] if roll else 0
        ring = []
        for x, y in profile:
            a = u + x * w * cos(angle) - y * h * sin(angle)
            b = v + y * h * cos(angle) + x * w * sin(angle)
            ring.append((a, b, k) if axis == "z" else (a, k, b) if axis == "y" else (k, b, a))
        rings.append(ring)
    link.loft(mat, rings, bevel, 1, smooth)


def axle(link, x, y, z, side, radius, finish="steel", detail=True):
    """Turned bearing at a flush side wall. x is already signed."""

    def ring(mat, start, end, r, n=16):
        big = n == 16 and radius > 0.041
        link.cyl(
            mat,
            (x + side * start * radius, y, z),
            (x + side * end * radius, y, z),
            radius * r,
            n=24 if big else n,
            bevel=0.0011 if big and mat == finish else 0,
        )

    # Each race has a shoulder under the preceding one. The crown lengths
    # stay the same when a low-detail stream simplifies the hidden flanges.
    ring("ink", -0.08, 0.06, 1)
    ring(finish, -0.05, 0.148, 0.902)
    ring("black", -0.015, 0.17, 0.68)
    if detail and not link.rig.draft:
        ring("titanium", 0.028, 0.196, 0.533, 12)
        ring("ink", 0.06, 0.202, 0.33, 6)
        ring("steel", 0.09, 0.213, 0.187, 6)
        if radius > 0.043:
            holes(link, x + side * 0.151 * radius, y, z, side, 0.783 * radius, 6, 0.056 * radius)


def stripes(part, x, y, z, side, length, angle=0, mat="alloy", n=3):
    """Parallel service strokes following the local shear of the panel."""
    for i in range(n):
        dz = i * 0.185 * length
        a = y - dz * sin(angle)
        b = z + dz * cos(angle)
        part.prism(
            mat,
            [
                (
                    x,
                    a + (u * cos(angle) - v * sin(angle)) * length,
                    b + (v * cos(angle) + u * sin(angle)) * length,
                )
                for u, v in ((0, 0), (0.808, -0.36), (0.808, -0.258), (0, 0.102))
            ],
            (0.001 * side, 0, 0),
        )


def holes(part, x, y, z, side, r, count, bore, mat="ink", start=0):
    """Radial recesses on a hub or seal."""
    for i in range(count):
        a = i * 2 * pi / count + start
        dy, dz = r * cos(a), r * sin(a)
        part.cyl(mat, (x - 0.0004 * side, y + dy, z + dz), (x + 0.0004 * side, y + dy, z + dz), bore, n=6)

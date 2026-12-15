"""Crimped fluid hoses between moving carriages. The links keep their arc length."""

from math import cos, pi, sin

from forge import V, rot
from mathutils import Matrix
from vortex_shop import Y


def feed(rig, key, start, stop, guide, length, radius, count):
    """Articulate a constant-length run in a plane through the two nipples."""
    owner, end = rig.parts[start[0]], rig.parts[stop[0]]
    at, to = V(start[1:]), V(stop[1:])
    parent, links = owner, []
    step = length / count
    for part, socket in ((owner, at), (end, to)):
        part.box("iron", socket, (radius * 3.4, radius * 2.9, radius * 3.4), radius * 0.6, segments=1)
        part.cyl("steel", socket - radius * 1.32 * Y, socket + radius * 1.32 * Y, radius * 1.46, n=8)
    for i in range(count):
        link = rig.part(key + str(i), parent, layer=2)
        link.cyl("rubber", -0.38 * radius * Y, (step + 0.38 * radius) * Y, radius, n=10)
        link.cyl("black", -0.22 * radius * Y, 0.22 * radius * Y, 1.122 * radius, n=10)
        if i == 0 or i == count - 1:
            a = step * (0.4 if i == 0 else 0.6)
            link.cyl("titanium", (a - radius) * Y, (a + radius) * Y, radius * 1.32, n=8)
            link.cyl("copper", (a - 0.31 * radius) * Y, (a + 0.31 * radius) * Y, radius * 1.38, n=8)
        if i == count // 2:
            link.cyl("accent", step * 0.29 * Y, step * 0.83 * Y, radius * 1.085, n=10)
        parent = link
        links.append(link)

    def bend():
        delta = owner.local(end.world(to)) - at
        ratio = delta.length / step
        assert 0 < ratio < count, f"{key} out of reach at {ratio * step:g} m"
        # Equal angular increments make the chord length the sum of a
        # finite cosine series. Its monotone branch has one physical root.
        low, high = 0, pi / count
        for _ in range(21):
            a = (low + high) * 0.5
            if sin(count * a) > sin(a) * ratio:
                low = a
            else:
                high = a
        axis = delta.normalized()
        x = axis.cross(guide).normalized()
        tangent = cos((count - 1) * a) * axis + sin((count - 1) * a) * x.cross(axis)
        links[0].pose(at, Matrix((x, tangent, x.cross(tangent))).transposed().to_quaternion())
        joint = rot(x=-2 * a)
        for tube in links[1:]:
            tube.pose((0, step, 0), joint)

    return bend


def routes(s):
    tag = "_l" if s > 0 else "_r"
    return [
        (
            "return" + tag,
            ("bicep" + tag, s * 0.108, -0.664, 0.083),
            ("elbow" + tag, s * 0.116, 0.023, 0.128),
            V((0.563 * s, 0, 0.826)),
            0.406,
            0.016,
            10,
        ),
        (
            "coolant" + tag,
            ("knee" + tag, s * 0.163, -0.017, -0.147),
            ("tibia" + tag, s * 0.098, -0.278, -0.15),
            V((0.45 * s, 0, -0.88)),
            0.314,
            0.015,
            9,
        ),
        (
            "flank" + tag,
            ("port" + tag, s * 0.026, 0.185, 0.031),
            ("sternum", s * 0.437, -0.241, -0.144),
            V((0.412 * s, 0.228, 0.96)),
            0.499,
            0.017,
            12,
        ),
    ]


def plumb(rig):
    lines = [feed(rig, *line) for s in (-1, 1) for line in routes(s)]

    def flex():
        for bend in lines:
            bend()

    return flex

"""Constant-section telescopes between sockets in different moving frames."""

from forge import V
from mathutils import Matrix

X, Y = V((1, 0, 0)), V((0, 1, 0))


def aligned(v, pin=X):
    """Keep the cross pin transverse to the stroke, without a roll singularity."""
    y = v.normalized()
    z = pin.cross(y).normalized()
    return Matrix((y.cross(z), y, z)).transposed().to_quaternion()


def pair_links(p, s):
    tag = "_l" if s > 0 else "_r"

    def local(key):
        return p.get(key) or p[key + tag]

    def connect(key, start, end, r, stock="titanium", n=2):
        a, b = local(start[0]), local(end[0])
        pos = V((s * start[1], *start[2:]))
        dest = V((s * end[1], *end[2:]))
        return key + tag, a, pos, b, dest, r, stock, n

    return [
        connect(
            "mandible", ("head", 0.092, -0.019, 0.185), ("cheek", 0.219, -0.154, 0.137), 0.019, "alloy", 3
        ),
        connect(
            "medial", ("toe", -0.17, -0.181, 0.412), ("instep", -0.169, 0.107, -0.33), 0.016, "titanium"
        ),
        connect("lateral", ("toe", 0.17, -0.181, 0.412), ("instep", 0.169, 0.107, -0.33), 0.016, "accent"),
        connect("mast", ("sternum", 0.294, -0.154, -0.058), ("neck", 0.12, -0.324, -0.2), 0.033, "iron", 3),
        connect(
            "oblique", ("keel", 0.221, 0.047, 0.172), ("port", 0.003, 0.006, -0.052), 0.039, "titanium", 2
        ),
        connect(
            "bracelet", ("keel", 0.224, -0.087, 0.209), ("port", -0.022, 0.023, 0.034), 0.024, "iron", 2
        ),
        connect(
            "wishbone", ("shoulder", -0.053, 0.085, 0.098), ("hub", -0.221, 0.082, 0.011), 0.042, "iron", 3
        ),
        connect(
            "trackrod",
            ("shoulder", -0.051, -0.105, 0.096),
            ("hub", -0.222, -0.078, -0.029),
            0.035,
            "accent",
            3,
        ),
        connect(
            "damper", ("shin", 0.262, 0.462, -0.135), ("bogie", -0.228, 0.083, 0.033), 0.048, "accent", 3
        ),
        connect(
            "stay", ("shin", 0.191, 0.219, -0.095), ("bogie", -0.217, -0.078, -0.031), 0.031, "titanium", 3
        ),
        connect(
            "cam", ("sternum", 0.381, -0.025, 0.396), ("lamp", 0.013, -0.061, -0.058), 0.043, "black", 3
        ),
        connect(
            "guide", ("sternum", 0.433, 0.047, 0.211), ("lamp", 0.095, 0.049, -0.119), 0.033, "steel", 3
        ),
        connect("brace", ("shuttle", 0, 0, 0), ("nose", 0.144, -0.149, -0.091), 0.031, "iron", 2),
        connect(
            "rack", ("sternum", 0.336, 0.132, -0.129), ("hood", -0.165, -0.087, -0.55), 0.021, "black", 3
        ),
        connect("post", ("keel", 0.149, 0.139, 0.003), ("tub", 0.234, 0.073, -0.18), 0.05, "steel", 3),
        connect("pillar", ("column", 0.277, 0.018, 0.09), ("canopy", 0.512, 0.04, 0.096), 0.051, "iron", 2),
        connect(
            "heel_lift",
            ("tibia", -0.107, -0.081, -0.048),
            ("shin", -0.121, 0.111, -0.124),
            0.039,
            "accent",
            3,
        ),
        connect("quad", ("thigh", 0.082, -0.09, -0.091), ("knee", 0.133, 0.022, -0.089), 0.053, "steel", 2),
        connect(
            "elbow_lift",
            ("bicep", -0.082, -0.375, -0.082),
            ("elbow", -0.122, -0.113, -0.102),
            0.034,
            "accent",
        ),
        connect(
            "gate", ("canopy", 0.496, 0.206, 0.052), ("door", -0.122, -0.047, -0.169), 0.026, "iron", 3
        ),
        connect("flap", ("canopy", 0.366, 0.539, -0.59), ("hatch", 0.405, -0.034, -0.21), 0.039, "iron", 2),
    ]


def travel(p, spec):
    _, base, at, end, to, *_ = spec
    return base.local(end.world(to)) - at


def prepare(rig, motion):
    """Derive stroke and overlap from the actual path instead of two poses."""
    p = rig.parts
    specs = pair_links(p, 1) + pair_links(p, -1)
    bounds = {k: [100, 0] for k, *_ in specs}
    for i in range(201):
        motion(p, i / 200)
        for spec in specs:
            vector = travel(p, spec)
            length = vector.length
            lo, hi = bounds[spec[0]]
            bounds[spec[0]] = [min(lo, length), max(hi, length)]

    links = []
    for spec in specs:
        name, base, at, end, to, r, stock, count = spec
        lo, hi = bounds[name]
        while hi / count > lo * 0.91 and count < 5:
            count += 1
        length = min(lo * 0.957, hi / (count - 0.19))
        parent, tubes = base, []
        for i in range(count):
            rod = rig.part(
                name + str(i),
                parent,
                layer=2,
                explode=(0.095 if name.endswith("l") else -0.095, 0, 0) if i == 0 else (0, 0, 0),
            )
            rad = r * (1 - 0.51 * i / (count - 1))
            rod.cyl(
                stock if not i else "chrome" if i == count - 1 else "steel",
                (0, 0, 0),
                (0, length, 0),
                rad,
                n=8 if rig.draft else 14,
            )
            if not rig.draft:
                if i < count - 1:
                    for f in (0.81, 0.944):
                        rod.cyl(
                            "black" if f < 0.9 else "alloy",
                            (0, length * f - 0.004, 0),
                            (0, length * f + 0.007, 0),
                            rad * 1.12,
                            n=14,
                        )
                if i == 0 or i == count - 1:
                    y = 0 if i == 0 else length
                    rod.cyl("iron", (-r, y, 0), (r, y, 0), r * 1.06, n=14, bevel=0.004)
                    rod.cyl("steel", (-r * 1.13, y, 0), (r * 1.13, y, 0), r * 0.58, n=10)
            parent = rod
            tubes.append(rod)
        # Use a transverse pin as pole. The nose brace crosses -Y during
        # the fold and aiming from +Y directly introduces a half-turn.
        pin = Y if name.startswith(("wishbone", "trackrod", "damper", "stay", "gate", "mandible")) else X
        links.append((spec, tubes, length, pin))

    def stroke():
        for spec, tubes, length, pin in links:
            v = travel(p, spec)
            step = (v.length - length) / (len(tubes) - 1)
            tubes[0].pose(spec[2], aligned(v, pin))
            for sleeve in tubes[1:]:
                sleeve.pose((0, step, 0))

    return stroke

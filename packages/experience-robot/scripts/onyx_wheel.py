"""Dual-row drives with six hinged tyre cassettes per side."""

from math import cos, pi, sin

from forge import V, ease, pulse, rot
from onyx_cruiser import mount_guard
from onyx_forms import CUT, axle, holes, place, shell, stripes
from onyx_motion import HUB, down


SPINDLE = 0.122
SPINDLE_RADIUS = 0.0257
DRIVE_SEAT = 0.022
FORK_SEAT = 0.024
STOCK = 0.313
SLEEVE = 0.304
PISTON = 0.297
RODS = 0.382


def radial(x, radius, angle):
    return V((x, radius * cos(angle), radius * sin(angle)))


def sector(link, material, section, mid, span=pi / 3 - 0.012, n=8):
    rings = [[radial(x, r, mid + span * (i / n - 0.5)) for x, r in section] for i in range(n + 1)]
    link.loft(material, rings, smooth=True)


def tread(link, width, r, mid):
    """True recessed directional sipes. Vary the angular offset with the
    profile of the tyre so each groove hooks as it crosses the shoulder."""
    x = width
    if link.rig.draft:
        sector(
            link,
            "rubber",
            [
                (0.022 * x, r - 0.069),
                (0.022 * x, r),
                (0.51 * x, r - 0.005),
                (0.95 * x, r - 0.035),
                (0.95 * x, r - 0.069),
            ],
            mid,
        )
        return
    rows = []
    for f, depth, relief in (
        (0.008, 0.069, 0),
        (0.008, 0.004, 0.65),
        (0.041, 0.0003, 0.85),
        (0.116, 0, 1),
        (0.42, 0.002, 1),
        (0.694, 0.009, 1),
        (0.865, 0.019, 1),
        (0.964, 0.034, 0.81),
        (1, 0.049, 0.26),
        (0.991, 0.055, 0),
        (0.935, 0.068, 0),
        (0.87, 0.072, 0),
    ):
        path = [(0, 0)]
        for i in range(4):
            mark = (i + 0.19 + 0.53 * f + 0.071 * sin(f * pi * 1.47)) / 4
            path.extend(
                (mark + u, d * relief)
                for u, d in (
                    (-0.018, 0),
                    (-0.009, 0.0007),
                    (-0.005, 0.004),
                    (0.005, 0.004),
                    (0.009, 0.0007),
                    (0.018, 0),
                    (0.070, 0),
                )
            )
        path.append((1, 0))
        rows.append([radial(f * x, r - depth - d, mid + (u - 0.5) * (pi / 3 - 0.004)) for u, d in path])
    link.loft("rubber", list(zip(*rows)), smooth=True)
    sector(
        link,
        "tread",
        [(0.992 * x, r - 0.051), (1.002 * x, r - 0.049), (1.002 * x, r - 0.052), (0.989 * x, r - 0.055)],
        mid,
        n=10,
    )
    # Embossed wear bars at the sides of the wet channel.
    for j in range(3):
        a = mid - 0.32 + j * 0.048
        link.box("tread", radial(0.993 * x, r - 0.057, a), (0.002, 0.008, 0.009), rot=(a, 0, 0))


def rim(link, x, r, mid, index):
    sector(
        link,
        "titanium",
        [(0.048 * x, r - 0.091), (0.048 * x, r - 0.069), (0.94 * x, r - 0.067), (0.948 * x, r - 0.09)],
        mid,
    )
    if link.rig.draft:
        return
    sector(
        link,
        "steel",
        [(0.918 * x, r - 0.071), (0.958 * x, r - 0.067), (0.959 * x, r - 0.072), (0.93 * x, r - 0.075)],
        mid,
        n=11,
    )
    sector(
        link,
        "accent",
        [(0.937 * x, r - 0.077), (0.963 * x, r - 0.078), (0.963 * x, r - 0.083), (0.94 * x, r - 0.084)],
        mid,
    )
    sector(
        link,
        "carbon",
        [(0.206 * x, r - 0.088), (0.332 * x, r - 0.100), (0.658 * x, r - 0.100), (0.809 * x, r - 0.088)],
        mid,
    )
    if index in (0, 3):
        sector(
            link,
            "alloy",
            [
                (0.953 * x, r - 0.077),
                (0.967 * x, r - 0.077),
                (0.967 * x, r - 0.083),
                (0.953 * x, r - 0.083),
            ],
            mid,
            0.264,
            4,
        )
    side = 1 if x > 0 else -1
    # One pin per shared joint. A crescent tooth supports the outer pin.
    angle = mid + pi / 6
    outer = index in (1, 4)
    pivot = radial(0.89 * x, r - (0.005 if outer else 0.09), angle)
    if outer:
        sector(
            link,
            "tread",
            [(0.047 * x, r - 0.073), (0.042 * x, r - 0.018), (0.773 * x, r - 0.027), (0.83 * x, r - 0.069)],
            angle,
            0.039,
            2,
        )
    else:
        link.cyl("black", pivot - V((0.74 * x, 0, 0)), pivot, 0.016, n=10)
        link.bolt(pivot, (side, 0, 0), 0.009)
    # The spoke clevis has a transverse pin just under the rim.
    pivot = radial(0.95 * x, r - 0.093, mid)
    link.cyl("iron", pivot - V((0.87 * x, 0, 0)), pivot, 0.026, n=12)
    axle(link, pivot.x, pivot.y, pivot.z, side, 0.019, detail=False)


def spoke_blade(link, side, width, radius, pole):
    w = width * 0.302
    run = radius - 0.123
    # The four blades around the split fold further into the drum. Keep
    # their heels clear of both the sliding spindle and the two long poles.
    tip = run if pole else run - 0.041
    shell(
        link,
        "titanium",
        [
            (-tip, 0, 0.002, w * 0.53, 0.015),
            (-0.74 * run, 0, 0.009, w * 0.621, 0.032),
            (-0.25 * run, 0, 0, w * 0.96, 0.031),
            (-0.014, 0, 0, w, 0.044),
        ],
        "y",
        0.004,
        profile=CUT,
    )
    if link.rig.draft:
        return
    for direction in (-1, 1):
        shell(
            link,
            "panel" if direction == 1 else "black",
            [
                (-run * 0.735, 0.017 * side, direction * 0.018 + 0.009, 0.009, 0.014),
                (-run * 0.405, w * side, direction * 0.036, 0.011, 0.015),
                (-0.037, w * side, direction * 0.075, 0.008, 0.023),
                (-0.011, 0.023 * side, direction * 0.093, 0.006, 0.016),
            ],
            "y",
            0.0015,
            profile=CUT,
        )
    link.tube(
        "alloy",
        [
            (w * 0.82 * side, -0.035, -0.007),
            (w * 0.96 * side, -0.064, -0.005),
            (w * 0.66 * side, -run * 0.58, 0.009),
        ],
        0.003,
        n=5,
    )
    link.bolt((w * 0.93 * side, -0.058, 0), (side, 0, 0), 0.007)


def rotor(hub, side, x):
    hub.cyl("iron", (0.88 * x, 0, 0), (x + 0.018 * side, 0, 0), 0.064, 0.053, n=28, bevel=0.0016)
    hub.cyl("accent", (x + 0.012 * side, 0, 0), (x + 0.016 * side, 0, 0), 0.058, n=28, bevel=0.001)
    hub.cyl("titanium", (x + 0.014 * side, 0, 0), (x + DRIVE_SEAT * side, 0, 0), 0.049, 0.041, n=24)
    hub.cyl("black", (0.009 * side, 0, 0), (0.937 * x, 0, 0), 0.117, n=28)
    hub.cyl("titanium", (0.935 * x, 0, 0), (x, 0, 0), 0.096, n=24)
    if hub.rig.draft:
        return
    hub.cyl("rubber", (x + 0.019 * side, 0, 0), (x + 0.024 * side, 0, 0), 0.034, 0.032, n=24)
    # Inboard and outboard brake tracks on either side of the spoke slots.
    for f in (0.095, 0.918):
        a = x * f
        hub.cyl("iron", (a - 0.011, 0, 0), (a + 0.011, 0, 0), 0.144, n=32)
        hub.cyl("alloy", (a - 0.012, 0, 0), (a + 0.012, 0, 0), 0.139, n=36)
        outward = -side if f < 0.5 else side
        holes(hub, a + 0.0121 * outward, 0, 0, outward, 0.125, 21, 0.0061)
    hub.cyl("titanium", (0.98 * x, 0, 0), (x + side * 0.011, 0, 0), 0.111, n=32)
    hub.torus("accent", (x + side * 0.011, 0, 0), (1, 0, 0), 0.103, 0.004, n=32, sides=5)
    for i in range(7):
        a = i * 2 * pi / 7
        hub.bolt(radial(x + 0.011 * side, 0.095, a), (side, 0, 0), 0.008)
    axle(hub, 0.005 * side, 0, 0, -side, 0.106, "iron")
    holes(hub, -0.012 * side, 0, 0, -side, 0.077, 8, 0.006)


def mount_spindle(rig, key, wheel, side, width):
    """Share the lateral stroke between the rotor and the self-aligning fork seat."""
    spindle = rig.part("spindle_" + key, wheel, layer=2, explode=(0.117 * side, 0, 0))
    length = width + SPINDLE
    spindle.cyl("chrome", (0, 0, 0), (length * side, 0, 0), 0.0255, n=32, bevel=0.002)
    if not rig.draft:
        # Flush witness bands pass under the wipers as the fork draws in.
        for x in (0.046, 0.051, 0.112, 0.174, 0.179):
            spindle.cyl("titanium", (x * side, 0, 0), ((x + 0.002) * side, 0, 0), SPINDLE_RADIUS, n=32)

    def pose(carrier):
        # The wider rear rotor can store more of the shared 210 mm stroke.
        gap = (carrier.hub.x - carrier.origin.x) * side - width
        travel = (0.58 if key.startswith("f") else 0.615) * (gap - 0.054)
        spindle.pose((side * (0.009 + travel), 0, 0))

    return pose


def drive_loop(rig, hub, key, radius, width, side):
    x = width * side
    rotor(hub, side, x)
    links = []
    for i in range(6):
        mid = i * pi / 3
        link = rig.part("rim_" + key + str(i), hub, layer=1, explode=radial(0, 0.145, mid))
        tread(link, x, radius, mid)
        rim(link, x, radius, mid, i)
        spoke = rig.part("spoke_" + key + str(i), link, layer=2, explode=(0, -0.008, 0))
        spoke_blade(spoke, side, width, radius, i in (0, 3))
        links.append((link, spoke))

    def pose(t, carrier):
        # Outer hinges at the equator, inner hinges on either side of each pole.
        # Solve top translation that leaves the two equator pins coincident.
        fold = 0.507 * ease(0.436, 0.591, t) + 0.043 * pulse(0.544, 0.611, t) ** 2
        a = (radius - 0.09) * cos(pi / 6)
        b = (radius - 0.09) * sin(pi / 6)
        lift = a * (cos(fold) - 1) + (radius - 0.005 - b) * sin(fold)
        for i, (link, spoke) in enumerate(links):
            pole = 1 if i in (5, 0, 1) else -1
            edge = 1 if i in (1, 2) else -1 if i in (4, 5) else 0
            q = rot(x=pole * edge * fold)
            pin = V((0, pole * a, edge * b))
            shift = pin - q @ pin + V((0, pole * lift, 0))
            link.pose(shift, q)
            origin = radial(0.5 * x, radius - 0.093, i * pi / 3)
            spoke.pose(origin, down(origin, q.inverted() @ -shift))

    return pose


def fairing(link, side, end, top):
    """A nested pair of fairings stows along each motorcycle fork. Their
    hinges fan them over the hubs after the tyres have taken their new shape."""
    length = (0.389 if end > 0 else 0.432) * (1 if top else 0.965)
    offset = (0.087 if top else 0.051) * side
    sign = end * (1 if top else -1)
    body = [
        (0.19, 0.002, 0.054, 0.012, 0.031),
        (0.34, 0.012, 0.046, 0.022, 0.083),
        (0.63, 0.009, 0.029, 0.027, 0.116),
        (0.88, -0.004, 0.018, 0.024, 0.092),
        (1, -0.026, -0.002, 0.012, 0.054),
    ]
    profile = [(k * length, offset + u * side, v * sign, w, h) for k, u, v, w, h in body]
    shell(
        link,
        "paint" if top else "panel",
        profile,
        "y",
        0.003,
        steps=1 if link.rig.draft else 2,
        profile=CUT,
    )
    link.box("black", (offset, 0.09, sign * 0.055), (0.028, 0.085, 0.048), 0.005)
    if link.rig.draft:
        return
    # Bolt-on leading lamina, inset cooling gills and a narrow cut-metal lip.
    shell(
        link,
        "panel" if top else "carbon",
        [
            (0.28 * length, offset + 0.026 * side, 0.061 * sign, 0.009, 0.027),
            (0.44 * length, offset + 0.034 * side, 0.095 * sign, 0.012, 0.043),
            (0.69 * length, offset + 0.037 * side, 0.094 * sign, 0.01, 0.027),
            (0.91 * length, offset + 0.009 * side, 0.084 * sign, 0.007, 0.016),
        ],
        "y",
        0.002,
        profile=CUT,
    )
    link.tube(
        "alloy",
        [
            (offset + 0.018 * side, 0.3 * length, 0.114 * sign),
            (offset + 0.031 * side, 0.47 * length, 0.145 * sign),
            (offset + 0.033 * side, 0.65 * length, 0.143 * sign),
            (offset + 0.012 * side, 0.87 * length, 0.097 * sign),
        ],
        0.0027,
        n=6,
        smooth=3,
    )
    x = offset + 0.035 * side
    vent = [
        (x, u * length, z * sign)
        for u, z in ((0.39, 0.016), (0.58, -0.065), (0.759, -0.042), (0.57, 0.033))
    ]
    link.prism("ink", vent, (side * 0.006, 0, 0), 0.001, 1)
    for i in range(4):
        u = 0.453 + 0.042 * i
        v = 0.004 - 0.016 * i
        link.prism(
            "titanium",
            [
                (x + side * 0.004, (u + a) * length, (v + b) * sign)
                for a, b in ((0, 0), (0.11, 0.011), (0.128, 0.006), (0.021, -0.007))
            ],
            (side * 0.006, 0, 0),
            0.001,
            1,
        )
    for u, v, f in ((0.34, 0.079, 0.034), (0.7, 0.057, 0.0337), (0.892, 0.019, 0.014)):
        link.bolt((offset + f * side, u * length, v * sign), (side, 0, 0), 0.0062)
    link.tube(
        "accent",
        [
            (offset + 0.009 * side, 0.34 * length, -0.037 * sign),
            (offset + 0.019 * side, 0.524 * length, -0.078 * sign),
            (offset + 0.014 * side, 0.716 * length, -0.084 * sign),
            (offset - 0.003 * side, 0.881 * length, -0.069 * sign),
        ],
        0.004,
        n=6,
        smooth=2,
    )


def scoop(link, side, end, top):
    """The shroud opens in two layers around the outboard axle bearing."""
    length = (0.374 if end > 0 else 0.421) * (1 if top else 0.934)
    x = 0.146 if top else 0.105
    sign = -end

    # Two differing curvatures follow the near and far edges of the oval.
    def p(u, y, z):
        return (side * (x + u), length * y, sign * z)

    def leaf(mat, rows, bevel=0.004):
        shell(
            link,
            mat,
            [(a * length, side * (x + b), sign * c, w, h) for a, b, c, w, h in rows],
            "y",
            bevel=bevel,
            steps=2,
            profile=CUT,
        )

    leaf(
        "carbon",
        [
            (0.04, -0.019, 0.009, 0.013, 0.041),
            (0.21, -0.014, 0.026, 0.017, 0.071),
            (0.52, -0.014, 0.046, 0.019, 0.11),
            (0.79, -0.024, 0.078, 0.016, 0.073),
            (0.95, -0.05, 0.079, 0.013, 0.031),
        ],
    )
    leaf(
        "carbon" if top else "paint",
        [
            (0.12, -0.009, -0.019, 0.009, 0.013),
            (0.24, 0.002, -0.023, 0.016, 0.044),
            (0.41, 0.014, 0.001, 0.022, 0.077),
            (0.69, 0.004, 0.038, 0.018, 0.081),
            (0.887, -0.012, 0.067, 0.013, 0.047),
            (1, -0.044, 0.082, 0.009, 0.016),
        ],
    )
    leaf(
        "paint" if top else "panel",
        [
            (0.25, -0.009, 0.061, 0.01, 0.029),
            (0.46, 0.002, 0.109, 0.017, 0.058),
            (0.592, -0.004, 0.118, 0.022, 0.056),
            (0.811, -0.019, 0.108, 0.011, 0.035),
            (0.972, -0.039, 0.084, 0.007, 0.014),
        ],
        bevel=0.001,
    )
    if link.rig.draft:
        return
    # Return flange and longitudinal gills for the removable outer skin.
    link.tube(
        "titanium",
        [
            p(0.012, 0.318, -0.055),
            p(0.023, 0.457, -0.067),
            p(0.011, 0.653, -0.046),
            p(-0.014, 0.861, 0.018),
            p(-0.037, 0.969, 0.065),
        ],
        0.004,
        n=7,
        smooth=3,
    )
    link.tube(
        "accent",
        [
            p(0.012, 0.307, 0.092),
            p(0.021, 0.461, 0.151),
            p(0.014, 0.578, 0.161),
            p(-0.007, 0.715, 0.147),
            p(-0.016, 0.834, 0.119),
        ],
        0.005,
        n=6,
        smooth=3,
    )
    vent = [
        p(u, v, z)
        for u, v, z in (
            (0.034, 0.324, 0.008),
            (0.019, 0.644, 0.059),
            (0.011, 0.73, 0.107),
            (0.029, 0.398, 0.055),
        )
    ]
    link.prism("carbon", vent, (side * 0.01, 0, 0), 0.002, 1)
    for j in range(5):
        a = 0.376 + 0.052 * j
        b = 0.028 + 0.01 * j
        u = 0.039 - 0.0029 * j
        link.tube(
            "iron" if j % 2 else "titanium",
            [p(u, a, b), p(u - 0.001, a + 0.022, b + 0.02), p(u - 0.005, a + 0.075, b + 0.037)],
            0.0048,
            n=6,
        )
    for u, v, z in ((0.025, 0.277, -0.021), (0.027, 0.533, -0.043), (0.004, 0.814, 0.072)):
        link.bolt(p(u, v, z), (side, 0, 0), 0.006)


def fork_stock(arm, sleeve, piston, cap, side, end):
    # The right carpus folds to a 402 mm pivot span during the final step.
    # Leave the last 81 mm for the axle housing and its rocking inner race.
    shell(
        arm,
        "carbon",
        [
            (0.06, 0, 0, 0.048, 0.044),
            (-0.018, 0, 0, 0.056, 0.078),
            (-0.226, 0.007 * side, -0.026 * end, 0.052, 0.077),
            (-STOCK, 0, 0, 0.049, 0.053),
        ],
        "y",
        0.006,
        profile=CUT,
    )
    shell(
        arm,
        "paint",
        [
            (0.031, 0.027 * side, 0.029 * end, 0.041, 0.052),
            (-0.041, 0.032 * side, 0.038 * end, 0.044, 0.062),
            (-0.186, 0.031 * side, 0.024 * end, 0.045, 0.047),
            (-0.316, 0.018 * side, 0.036 * end, 0.039, 0.019),
        ],
        "y",
        0.006,
        profile=CUT,
    )
    sleeve.box("iron", (0, (0.034 - SLEEVE) / 2, 0), (0.077, 0.034 + SLEEVE, 0.094), 0.012)
    piston.box("titanium", (0, (0.035 - PISTON) / 2, 0), (0.053, 0.035 + PISTON, 0.072), 0.009)
    for sig in (1, -1):
        cap.cyl("chrome", (0, 0.028, 0.017 * sig), (0, RODS, 0.017 * sig), 0.015, n=12)
    # The inner seat rocks with the fork. The polished quill stays on the rotor axis.
    cap.cyl("iron", (-FORK_SEAT * side, 0, 0), (-0.007 * side, 0, 0), 0.038, 0.047, n=24, bevel=0.002)
    cap.cyl("alloy", (-0.021 * side, 0, 0), (-0.016 * side, 0, 0), 0.045, n=24, bevel=0.001)
    cap.cyl("black", (-0.012 * side, 0, 0), (0.103 * side, 0, 0), 0.081, n=32, bevel=0.002)
    cap.cyl("panel", (0.097 * side, 0, 0), (0.123 * side, 0, 0), 0.071, 0.062, n=32, bevel=0.001)
    arm.cyl("black", (-0.063 * side, 0, 0), (0.076 * side, 0, 0), 0.075, n=20)
    if arm.rig.draft:
        return
    cap.cyl("rubber", (-0.026 * side, 0, 0), (-0.022 * side, 0, 0), 0.034, 0.035, n=24)
    axle(arm, 0.076 * side, 0, 0, side, 0.064, "panel")
    holes(arm, 0.084 * side, 0, 0, side, 0.049, 8, 0.005)
    arm.prism(
        "panel",
        [
            (0.054 * side, y, z * end)
            for y, z in (
                (-0.071, -0.024),
                (-0.082, -0.049),
                (-0.217, -0.091),
                (-0.302, -0.011),
                (-0.247, -0.027),
            )
        ],
        (0.019 * side, 0, 0),
        0.004,
        1,
    )
    stripes(arm, 0.076 * side, -0.177, 0.042 * end, side, 0.044, -0.07, "accent")
    for y, z, h in ((-0.122, 0.051, 0.076), (-0.204, 0.04, 0.074), (-0.259, -0.024, 0.059)):
        arm.bolt((h * side, y, z * end), (side, 0, 0), 0.008)
    for sig in (1, -1):
        arm.tube(
            "accent",
            [
                (0.063 * sig, 0.028, 0),
                (0.064 * sig, -0.08, -0.023 * end),
                (0.065 * sig, -0.211, -0.053 * end),
                (0.05 * sig, -0.299, 0),
            ],
            0.004,
            n=6,
            smooth=3,
        )
    # Oil seals around the moving carriage and chrome twin pistons.
    sleeve.box("black", (0, 0.041 - SLEEVE, 0), (0.082, 0.041, 0.101), 0.006, segments=1)
    sleeve.box("alloy", (0, 0.018 - SLEEVE, 0), (0.085, 0.01, 0.103), 0.003, segments=1)
    piston.box("black", (0, 0.034 - PISTON, 0), (0.071, 0.048, 0.093), 0.006, segments=1)
    for z in (-0.017, 0.017):
        piston.cyl("steel", (0, 0.008 - PISTON, z), (0, -0.003 - PISTON, z), 0.021, 0.018, n=12)
        cap.cyl("iron", (0, 0.084, z), (0, 0.139, z), 0.021, n=12)
    cap.cyl("iron", (0.12 * side, 0, 0), (0.162 * side, 0, 0), 0.058, n=24)
    cap.cyl("steel", (0.159 * side, 0, 0), (0.17 * side, 0, 0), 0.059, n=24)
    x = side * 0.171
    axle(cap, x, 0, 0, side, 0.054)
    cap.torus("accent", (0.169 * side, 0, 0), (1, 0, 0), 0.060, 0.003, n=32, sides=6)
    for i in range(3):
        sector(
            cap,
            "light",
            [(0.116 * side, 0.068), (0.117 * side, 0.063), (0.119 * side, 0.065)],
            i * pi * 2 / 3,
            0.42,
            n=5,
        )
    holes(cap, 0.106 * side, 0, 0, side, 0.071, 9, 0.0045)


def mount_drive(rig, end, side, key):
    front = end > 0
    radius, _, width = HUB[end]
    label = "Left" if side > 0 else "Right"
    bridge = rig.parts["frame_bow1" if front else "frame_stern1"]
    guide = rig.part("guide_" + key, bridge, layer=3, explode=(0.052 * side, 0.067, 0))
    guide.box("iron", (0.102 * side, 0, 0), (0.239, 0.119, 0.108), 0.012)
    guide.cyl("titanium", (0.084 * side, 0, 0), (0.262 * side, 0, 0), 0.059, n=14)
    cross = rig.part("cross_" + key, guide, layer=2, explode=(0.05 * side, 0, 0))
    cross.cyl("steel", (0, 0, 0), (0.271 * side, 0, 0), 0.046, n=14)
    cross.cyl("black", (0.24 * side, 0, 0), (0.273 * side, 0, 0), 0.052, n=16)
    slide = rig.part("rail_" + key, cross, layer=3, explode=(0.098 * side, 0, 0))
    slide.cyl("chrome", (0, 0, 0), (-0.271 * side, 0, 0), 0.036, n=12)
    slide.cyl("iron", (-0.064 * side, 0, 0), (0.041 * side, 0, 0), 0.068, n=18)
    arm = rig.part(
        "fork_" + key,
        slide,
        layer=1,
        explode=(0.065 * side, 0, 0),
        track=(
            label + (" fork" if front else " swingarm"),
            "Scapular support" if front else "Pelvic support",
            "The carriage slides out first. Four nested sections then retract over the hub.",
        ),
    )
    sleeve = rig.part("sleeve_" + key, arm, layer=2, explode=(0, -0.056, 0))
    piston = rig.part("piston_" + key, sleeve, layer=2, explode=(0, -0.056, 0))
    cap = rig.part("cap_" + key, piston, layer=2, explode=(0, -0.056, 0))
    fork_stock(arm, sleeve, piston, cap, side, end)
    fold = mount_guard(rig, arm, side, key) if not front else None
    wheel = rig.part(
        "drive_" + key,
        cap,
        layer=1,
        explode=(0.164 * side, 0, 0),
        track=(
            label + (" front rotor" if front else " rear rotor"),
            "Shoulder drive" if front else "Hip drive",
            "Six pinned tread sections reshape the split rim around a floating hub.",
        ),
    )
    spin = drive_loop(rig, wheel, key, radius, width, side)
    engage = mount_spindle(rig, key, wheel, side, width)
    wings = []
    for top in (True, False):
        blade = rig.part(
            ("cowl_upper_" if top else "cowl_lower_") + key,
            cap,
            layer=0,
            explode=(side * (0.445 if top else 0.311), 0, 0.079 if top else -0.079),
        )
        fairing(blade, side, end, top)
        wings.append(blade)
    for top in (True, False):
        blade = rig.part(
            ("scoop_upper_" if top else "scoop_lower_") + key,
            cap,
            layer=0,
            explode=(side * (0.634 if top else 0.547), 0, 0.144 if top else -0.144),
        )
        scoop(blade, side, end, top)
        wings.append(blade)

    # Press the stamped shrouds across their thickness to fit four distinct
    # lanes on the transverse pin, leaving room for their knurled rims.
    for blade, start, lane in zip(wings, (0.087, 0.051, 0.146, 0.105), (0.061, 0.015, 0.153, 0.107)):
        for _, verts, *_ in blade.shapes:
            for v in verts:
                v.x = side * lane + 0.459 * (v.x - side * start)

    def pose(t, body, c, w):
        anchor = V((body.back[4 + end].x + 0.084 * side, w.pivot.y, w.pivot.z))
        place(guide, anchor)
        span = side * (w.pivot.x - anchor.x)
        cross.pose(((span - 0.244) * 0.5 * side, 0, 0))
        place(slide, w.pivot)
        fork_q = down(w.pivot, w.hub)
        place(arm, w.pivot, fork_q)
        if fold:
            fold(t)
        length = (w.hub - w.pivot).length
        sleeve.pose((0, -(length - 0.364) / 3, 0))
        piston.pose((0, -(length - 0.364) / 3, 0))
        cap.pose((0, -(length + 2 * 0.364) / 3, 0))
        place(wheel, w.origin, rot(x=w.angle))
        engage(w)
        spin(t, w)
        for i, blade in enumerate(wings):
            high = i % 2 == 0
            outer = i >= 2
            delay = (0.015 if outer else 0) + (0 if high else 0.032)
            u = ease(0.428 + delay, 0.583 + delay, t)
            angle = (0.592, 0.754 - pi, 0.324, 0.28 - pi)[i]
            cant = side * (0.205 if outer else 0.084) * ease(0.526, 0.633, t)
            target = rot(x=end * angle - c.blade) @ rot(z=cant)
            place(blade, w.hub, fork_q.slerp(target, u))

    return pose

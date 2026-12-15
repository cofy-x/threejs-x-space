"""Saddle scales, central power train, torso and flexible mudguard."""

from math import atan2, sqrt

from forge import Q, V, ease, mix, pulse, rot
from onyx_forms import CUT, axle, place, shell
from onyx_motion import LINKS, STEP, spine, tail
from onyx_seat import centre, rake, saddle


def vertebra(link, i):
    brace = 0.287 + 0.061 * (i / 4) ** 2
    link.cyl("black", (0, 0, -0.125), (0, 0, 0.125), 0.087, n=18)
    link.cyl("steel", (0, 0, -0.087), (0, 0, 0.087), 0.091, n=18)
    link.cyl("iron", (0, 0, -0.059), (0, 0, 0.059), 0.118, n=16)
    # A yoke ties each transverse pivot to the ventral spring rail.
    link.cyl("iron", (-0.153, 0, 0), (0.153, 0, 0), 0.071, n=16)
    height = 0.139 + 0.036 * (i / 4) + 0.041 * (i / 4) ** 2
    # The cushion on the crest of the saddle has a longer stroke.
    # Taper the crown of its guide to clear the opening rear deck.
    if i == -3:
        link.cyl("chrome", (0, 0.069, 0), (0, 0.169, 0), 0.036, 0.023, n=12)
    else:
        link.cyl("chrome", (0, 0.069, 0), (0, height, 0), 0.036, n=12)
    for s in (-1, 1):
        link.prism(
            "titanium",
            [
                (0.111 * s, y, z)
                for y, z in (
                    (0.058, -0.048),
                    (0.035, 0.054),
                    (-0.194, 0.042),
                    (-brace, 0.028),
                    (-brace - 0.015, -0.039),
                    (-0.099, -0.064),
                )
            ],
            (s * 0.044, 0, 0),
            0.006,
            1,
        )
        if i == 4:
            # A wear plate on each side of the bow carries the scapular
            # bearing when it rolls below the main transverse pivot.
            link.box("iron", (s * 0.141, -0.138, -0.002), (0.03, 0.074, 0.042), 0.0025)
        link.cyl("black", (0.112 * s, -0.207, -0.095), (0.112 * s, -0.207, 0.095), 0.03, n=10)
        link.cyl("steel", (0.107 * s, -0.106, -0.112), (0.107 * s, -0.106, 0.112), 0.017, n=10)
        axle(link, 0.153 * s, 0, 0, s, 0.063, "alloy")
        if not link.rig.draft:
            link.cyl("rubber", (0.073 * s, 0.033, 0), (0.073 * s, height - 0.009, 0), 0.019, n=10)
            link.cyl("steel", (0.073 * s, 0.072, 0), (0.073 * s, 0.117, 0), 0.021, n=10)
            axle(link, 0.132 * s, -0.207, 0, s, 0.033, "iron", False)
            link.bolt((s * 0.134, 0.025, -0.046), (s, 0, 0), 0.008)
            link.bolt((s * 0.132, -0.142, 0.016), (s, 0, 0), 0.007)
            link.tube(
                "copper" if i in (-2, 1, 3) else "rubber",
                [
                    (s * 0.111, -0.113, -0.038),
                    (s * 0.151, -0.155, -0.033),
                    (s * 0.15, -0.215, 0.035),
                    (s * 0.111, -0.269, 0.01),
                ],
                0.008,
                n=6,
                smooth=3,
            )


def cell(module, i):
    length = 0.285 + 0.061 * (i / 4) ** 2
    w = 0.092 + 0.013 * (i / 4) ** 2
    shell(
        module,
        "black",
        [
            (-0.055, 0, -0.01, w, 0.037),
            (-0.113, 0, -0.01, w, 0.059),
            (-length + 0.017, 0, -0.01, w, 0.061),
            (-length, 0, -0.01, w - 0.018, 0.053),
        ],
        "y",
        profile=CUT,
    )
    for s in (-1, 1):
        module.cyl(
            "accent" if i == 0 else "iron",
            (w * 0.62 * s, -0.092, 0),
            (w * 0.62 * s, -length - 0.04, 0),
            0.051,
            n=12,
            bevel=0.003,
        )
        module.cyl(
            "titanium",
            (w * 0.62 * s, -length, 0),
            (w * 0.62 * s, -length - 0.044, 0),
            0.054,
            n=12,
            bevel=0.003,
        )
        if not module.rig.draft:
            module.bolt((w * 0.66 * s, -length - 0.045, 0), (0, -1, 0), 0.017)
    if i == 0:
        for j in range(4):
            z = -0.034 + j * 0.022
            module.cyl("light", (-0.116, -length - 0.026, z), (0.116, -length - 0.026, z), 0.004, n=6)


def belly(plate, i):
    wide = 0.109 + 0.033 * (i / 4) ** 2
    shell(
        plate,
        "carbon",
        [
            (-0.081, 0, 0.023, wide - 0.019, 0.036),
            (-0.042, 0, 0.004, wide, 0.043),
            (0.034, 0, 0, wide, 0.039),
            (0.081, 0, 0.009, wide - 0.022, 0.023),
        ],
        bevel=0.004,
        profile=CUT,
    )
    for s in (-1, 1):
        shell(
            plate,
            "paint" if i < 2 else "panel",
            [
                (-0.076, s * (wide - 0.036), 0.033, 0.016, 0.023),
                (-0.043, s * (wide - 0.006), 0.024, 0.032, 0.046),
                (0.036, s * (wide + 0.003), 0.063, 0.027, 0.087),
                (0.066, s * (wide - 0.014), 0.107, 0.021, 0.049),
            ],
            bevel=0.003,
            profile=CUT,
        )
        if not plate.rig.draft:
            plate.bolt((s * (wide - 0.012), -0.022, 0.018), (s * 0.42, -1, 0), 0.009)
            for j in range(2):
                plate.box(
                    "iron", (s * 0.049, -0.04, j * 0.022 - 0.017), (0.075, 0.007, 0.014), 0.002, segments=1
                )


def backbone_direction(points, k):
    # Y-up azimuth and pitch keep roll stable even on a level section.
    d = points[min(8, k + 1)] - points[max(0, k - 1)]
    return rot(x=-atan2(d.y, sqrt(d.x * d.x + d.z * d.z)), y=atan2(d.x, d.z))


def mount_spine(rig):
    parked = spine(0).back
    frames = {}
    for i in (0, -1, 1, -2, 2, -3, 3, -4, 4):
        name = ("stern" if i < 0 else "bow") + str(abs(i))
        step = 1 if i > 0 else -1
        parent = frames[i - step][0] if i else None
        link = rig.part(
            "frame_" + name,
            parent,
            layer=3,
            explode=(0, 0.021, 0.047 * step if i else 0),
            track=(
                "Central frame",
                "Spinal rail",
                "Nine linked crossmembers open around a curved, telescoping center shaft.",
            )
            if not i
            else None,
        )
        module = rig.part(
            "cell_" + name,
            link,
            layer=4,
            explode=(0, -0.174, 0),
            track=(
                "Power cassette",
                "Ventral battery",
                "Paired cell stacks sit below the spine, inside a vented cradle.",
            )
            if i == 0
            else None,
        )
        top = rig.part(
            "saddle_" + name,
            link,
            layer=0,
            explode=(0, 0.336, 0),
            track=(
                "Saddle",
                "Dorsal scales",
                "Overlapping saddle plates ride independently on short vertical slides.",
            )
            if i == -1
            else None,
        )
        bottom = rig.part("cradle_" + name, link, layer=1, explode=(0, -0.365, 0))
        vertebra(link, i)
        cell(module, i)
        saddle(top, i)
        belly(bottom, i)
        frames[i] = (link, top, bottom)

    def pose(t, body):
        crowns = []
        for i, p in enumerate(body.back):
            b = (i - 4) / 4
            saddle_y = centre(i - 4) - parked[i].y
            scale_y = 0.159 - 0.021 * b + 0.036 * b * b
            height = mix(saddle_y, scale_y, body.rise)
            height += 0.058 * pulse(0.046 + 0.016 * i, 0.241 + 0.016 * i, t) ** 2
            crowns.append(p + V((0, height, -0.017 * b)))
        for i, (part, top, bottom) in frames.items():
            k = i + 4
            p = body.back[k]
            place(part, p, backbone_direction(body.back, k))
            slope = backbone_direction(crowns, k) @ rot(x=rake(i))
            place(top, crowns[k], Q().slerp(slope, body.rise))
            drop = 0.319 + 0.067 * (i / 4) ** 2
            # Let the pads swing out of the battery tunnel under the stowed seat.
            shift = 0.075 * (1 - ease(0.144, 0.291, t)) if abs(i) >= 2 else 0.028 * (1 - body.rise)
            bottom.pose((0, -drop + shift, 0), rot(x=0.083 * body.lean))

    return pose


def tail_segment(link, i):
    u = i / (LINKS - 1)
    w = 0.109 - 0.071 * u
    length = STEP
    end = i == LINKS - 1
    link.cyl("titanium", (0, 0, 0), (0, 0, -length * 1.16), 0.024 - 0.009 * u, n=12)
    link.cyl("black", (-w * 0.735, 0, 0), (w * 0.735, 0, 0), 0.027 - 0.008 * u, n=12)
    shell(
        link,
        "paint" if i % 4 else "panel",
        [
            (-0.091, 0, 0.027, w * 0.741, 0.021),
            (-0.058, 0, 0.025, w, 0.031),
            (-0.013, 0, 0.025, w, 0.027),
            (0.004, 0, 0.012, 0.786 * w, 0.018),
        ],
        bevel=0.003,
        profile=CUT,
    )
    if not link.rig.draft:
        for s in (-1, 1):
            axle(link, s * w * 0.731, 0, 0, s, 0.023 - 0.006 * u, "steel", False)
            link.tube(
                "titanium",
                [
                    (s * w * 0.711, 0.027, -0.082),
                    (s * w * 0.924, 0.033, -0.049),
                    (s * w * 0.776, 0.039, -0.022),
                ],
                0.0026,
                n=5,
            )
        shell(
            link,
            "carbon",
            [
                (-0.085, 0, 0.043, w * 0.32, 0.008),
                (-0.043, 0, 0.049, w * 0.52, 0.013),
                (-0.016, 0, 0.048, w * 0.412, 0.01),
            ],
            bevel=0.002,
            profile=CUT,
        )
    if i in (6, 7, 8, 11, 15, 18):
        link.box(
            "tail" if i < 9 else "light", (0, 0.057, -0.045), (1.15 * w, 0.009, 0.013), 0.002, segments=1
        )
    if end:
        shell(
            link,
            "panel",
            [
                (-0.17, 0, 0.004, 0.016, 0.016),
                (-0.132, 0, 0.019, 0.029, 0.026),
                (-0.068, 0, 0.021, 0.034, 0.025),
            ],
            bevel=0.002,
            profile=CUT,
        )
        link.cyl("light", (0, 0.004, -0.178), (0, 0.004, -0.169), 0.013, n=10)


def endplate(cover):
    # A sliding return on the battery tray seals the back of the pelvis
    # after the rear wheel moves away from the last rib.
    shell(
        cover,
        "carbon",
        [
            (0.029, 0, -0.058, 0.124, 0.022),
            (-0.012, 0, -0.044, 0.154, 0.032),
            (-0.098, 0, -0.028, 0.168, 0.039),
            (-0.213, 0, 0.008, 0.148, 0.034),
            (-0.29, 0, 0.031, 0.126, 0.027),
            (-0.345, 0, 0.05, 0.081, 0.015),
        ],
        "y",
        steps=2,
        profile=CUT,
    )
    for s in (-1, 1):
        cover.cyl("iron", (s * 0.108, -0.125, 0.122), (s * 0.108, -0.125, -0.029), 0.031, n=14)
        shell(
            cover,
            "paint",
            [
                (0.038, s * 0.109, -0.063, 0.024, 0.019),
                (-0.037, s * 0.126, -0.042, 0.059, 0.044),
                (-0.123, s * 0.126, -0.021, 0.052, 0.041),
                (-0.197, s * 0.126, -0.009, 0.04, 0.027),
                (-0.278, s * 0.093, 0.019, 0.029, 0.023),
                (-0.321, s * 0.062, 0.039, 0.015, 0.016),
            ],
            "y",
            steps=2,
            profile=CUT,
        )
    if cover.rig.draft:
        return
    # The grille follows the slope of the pressed return.
    cover.prism(
        "ink",
        [
            (x, y, -0.097 - 0.296 * y)
            for x, y in (
                (-0.094, -0.06),
                (0.094, -0.06),
                (0.086, -0.213),
                (0.051, -0.278),
                (-0.051, -0.278),
                (-0.086, -0.213),
            )
        ],
        (0, 0, 0.026),
        0.005,
        1,
    )
    for i in range(7):
        y = -0.081 - 0.027 * i
        z = -0.111 - 0.296 * y
        w = 0.087 - max(0, i - 3) * 0.009
        cover.tube(
            "titanium" if not i else "steel",
            [(-w, y, z + 0.01), (-w * 0.72, y + 0.003, z), (w * 0.72, y + 0.003, z), (w, y, z + 0.01)],
            0.006,
            n=7,
        )
    for s in (-1, 1):
        cover.tube(
            "panel",
            [
                (s * x, y, z)
                for x, y, z in (
                    (0.086, 0.003, -0.072),
                    (0.103, -0.064, -0.082),
                    (0.108, -0.151, -0.054),
                    (0.089, -0.226, -0.029),
                    (0.051, -0.289, 0.001),
                )
            ],
            0.009,
            n=8,
            smooth=3,
        )
        cover.tube(
            "tail",
            [(s * 0.117, -0.051, -0.082), (s * 0.146, -0.062, -0.081), (s * 0.158, -0.093, -0.053)],
            0.005,
            n=8,
            smooth=3,
        )
        for x, y, z in ((0.131, -0.029, -0.088), (0.126, -0.156, -0.052), (0.085, -0.268, -0.008)):
            cover.bolt((s * x, y, z), (0, -0.29, -1), 0.008)
    cover.tube("alloy", [(-0.085, -0.281, 0.004), (0, -0.295, 0.001), (0.085, -0.281, 0.004)], 0.005, n=6)


def mount_tail(rig):
    links = []
    parent = rig.parts["frame_stern4"]
    cover = rig.part("rear_shutter", parent, layer=0, explode=(0, -0.073, -0.319))
    endplate(cover)
    parent.cyl("black", (0, 0.061, -0.014), (0, 0.086, -0.143), 0.058, n=14)
    for i in range(LINKS):
        link = rig.part(
            "fender_" + str(i + 1),
            parent,
            layer=1,
            explode=(0, 0, -0.019),
            track=(
                "Rear mudguard",
                "Balance tail",
                "Nineteen transverse pivots unwrap the rear arch into a counterbalance.",
            )
            if i == 0
            else None,
        )
        tail_segment(link, i)
        links.append(link)
        parent = link

    def pose(t, body):
        cover.pose((0, 0, -0.022 - 0.106 * ease(0.288, 0.412, t)))
        for link, (p, q) in zip(links, tail(t, body)):
            place(link, p, q)

    return pose

"""TITAN upper carrier. The cooler, bump stops and cab are reused aloft."""

from forge import V
from titan_stock import Plate, X, Y, Z, bearing, pin, rim, sideplate, turned

PAIRS = (-1, 1)


def torso(hip, torso, generator, cabin, track, grille):
    hip.cyl("iron", (-1.28, 0, 0), (1.28, 0, 0), 0.316, n=24, bevel=0.028)
    keel = Plate(hip, (0, -0.036, -0.353))
    keel.panel("iron", 1.496, 0.929, thick=0.806, cut=(0.22, 0.22, 0.153, 0.153), b=0.028)
    skid = keel.offset(z=0.80)
    skid.panel("titanium", 1.188, 0.803, thick=0.163, cut=(0.227, 0.227, 0.09, 0.09), b=0.029, back=0.157)
    nose = skid.offset(y=-0.063, z=0.155)
    nose.poly(
        "iron",
        [
            (-0.574, 0.136),
            (-0.287, -0.234),
            (0, -0.331),
            (0.266, -0.232),
            (0.57, 0.135),
            (0.511, 0.261),
            (-0.512, 0.261),
        ],
        0.133,
        0.024,
    )
    if not hip.rig.draft:
        bearing(hip, nose.at(0, -0.011, 0.131), Z, 0.242, "panel", 8)
        for s in PAIRS:
            nose.poly(
                "panel",
                [
                    (s * x, y)
                    for x, y in [
                        (0.311, -0.144),
                        (0.519, 0.126),
                        (0.465, 0.195),
                        (0.331, 0.157),
                        (0.211, -0.061),
                    ]
                ],
                0.067,
                0.012,
                0.125,
            )
            nose.studs([(s * 0.389, 0.082)], 0.194, 0.038, "iron")
            bearing(hip, (s * 1.27, 0, 0), (s, 0, 0), 0.264, "panel", 8)
            hip.cyl("titanium", (s * 0.512, 0.125, 0.125), (s * 0.971, 0.125, 0.125), 0.157, n=16)
            p = Plate(hip, (s * 0.443, 0.292, 0.608))
            p.strip("ink", 0.271, 0.065)
            p.bands(0.257, 0.056, 4, mat="yellow", z=0.008)
            hip.tube(
                "rubber",
                [
                    (s * 0.325, -0.095, -0.332),
                    (s * 0.474, -0.207, -0.592),
                    (s * 0.671, -0.131, -0.64),
                    (s * 0.887, -0.099, -0.334),
                ],
                0.053,
                8,
                3,
            )
            hip.tube(
                "black",
                [
                    (s * 0.574, 0.109, 0.462),
                    (s * 0.601, -0.047, 0.563),
                    (s * 0.352, -0.359, 0.537),
                    (s * 0.175, -0.366, 0.414),
                ],
                0.059,
                8,
                3,
            )
    # A central, flanged pitch bearing sits between two load spines. Under
    # the truck, -Y is the belly. Upright, the same face becomes the sternum.
    turned(
        torso,
        "iron",
        (0, 0, 0),
        Z,
        [(0.19, 0.337), (0.33, 0.478), (0.647, 0.494), (1.176, 0.439), (1.31, 0.615), (1.772, 0.719)],
        20,
    )
    bridge = Plate(torso, (0, 0.688, 2.13), X, Z)
    bridge.panel("titanium", 2.107, 1.283, thick=1.207, cut=(0.284, 0.284, 0.194, 0.194), b=0.05)
    # Leave the top open for the starter head and collar. A pair of
    # angled brackets and a socket carry the telescoping neck.
    pin(torso, "black", (0, -0.059, 2.763), Z, 0.281, 0.202, 20)
    pin(torso, "titanium", (0, -0.057, 2.828), Z, 0.299, 0.063, 20)
    for s in PAIRS:
        rib = Plate(torso, (s * 0.787, 0.572, 1.456), X, Z)
        rib.panel("iron", 0.369, 2.28, thick=0.961, cut=0.133, b=0.031)
        thoracic = Plate(torso, (s * 0.699, -0.505, 2.517), X, Z)
        thoracic.panel("iron", 0.464, 0.589, thick=0.141, cut=0.113, b=0.031)
        # Load tracks under the cabin and a vertical cylinder mounting clevis.
        torso.box("iron", (s * 0.782, 0.726, 2.486), (0.39, 0.142, 2.807), 0.038)
        torso.box("steel", (s * 0.967, 0.735, 2.486), (0.047, 0.078, 2.549), 0.012, segments=1)
        torso.box("titanium", (s * 0.845, 0.831, 3.085), (1.445, 0.223, 0.896), 0.052)
        torso.box("iron", (s * 1.106, 0.251, 2.959), (0.22, 1.021, 0.592), 0.053)
        support = sideplate(torso, (s * 0.953, 0.322, 3.702), s)
        support.poly(
            "titanium",
            [
                (s * x, y)
                for x, y in [
                    (-0.321, 0.218),
                    (-0.296, 0.371),
                    (0.322, 0.433),
                    (0.367, -0.039),
                    (0.247, -0.296),
                    (-0.249, -0.246),
                ]
            ],
            0.144,
            0.024,
            back=0.071,
        )
        torso.cyl(
            "titanium", (s * 0.974, 0.195, 1.793), (s * 1.294, 0.195, 1.793), 0.207, n=16, bevel=0.018
        )
        if torso.rig.draft:
            continue
        # Outboard of the stowed head, a rubber shock pad seats the nose
        # and the cast handle ties it back to the leading edge of the deck.
        support.offset(s * 0.064, 0.129, 0.14).panel("iron", 0.386, 0.292, thick=0.058, cut=0.065, b=0.012)
        support.offset(s * 0.057, 0.131, 0.197).strip("black", 0.278, 0.052, thick=0.011)
        support.studs([(-s * 0.168, 0.226), (-s * 0.16, 0.034), (s * 0.194, -0.141)], 0.143)
        torso.tube(
            "paint",
            [
                (s * 1.012, 0.689, 3.408),
                (s * 1.174, 0.724, 3.426),
                (s * 1.217, 0.733, 3.839),
                (s * 1.202, 0.625, 3.985),
                (s * 1.063, 0.491, 3.981),
            ],
            0.033,
            8,
            3,
        )
        plate = sideplate(torso, (s * 0.962, -0.037, 1.232), s)
        plate.panel("titanium", 1.277, 0.453, thick=0.057, cut=0.126, b=0.016)
        plate.offset(z=0.05).panel("iron", 1.062, 0.282, thick=0.038, cut=0.076)
        plate.studs([(x * 0.552, 0) for x in PAIRS], 0.056, 0.027, "black")
        for i in range(4):
            plate.offset(x=(i - 1.5) * 0.201, z=0.086).strip("black", 0.113, 0.149)
        # Port and starboard feed pipes reach the line clamps by the
        # open socket. Two short hoses cross the lower rib under tension.
        for j, mat in enumerate(("rubber", "titanium", "black")):
            x = s * (0.298 + j * 0.094)
            torso.tube(
                mat,
                [
                    (x, 0.084, 2.584),
                    (x, 0.103, 2.815),
                    (x, 0.024, 2.883),
                    (x, -0.221, 2.868),
                    (s * 0.574, -0.163, 2.673),
                ],
                0.041,
                8,
                3,
            )
        for j, mat in enumerate(("rubber", "black")):
            x = s * (1.035 + 0.064 * j)
            torso.tube(
                mat,
                [
                    (s * 0.903, 0.07, 1.6),
                    (x, -0.159, 1.497),
                    (x, -0.204, 1.166),
                    (s * 0.864, -0.162, 0.785),
                ],
                0.04,
                8,
                3,
            )
        for i in range(3):
            torso.cyl(
                "copper",
                (s * (0.531 + 0.101 * i), -0.527, 1.78),
                (s * (0.531 + 0.101 * i), -0.527, 2.741),
                0.037,
                n=10,
            )
        torso.tube(
            "black",
            [
                (s * 0.984, 0.101, 1.557),
                (s * 1.146, 0.234, 1.823),
                (s * 1.122, 0.587, 2.012),
                (s * 0.854, 0.711, 2.354),
            ],
            0.061,
            9,
            4,
        )
        torso.tube(
            "rubber",
            [
                (s * 0.392, 0.264, 0.547),
                (s * 0.561, 0.492, 0.62),
                (s * 0.823, 0.671, 0.93),
                (s * 0.717, 0.742, 1.409),
            ],
            0.059,
            8,
            4,
        )
        for j in range(3):
            z = 0.672 + j * 0.215
            pin(torso, "titanium", (s * 0.455, -0.121, z), X, 0.167, 0.231, 14)
            pin(torso, "steel", (s * 0.453, -0.208, z), X, 0.115, 0.247, 12)
        bearing(torso, (s * 1.274, 0.195, 1.793), (s, 0, 0), 0.197)
    for i in range(5):
        z = 0.442 + 0.183 * i
        pin(torso, "titanium" if i % 2 else "black", (0, 0, z), Z, 0.511 - 0.009 * i, 0.096, 20)
        pin(torso, "steel", (0, 0, z + 0.047), Z, 0.524 - 0.009 * i, 0.018, 20)
    deck = Plate(torso, (0, 0.686, 1.254), X, (0, 0, -1))
    deck.panel("iron", 2.096, 1.698, thick=0.156, cut=0.162, b=0.036)
    deck.offset(0.425, 0.032, 0.149).blades(1.029, 1.415, 12, 0.056, "titanium")
    if not torso.rig.draft:
        deck.offset(-0.682, 0.18, 0.151).panel("panel", 0.533, 1.175, thick=0.094, cut=0.089, b=0.016)
        deck.offset(-0.682, 0.397, 0.245).stamp("02", 0.315, 0.241)
        deck.offset(-0.682, -0.303, 0.247).bands(0.477, 0.126, 5)
        insert = bridge.offset(y=-0.038, z=1.205)
        insert.panel("black", 1.828, 1.218, thick=0.061, cut=0.213, b=0.017)
        insert.offset(z=0.051).blades(1.29, 0.735, 6, 0.061, "alloy")
    # Moving shoes under the forward keel carry the radiator through its roll.
    pin(track, "black", (0, 0, -0.02), X, 0.107, 1.049, 16)
    for s in PAIRS:
        track.cyl("titanium", (s * 0.425, 0, -0.02), (s * 0.866, 0, -0.02), 0.147, n=16, bevel=0.014)
        track.box("iron", (s * 0.725, 0.063, -0.14), (0.159, 0.256, 0.396), 0.029)
        bearing(track, (s * 0.854, 0, -0.02), (s, 0, 0), 0.128)
    radiator(grille)
    survey_pod(cabin)
    starter(generator)


def radiator(g):
    # A die-cast perimeter frame, stepped side plates and a sacrificial skid.
    blank = [
        (-0.85, -0.128),
        (0.85, -0.128),
        (1.132, 0.134),
        (1.132, 1.08),
        (0.958, 1.383),
        (0.553, 1.471),
        (-0.553, 1.471),
        (-0.958, 1.383),
        (-1.132, 1.08),
        (-1.132, 0.134),
    ]
    plane = Plate(g, (0, 0, -0.161))
    plane.poly("iron", blank, 0.275, 0.033, back=0.028, segments=2)
    frame = plane.offset(z=0.26)
    frame.poly("paint", blank, 0.116, 0.027, back=0.037, segments=2)
    opening = frame.offset(y=0.764, z=0.107)
    opening.panel(
        "rubber", 1.789, 1.038, cut=(0.178, 0.178, 0.103, 0.103), thick=0.046, b=0.009, back=0.025
    )
    opening.offset(z=0.043).panel(
        "ink", 1.637, 0.957, thick=0.038, cut=(0.143, 0.143, 0.084, 0.084), b=0.007
    )
    chin = frame.offset(y=0.077, z=0.091)
    chin.panel("titanium", 2.146, 0.297, thick=0.187, cut=(0.171, 0.171, 0.061, 0.061), b=0.017)
    chin.offset(z=0.179).panel("black", 0.864, 0.191, thick=0.023, cut=0.049)
    if g.rig.draft:
        return
    chin.offset(z=0.201).stamp("TT-02", 0.622, 0.125)
    for i in range(20):
        x = (i - 9.5) * 0.076
        h = 0.914 if abs(x) < 0.674 else 0.815
        opening.offset(x, 0, 0.079).strip("iron", 0.023, h, thick=0.009)
    # Slats pivot in fixed side sockets. The cast backs reach the radiator
    # through the duct liner and stay present when bolt heads drop out.
    for i in range(6):
        edge = 0.691 if i in (0, 5) else 0.755
        y = 0.418 + i * 0.14
        for s in PAIRS:
            x = s * (edge + 0.049)
            g.prism(
                "titanium",
                [
                    (x, y - 0.051, 0.209),
                    (x, y - 0.038, 0.359),
                    (x, y - 0.017, 0.387),
                    (x, y + 0.019, 0.387),
                    (x, y + 0.042, 0.356),
                    (x, y + 0.055, 0.209),
                ],
                (0.064, 0, 0),
                0.007,
                1,
            )
    # Bar end caps continue the row of bearing pins on the duct sides.
    for s in PAIRS:
        rim_profile = [
            (1.02, 0.217),
            (1.141, 0.278),
            (1.141, 1.027),
            (0.965, 1.288),
            (0.878, 1.254),
            (0.938, 0.751),
            (0.934, 0.343),
        ]
        frame.poly(
            "panel", [(x * s, y) for x, y in rim_profile], 0.134, 0.023, 0.091, back=0.125, segments=2
        )
        frame.offset(s * 1.026, 0.81, 0.222).strip("black", 0.085, 0.472)
        frame.offset(s * 1.026, 0.81, 0.223).strip("light", 0.04, 0.337, thick=0.028)
        frame.studs([(s * 1.025, 0.402), (s * 0.99, 1.108)], 0.226, 0.04)
        # Twin, through-bolted recovery eyes protect the sacrificial bumper.
        lug = chin.offset(s * 0.67, -0.018, 0.176)
        lug.panel("iron", 0.218, 0.254, thick=0.101, cut=0.047, b=0.011)
        lug.studs([(0, y) for y in (-0.077, 0.077)], 0.101, 0.034)
        g.tube(
            "accent",
            [
                lug.at(-0.081, 0, 0.043),
                lug.at(-0.104, -0.007, 0.133),
                lug.at(-0.089, -0.04, 0.182),
                lug.at(0, -0.05, 0.199),
                lug.at(0.089, -0.04, 0.182),
                lug.at(0.104, -0.007, 0.133),
                lug.at(0.081, 0, 0.043),
            ],
            0.033,
            8,
            3,
        )
        plane.offset(s * 0.733, 0.948, -0.044).panel(
            "titanium", 0.254, 0.731, thick=0.07, cut=0.079, b=0.014
        )
    crest = frame.offset(y=1.355, z=0.115)
    crest.panel("titanium", 1.413, 0.116, thick=0.066, cut=0.036, b=0.012)
    crest.offset(z=0.064).strip("ink", 1.095, 0.067, thick=0.015)
    for j in (-1, 0, 1):
        crest.offset(0.32 * j, 0, 0.076).strip("warning", 0.24, 0.024)
    for s in PAIRS:
        brace = [(0.756, 0.316), (0.861, 0.426), (0.118, 1.316), (0.037, 1.287)]
        frame.poly("titanium", [(x * s, y) for x, y in brace], 0.059, 0.011, 0.292)
        frame.studs([(s * 0.781, 0.445), (s * 0.143, 1.222)], 0.35, 0.025)
        pin(g, "iron", (s * 0.801, 0.408, 0.338), Z, 0.076, 0.152)
        pin(g, "iron", (s * 0.116, 1.253, 0.335), Z, 0.064, 0.167)
    crest.offset(0, -0.273, 0.172).panel("panel", 0.29, 0.261, cut=0.059, thick=0.057, b=0.018)
    crest.offset(0, -0.273, 0.23).bands(0.184, 0.089, 3, left=True)


def shutter(vane, i):
    w = 1.381 if i in (0, 5) else 1.509
    pin(vane, "black", (0, 0, 0), X, 0.025, w + 0.137, 10)
    vane.prism(
        "iron",
        [
            (0, -0.068, 0.016),
            (0, -0.047, 0.029),
            (0, 0.044, 0.012),
            (0, 0.054, -0.022),
            (0, -0.048, -0.016),
        ],
        (w, 0, 0),
        0.007,
        1,
    )
    if not vane.rig.draft:
        vane.box("alloy", (0, -0.052, 0.025), (w - 0.073, 0.017, 0.013))


def survey_pod(pod):
    # The roof projects over the inclined front glazing. The cage, wiper and
    # chair are built separately so the view into the empty cabin survives.
    deck = Plate(pod, (0.436, 0.916, 3.03), X, (0, 0, -1))
    deck.panel(
        "panel",
        1.396,
        1.954,
        thick=0.293,
        cut=(0.148, 0.145, 0.078, 0.078),
        b=0.043,
        back=0.027,
        segments=2,
    )
    deck.offset(0, 0, 0.288).panel("black", 1.333, 1.88, thick=0.068, cut=0.089, b=0.016)
    glass = Plate(pod, (0.436, 1.735, 3.884), X, (0, 1, -0.211))
    glass.panel("glass", 1.301, 1.104, thick=0.018, cut=0.073, b=0.006)
    pod.box("navy", (0.436, 1.728, 2.371), (1.273, 1.028, 0.126), 0.046)
    roof = Plate(pod, (0.435, 2.192, 3.162), X, (0, 0, -1))
    roof.panel("iron", 1.431, 1.783, cut=0.108, thick=0.081, b=0.018)
    roof.offset(0, 0.026, 0.065).panel(
        "paint", 1.402, 1.739, cut=(0.116, 0.116, 0.16, 0.16), thick=0.116, b=0.025, back=0.067, segments=2
    )
    for s in PAIRS:
        x = 0.436 + 0.659 * s
        glass.offset(s * 0.632, 0, -0.061).strip("paint", 0.098, 1.143, thick=0.141, b=0.019)
        pod.prism(
            "glass",
            [(x, 1.246, 2.395), (x, 1.246, 3.939), (x, 2.207, 3.748), (x, 2.207, 2.395)],
            (0.015, 0, 0),
        )
        pod.box("paint", (x, 1.733, 2.404), (0.123, 1.057, 0.135), 0.02)
        pod.box("black", (x, 1.736, 3.039), (0.069, 1.024, 0.089), 0.012, segments=1)
    if pod.rig.draft:
        return
    # Deep black rubber frame and a single offset pantograph wiper.
    for y in (-0.459, 0.447):
        glass.offset(0, y, 0.011).strip("rubber", 1.231, 0.073, thick=0.024)
    for s in PAIRS:
        glass.offset(s * 0.568, 0, 0.013).strip("rubber", 0.041, 0.906, thick=0.028)
        glass.offset(s * 0.641, -0.312, 0.077).studs([(0, 0), (0, 0.684)], r=0.022, mat="black")
        x = 0.436 + 0.694 * s
        pod.tube(
            "titanium",
            [(x, 1.078, 3.48), (x, 1.259, 3.48), (x, 1.276, 3.33), (x, 1.243, 3.071), (x, 1.093, 3.071)],
            0.027,
            8,
            3,
        )
        pod.box("rubber", (x - 0.017 * s, 1.25, 3.223), (0.038, 0.056, 1.431))
        for j in (0, 1):
            pod.box("titanium", (x, 1.377 + 0.569 * j, 2.515), (0.055, 0.118, 0.111), 0.01)
    glass.p.cyl("black", glass.at(-0.454, -0.393, 0.027), glass.at(-0.454, -0.393, 0.087), 0.053, n=14)
    for a in (-0.012, 0.012):
        pod.tube(
            "black",
            [
                glass.at(-0.45 + a, -0.383, 0.075),
                glass.at(-0.239 + a, -0.145, 0.079),
                glass.at(0.116 + a, 0.104, 0.083),
            ],
            0.011,
            6,
        )
    pod.tube("rubber", [glass.at(-0.235, 0.029, 0.087), glass.at(0.433, 0.15, 0.087)], 0.017, 7)
    sign = Plate(pod, (0.436, 1.063, 4.009))
    sign.panel("iron", 1.081, 0.197, thick=0.06, cut=0.04, b=0.008)
    sign.offset(z=0.06).strip("white", 0.613, 0.087)
    sign.offset(z=0.067).bands(0.594, 0.088, 6, mat="red")
    for s in PAIRS:
        socket = sign.offset(s * 0.437, 0, 0.054)
        rim(pod, "titanium", socket.at(), Z, 0.077, 0.024, 0.042, 14)
        pin(pod, "black", socket.at(z=0.018), Z, 0.054, 0.029, 10)
        pin(pod, "alloy", socket.at(z=0.03), Z, 0.033, 0.024, 6)
        x = 0.436 + s * 0.587
        pod.tube(
            "paint",
            [(x, 1.045, 4.001), (x, 1.041, 4.115), (x, 1.169, 4.143), (x, 1.466, 4.063), (x, 1.489, 3.924)],
            0.024,
            8,
            3,
        )
        post = 0.436 + s * 0.621
        pod.tube(
            "black",
            [
                (post, 1.744, 3.903),
                (post + s * 0.079, 1.791, 3.924),
                (post + s * 0.079, 2.073, 3.89),
                (post, 2.097, 3.792),
            ],
            0.024,
            7,
            3,
        )
        pod.box("iron", (post + s * 0.072, 1.943, 3.943), (0.128, 0.255, 0.069), 0.027)
        pod.box("window", (post + s * 0.072, 1.943, 3.909), (0.093, 0.22, 0.012), 0.004, segments=1)
        pin(pod, "titanium", (x, 2.152, 3.772), Z, 0.061, 0.134)
    roof.offset(0, 0.223, 0.166).panel("panel", 0.875, 0.962, thick=0.067, cut=0.137, b=0.011)
    for s in PAIRS:
        roof.offset(0.554 * s, 0.048, 0.17).strip("titanium", 0.064, 1.299, thick=0.071, b=0.009)
        pod.tube(
            "paint",
            [
                (0.436 + s * 0.523, 2.345, 2.611),
                (0.436 + s * 0.523, 2.467, 2.687),
                (0.436 + s * 0.523, 2.478, 3.512),
                (0.436 + s * 0.523, 2.349, 3.698),
            ],
            0.027,
            8,
            3,
        )
    roof.offset(0, 0.227, 0.227).panel("iron", 0.735, 0.737, thick=0.026, cut=0.111, b=0.009)
    roof.offset(-0.135, 0.276, 0.253).stamp("TT", 0.26, 0.139)
    roof.offset(0.184, 0.231, 0.251).bands(0.263, 0.115, 4, mat="yellow")
    roof.studs([(s * 0.291, y) for s in PAIRS for y in (-0.01, 0.471)], 0.253, 0.022)
    for j in range(4):
        work = Plate(pod, (0.436 + (j - 1.5) * 0.279, 2.239, 4.03))
        work.panel("black", 0.223, 0.139, thick=0.117, cut=0.031, b=0.011)
        work.offset(z=0.111).panel("led", 0.167, 0.06, thick=0.013, cut=0.016)
        work.offset(z=0.119).strip("ink", 0.021, 0.068, thick=0.005)
    # Controls on the unoccupied survey station.
    pod.box("titanium", (0.436, 1.337, 2.845), (0.674, 0.274, 0.681), 0.059)
    pod.box("rubber", (0.436, 1.521, 2.887), (0.597, 0.136, 0.546), 0.043)
    pod.box("black", (0.436, 1.751, 2.606), (0.611, 0.67, 0.224), 0.078, rot=(-0.15, 0, 0))
    pod.box("rubber", (0.436, 1.991, 2.596), (0.384, 0.267, 0.276), 0.059)
    pod.box("iron", (0.436, 1.516, 3.604), (1.165, 0.207, 0.466), 0.053)
    # The console is carried by two gussets on the floor, clear of the glazing.
    for s in PAIRS:
        x = 0.436 + s * 0.392
        pod.prism(
            "titanium",
            [(x, 1.247, 3.539), (x, 1.247, 3.76), (x, 1.479, 3.752), (x, 1.479, 3.417)],
            (0.117, 0, 0),
            0.016,
            1,
        )
        pod.box("black", (x, 1.28, 3.647), (0.176, 0.051, 0.295), 0.012, segments=1)
    for s in PAIRS:
        pod.box("black", (0.436 + 0.369 * s, 1.461, 2.988), (0.178, 0.16, 0.201), 0.028)
        pod.box("titanium", (0.436 + 0.417 * s, 1.579, 2.986), (0.134, 0.133, 0.461), 0.032)
        pod.cyl("black", (0.436 + 0.417 * s, 1.632, 3.086), (0.436 + 0.417 * s, 1.79, 3.053), 0.032, n=9)
        pin(pod, "rubber", (0.436 + 0.417 * s, 1.791, 3.053), Y, 0.047, 0.081, 10)
        pin(pod, "accent", (0.436 + 0.417 * s, 1.832, 3.053), Y, 0.034, 0.027, 10)
        pod.tube(
            "black",
            [
                (0.436 + s * 0.193, 2.018, 2.717),
                (0.436 + s * 0.286, 1.868, 2.735),
                (0.436 + s * 0.27, 1.623, 2.778),
                (0.436 + s * 0.318, 1.516, 2.965),
            ],
            0.027,
            7,
            3,
        )
    pod.box("titanium", (0.226, 1.64, 3.596), (0.31, 0.164, 0.099), 0.021, rot=(0.226, 0, 0))
    pod.box("window", (0.226, 1.65, 3.545), (0.246, 0.087, 0.029), 0.012, rot=(0.226, 0, 0))
    for i in range(4):
        pod.box("light", (0.436 + (i - 1.5) * 0.121, 1.618, 3.499), (0.062, 0.014, 0.032))


def starter(p):
    deck = Plate(p, (-0.756, 0.929, 2.733), X, (0, 0, -1))
    deck.panel("iron", 0.844, 2.457, cut=0.102, thick=0.472, b=0.038)
    cooler = Plate(p, (-0.755, 1.584, 3.317))
    cooler.panel(
        "paint", 0.782, 1.232, cut=(0.09, 0.09, 0.156, 0.128), thick=0.563, b=0.041, back=0.037, segments=2
    )
    cooler.offset(y=0.071, z=0.541).blades(0.646, 0.794, 11, 0.054, "black")
    for z in (1.889, 2.697):
        c = (-0.744, 1.363, z)
        turned(
            p,
            "titanium",
            c,
            Y,
            [
                (0, 0.33),
                (0.089, 0.328),
                (0.139, 0.30),
                (0.694, 0.30),
                (0.755, 0.259),
                (0.785, 0.159),
                (0.861, 0.159),
            ],
            20,
        )
        pin(p, "black", (-0.744, 2.222, z), Y, 0.197, 0.112, 18)
        if p.rig.draft:
            continue
        pin(p, "paint", (-0.744, 2.278, z), Y, 0.22, 0.043, 18)
        pin(p, "ink", (-0.744, 2.298, z), Y, 0.156, 0.02, 18)
        for j in range(6):
            p.box("iron", (-0.744 + 0.044 * (j - 2.5), 2.308, z), (0.018, 0.041, 0.211))
        for j in (0.203, 0.535):
            rim(p, "panel", (-0.744, 1.36 + j, z), Y, 0.315, 0.019, 0.078)
            p.box("iron", (-1.058, 1.391 + j, z), (0.059, 0.133, 0.163), 0.02, segments=1)
    if p.rig.draft:
        return
    cooler.offset(y=-0.454, z=0.553).strip("ink", 0.586, 0.082, thick=0.014)
    cooler.offset(y=-0.454, z=0.566).bands(0.577, 0.079, 6, mat="yellow")
    cooler.studs([(s * 0.242, h) for s in PAIRS for h in (-0.355, 0.488)], 0.566, 0.026)
    cooler.offset(y=-0.012, z=0.576).strip("titanium", 0.056, 0.947, thick=0.073, b=0.009)
    for j, mat in enumerate(("black", "accent", "rubber")):
        x = -0.907 + 0.164 * j
        p.tube(
            mat, [(x, 1.375, 1.543), (x, 1.604, 1.405), (x, 1.804, 1.453), (x, 1.872, 1.71)], 0.043, 8, 4
        )
        p.box("alloy", (x, 1.86, 1.514), (0.125, 0.109, 0.096), 0.012)
    sideplate(p, (-1.179, 1.187, 2.417), -1).blades(1.536, 0.349, 4, 0.041)
    p.tube(
        "paint",
        [
            (-1.158, 1.297, 2.957),
            (-1.161, 2.012, 3.228),
            (-1.135, 2.207, 3.439),
            (-0.479, 2.208, 3.439),
            (-0.447, 2.165, 3.327),
        ],
        0.034,
        8,
        3,
    )
    p.box("black", (-0.756, 2.243, 3.691), (0.548, 0.123, 0.146), 0.031)
    p.box("warning", (-0.756, 2.252, 3.763), (0.444, 0.068, 0.059), 0.014)


def apron_guide(torso, yoke, sill, s):
    """Drop the crosshead clear of the bolster before advancing the round key."""
    x = s * 0.368
    pin(torso, "iron", (x, -0.346, 1.01), Y, 0.075, 0.328)
    pin(torso, "titanium", (x, -0.482, 1.01), Y, 0.082, 0.051)
    pin(yoke, "chrome", (0, 0.224, 0), Y, 0.051, 0.324, 18)
    turned(
        yoke,
        "titanium",
        (0, 0, 0),
        Z,
        [(-0.039, 0.078), (0.039, 0.078), (0.039, 0.055), (0.017, 0.048), (-0.017, 0.048), (-0.039, 0.055)],
        18,
        bore=True,
    )
    for j in PAIRS:
        rim(yoke, "iron", (0, 0, j * 0.026), (0, 0, j), 0.082, 0.026, 0.016, 16)
    pin(sill, "alloy", (0, 0, 0.094), Z, 0.05, 0.416)
    for z in (-0.109, 0.302):
        sill.box("iron", (0, -0.071, z), (0.077, 0.111, 0.035), 0.009, segments=1)
        pin(sill, "iron", (0, 0, z), Z, 0.059, 0.025)


def trim(wing, sill, s):
    # Truck corner lamps double as flank illumination on the upright frame.
    end = Plate(wing, (0, 0, -0.111))
    end.poly(
        "iron",
        [
            (s * x, y)
            for x, y in [
                (-0.055, 0.053),
                (0.04, -0.077),
                (0.721, -0.077),
                (0.981, 0.111),
                (0.972, 0.643),
                (0.818, 0.962),
                (0.171, 0.877),
                (-0.014, 0.732),
            ]
        ],
        0.305,
        0.037,
        segments=2,
    )
    end.poly(
        "paint",
        [
            (s * x, y)
            for x, y in [
                (0.031, 0.19),
                (0.178, 0.066),
                (0.759, 0.066),
                (0.941, 0.222),
                (0.934, 0.669),
                (0.802, 0.901),
                (0.096, 0.822),
            ]
        ],
        0.132,
        0.026,
        0.29,
        back=0.024,
        segments=2,
    )
    strip = end.offset(s * 0.505, 0.535, 0.405)
    strip.panel("black", 0.737, 0.398, thick=0.066, cut=(0.055, 0.094, 0.081, 0.042), b=0.021)
    lamp = strip.offset(z=0.065)
    lamp.offset(y=0.135).strip("led", 0.519, 0.024, thick=0.017)
    under = end.offset(s * 0.49, 0.044, 0.299)
    under.panel("titanium", 0.974, 0.182, thick=0.116, cut=0.053, b=0.017)
    under.offset(z=0.115).bands(0.81, 0.086, 6, mat="yellow", left=s < 0)
    belly = Plate(sill, (0, 0.042, 0), X, Z)
    # The inner casting is relieved at the aft end for the rotating bolster
    # and on its outboard wall for the erector's steel feed line.
    inner = [
        (-0.219, -0.098),
        (-0.154, -0.132),
        (-0.062, -0.139),
        (0.04, -0.129),
        (0.079, -0.115),
        (0.075, 0.178),
        (0.062, 0.306),
        (-0.081, 0.295),
        (-0.191, 0.208),
    ]
    lip = [
        (-0.271, -0.115),
        (-0.184, -0.293),
        (-0.056, -0.331),
        (0.153, -0.285),
        (0.248, -0.222),
        (0.223, 0.183),
        (0.096, 0.344),
        (-0.15, 0.34),
        (-0.252, 0.225),
    ]
    sill.loft(
        "black",
        [
            [(s * x, -0.087, z) for x, z in inner],
            [(s * x, -0.124, z) for x, z in lip],
        ],
        0.008,
        1,
    )
    belly.poly(
        "panel",
        [
            (s * x, y)
            for x, y in [
                (-0.231, -0.25),
                (-0.084, -0.343),
                (0.258, -0.23),
                (0.224, 0.247),
                (0.037, 0.367),
                (-0.231, 0.302),
            ]
        ],
        0.103,
        0.016,
        z=0.133,
        back=0.05,
    )
    if wing.rig.draft:
        return
    center = lamp.at(-s * 0.111, -0.025)
    rim(wing, "titanium", center, Z, 0.147, 0.022, 0.048, 22)
    rim(wing, "alloy", center, Z, 0.119, 0.026, 0.037, 18)
    pin(wing, "led", center + V((0, 0, 0.024)), Z, 0.079, 0.024, 20)
    pin(wing, "lens", center + V((0, 0, 0.037)), Z, 0.108, 0.017, 20)
    for j in (-1, 1):
        work = lamp.offset(s * 0.158, -0.036 + 0.064 * j)
        work.panel("iron", 0.206, 0.115, -0.018, 0.06, cut=0.031, b=0.008)
        work.offset(z=0.031).panel("warning" if j < 0 else "led", 0.161, 0.063, cut=0.014, thick=0.019)
        work.offset(z=0.048).strip("black", 0.018, 0.066)
    wing.tube(
        "titanium",
        [
            lamp.at(-s * 0.283, -0.178, -0.038),
            lamp.at(-s * 0.232, -0.198, 0.074),
            lamp.at(s * 0.272, -0.168, 0.079),
            lamp.at(s * 0.327, 0.13, 0.066),
            lamp.at(s * 0.281, 0.187, -0.065),
        ],
        0.024,
        8,
        3,
    )
    lamp.studs([(x, y) for x in (-0.311, 0.311) for y in (-0.12, 0.118)], r=0.017)
    end.studs([(s * 0.171, 0.234), (s * 0.769, 0.251)], 0.423, 0.028, "titanium")
    wing.cyl("black", (0, 0.11, 0.027), (0, 0.697, 0.027), 0.102, n=16, bevel=0.011)
    wing.cyl("alloy", (0, 0.23, 0.027), (0, 0.354, 0.027), 0.106, n=16)
    marker = sideplate(wing, (s * 0.971, 0.393, 0.046), s)
    marker.panel("black", 0.227, 0.328, -0.026, 0.065, cut=0.041, b=0.008)
    marker.offset(z=0.036).strip("warning", 0.092, 0.214, thick=0.022)
    back = Plate(wing, (s * 0.493, 0.38, -0.104), (-1, 0, 0))
    back.panel("titanium", 0.572, 0.458, -0.027, 0.038, cut=0.069, b=0.008)
    back.blades(0.529, 0.417, 6, 0.059)
    keeper = belly.offset(0, 0.049, 0.231)
    keeper.panel("black", 0.324, 0.422, thick=0.037, cut=0.061, b=0.009)
    for j in PAIRS:
        x = s * j * 0.089
        pin(sill, "chrome", keeper.at(x, 0.014, 0.054), Z, 0.048, 0.391, 12)
        pin(sill, "titanium", keeper.at(x, 0.114, 0.057), Z, 0.064, 0.142, 12)
        pin(sill, "black", keeper.at(x, -0.123, 0.057), Z, 0.062, 0.089, 12)
    keeper.studs([(s * 0.154, -0.245), (-s * 0.154, -0.245)], 0.004, 0.029, "iron")
    keeper.offset(-s * 0.023, -0.26, 0.004).strip("ink", 0.118, 0.029)
    sill.tube(
        "black",
        [
            keeper.at(s * 0.134, 0.183),
            keeper.at(s * 0.218, 0.167, 0.056),
            keeper.at(s * 0.244, -0.172, 0.039),
            keeper.at(s * 0.17, -0.231, -0.029),
        ],
        0.027,
        7,
        3,
    )

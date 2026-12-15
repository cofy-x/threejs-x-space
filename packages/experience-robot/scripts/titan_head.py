"""TITAN helmet, service camera shutters, respirator and radiator cheeks."""

from titan_stock import Plate, X, Y, Z, bearing, pin, rim, sideplate, turned

PAIRS = (-1, 1)
REAR = (0, 0, -1)


def head(core, crown, mask, face):
    # Helmet chassis, filter bank on the back and bellows around the ram.
    body = Plate(core, (0, 0.036, -0.353))
    body.panel(
        "iron", 0.86, 0.785, thick=0.563, b=0.042, cut=(0.182, 0.182, 0.127, 0.127), back=0.063, segments=2
    )
    back = Plate(core, (0, 0.033, -0.332), (-1, 0, 0))
    back.panel("black", 0.704, 0.626, thick=0.14, cut=(0.123, 0.123, 0.078, 0.078), b=0.025)
    axis = (0, -0.48, -0.074)
    turned(
        core,
        "black",
        axis,
        Y,
        [(0, 0.266), (0.035, 0.337), (0.124, 0.337), (0.167, 0.258), (0.303, 0.258)],
        20,
    )
    helmet(crown)
    respirator(mask)
    cameras(face)
    # Two short guides hold the camera carrier through its 68 mm stroke.
    for s in PAIRS:
        pin(core, "titanium", (s * 0.218, 0.083, 0.16), Z, 0.046, 0.142)
        pin(face, "chrome", (s * 0.218, 0.083, 0.136), Z, 0.029, 0.146)
    if core.rig.draft:
        return
    for i in range(3):
        pin(core, "titanium", (0, -0.437 + 0.044 * i, -0.074), Y, 0.353, 0.023, 22)
    pin(core, "iron", (0, -0.481, -0.074), Y, 0.289, 0.043, 20)
    back.offset(z=0.138).blades(0.476, 0.338, 9, 0.033)
    for s in PAIRS:
        bearing(core, (s * 0.426, -0.033, -0.185), (s, 0, 0), 0.196, "titanium", 7)
        back.studs([(s * 0.26, y) for y in (-0.182, 0.162)], 0.142, 0.021, "iron")
        back.offset(s * 0.187, 0.229, 0.14).strip("warning", 0.114, 0.017)
        for j, mat in enumerate(("rubber", "copper", "black")):
            x = s * (0.253 + 0.037 * j)
            core.tube(
                mat,
                [
                    (x, -0.129, -0.287),
                    (x, -0.16 + 0.019 * j, -0.451),
                    (x, -0.221, -0.506),
                    (s * (0.149 + 0.049 * j), -0.314, -0.519),
                    (s * (0.137 + 0.037 * j), -0.366, -0.413),
                    (s * (0.124 + 0.026 * j), -0.372, -0.281),
                ],
                0.018,
                8,
                3,
            )
        core.box("titanium", (s * 0.246, -0.299, -0.479), (0.17, 0.066, 0.087), 0.015, segments=1)
        core.tube(
            "black",
            [
                (s * 0.312, -0.187, 0.045),
                (s * 0.414, -0.209, 0.033),
                (s * 0.469, -0.035, 0.01),
                (s * 0.421, 0.193, -0.107),
            ],
            0.041,
            8,
            3,
        )


def helmet(crown):
    # A reinforced brim, like the peak of an industrial safety helmet.
    visor = Plate(crown, (0, 0, -0.357))
    visor.poly(
        "paint",
        [
            (-0.57, 0.291),
            (-0.479, 0.413),
            (-0.214, 0.501),
            (0.232, 0.501),
            (0.46, 0.414),
            (0.582, 0.293),
            (0.501, 0.222),
            (0.226, 0.193),
            (0, 0.184),
            (-0.231, 0.192),
            (-0.522, 0.223),
        ],
        0.779,
        0.027,
        back=-0.151,
        segments=2,
    )
    brim = visor.offset(z=0.754)
    brim.poly(
        "panel",
        [
            (-0.583, 0.281),
            (-0.412, 0.354),
            (0.407, 0.354),
            (0.574, 0.288),
            (0.557, 0.224),
            (0.374, 0.197),
            (0, 0.186),
            (-0.459, 0.203),
        ],
        0.113,
        0.017,
        back=-0.068,
        segments=2,
    )
    if crown.rig.draft:
        return
    ridge = Plate(crown, (0, 0.487, 0.033), X, REAR)
    ridge.panel("panel", 0.242, 0.708, cut=(0.052, 0.052, 0.087, 0.087), thick=0.06, b=0.016)
    ridge.offset(0, 0.031, 0.058).panel("iron", 0.164, 0.599, cut=0.044, thick=0.017)
    for j in range(6):
        ridge.offset(0, 0.012 + 0.072 * (j - 2), 0.074).strip("titanium", 0.152, 0.038, thick=0.011)
    for s in PAIRS:
        brow = brim.offset(s * 0.309, 0.271, 0.11)
        brow.poly(
            "iron",
            [
                (s * x, y)
                for x, y in [
                    (-0.161, -0.035),
                    (-0.134, 0.046),
                    (0.122, 0.046),
                    (0.198, 0.005),
                    (0.187, -0.041),
                    (0.013, -0.04),
                ]
            ],
            0.035,
            0.008,
            z=-0.016,
        )
        brow.studs([(-s * 0.126, 0.007), (s * 0.147, 0.003)], 0.021, 0.016, "alloy")
        brow.offset(s * 0.003, 0.001, 0.003).strip("black", 0.199, 0.054, thick=0.024)
        for i in range(3):
            brow.offset(s * (0.055 * i - 0.046), 0.003, 0.014).strip("led", 0.039, 0.013, thick=0.016)
        mount = sideplate(crown, (0.419 * s, 0.232, -0.106), s)
        mount.panel("panel", 0.409, 0.234, thick=0.109, cut=0.053, b=0.018)
        mount.offset(y=0.035, z=0.096).strip("iron", 0.366, 0.047, thick=0.022)
        mount.offset(y=0.036, z=0.118).bands(0.301, 0.029, 7, mat="yellow")
        mount.studs([(s * 0.181, -0.044), (-s * 0.173, -0.039)], 0.109, 0.018, "titanium")
        crown.tube(
            "titanium",
            [
                (s * 0.386, 0.323, -0.211),
                (s * 0.401, 0.426, -0.202),
                (s * 0.379, 0.461, -0.123),
                (s * 0.379, 0.461, 0.246),
                (s * 0.43, 0.384, 0.339),
            ],
            0.022,
            8,
            3,
        )
        crown.tube(
            "black",
            [
                (s * 0.48, 0.347, -0.113),
                (s * 0.488, 0.347, -0.231),
                (s * 0.33, 0.317, -0.398),
                (s * 0.24, 0.316, -0.282),
            ],
            0.019,
            7,
            3,
        )
    # A central camera light sits in a shock cage. The emitter is behind
    # the individual grille bars, the glass sits inside the trim ring.
    lamp = (0, 0.362, 0.467)
    turned(crown, "black", lamp, Z, [(-0.462, 0.104), (-0.363, 0.152), (-0.119, 0.149), (0.026, 0.137)], 20)
    rim(crown, "titanium", (0, 0.362, 0.49), Z, 0.144, 0.029, 0.033, 24)
    rim(crown, "iron", (0, 0.362, 0.49), Z, 0.115, 0.032, 0.041, 22)
    pin(crown, "lens", (0, 0.362, 0.524), Z, 0.082, 0.014, 18)
    pin(crown, "warning", (0, 0.362, 0.507), Z, 0.062, 0.014, 18)
    for i in range(4):
        x = (i - 1.5) * 0.038
        crown.box("iron", (x, 0.362, 0.534), (0.007, 0.169, 0.011))
    for s in PAIRS:
        for h in (-0.064, 0.064):
            crown.bolt((s * 0.111, 0.362 + h, 0.523), Z, 0.012, "alloy")
    crown.tube(
        "paint",
        [
            (-0.139, 0.343, 0.484),
            (-0.174, 0.367, 0.487),
            (-0.128, 0.512, 0.482),
            (0, 0.531, 0.477),
            (0.129, 0.512, 0.482),
            (0.177, 0.367, 0.487),
            (0.14, 0.341, 0.484),
        ],
        0.016,
        8,
        3,
    )


def cameras(face):
    tray = Plate(face, (0, 0.083, 0.172))
    tray.panel("black", 0.862, 0.257, thick=0.132, cut=(0.086, 0.086, 0.049, 0.049), b=0.018)
    # Both shutters run between an outer ear and a shared inner clevis.
    for x in (-0.403, 0, 0.403):
        face.prism(
            "titanium",
            [
                (x, 0.143, 0.245),
                (x, 0.201, 0.245),
                (x, 0.201, 0.373),
                (x, 0.18, 0.391),
                (x, 0.158, 0.376),
            ],
            (0.024 if x == 0 else 0.032, 0, 0),
            0.005,
            1,
        )
    for s in PAIRS:
        bezel = tray.offset(s * 0.192, 0.022, 0.124)
        bezel.poly(
            "iron",
            [
                (s * x, y)
                for x, y in [
                    (-0.178, 0.068),
                    (0.162, 0.097),
                    (0.191, 0.047),
                    (0.146, -0.059),
                    (-0.092, -0.097),
                    (-0.177, -0.037),
                ]
            ],
            0.027,
            0.011,
        )
        eye = bezel.offset(z=0.024)
        eye.poly(
            "window",
            [
                (s * x, y)
                for x, y in [
                    (-0.157, 0.04),
                    (0.143, 0.064),
                    (0.153, 0.033),
                    (0.11, -0.022),
                    (-0.099, -0.071),
                    (-0.157, -0.024),
                ]
            ],
            0.018,
            0.005,
        )
        eye.poly(
            "eye",
            [
                (s * x, y)
                for x, y in [
                    (-0.143, 0.019),
                    (0.132, 0.041),
                    (0.093, -0.006),
                    (-0.115, -0.038),
                    (-0.144, -0.017),
                ]
            ],
            0.015,
            0.003,
            z=0.017,
        )
        if face.rig.draft:
            continue
        # A second, pinhole optic is isolated from the illuminated slit by
        # a metal divider. Shutters are separate hinged children of this tray.
        unit = eye.offset(s * 0.139, -0.021, 0.001)
        pin(face, "black", unit.at(z=-0.019), Z, 0.041, 0.09, 14)
        rim(face, "titanium", unit.at(z=0.021), Z, 0.035, 0.013, 0.018, 14)
        pin(face, "eye", unit.at(z=0.029), Z, 0.015, 0.017, 10)
        sill = eye.offset(z=0.014)
        sill.poly(
            "alloy",
            [(s * x, y) for x, y in [(-0.143, -0.057), (-0.102, -0.074), (0.08, -0.035), (0.087, -0.025)]],
            0.008,
        )
        for j, x in enumerate((0.16, 0.22, 0.276)):
            face.box("accent", (s * x, 0.028 + 0.01 * j, 0.328), (0.024, 0.011, 0.012))
        bezel.studs([(-s * 0.152, -0.027), (s * 0.15, 0.055)], 0.026, 0.009, "titanium")
    tray.offset(y=0.028, z=0.126).panel("iron", 0.079, 0.149, cut=0.025, thick=0.064, b=0.012)


def respirator(mask):
    floor = Plate(mask, (0, 0, 0.117))
    floor.poly(
        "iron",
        [
            (-0.262, -0.155),
            (-0.167, -0.358),
            (0.156, -0.358),
            (0.261, -0.158),
            (0.195, -0.018),
            (0, 0.074),
            (-0.185, -0.018),
        ],
        0.251,
        0.021,
        back=0.134,
        segments=2,
    )
    jaw = floor.offset(z=0.233)
    jaw.poly(
        "titanium",
        [
            (-0.209, -0.164),
            (-0.134, -0.324),
            (0.118, -0.324),
            (0.202, -0.167),
            (0.083, -0.009),
            (0, 0.064),
            (-0.097, -0.003),
        ],
        0.111,
        0.016,
        back=0.063,
        segments=2,
    )
    # The filter is split into two ribbed cartridges either side of the
    # central keel. The return pipe follows the lower edge of each cheek.
    for s in PAIRS:
        port = Plate(mask, (s * 0.164, -0.162, 0.408), (0.819, 0, -s * 0.573), Y)
        pin(mask, "iron", port.at(), port.n, 0.103, 0.132, 18)
        if mask.rig.draft:
            continue
        rim(mask, "black", port.at(z=0.057), port.n, 0.109, 0.034, 0.031, 22)
        rim(mask, "panel", port.at(z=0.081), port.n, 0.086, 0.014, 0.016, 20)
        pin(mask, "ink", port.at(z=0.072), port.n, 0.069, 0.021, 18)
        for j in range(5):
            port.offset(0, (j - 2) * 0.022, 0.081).strip(
                "titanium", 0.124 - 0.012 * abs(j - 2), 0.009, thick=0.01
            )
        mask.tube(
            "black",
            [
                (s * 0.207, -0.211, 0.412),
                (s * 0.267, -0.256, 0.341),
                (s * 0.302, -0.239, 0.234),
                (s * 0.315, -0.166, 0.164),
            ],
            0.037,
            8,
            3,
        )
        mask.tube(
            "titanium",
            [
                (s * 0.209, -0.195, 0.345),
                (s * 0.192, -0.292, 0.347),
                (s * 0.094, -0.343, 0.313),
                (s * 0.071, -0.31, 0.183),
            ],
            0.027,
            7,
            3,
        )
    if mask.rig.draft:
        return
    keel = jaw.offset(z=0.11)
    keel.poly(
        "black",
        [(-0.063, -0.051), (-0.043, -0.201), (0, -0.254), (0.046, -0.198), (0.063, -0.048), (0, 0.082)],
        0.061,
        0.008,
        z=-0.019,
        back=0.21,
    )
    keel.poly("iron", [(-0.026, -0.051), (0, -0.136), (0.028, -0.051), (0, 0.066)], 0.032, 0.004, z=0.025)
    keel.offset(y=-0.276).panel("iron", 0.161, 0.05, -0.011, 0.029, cut=0.016)
    keel.offset(y=-0.272, z=0.017).strip("ink", 0.111, 0.017)
    keel.studs([(s * 0.106, -0.036) for s in PAIRS], r=0.015, mat="black")


def guard(collar, lid, cheek, s):
    cover = Plate(lid, (0, -0.06, -0.006))
    cover.panel("iron", 0.369, 0.137, cut=(0.032, 0.034, 0.016, 0.021), thick=0.022, b=0.006)
    pin(lid, "black", (s * 0.011, 0, 0), X, 0.025, 0.408, 14)
    cheekplate = Plate(cheek, (0, 0, 0.041))
    side = [
        (-0.102, -0.291),
        (0.044, -0.243),
        (0.177, -0.063),
        (0.162, 0.147),
        (0.049, 0.165),
        (-0.016, -0.007),
        (-0.126, -0.083),
    ]
    cheekplate.poly("iron", [(s * x, y) for x, y in side], 0.247, 0.021, back=0.109, segments=2)
    enamel = cheekplate.offset(z=0.224)
    enamel.poly(
        "paint",
        [
            (s * x, y)
            for x, y in [
                (-0.054, -0.242),
                (0.031, -0.207),
                (0.147, -0.046),
                (0.122, 0.099),
                (0.061, 0.109),
                (0.01, -0.036),
                (-0.077, -0.083),
            ]
        ],
        0.093,
        0.013,
        segments=2,
    )
    # Each side fairing slides down the radiator rail and becomes a
    # shield for the neck. The vertical oil line then faces forwards.
    guard = sideplate(collar, (-s * 0.141, 0, 0), s)
    blank = [
        (-0.437, -0.302),
        (-0.427, 0.282),
        (-0.207, 0.472),
        (0.276, 0.417),
        (0.46, 0.219),
        (0.458, -0.391),
        (0.293, -0.521),
        (-0.28, -0.469),
    ]
    guard.poly("iron", [(s * x, y) for x, y in blank], 0.288, 0.032, segments=2)
    if cheek.rig.draft:
        return
    lid.box("titanium", (0, -0.095, 0.018), (0.304, 0.019, 0.011))
    for k in PAIRS:
        pin(lid, "titanium", (k * 0.109, 0, 0), X, 0.026, 0.067, 12)
        cover.studs([(k * 0.127, 0.011)], 0.022, 0.011, "steel")
    enamel.studs([(s * 0.084, 0.028), (-s * 0.012, -0.16)], 0.093, 0.015, "iron")
    for j in range(3):
        x, y = s * (0.005 + 0.023 * j), -0.122 + 0.025 * j
        cheek.box("ink", enamel.at(x, y, 0.094), (0.069, 0.013, 0.006), rot=(0, 0, -0.249 * s))
    bearing(cheek, (s * 0.146, -0.019, 0.093), (s, 0, 0), 0.157, "panel", 7)
    cheek.tube(
        "alloy",
        [
            (s * 0.141, -0.026, 0.269),
            (-s * 0.016, -0.239, 0.286),
            (-s * 0.129, -0.318, 0.191),
            (-s * 0.177, -0.286, 0.081),
        ],
        0.023,
        7,
        3,
    )
    cheek.tube(
        "black",
        [
            (s * 0.078, 0.016, 0.018),
            (s * 0.165, 0.022, -0.007),
            (s * 0.169, 0.18, -0.086),
            (s * 0.104, 0.216, -0.108),
        ],
        0.028,
        8,
        3,
    )
    side = guard.offset(z=0.274)
    side.poly(
        "panel",
        [
            (s * x, y)
            for x, y in [
                (-0.298, -0.302),
                (-0.223, 0.266),
                (-0.067, 0.354),
                (0.209, 0.311),
                (0.345, 0.17),
                (0.343, -0.228),
                (0.18, -0.396),
                (-0.121, -0.376),
            ]
        ],
        0.097,
        0.011,
    )
    side = side.offset(z=0.012)
    side.offset(s * 0.051, 0.053, 0.082).blades(0.351, 0.37, 6, 0.049, "iron")
    side.offset(s * 0.043, -0.252, 0.079).strip("ink", 0.377, 0.073, thick=0.015)
    side.offset(s * 0.024, -0.251, 0.094).bands(0.318, 0.056, 5, mat="yellow")
    side.studs([(-s * 0.196, -0.229), (-s * 0.128, 0.232), (s * 0.243, 0.151), (s * 0.238, -0.207)], 0.085)
    for i, mat in enumerate(("black", "panel")):
        x = s * (-0.062 + 0.124 * i)
        collar.tube(
            mat,
            [
                (x, -0.276, 0.253),
                (x, -0.412, 0.233),
                (x, -0.536, 0.09),
                (x, -0.564, -0.277),
                (x, -0.387, -0.395),
            ],
            0.047,
            8,
            3,
        )
    rest = Plate(collar, (0, -0.447, 0.259), X, Z)
    rest.poly(
        "titanium",
        [
            (s * x, y)
            for x, y in [
                (-0.147, -0.188),
                (-0.19, 0.131),
                (-0.092, 0.211),
                (0.116, 0.166),
                (0.182, 0.036),
                (0.132, -0.217),
            ]
        ],
        0.074,
        0.019,
        back=0.115,
    )
    rest.offset(y=0.065, z=0.069).panel("black", 0.237, 0.112, cut=0.033, thick=0.029)
    rest.offset(y=0.066, z=0.091).strip("warning", 0.144, 0.024, thick=0.014)
    for z in (-0.186, 0.057):
        collar.box("titanium", (0, -0.542, z), (0.297, 0.113, 0.073), 0.018)
        collar.bolt((0, -0.596, z), (0, -1, 0), 0.023)

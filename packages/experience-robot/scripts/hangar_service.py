"""Battery tractors and portable floodlights parked outside the apron tracks."""

from math import cos, sin, tan, tau
from random import Random

from forge import V, ring, rot
from vortex_shop import X, Y, Z, lathe, line, mark


def park(p, first, x, z, yaw):
    """Transform one assembly in place, retaining the single baked apron draw."""
    turn = rot(y=yaw)
    centre = V((x, 0, z))
    for _, points, *_ in p.shapes[first:]:
        for i, point in enumerate(points):
            points[i] = centre + turn @ point
    return centre, turn


def side_panel(p, mat, x, width, contour):
    p.prism(mat, [(x, y, z) for z, y in contour], width * X)


def wheel(p, side, station):
    # Rounded, solid forklift tyres on pressed rims. Flat lugs meet the floor.
    axle = X * side
    hub = V((0, 0.376, station))
    lathe(
        p,
        "rubber",
        hub,
        axle,
        [
            (0.565, 0.195),
            (0.565, 0.309),
            (0.603, 0.354),
            (0.644, 0.365),
            (0.797, 0.365),
            (0.839, 0.352),
            (0.87, 0.307),
            (0.87, 0.195),
        ],
        16,
    )
    for i in range(16):
        a = tau * i / 16
        tread = (side * 0.725, 0.376 + 0.366 * cos(a), station + 0.366 * sin(a))
        p.box("tread", tread, (0.212, 0.02, 0.097), rot=(a, 0, 0))
    p.cyl("iron", hub + 0.547 * axle, hub + 0.875 * axle, 0.208, n=14)
    lathe(p, "titanium", hub, axle, [(0.866, 0.165), (0.87, 0.212), (0.887, 0.209), (0.89, 0.182)], 14)
    p.cyl("black", hub + 0.864 * axle, hub + 0.916 * axle, 0.091, 0.069, n=8)
    p.cyl("base", hub + 0.908 * axle, hub + 0.923 * axle, 0.055, n=8)
    for i in range(6):
        a = tau * i / 6
        nut = V((0, 0.13 * cos(a), 0.13 * sin(a))) + hub
        p.cyl("steel", nut + 0.863 * axle, nut + 0.904 * axle, 0.023, n=6)


def running_gear(p):
    p.box("black", (0, 0.507, 0), (1.088, 0.577, 3.308))
    p.box("signal", (0, 0.824, 0), (1.726, 0.077, 3.414))
    for z in (-1.131, 1.131):
        p.cyl("iron", (-0.645, 0.376, z), (0.645, 0.376, z), 0.129, n=8)
    for s in (-1, 1):
        # The skirt sits on either side of the battery tray and wraps the
        # wheel wells. A shallow tread and recessed step break up the sill.
        side_panel(
            p,
            "signal",
            0.713 * s,
            0.334,
            [
                (-1.71, 0.855),
                (-1.71, 0.312),
                (-1.59, 0.272),
                (-1.546, 0.519),
                (-1.422, 0.723),
                (-1.285, 0.8),
                (-0.977, 0.8),
                (-0.841, 0.723),
                (-0.712, 0.503),
                (-0.685, 0.36),
                (0.685, 0.36),
                (0.712, 0.503),
                (0.841, 0.723),
                (0.977, 0.8),
                (1.285, 0.8),
                (1.422, 0.723),
                (1.546, 0.519),
                (1.59, 0.272),
                (1.71, 0.312),
                (1.71, 0.855),
            ],
        )
        for j in (-1, 1):
            wheel(p, s, 1.131 * j)
            along = [
                (0.68, 0.365),
                (0.706, 0.516),
                (0.832, 0.734),
                (0.966, 0.814),
                (1.296, 0.814),
                (1.43, 0.734),
                (1.556, 0.516),
                (1.599, 0.284),
            ]
            side_panel(
                p,
                "rubber",
                s * 0.88,
                0.055,
                [(j * z, y) for z, y in along]
                + [(j * (z + (z - 1.131) * 0.078), y + 0.048) for z, y in reversed(along)],
            )
        p.box("black", (s * 0.875, 0.52, 0), (0.048, 0.307, 1.328))
        p.box("iron", (s * 0.776, 0.335, 0), (0.374, 0.109, 1.238), 0.026, segments=1)
        p.box("titanium", (s * 0.964, 0.384, 0), (0.027, 0.048, 1.182))
        p.box("tread", (s * 0.877, 0.719, 0), (0.126, 0.087, 1.162))
        for i in range(8):
            p.box("iron", (0.937 * s, 0.409, -0.506 + i * 0.144), (0.064, 0.014, 0.055))
        for j in range(7):
            p.box("darkSteel", (s * 0.902, 0.529, -0.49 + 0.162 * j), (0.021, 0.126, 0.072))
        p.box("mark", (s * 0.881, 0.786, 0.413), (0.01, 0.048, 0.241))
        for z in (-0.462, 0.462):
            p.box("darkSteel", (s * 0.83, 0.853, z), (0.1, 0.038, 0.184))
            p.box("steel", (s * 0.83, 0.877, z), (0.084, 0.021, 0.089))


def ends(p, unit):
    # Sloped bonnet over the front drive and low, replaceable rubber buffers.
    side_panel(p, "signal", 0, 1.653, [(0.727, 0.86), (0.727, 1.042), (1.533, 0.962), (1.68, 0.861)])
    p.box("ink", (0, 0.673, 1.695), (1.452, 0.323, 0.087), 0.037, segments=1)
    p.box("darkSteel", (0, 0.669, 1.74), (0.733, 0.251, 0.026))
    for i in range(5):
        p.box("ink", (0, 0.57 + i * 0.05, 1.765), (0.698, 0.034, 0.044))
        p.box("titanium", (0, 0.581 + i * 0.05, 1.786), (0.668, 0.011, 0.021), rot=(0.37, 0, 0))
    for x in (-0.113, 0.113):
        p.box("rubber", (x, 0.673, 1.8), (0.024, 0.253, 0.018))
    for j in (-1, 1):
        p.box("iron", (0, 0.366, j * 1.694), (1.793, 0.307, 0.214), 0.047, segments=1)
        p.box("black", (0, 0.375, j * 1.808), (1.651, 0.204, 0.037))
        for s in (-1, 1):
            p.box("rubber", (0.805 * s, 0.369, j * 1.746), (0.207, 0.244, 0.208), 0.029, segments=1)
            p.box("signal", (0.484 * s, 0.373, j * 1.831), (0.412, 0.146, 0.018))
            for k in range(3):
                # Flush warning paint between the corner buffers and hitch.
                p.prism(
                    "ink",
                    [
                        (s * (0.32 + 0.126 * k + dx), y, j * 1.842)
                        for dx, y in ((-0.038, 0.3), (0.026, 0.3), (0.115, 0.446), (0.051, 0.446))
                    ],
                    (0, 0, 0.007),
                )
            p.box("titanium", (s * 0.789, 0.469, j * 1.851), (0.088, 0.013, 0.007))
        # A drop pin between two ears. The longer pair takes the drawbar.
        reach = 0.292 if j < 0 else 0.211
        for y in (0.291, 0.459):
            p.box("iron", (0, y, j * (1.786 + reach / 2)), (0.287, 0.062, reach))
        end = j * (1.712 + reach)
        p.cyl("steel", (0, 0.221, end), (0, 0.533, end), 0.037, n=8)
        p.box("oxide", (0.041, 0.54, end), (0.187, 0.041, 0.052))
    p.box("signal", (0, 0.703, -1.651), (1.69, 0.379, 0.143))
    for s in (-1, 1):
        # Guarded lights with a separate inboard dipped beam and turn signal.
        x = s * 0.541
        p.box("iron", (x, 0.676, 1.74), (0.299, 0.183, 0.064))
        p.box("led" if unit != 1 else "steel", (x, 0.676, 1.777), (0.226, 0.105, 0.03))
        p.box("warning" if unit == 1 else "orange", (s * 0.769, 0.678, 1.722), (0.082, 0.109, 0.064))
        p.box("steel", (x, 0.595, 1.77), (0.279, 0.02, 0.044))
        for off in (-0.061, 0.061):
            p.box("black", (x + off, 0.676, 1.798), (0.021, 0.181, 0.021))
        p.box("black", (s * 0.604, 0.707, -1.727), (0.38, 0.213, 0.066))
        p.box("tail" if unit != 1 else "red", (s * 0.648, 0.712, -1.759), (0.212, 0.104, 0.033))
        p.box("orange", (s * 0.489, 0.712, -1.759), (0.067, 0.104, 0.033))
        p.box("iron", (s * 0.538, 0.995, 1.168), (0.273, 0.024, 0.388), rot=(0.099, 0, 0))
        for k in range(4):
            p.box(
                "rubber",
                (s * 0.538, 1.011 - 0.007 * k, 1.049 + 0.072 * k),
                (0.235, 0.049, 0.038),
                rot=(0.21, 0, 0),
            )
        p.box("darkSteel", (s * 0.736, 0.983, 1.322), (0.015, 0.012, 0.437), rot=(0.099, 0, 0))
        p.box("black", (s * 0.474, 0.91, 1.61), (0.146, 0.026, 0.153), rot=(0.603, 0, 0))
        p.box("steel", (s * 0.474, 0.93, 1.617), (0.046, 0.019, 0.1), rot=(0.603, 0, 0))


def cab(p, unit):
    # Build the cab as a tapered steel casing. Window gaskets surround dark
    # panes with a high sun strip, a sliding side pane and a single wiper.
    side_panel(
        p,
        "ink",
        0,
        1.473,
        [
            (-0.631, 0.859),
            (0.857, 0.859),
            (0.857, 1.082),
            (0.628, 2.142),
            (-0.631, 2.142),
        ],
    )
    p.rig.swatches.setdefault("windscreen", ["#384e60", 0.18, 0.19, 0.33])
    p.loft(
        "windscreen",
        [
            [
                (x, y, 0.744 - tan(0.213) * (y - 1.614) + z)
                for x, z in (
                    (-0.671, -0.018),
                    (0.671, -0.018),
                    (0.671, 0.016),
                    (0.393, 0.02),
                    (0, 0.022),
                    (-0.393, 0.02),
                    (-0.671, 0.016),
                )
            ]
            for y in (1.143, 1.299, 1.588, 1.884, 2.095)
        ],
    )
    p.box("navy", (0, 2.014, 0.675), (1.33, 0.112, 0.026), rot=(-0.213, 0, 0))
    # Broken skylight reflections are fixed to the parked cab. Keep the
    # shape broad enough to stay legible through the depth of field.
    for x, length in ((-0.632, 0.375), (-0.21, 0.083)):
        p.prism(
            "rib",
            [
                (x + dx, y, 0.769 - tan(0.213) * (y - 1.614))
                for dx, y in ((0, 1.82), (length, 1.853), (length, 1.875), (0.014, 1.852))
            ],
            Z * 0.004,
        )
    p.box("window", (0, 1.615, -0.641), (1.295, 0.816, 0.047))
    for y in (1.444, 1.562, 1.68):
        p.box("iron", (0, y, -0.665), (1.224, 0.008, 0.006))
    p.box("black", (0, 1.614, -0.68), (0.045, 0.859, 0.039))
    p.box("signal", (0, 1.045, -0.652), (1.533, 0.312, 0.07))
    p.box("signal", (0, 1.042, 0.842), (1.546, 0.154, 0.106))
    p.tube("titanium", [(-0.346, 1.086, 0.879), (-0.346, 1.158, 0.902), (0.188, 1.37, 0.835)], 0.017, n=5)
    p.tube("black", [(0.018, 1.153, 0.881), (0.436, 1.692, 0.76)], 0.022, n=5)
    for s in (-1, 1):
        p.box("signal", (s * 0.724, 1.497, -0.607), (0.109, 1.281, 0.117))
        p.box("signal", (s * 0.724, 1.601, 0.729), (0.103, 1.113, 0.094), rot=(-0.213, 0, 0))
        side_panel(
            p,
            "windscreen",
            0.742 * s,
            0.034,
            [
                (-0.492, 1.203),
                (-0.492, 2.054),
                (0.511, 2.054),
                (0.694, 1.227),
                (0.591, 1.134),
                (-0.402, 1.134),
            ],
        )
        side_panel(
            p,
            "rib",
            0.762 * s,
            0.004,
            [
                (-0.398, 1.897),
                (0.303, 1.826),
                (0.31, 1.853),
                (-0.375, 1.962),
            ],
        )
        p.box("black", (s * 0.765, 1.582, -0.12), (0.023, 0.974, 0.043))
        side_panel(
            p,
            "signal",
            0.761 * s,
            0.04,
            [
                (-0.524, 0.882),
                (0.81, 0.882),
                (0.767, 1.07),
                (0.668, 1.114),
                (-0.498, 1.114),
            ],
        )
        p.box("black", (s * 0.787, 0.995, 0.018), (0.016, 0.183, 0.309))
        mark(
            p,
            ("14", "18", "21")[unit],
            (s * 0.798, 1.058, 0.018 + s * 0.105),
            -s * Z,
            Y,
            0.126,
            "mark",
            inset=0,
        )
        p.box("mark", (s * 0.787, 0.981, 0.431), (0.016, 0.048, 0.377))
        p.box("black", (s * 0.787, 1.034, -0.306), (0.039, 0.087, 0.229))
        p.box("steel", (s * 0.812, 1.05, -0.313), (0.03, 0.027, 0.166))
        p.tube(
            "titanium",
            [
                (s * 0.761, 0.771, -0.592),
                (s * 0.834, 0.794, -0.592),
                (s * 0.843, 0.871, -0.592),
                (s * 0.843, 1.492, -0.592),
                (s * 0.751, 1.527, -0.592),
            ],
            0.021,
            n=6,
        )
        p.tube(
            "black",
            [(s * 0.706, 1.96, 0.684), (s * 0.919, 1.957, 0.737), (s * 0.964, 1.704, 0.782)],
            0.019,
            n=6,
        )
        p.box(
            "rubber",
            (s * 0.965, 1.679, 0.782),
            (0.144, 0.293, 0.107),
            0.028,
            rot=(0, s * 0.236, 0),
            segments=1,
        )
        p.box("steel", (s * 0.951, 1.679, 0.726), (0.116, 0.252, 0.014), rot=(0, s * 0.236, 0))
    p.box("black", (0, 2.133, 0.036), (1.653, 0.085, 1.542))
    p.box("signal" if unit != 1 else "sheet", (0, 2.197, 0.034), (1.695, 0.107, 1.618), 0.037, segments=1)
    p.box("iron", (0, 2.255, -0.189), (0.816, 0.062, 0.682), 0.023, segments=1)
    for i in range(7):
        p.box("base", (-0.303 + i * 0.101, 2.293, -0.189), (0.061, 0.026, 0.561))
    for s in (-1, 1):
        p.box("ink", (s * 0.611, 2.132, 0.828), (0.221, 0.092, 0.062))
        p.box("sodium" if unit != 1 else "mark", (s * 0.611, 2.13, 0.863), (0.153, 0.037, 0.024))
    x = -0.557 if unit == 2 else 0.557
    p.cyl("black", (x, 2.244, 0.333), (x, 2.331, 0.333), 0.119, 0.098, n=10)
    p.cyl("warm", (x, 2.331, 0.333), (x, 2.465, 0.333), 0.088, 0.082, n=10)
    p.cyl("signal", (x, 2.384, 0.333), (x, 2.396, 0.333), 0.089, n=10)
    p.cyl("signal", (x, 2.465, 0.333), (x, 2.498, 0.333), 0.083, 0.061, n=10)
    p.cyl("iron", (-x, 2.241, -0.52), (-x, 2.323, -0.52), 0.049, 0.027, n=8)
    p.cyl("black", (-x, 2.311, -0.52), (-x, 2.775, -0.614), 0.012, 0.008, n=6)


def battery(p, unit):
    p.box("black", (0, 0.903, -1.173), (1.62, 0.153, 1.031))
    p.box("signal", (0, 1.029, -1.164), (1.595, 0.223, 0.976), 0.071, segments=1)
    p.box("darkSteel", (0, 1.142, -1.176), (1.453, 0.044, 0.834))
    for s in (-1, 1):
        for i in range(6):
            p.box("black", (0.802 * s, 1.017, -1.417 + 0.077 * i), (0.029, 0.124, 0.043))
        for z in (-1.487, -0.84):
            p.box("titanium", (0.819 * s, 0.957, z), (0.026, 0.138, 0.052))
        x = 0.654 * s
        p.tube(
            "titanium",
            [
                (x, 1.141, -0.797),
                (x, 1.304, -0.813),
                (x, 1.325, -0.883),
                (x, 1.325, -1.477),
                (x, 1.304, -1.537),
                (x, 1.148, -1.562),
            ],
            0.022,
            n=6,
        )
    # Chocks and a strapped toolbox distinguish two occupied cargo decks.
    if unit == 1:
        for s in (-1, 1):
            side_panel(
                p,
                "yellow",
                s * 0.265,
                0.271,
                [
                    (-1.382, 1.161),
                    (-1.382, 1.394),
                    (-1.278, 1.394),
                    (-0.945, 1.161),
                ],
            )
    elif unit == 2:
        p.box("oxide", (0, 1.332, -1.184), (1.085, 0.346, 0.623), 0.035, segments=1)
        p.box("iron", (0, 1.425, -1.184), (1.09, 0.038, 0.63))
        for s in (-1, 1):
            p.box("black", (0.36 * s, 1.338, -1.184), (0.079, 0.361, 0.641))
            p.box("titanium", (0.263 * s, 1.425, -1.51), (0.096, 0.098, 0.025))


def wear(p, unit):
    """Use irregular exposed metal and primer where loads scrape the paint."""
    rng = Random(421 + unit)
    for s in (-1, 1):
        for x, y, z in (
            (s * 0.826, 0.916, 1.239),
            (s * 0.88, 0.818, -0.856),
            (s * 0.781, 0.908, -0.326),
            (s * 0.848, 2.199, -0.468),
        ):
            for i, mat in enumerate(("oxide", "base", "titanium")):
                a = z + rng.uniform(-0.144, 0.144)
                h = y + rng.uniform(-0.009, 0.009)
                size = rng.uniform(0.061, 0.137)
                side_panel(
                    p,
                    mat,
                    x + s * 0.001 * i,
                    0.006,
                    [
                        (a, h),
                        (a + size * 0.286, h + 0.013),
                        (a + size, h + 0.009),
                        (a + size * 0.505, h - 0.005),
                    ],
                )
        for end in (-1, 1):
            for i in range(4):
                x = rng.uniform(0.316, 0.587) * s
                y = 0.312 + 0.034 * i
                p.prism(
                    "iron" if i % 2 else "base",
                    [
                        (x + dx, y + dy, end * 1.848)
                        for dx, dy in [(-0.03, 0.006), (0.076, 0.01), (0.029, -0.007), (-0.01, -0.003)]
                    ],
                    Z * 0.004,
                )


def tug(p, x, z, yaw, unit):
    first = len(p.shapes)
    running_gear(p)
    ends(p, unit)
    battery(p, unit)
    cab(p, unit)
    wear(p, unit)
    park(p, first, x, z, yaw)


def work_light(p, x, z, side, station):
    first = len(p.shapes)
    height = (2.13, 1.897, 2.341)[station]
    # Battery and kickstand between the two transport wheels.
    p.box("black", (0, 0.174, 0), (0.512, 0.15, 0.662), 0.033, segments=1)
    p.box("signal", (0, 0.341, 0), (0.536, 0.257, 0.579), 0.046, segments=1)
    p.box("iron", (0, 0.474, 0), (0.479, 0.053, 0.519))
    p.tube(
        "darkSteel",
        [(-0.188, 0.182, 0.253), (-0.188, 0.024, 0.278), (0.188, 0.024, 0.278), (0.188, 0.182, 0.253)],
        0.024,
        n=6,
    )
    for s in (-1, 1):
        p.cyl("rubber", (s * 0.229, 0.148, -0.195), (s * 0.326, 0.148, -0.195), 0.148, n=12)
        p.cyl("titanium", (s * 0.315, 0.148, -0.195), (s * 0.339, 0.148, -0.195), 0.077, n=10)
        p.cyl("iron", (s * 0.337, 0.148, -0.195), (s * 0.359, 0.148, -0.195), 0.038, n=6)
        for j in range(4):
            p.box("black", (s * 0.268, 0.347, -0.048 + 0.061 * j), (0.021, 0.086, 0.027))
    p.tube(
        "iron",
        [(-0.198, 0.354, -0.243), (-0.198, 0.756, -0.33), (0.198, 0.756, -0.33), (0.198, 0.354, -0.243)],
        0.024,
        n=6,
    )
    p.box("ink", (0, 0.336, 0.291), (0.336, 0.125, 0.026))
    p.box("warning", (-0.106, 0.336, 0.312), (0.051, 0.047, 0.023))
    for j in range(3):
        p.box("steel", (0.015 + j * 0.046, 0.343, 0.307), (0.018, 0.038, 0.023))
    # Telescopic pole, trailing flex and yoke permit elevation and tilt.
    # Split each tube outside its collars. This keeps the bake from sampling
    # only the ends buried in the clamps.
    for mat, radius, stops in (
        ("titanium", 0.056, (0.484, 0.593, 1.189, 1.264)),
        ("steel", 0.036, (1.252, 1.331, height - 0.319, height - 0.202)),
    ):
        p.loft(mat, [ring(Y * y, X, Z, radius, 9) for y in stops], smooth=True)
    for y in (0.519, 1.261, height - 0.256):
        p.cyl("iron", (0, y - 0.046, 0), (0, y + 0.046, 0), 0.073, n=8)
        p.box("signal", (0.082, y, 0), (0.067, 0.035, 0.069))
    line(
        p,
        "rubber",
        [
            (0, height, -0.094),
            (0, height - 0.226, -0.136),
            (0, 1.258, -0.082),
            (-0.097, 0.887, -0.14),
            (0.064, 0.817, -0.176),
            (0.126, 0.618, -0.12),
            (0.087, 0.456, -0.12),
        ],
        0.014,
        2,
        5,
    )
    p.box("titanium", (0, height - 0.213, 0), (0.684, 0.049, 0.08))
    p.tube(
        "steel",
        [
            (-0.117, height + 0.166, 0),
            (-0.117, height + 0.248, 0),
            (0.117, height + 0.248, 0),
            (0.117, height + 0.166, 0),
        ],
        0.015,
        n=5,
    )
    for s in (-1, 1):
        p.box("signal", (0.321 * s, height - 0.084, 0), (0.037, 0.271, 0.083))
        p.cyl("titanium", (0.287 * s, height, 0), (0.368 * s, height, 0), 0.052, n=8)
        p.cyl("ink", (0.368 * s, height, 0), (0.387 * s, height, 0), 0.028, n=6)
        p.box("darkSteel", (s * 0.149, height, 0), (0.297, 0.352, 0.166), 0.023, segments=1)
        p.box("ink", (s * 0.149, height, 0.081), (0.263, 0.314, 0.051))
        p.box("titanium", (s * 0.149, height + 0.165, 0.114), (0.286, 0.019, 0.114))
        for i in range(3):
            p.box("strip", (s * 0.149, height - 0.095 + 0.095 * i, 0.106), (0.222, 0.074, 0.021))
        for i in range(4):
            p.box("iron", (s * (0.061 + i * 0.058), height, -0.094), (0.026, 0.252, 0.047))
    origin, turn = park(p, first, x, z, -side * (1.09, 1.392, 1.607)[station])
    # Run the cable outboard past the tool chests, away from the running lane.
    direction = -1 if station == 0 and side < 0 else 1
    socket = V((x + 2.692 * side, 0, z + 1.069 * direction))
    p.cyl("black", socket, socket + Y * 0.036, 0.132, n=10)
    p.cyl("titanium", socket + Y * 0.03, socket + Y * 0.044, 0.111, n=10)
    p.cyl("rubber", socket + Y * 0.04, socket + Y * 0.092, 0.062, n=8)
    line(
        p,
        "rubber",
        [
            origin + turn @ V((0.102, 0.324, -0.263)),
            (x + 0.46 * side, 0.194, z + 0.146 * direction),
            (x + 0.669 * side, 0.054, z + 0.551 * direction),
            (x + 1.031 * side, 0.026, z + 1.07 * direction),
            (x + 1.912 * side, 0.026, z + 1.096 * direction),
            (x + 2.52 * side, 0.031, z + 1.069 * direction),
            socket + Y * 0.066,
        ],
        0.022,
        3,
        6,
    )

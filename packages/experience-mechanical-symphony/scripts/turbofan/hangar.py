"""Bay at dawn. Large welded batches keep the architecture inexpensive to draw."""

from math import cos, sin, tau
from machining import Stock
from stand import FLOOR


def structure(root):
    bay = Stock()
    # Clear span 36 m, 42 m long. The sliding doors leave a gap at the far apron.
    for s in (-1, 1):
        bay.box("Wall", (0, 3.8, 21 * s), (36.2, 12.2, 0.23))
        bay.box("Wall", (18 * s, 7.46, 0), (0.24, 5, 42))
        if s > 0:
            bay.box("Wall", (18, 1.32, 0), (0.24, 7.2, 42))
        else:
            bay.box("Wall", (-18, 1.35, 6.1), (0.24, 7.2, 30.2))
            bay.box("Wall", (-18, 1.35, -19.25), (0.24, 7.2, 3.5))
            for z in (-9, -17.5):
                bay.box("Gantry", (-17.71, 1.35, z), (0.43, 7.2, 0.61))
                bay.box("Saffron", (-17.55, -0.95, z), (0.188, 2.61, 0.355))
                bay.box("Beacon", (-17.461, 0.42, z), (0.084, 0.184, 0.22))
            bay.box("Opening", (-24.1, 1.94, -13.25), (0.06, 14.3, 32.4))
            for k in range(12):
                z = -23 + 1.8 * k
                bay.box("Gantry", (-23.9, -1.365 + 0.14 * sin(3 * k), z), (1.64, 1.72 + sin(k) * 0.17, 1.83))
                if k % 3 == 0:
                    bay.box("Wall", (-23.8, 0.411, z), (0.1, 3.015, 0.042))
                    bay.box("Softbox", (-23.72, 1.9, z), (0.073, 0.04, 0.32))
        for y in (2.48, 4.2, 5.59, 6.78):
            bay.box("Gantry", (0, y, s * 20.799), (36, 0.118, 0.222))
            bay.box("Gantry", (17.77 * s, y, 0), (0.226, 0.118, 42))
        # Paired upper panes, glazing bars and pilasters.
        for j in range(-8, 8):
            x = j * 2.19 + 1.095
            bay.box("Opening", (x, 4.148, 20.846 * s), (2.11, 3.24, 0.025))
            bay.box("Gantry", (x, 4.14, 20.764 * s), (0.033, 3.28, 0.101))
        for j in range(-4, 5):
            x = j * 4.38
            bay.box("Gantry", (x, 2.24, s * 20.635), (0.187, 8.98, 0.37))
            bay.box("Gantry", (x, 2.24, s * 20.442), (0.306, 8.98, 0.044))
            if j % 2 == 0:
                bay.box("Softbox", (x, 1.39, s * 20.32), (1.3, 0.078, 0.092))
        for j in range(-5, 5):
            z = (j + 0.5) * 4.16
            if s > 0 or z > -9:
                bay.box("Opening", (17.83 * s, 4.166, z), (0.04, 3.296, 3.98))
                for dz in (-1.04, 0, 1.04):
                    bay.box("Gantry", (17.72 * s, 4.16, z + dz), (0.18, 3.36, 0.044))
            if j % 3 == 0:
                bay.box("Saffron", (s * 17.3, 5.2, z), (0.22, 0.27, 3.999))
        for x in (-15, -9, -3, 3, 9, 15):
            bay.box("Wall", (x, 1.324, s * 20.717), (5.95, 1.985, 0.125))
            bay.box("Gantry", (x, 0.294, s * 20.63), (5.97, 0.082, 0.212))
            bay.box("Wall", (x, -1.013, s * 20.75), (5.94, 2.5, 0.092))
    bay.box("Wall", (0, 9.85, 0), (36, 0.18, 42))
    for s in (-1, 1):
        for z in (-17.2, -5.54, 6.1, 16.634):
            if z < -7 and s < 0:
                continue
            for h in (0.833, 1.58):
                bay.box("Gantry", (15.964 * s, h, z), (0.044, 0.053, 6.847))
            bay.box("Gantry", (16.788 * s, 0.68, z), (1.65, 0.14, 6.936))
            for j in range(7):
                bay.box("Gantry", (15.968 * s, 1.154, z + 1.138 * (j - 3)), (0.046, 0.88, 0.051))
            for j in (-1, 0, 1):
                bay.box("Wall", (s * 17.261, -0.786, z + j * 2.152), (0.443, 2.9, 1.82))
                bay.box("Softbox", (s * 16.49, 0.585, z + j * 2.152), (0.208, 0.065, 0.97))
                bay.beam("Gantry", (s * 17.024, -0.794, z + j * 2.152),
                         (s * 16.085, 0.641, z + j * 2.152), 0.108, 0.09)
        # Purlins, conduit, glazing braces and two shutter doors.
        for j in (-3, -1, 1, 3):
            x = j * 4.38
            for t in (-1, 1):
                bay.beam("Gantry", (x, 2.56, s * 20.5), (x + t * 2.18, 5.63, s * 20.5), 0.078, 0.122)
                bay.box("Gantry", (x + t * 0.328, 1.523, s * 20.486), (0.053, 1.729, 0.056))
                bay.box("Saffron", (x + 0.203 * t, -1.721, s * 20.384), (0.061, 1.048, 0.083))
            for h in (0.744, 0.845):
                bay.box("Gantry", (x, h, s * 20.402), (8.79, 0.064, 0.064))
            bay.box("Wall", (x + 0.669, 0.114, s * 20.298), (0.667, 0.854, 0.142))
            bay.box("Beacon", (x + 0.677, 0.284, s * 20.199), (0.108, 0.068, 0.041))
        for x in (-9.31, 9.31):
            bay.box("Gantry", (x, -0.612, s * 20.394), (3.87, 3.28, 0.233))
            for i in range(21):
                bay.box("Wall", (x, -2.159 + 0.146 * i, s * 20.26), (3.664, 0.133, 0.074))
            bay.box("Gantry", (x, 1.022, s * 20.152), (4.03, 0.29, 0.39))
            bay.box("Saffron", (x, -1.971, s * 20.182), (3.655, 0.064, 0.081))
        # A section of the maintenance gallery and a slim service manifold.
        for j in range(-5, 5):
            z = j * 4.16 + 2.08
            if s < 0 and z < -8.7:
                continue
            bay.box("Wall", (s * 17.776, -0.102, z), (0.132, 4.365, 4.056))
            for k in range(7):
                bay.box("Gantry", (s * 17.691, -0.101, z + 0.551 * (k - 3)), (0.066, 4.343, 0.037))
            for y in (-1.643, -1.511, 2.37, 1.995):
                bay.box("Gantry", (s * 17.492, y, z), (0.098, 0.085, 4.172))
            bay.box("Saffron", (s * 17.405, 0.074, z), (0.067, 1.028, 0.618))
            for t in (-1, 1):
                bay.beam("Gantry", (s * 17.531, 2.514, z + 2.016 * t),
                         (s * 17.531, 5.737, z), 0.061, 0.087)
    # A few cabled service bays and pallets establish scale behind the engine.
    for cx, cz in ((-12.3, -5.42), (-1.32, -16.254), (7.12, 15.33), (10.26, -4.992), (-9.41, 11.246)):
        for z in (-0.42, 0.42):
            bay.box("Gantry", (cx, -2.118, cz + z), (1.87, 0.134, 0.137))
            for x in (-0.794, 0.794):
                bay.box("Gantry", (cx + x, -1.61, cz + z), (0.118, 1.286, 0.129))
        bay.box("Wall", (cx, -2.016, cz), (1.642, 0.116, 0.918))
        for i in range(3):
            for j in range(3 if i != 2 else 2):
                x, y = cx - 0.461 + 0.466 * j, -1.814 + 0.312 * i
                bay.box("Gantry", (x, y, cz), (0.444, 0.296, 0.713))
                bay.box("Wall", (x, y, cz + 0.355), (0.321, 0.114, 0.048))
        for j in range(3):
            path = [(cx + 0.884 + 0.048 * j, -1.694 + 0.351 * sin(tau * k / 20),
                     cz + 0.319 * cos(tau * k / 20)) for k in range(21)]
            bay.hose("Seal", path, 0.02, 5)
        bay.box("Saffron", (cx + 0.882, -1.323, cz), (0.218, 0.1, 0.144))
    bay.finish(root, "HallEnvelope")

    span = Stock()
    for s in (-1, 1):
        x = s * 17.367
        span.box("Gantry", (x, 3.311, 0), (0.328, 11.12, 0.12))
        for dx in (-0.18, 0.18):
            span.box("Gantry", (x + dx, 3.313, 0), (0.051, 11.12, 0.344))
        span.box("Saffron", (x, -1.624, 0), (0.527, 1.245, 0.431))
        span.box("Beacon", (x - s * 0.221, 0.321, 0), (0.041, 0.248, 0.133))
        span.beam("Gantry", (x, 4.56, 0), (s * 14.41, 7.31, 0), 0.248, 0.21)
    for y in (7.212, 8.935):
        span.box("Gantry", (0, y, 0), (35.159, 0.186, 0.282))
    for k in range(-10, 10):
        a, b = (7.26, 8.886) if k % 2 else (8.886, 7.26)
        span.beam("Gantry", (k * 1.72, a, 0), ((k + 1) * 1.72, b, 0), 0.142, 0.124)
    for x in (-12, -6, 0, 6, 12):
        span.box("Gantry", (x, 6.543, 0), (0.054, 1.333, 0.054))
        span.box("Enamel", (x, 5.84, 0), (2.422, 0.128, 0.678))
        span.box("Softbox", (x, 5.762, 0), (2.26, 0.062, 0.608))
    span.finish(root, "Truss", positions=[(0, 0, k * 4.16) for k in range(-5, 6)])


def service_equipment(root):
    dolly = Stock()
    # Open handrails and alternating treads read clearly behind the machine.
    dolly.box("Enamel", (0, 0.253, 0), (1.94, 0.154, 1.12))
    dolly.box("Saffron", (0, 0.298, 0), (1.966, 0.039, 1.14))
    for s in (-1, 1):
        for t in (-1, 1):
            dolly.box("Gantry", (s * 0.84, -0.911, 0.454 * t), (0.091, 2.201, 0.094))
            dolly.cylinder("Seal", (s * 0.84, -2.108, t * 0.416), (s * 0.84, -2.108, t * 0.505), 0.142, 12)
            dolly.box("Saffron", (s * 0.906, 0.811, t * 0.516), (0.041, 1.108, 0.041))
        dolly.beam("Gantry", (-0.826 * s, -1.934, s * 0.46), (0.826 * s, 0.196, s * 0.46), 0.061, 0.071)
        for y in (0.857, 1.341):
            dolly.box("Saffron", (0, y, s * 0.516), (1.817, 0.039, 0.039))
        dolly.box("Enamel", (0, -1.896, s * 0.456), (1.791, 0.122, 0.118))
        dolly.beam("Gantry", (0.88, 0.235, s * 0.441), (2.36, FLOOR, s * 0.441), 0.087, 0.085)
        dolly.beam("Saffron", (0.898, 1.341, s * 0.516), (2.32, -1.115, s * 0.516), 0.041, 0.041)
        dolly.box("Saffron", (2.308, -1.66, s * 0.516), (0.045, 1.1, 0.045))
    for i in range(9):
        dolly.box("Gantry", (1.08 + i * 0.141, 0.068 - 0.245 * i, 0), (0.185, 0.056, 0.854))
    dolly.finish(root, "InspectionSteps", positions=[
        (-13.271, 0, -1.614), (-5.331, 0, -16.12), (2.262, 0, -15.787), (13.116, 0, 14.552),
    ])

    tools = Stock()
    tools.box("Vermilion", (0, -1.624, 0), (1.075, 0.837, 0.574))
    tools.box("Seal", (0, -1.187, 0), (1.115, 0.059, 0.601))
    tools.box("Enamel", (0, -2.049, 0), (1.11, 0.053, 0.633))
    for s in (-1, 1):
        for t in (-1, 1):
            tools.cylinder("Seal", (s * 0.431, -2.156, t * 0.159), (s * 0.431, -2.156, t * 0.252), 0.094, 10)
        for k in range(6):
            tools.box("Aluminium", (0, -1.283 - k * 0.118, s * 0.301), (0.926, 0.024, 0.035))
    tools.finish(root, "ToolCabinet", positions=[
        (-9.82, 0, -1.86), (-9.82, 0, -2.713), (-8.052, 0, 8.72), (-4.12, 0, -14.057),
        (-2.872, 0, -14.267), (8.121, 0, -14.24), (11.322, 0, 14.626), (4.164, 0, 8.366),
    ])
    tug = Stock()
    tug.box("Gantry", (0, -1.784, 0), (2.86, 0.489, 1.442), 0.064)
    tug.box("Saffron", (0.437, -1.254, 0), (1.868, 0.612, 1.426), 0.061)
    tug.box("Enamel", (-0.461, -1.199, 0), (0.114, 0.587, 0.812))
    tug.box("Enamel", (0, 0.731, 0), (2.825, 0.118, 1.41))
    tug.box("Beacon", (0.923, 0.903, 0), (0.203, 0.226, 0.204))
    for s in (-1, 1):
        for t in (-1, 1):
            tug.cylinder("Seal", (s * 0.932, -1.932, t * 0.576), (s * 0.932, -1.932, t * 0.813), 0.318, 18)
            tug.cylinder("Aluminium", (s * 0.932, -1.932, t * 0.811), (s * 0.932, -1.932, t * 0.822), 0.183, 14)
            tug.box("Gantry", (s * 1.244, -0.4, t * 0.573), (0.078, 2.241, 0.072))
        tug.box("Softbox", (-1.443, -1.643, 0.529 * s), (0.072, 0.125, 0.231))
        for axle in (-0.932, 0.932):
            for r, l, paint in ((0.137, 0.834, "Gantry"), (0.073, 0.857, "Aluminium")):
                tug.cylinder(paint, (axle, -1.932, s * 0.816), (axle, -1.932, s * l), r, 16)
        tug.box("Gantry", (0.89, -1.154, 0.707 * s), (0.189, 0.172, 0.046))
        tug.box("Gantry", (-1.424, -0.141, 0.722 * s), (0.161, 0.287, 0.058))
        tug.beam("Gantry", (-1.218, -0.321, 0.555 * s), (-1.429, -0.175, 0.72 * s), 0.042, 0.042)
        tug.beam("Gantry", (1.221, -0.937, s * 0.532), (0.774, 0.676, s * 0.532), 0.055, 0.067)
        tug.box("Saffron", (-1.246, -1.492, 0.711 * s), (0.413, 0.129, 0.116))
    tug.box("Enamel", (-1.441, -1.83, 0), (0.194, 0.234, 1.561))
    tug.box("Enamel", (-0.504, -1.318, 0), (0.782, 0.096, 0.733))
    tug.box("Gantry", (-1.255, -0.959, 0), (0.318, 0.712, 1.149))
    tug.box("Enamel", (-0.361, -0.617, 0), (0.133, 0.437, 0.646))
    tug.cylinder("Gantry", (-1.264, -0.848, 0), (-0.994, -0.497, 0), 0.04, 8)
    tug.cylinder("Seal", (-1.081, -0.54, 0), (-1.012, -0.448, 0), 0.189, 14)
    for j in range(6):
        tug.box("Enamel", (1.385, -1.353 + j * 0.066, 0), (0.074, 0.04, 0.943))
    tug.finish(root, "TowTractor", positions=[(-13.31, 0, -11.121), (14.465, 0, -12.54)])


def ground(root):
    floor = Stock()
    floor.box("Ground", (0, FLOOR - 0.06, 0), (48, 0.12, 48))
    surface = floor.finish(root, "ConcreteBay")[0]
    mesh = surface.data
    for i, loop in enumerate(mesh.loops):
        p = mesh.vertices[loop.vertex_index].co
        mesh.uv_layers.active.data[i].uv = (0.5 + p.x / 32, 0.5 + p.y / 32)
    drain = Stock()
    drain.box("Seal", (-3.87, FLOOR + 0.001, 0), (0.228, 0.002, 0.98))
    for s in (-1, 1):
        drain.box("Steel", (-3.87 + 0.106 * s, FLOOR + 0.002, 0), (0.018, 0.006, 0.977))
    for k in range(16):
        drain.box("Hub", (-3.87, FLOOR + 0.003, k * 0.06 - 0.453), (0.196, 0.004, 0.029))
    drain.finish(root, "Drain", positions=[(0, 0, i) for i in range(-10, 11)])


def build_hangar(root):
    structure(root)
    service_equipment(root)
    ground(root)

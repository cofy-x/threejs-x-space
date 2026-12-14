"""Build the No. 05 postal automaton in a clean, background Blender process."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pip_assets import bake_shelter, options, prepare_materials, review
from pip_tools import (
    Joint, BRONZE, CREAM, DARK, EDGE, GLASS, GOLD, IRON, LAMP, LEATHER, PAPER,
    RED, SEAL, SILVER, SOLE, STEEL, THREAD,
)

HIP = 0.431
SHOULDER = 0.749
CROWN = 1.071
PARTS = []


def part(name, pivot, parent):
    joint = Joint(name, pivot, parent)
    PARTS.append(joint)
    return joint


def envelope(piece, x, y, z, width, stock, seam, warp=None):
    h = width * 0.61
    piece.plate(stock, (x, y, z), (width, h, 0.006), 0.005, 0.001, warp=warp)
    for side in (-1, 1):
        for end, reach in [(0.41, 0.0), (-0.42, 0.18)]:
            line = [(x + side * width * reach, y - h * (0.09 if end > 0 else 0.025), z + 0.0035),
                    (x + side * width * 0.46, y + h * end, z + 0.0035)]
            piece.strand(seam, [warp(*p) for p in line] if warp else line, width * 0.019, 4)


def head_unit(body):
    head = part("Head", (0, 0.853, 0.008), body)
    # The helmet is spun with a wide, rounded brow and a tapered lower edge.
    head.shell(CREAM, (0, 0, 0), [
        (0.850, 0.425, 0.285, 0.129), (0.860, 0.517, 0.365, 0.147),
        (0.890, 0.626, 0.434, 0.158), (0.933, 0.694, 0.479, 0.175),
        (0.984, 0.725, 0.514, 0.182), (1.069, 0.734, 0.528, 0.193),
        (1.152, 0.722, 0.513, 0.194), (1.197, 0.699, 0.486, 0.180),
        (1.243, 0.642, 0.454, 0.168), (1.266, 0.594, 0.418, 0.165),
    ], cuts=8, warp=lambda x, y, z: (x, y, z - max(0, z - 0.135) * 0.16))

    def glass(x, y, z):
        return x, y, z + 0.003 - 0.66 * x * x - 0.53 * (y - CROWN) ** 2

    # Rolled brass and a dark rubber gasket seat the convex glass in the helmet.
    for finish, depth, w, h, r in (
        (STEEL, 0.266, 0.686, 0.347, 0.149),
        (GOLD, 0.281, 0.657, 0.322, 0.139),
        (IRON, 0.288, 0.636, 0.302, 0.135),
    ):
        head.shell(finish, (0, CROWN, 0), [
            (depth - 0.078, w - 0.01, h - 0.018, r - 0.005),
            (depth - 0.012, w, h, r), (depth - 0.003, w - 0.006, h - 0.006, r - 0.003),
            (depth, w - 0.016, h - 0.015, r - 0.008),
        ], "Z", cuts=7, warp=glass)
    head.shell(GLASS, (0, CROWN, 0), [
        (0.275, 0.625, 0.291, 0.127), (0.292, 0.618, 0.286, 0.125),
        (0.300, 0.604, 0.275, 0.121), (0.305, 0.576, 0.258, 0.117),
        (0.307, 0.516, 0.238, 0.107), (0.308, 0.393, 0.194, 0.095),
        (0.308, 0.293, 0.135, 0.063), (0.308, 0.189, 0.084, 0.041),
        (0.308, 0.084, 0.055, 0.026), (0.308, 0.024, 0.014, 0.006),
    ], "Z", cuts=9, warp=glass)

    eyes = part("LightEyes", (0, 1.069, 0.302), head)
    for s in (-1, 1):
        x = s * 0.131
        # Horizontal rings leave enough support for a curved eyelid shape key.
        sections = []
        for j in range(-8, 9):
            a = 1.55 * j / 8
            sections.append((math.sin(a) * 0.0355, 0.058 + math.cos(a) * 0.071,
                             0.010 + math.cos(a) * 0.009, 0.008))
        eyes.shell(LAMP, (x, 1.069, 0.313), sections, "X", cuts=2, warp=glass)
        # Tiny ventilation louvers on the cheeks catch a red reflection.
        for j in range(3):
            head.strand(BRONZE, [glass(s * (0.204 + 0.0125 * j + k * 0.004), 1.013 + k * 0.011, 0.309)
                                for k in (-1, 1)], 0.0028, 5)
        # Side inspection ring and slotted bearing cap.
        for finish, offset, r, span in (
            (STEEL, 0.355, 0.119, 0.037), (BRONZE, 0.38, 0.101, 0.038),
            (GOLD, 0.392, 0.093, 0.026), (RED, 0.408, 0.076, 0.021),
            (GOLD, 0.418, 0.038, 0.009),
        ):
            head.drum(finish, (s * offset, 1.043, -0.016), r, span, "X", 0.006, 24)
        head.screw((s * 0.425, 1.043, -0.016), "X", s, 0.022, SILVER)
        for j in (-1, 1):
            head.screw((s * 0.403, 1.043 + j * 0.084, -0.016), "X", s, 0.007)
        head.plate(RED, (s * 0.358, 1.136, -0.010), (0.024, 0.162, 0.063),
                   0.028, axis="X")
        # A half-round metal bead at the join of the two enamel pressings.
        line = [(s * r, y, -0.087) for r, y in (
            (0.276, 0.88), (0.329, 0.932), (0.349, 0.997), (0.353, 1.089),
            (0.349, 1.147), (0.336, 1.194), (0.317, 1.225))]
        head.strand(BRONZE, line, 0.0048)

    head.plate(STEEL, (0, 1.070, -0.254), (0.406, 0.214, 0.047), 0.048, 0.009)
    head.plate(GOLD, (0, 1.070, -0.275), (0.392, 0.199, 0.017), 0.043, 0.004)
    head.plate(RED, (0, 1.070, -0.284), (0.371, 0.178, 0.013), 0.035, 0.003)
    head.stamp(CREAM, "05", (0, 1.075, -0.292), 0.1, True)
    for s in (-1, 1):
        for j in range(3):
            head.plate(SEAL, (s * 0.129, 1.048 + j * 0.026, -0.291),
                       (0.055 - j * 0.008, 0.010, 0.006), 0.004, 0, cuts=1)
        for j in (-1, 1):
            head.screw((s * 0.161, 1.070 + j * 0.064, -0.2925), "Z", -1, 0.008)

    # The workshop adds one small inspection punch for each annual service.
    head.plate(BRONZE, (0, 0.929, -0.235), (0.172, 0.035, 0.018), 0.010, 0.003)
    for i in range(5):
        x = (i - 2) * 0.019
        head.strand(CREAM if i < 4 else RED, [(x - 0.004, 0.92, -0.245),
                                             (x + 0.004, 0.938, -0.245)], 0.0026, 5)
    for side in (-1, 1):
        head.screw((side * 0.071, 0.929, -0.244), "Z", -1, 0.006)

    # The peaked cap has a swept front, lacquered brim and a winged letter pin.
    def peak(x, y, z):
        return x, y - 0.032 * x * x + z * 0.086, z

    def brim(x, y, z):
        return x, y - 0.37 * x * x + z * 0.09, z - x * x * 0.78

    for finish, y, w, d, h in (
        (BRONZE, 1.223, 0.601, 0.181, 0.021),
        (STEEL, 1.232, 0.606, 0.18, 0.023),
    ):
        head.plate(finish, (0, y, 0.252), (w, h, d), 0.082, 0.005, "Y", cuts=6, warp=brim)
    head.strand(GOLD, [brim(i * 0.017, 1.221, 0.341) for i in range(-14, 15)], 0.0045)
    head.shell(STEEL, (0, 0, -0.005), [
        (1.203, 0.669, 0.466, 0.190), (1.217, 0.697, 0.483, 0.190),
        (1.269, 0.697, 0.489, 0.191), (1.279, 0.671, 0.485, 0.191),
    ], cuts=8, warp=peak)
    head.shell(GOLD, (0, 0, -0.005), [
        (1.232, 0.695, 0.482, 0.188), (1.234, 0.705, 0.495, 0.189),
        (1.245, 0.706, 0.497, 0.189), (1.248, 0.698, 0.487, 0.188)
    ], cuts=8, warp=peak)
    head.shell(RED, (0, 0, -0.009), [
        (1.256, 0.665, 0.472, 0.191), (1.264, 0.731, 0.521, 0.211),
        (1.279, 0.756, 0.552, 0.228), (1.299, 0.764, 0.560, 0.241),
        (1.323, 0.743, 0.547, 0.236), (1.344, 0.688, 0.513, 0.229),
        (1.359, 0.596, 0.457, 0.201), (1.375, 0.425, 0.349, 0.158),
        (1.383, 0.275, 0.222, 0.106), (1.388, 0.090, 0.068, 0.033),
    ], cuts=10, warp=peak)
    head.drum(BRONZE, (0, 1.386, -0.009), 0.052, 0.017, segments=20)
    head.drum(GOLD, (0, 1.396, -0.009), 0.042, 0.011, segments=20)
    for s in (-1, 1):
        head.strand(SEAL, [peak(s * x, y, -0.009) for x, y in (
            (0.042, 1.386), (0.138, 1.383), (0.212, 1.375), (0.298, 1.359),
            (0.344, 1.344), (0.372, 1.323), (0.382, 1.299))], 0.0024)
        head.screw((s * 0.352, 1.243, -0.004), "X", s, 0.018)
        for j in range(3):
            head.strand(GOLD, [(s * 0.058, 1.271 + j * 0.016, 0.274),
                               (s * (0.109 + j * 0.024), 1.276 + j * 0.021, 0.269)],
                        0.0062, 7)
    head.drum(BRONZE, (0, 1.295, 0.264), 0.081, 0.021, "Z", 0.004, 26)
    head.drum(GOLD, (0, 1.295, 0.278), 0.076, 0.014, "Z", 0.004, 26)
    head.drum(RED, (0, 1.295, 0.284), 0.062, 0.009, "Z", 0.003, 26)
    envelope(head, 0, 1.295, 0.290, 0.086, CREAM, BRONZE)

    # An eccentric, sprung winding key. The two bows stay distinct at game size.
    wx, wz = -0.201, -0.045
    head.drum(BRONZE, (wx, 1.375, wz), 0.051, 0.022)
    head.drum(GOLD, (wx, 1.388, wz), 0.038, 0.018)
    key = part("Key", (wx, 1.394, wz), head)
    key.drum(STEEL, (wx, 1.421, wz), 0.016, 0.066)
    key.drum(GOLD, (wx, 1.448, wz), 0.023, 0.024)
    key.plate(GOLD, (wx, 1.464, wz), (0.093, 0.023, 0.025), 0.008)
    for s in (-1, 1):
        key.ring(GOLD, (wx + s * 0.047, 1.494, wz), 0.043, 0.012, "Z", 17, cuts=8)
    key.drum(BRONZE, (wx, 1.474, wz), 0.021, 0.031, "Z")
    key.drum(RED, (wx, 1.474, wz), 0.015, 0.036, "Z")


def torso(body):
    # An enamel breastplate sits over a narrow, dark clockwork chassis.
    body.shell(STEEL, (0, 0, 0), [
        (0.379, 0.27, 0.199, 0.052), (0.409, 0.347, 0.253, 0.068),
        (0.484, 0.372, 0.265, 0.074), (0.563, 0.355, 0.255, 0.086),
    ], cuts=3)
    body.shell(CREAM, (0, 0, 0), [
        (0.467, 0.333, 0.258, 0.079), (0.482, 0.396, 0.296, 0.099),
        (0.53, 0.438, 0.321, 0.116), (0.626, 0.468, 0.342, 0.122),
        (0.747, 0.473, 0.331, 0.116), (0.797, 0.449, 0.302, 0.105),
        (0.824, 0.393, 0.262, 0.097), (0.838, 0.288, 0.223, 0.093),
    ], cuts=5)
    body.plate(BRONZE, (0, 0.476, 0), (0.393, 0.036, 0.289), 0.087, 0.008, "Y", 4)
    body.plate(GOLD, (0, 0.479, 0), (0.401, 0.013, 0.297), 0.088, 0.003, "Y", 4)
    for finish, y, r, d in [(STEEL, 0.829, 0.145, 0.028), (GOLD, 0.852, 0.127, 0.025),
                            (IRON, 0.872, 0.118, 0.032)]:
        body.drum(finish, (0, y, 0), r, d, segments=20)
    body.plate(BRONZE, (0.059, 0.613, 0.161), (0.257, 0.182, 0.033), 0.044, 0.006)
    body.plate(RED, (0.059, 0.613, 0.178), (0.242, 0.168, 0.028), 0.038, 0.008)
    body.plate(GOLD, (0.064, 0.627, 0.193), (0.172, 0.083, 0.008), 0.015, 0.002)
    body.plate(IRON, (0.064, 0.627, 0.197), (0.156, 0.067, 0.006), 0.010, 0.001)
    body.stamp(CREAM, "PIP", (0.064, 0.627, 0.201), 0.044)
    for x in (0.0, 0.032, 0.064, 0.096, 0.128):
        body.plate(SEAL, (x, 0.564, 0.193), (0.019, 0.011, 0.004), 0.005, 0, cuts=1)
    for s in (-1, 1):
        body.screw((0.062 + s * 0.099, 0.613, 0.193), r=0.009)
        body.drum(IRON, (s * 0.227, SHOULDER, 0.018), 0.083, 0.073, "X", 0.007, 16)
        body.drum(GOLD, (s * 0.252, SHOULDER, 0.018), 0.072, 0.036, "X", 0.007, 16)
        for y in (0.554, 0.61):
            body.screw((s * 0.228, y, 0), "X", s, 0.013)


def mailbag(body):
    # The strap wraps first around the chassis, then over the shoulder. Track
    # both the strap center and the outboard side so its rolled edges stay flat.
    points = [
        ((-0.292, 0.562, -0.128), (-1, 0, -0.4)),
        ((-0.252, 0.596, -0.048), (-1, 0, 0)),
        ((-0.247, 0.618, 0.039), (-1, 0, 0)),
        ((-0.233, 0.628, 0.108), (-0.9, 0, 0.45)),
        ((-0.201, 0.640, 0.155), (-0.62, 0, 0.78)),
        ((-0.155, 0.659, 0.18), (-0.3, 0, 0.9)),
        ((-0.097, 0.696, 0.186), (0, 0, 1)),
        ((-0.012, 0.744, 0.184), (0, 0, 1)),
        ((0.059, 0.788, 0.171), (0, 0.3, 1)),
        ((0.109, 0.818, 0.151), (0.1, 0.5, 0.8)),
        ((0.153, 0.839, 0.099), (0.2, 0.8, 0.5)),
        ((0.163, 0.847, 0.024), (0.15, 1, 0)),
        ((0.156, 0.840, -0.078), (0.2, 0.8, -0.5)),
        ((0.102, 0.805, -0.152), (0.1, 0.5, -0.8)),
        ((0.002, 0.729, -0.186), (0, 0, -1)),
        ((-0.098, 0.661, -0.190), (0, 0, -1)),
        ((-0.273, 0.562, -0.284), (0, 0, -1)),
    ]
    rows, seams = [], [[], []]
    for i, (point, normal) in enumerate(points):
        along = (Vector(points[min(i + 1, len(points) - 1)][0]) -
                 Vector(points[max(0, i - 1)][0])).normalized()
        across = along.cross(Vector(normal)).normalized()
        out = across.cross(along).normalized()
        rows.append([Vector(point) + across * (a * 0.028) + out * (b * 0.007)
                     for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        for k, sign in enumerate((-1, 1)):
            seams[k].append(Vector(point) + across * (sign * 0.026) + out * 0.007)
    body.loft(DARK, rows)
    for k, row in enumerate(seams):
        body.strand(EDGE, row, 0.0026, 4)
        for a, b, c, d in zip(row[3:10], row[4:11], seams[1-k][3:10], seams[1-k][4:11]):
            for t in (0.16, 0.56):
                body.strand(THREAD, [a.lerp(b, s).lerp(c.lerp(d, s), 0.109)
                                     for s in (t, t + 0.23)], 0.0013, 4)
    body.plate(GOLD, (-0.092, 0.696, 0.191), (0.081, 0.054, 0.016), 0.012, 0.003,
               warp=lambda x, y, z: (x, y + (x + 0.092) * 0.61, z))
    body.plate(LEATHER, (-0.092, 0.696, 0.199), (0.065, 0.035, 0.009), 0.007, 0.002,
               warp=lambda x, y, z: (x, y + (x + 0.092) * 0.61, z))
    body.screw((-0.09, 0.697, 0.205), r=0.008, slot=False)

    satchel = part("Satchel", (-0.286, 0.563, -0.20), body)
    for z in (-0.29, -0.128):
        satchel.ring(GOLD, (-0.292, 0.552, z), 0.029, 0.005, "Z", 12)
        satchel.plate(DARK, (-0.294, 0.523, z), (0.034, 0.073, 0.014), 0.007)
    # Rolled edges and the flap face outboard, angled toward the front.
    def tilt(x, y, z):
        return (-0.306 + x * 0.888 + z * 0.462 + (y - 0.445) * 0.12,
                y - 0.018 * math.sin(7.4 * z) + x * 0.08,
                -0.214 - x * 0.462 + z * 0.888)

    satchel.plate(DARK, (0, 0.417, 0), (0.148, 0.226, 0.266), 0.039, 0.024, "X", 4, tilt)
    satchel.plate(LEATHER, (-0.048, 0.417, 0), (0.098, 0.221, 0.274), 0.035, 0.021,
                  "X", 4, tilt)
    satchel.plate(DARK, (-0.077, 0.469, 0), (0.073, 0.133, 0.285), 0.034, 0.018, "X", 4, tilt)
    satchel.plate(LEATHER, (-0.099, 0.477, 0), (0.046, 0.133, 0.284), 0.032, 0.011,
                  "X", 4, tilt)
    for s in (-1, 1):
        satchel.strand(EDGE, [tilt(x, y, s * z) for x, y, z in (
            (-0.122, 0.509, 0.132), (-0.122, 0.449, 0.132),
            (-0.122, 0.428, 0.123), (-0.122, 0.42, 0.109), (-0.122, 0.42, 0.012)
        )], 0.0035, 5)
        for i in range(5):
            satchel.strand(THREAD, [tilt(-0.124, 0.429, s * (0.026 + i * 0.018 + dz))
                                    for dz in (0, 0.01)], 0.0017, 4)
        satchel.screw(tilt(-0.120, 0.506, s * 0.106), "X", -1, 0.008, slot=False)
    satchel.plate(DARK, (-0.121, 0.43, 0), (0.022, 0.167, 0.044), 0.016, 0.005,
                  "X", 3, tilt)
    satchel.plate(GOLD, (-0.134, 0.411, 0), (0.012, 0.055, 0.064), 0.012, 0.003,
                  "X", 3, tilt)
    satchel.plate(LEATHER, (-0.142, 0.41, 0), (0.008, 0.037, 0.044), 0.004, 0.002,
                  "X", 2, tilt)
    satchel.strand(GOLD, [tilt(-0.147, y, 0) for y in (0.406, 0.439)], 0.0042)
    # Two off-white letters, one still sealed, just inside the gusset.
    for i in range(2):
        def letter(x, y, z):
            return tilt(x, y + z * (0.11 if i else -0.14), z)

        satchel.plate(PAPER, (0.021 * i, 0.54 - 0.011 * i, 0.011 * i), (0.018, 0.104, 0.185),
                      0.005, 0.002, "X", 2, letter)
    satchel.strand(BRONZE, [tilt(-0.011, y, z) for y, z in
                            ((0.598, -0.087), (0.547, 0), (0.574, 0.087))], 0.002)
    satchel.drum(SEAL, (-0.014, 0.552, 0), 0.015, 0.006, "X", 0.001, 10, tilt)


def core_cradle(body):
    # The folding tray pivots around a vertical kingpin behind Pip's right elbow.
    # An elbow link and a matching saddle meet as the sun goes round his hip.
    body.plate(STEEL, (0, 0.642, -0.192), (0.347, 0.311, 0.081), 0.061, 0.012)
    body.plate(BRONZE, (0, 0.648, -0.227), (0.287, 0.254, 0.038), 0.042, 0.009)
    body.plate(RED, (0, 0.648, -0.245), (0.244, 0.217, 0.031), 0.037, 0.009)
    body.drum(STEEL, (0, 0.66, -0.258), 0.087, 0.028, "Z", segments=20)
    body.drum(GOLD, (0, 0.66, -0.268), 0.064, 0.018, "Z", segments=20)
    body.drum(BRONZE, (0, 0.66, -0.279), 0.044, 0.013, "Z")
    body.screw((0, 0.66, -0.286), "Z", -1, 0.022, SILVER)
    for s in (-1, 1):
        body.drum(GOLD, (0.149 * s, 0.625, -0.236), 0.017, 0.356)
        for y in (0.496, 0.764):
            body.drum(STEEL, (0.149 * s, y, -0.237), 0.028, 0.041)
            body.screw((0.149 * s, y, -0.259), "Z", -1, 0.009)
        body.strand(BRONZE, [(0.081 * s, 0.478, -0.155), (0.144 * s, 0.449, -0.207),
                             (0.155 * s, 0.449, -0.267)], 0.021, 8)
    body.drum(STEEL, (0.155, 0.457, -0.26), 0.051, 0.102)
    body.drum(GOLD, (0.155, 0.401, -0.26), 0.043, 0.017)
    carriage = part("Carriage", (0.155, 0.456, -0.26), body)
    slider = part("Slider", (0, 0.456, -0.525), body)
    for joint in (carriage, slider):
        joint.obj.rotation_euler.z = math.atan2(0.155, 0.265)
    for s in (-1, 1):
        carriage.drum(STEEL, (0.155 + s * 0.024, 0.456, -0.374), 0.022, 0.236,
                      "Z", 0.004, 10)
        carriage.drum(BRONZE, (0.155 + s * 0.024, 0.456, -0.476), 0.025, 0.025,
                      "Z", 0.004, 10)
        slider.drum(GOLD, (s * 0.024, 0.456, -0.411), 0.016, 0.236, "Z", 0.003, 10)
    tray = part("Tray", (0, 0.456, -0.525), body)
    for finish, level, radius, h in [
        (STEEL, 0.45, 0.12, 0.042), (GOLD, 0.467, 0.145, 0.021),
        (RED, 0.48, 0.15, 0.019), (IRON, 0.492, 0.126, 0.015),
        (BRONZE, 0.496, 0.079, 0.016)
    ]:
        tray.drum(finish, (0, level, -0.525), radius, h, segments=22)
    for angle in (0.45, 2.55, 4.64):
        x, z = math.cos(angle), math.sin(angle)
        tray.strand(GOLD, [(x * reach, y, z * reach - 0.525)
                           for reach, y in ((0.128, 0.469), (0.16, 0.498), (0.176, 0.558))],
                    [0.022, 0.021, 0.016], 8)
        tray.ball(STEEL, (x * 0.176, 0.558, z * 0.176 - 0.525), (0.022, 0.022, 0.022), 8, 4)


def arm(body, name, s):
    x = 0.303 * s
    top = part("Upper" + name, (x, SHOULDER, 0.018), body)
    top.ball(STEEL, (x, SHOULDER, 0.018), (0.081, 0.078, 0.076), 15, 9)
    top.drum(GOLD, (x + s * 0.058, SHOULDER, 0.018), 0.055, 0.037, "X", 0.005)
    top.drum(RED, (x + s * 0.077, SHOULDER, 0.018), 0.04, 0.014, "X", 0.003)
    top.screw((x + s * 0.085, SHOULDER, 0.018), "X", s, 0.019, SILVER)
    top.drum(SILVER, (x, 0.646, 0.018), 0.043, 0.174)
    top.lathe(CREAM, (x, 0, 0.018), [(0.605, 0.054), (0.613, 0.064), (0.673, 0.071),
                                    (0.694, 0.068), (0.701, 0.055)])
    top.drum(BRONZE, (x, 0.605, 0.018), 0.058, 0.018)
    top.drum(GOLD, (x, 0.674, 0.018), 0.073, 0.009, bevel=0.002)

    fore = part("Fore" + name, (x, 0.549, 0.018), top)
    fore.drum(IRON, (x, 0.549, 0.018), 0.055, 0.114, "X", 0.009)
    fore.drum(BRONZE, (x, 0.549, 0.018), 0.042, 0.127, "X", 0.004)
    fore.screw((x + s * 0.064, 0.549, 0.018), "X", s, 0.028, GOLD)
    fore.drum(SILVER, (x, 0.451, 0.018), 0.041, 0.178)
    fore.lathe(CREAM, (x, 0, 0.018), [(0.38, 0.044), (0.398, 0.063), (0.433, 0.071),
                                     (0.472, 0.068), (0.491, 0.054)])
    fore.lathe(RED, (x, 0, 0.018), [(0.385, 0.057), (0.392, 0.068),
                                   (0.416, 0.074), (0.422, 0.073), (0.424, 0.067)])
    fore.drum(GOLD, (x, 0.388, 0.018), 0.065, 0.015)
    fore.drum(STEEL, (x, 0.367, 0.018), 0.051, 0.027)
    fore.screw((x + s * 0.07, 0.455, 0.018), "X", s, 0.01)

    palm = part("Palm" + name, (x, 0.349, 0.018), fore)
    palm.ball(BRONZE, (x, 0.349, 0.018), (0.045, 0.04, 0.043), 10, 5)
    palm.plate(STEEL, (x, 0.299, 0.018), (0.098, 0.091, 0.132), 0.025, 0.012,
               "X", 2)
    palm.plate(RED, (x + s * 0.041, 0.303, 0.018), (0.032, 0.081, 0.117), 0.026, 0.01, "X")
    palm.screw((x + s * 0.059, 0.303, 0.018), "X", s, 0.013)
    for i in range(2):
        palm.drum(GOLD, (x - s * (0.035 + 0.028 * i), 0.302 - 0.019 * i, 0.073),
                  0.021, 0.048, "X", 0.006, 9)
    fingers = part("Fingers" + name, (x, 0.268, 0.018), palm)
    for z in (-0.023, 0.018, 0.059):
        fingers.plate(BRONZE, (x - s * 0.009, 0.245, z), (0.051, 0.057, 0.036),
                      0.012, 0.006, "Z", 1)
        fingers.drum(GOLD, (x - s * 0.022, 0.225, z), 0.021, 0.037, "Z", 0.003, 9)
        fingers.drum(IRON, (x - s * 0.041, 0.232, z), 0.016, 0.034, "X", 0.004, 8)


def leg(body, name, s):
    x = 0.119 * s
    top = part("Thigh" + name, (x, HIP, 0), body)
    top.drum(BRONZE, (x, HIP, 0), 0.065, 0.121, "X", 0.007)
    top.drum(IRON, (x, 0.352, 0), 0.064, 0.149, bevel=0.005)
    for j in range(3):
        top.drum(STEEL, (x, 0.353 + j * 0.018, 0), 0.071, 0.012)
    top.drum(GOLD, (x, 0.317, 0), 0.072, 0.039)
    top.drum(SILVER, (x, 0.285, 0), 0.053, 0.069)
    calf = part("Shin" + name, (x, 0.264, 0), top)
    calf.drum(STEEL, (x, 0.264, 0), 0.064, 0.148, "X", 0.008)
    calf.drum(BRONZE, (x + s * 0.074, 0.264, 0), 0.053, 0.023, "X", 0.004)
    calf.screw((x + s * 0.087, 0.264, 0), "X", s, 0.031)
    calf.plate(CREAM, (x, 0.225, 0.03), (0.136, 0.141, 0.139), 0.046, 0.025)
    calf.plate(RED, (x, 0.233, 0.101), (0.068, 0.019, 0.009), 0.007, 0.002, cuts=1)
    calf.drum(IRON, (x, 0.159, 0), 0.063, 0.114)
    calf.drum(GOLD, (x, 0.165, 0), 0.075, 0.023)

    foot = part("Boot" + name, (x, 0.105, 0), calf)
    foot.shell(SOLE, (x, 0, 0.04), [
        (0.005, 0.194, 0.274, 0.067), (0.015, 0.211, 0.298, 0.072),
        (0.046, 0.216, 0.307, 0.077), (0.057, 0.201, 0.292, 0.066),
    ], cuts=4)
    for i in range(6):
        foot.plate(SOLE, (x, 0.008, -0.062 + i * 0.041), (0.195 if i in (1, 2, 3, 4) else 0.15,
                                                             0.016, 0.025),
                   0.01, 0, "Y", 1)
    foot.plate(BRONZE, (x, 0.055, 0.04), (0.208, 0.021, 0.294), 0.068, 0.005, "Y", 3)
    foot.shell(RED, (x, 0, 0.04), [
        (0.06, 0.189, 0.28, 0.062), (0.07, 0.202, 0.287, 0.067),
        (0.099, 0.199, 0.277, 0.064), (0.131, 0.171, 0.229, 0.067),
        (0.143, 0.128, 0.179, 0.059),
    ], cuts=4)
    foot.drum(STEEL, (x, 0.128, -0.014), 0.084, 0.035, bevel=0.007)
    foot.strand(GOLD, [(x + a, y, 0.09) for a, y in (
        (-0.098, 0.086), (-0.088, 0.119), (-0.064, 0.141), (0.0, 0.145),
        (0.064, 0.141), (0.088, 0.119), (0.098, 0.086))], 0.008, 7)
    foot.plate(STEEL, (x, 0.084, -0.098), (0.097, 0.039, 0.016), 0.011, 0.003)
    foot.screw((x, 0.084, -0.106), "Z", -1, 0.010)
    foot.plate(STEEL, (x, 0.085, 0.179), (0.116, 0.033, 0.017), 0.013, 0.005)
    for sign in (-1, 1):
        foot.screw((x + sign * 0.038, 0.086, 0.188), r=0.006, slot=False)


def build():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a separate background process with --factory-startup.")
    args = options()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.name = "Pip, Cloudline mail carrier No. 05"
    prepare_materials()
    root = Joint("Pip")
    body = part("Body", (0, HIP, 0), root)
    torso(body)
    head_unit(body)
    mailbag(body)
    core_cradle(body)
    for side, sign in [("L", -1), ("R", 1)]:
        arm(body, side, sign)
        leg(body, side, sign)
    meshes = [piece.finish() for piece in PARTS]
    eyes = bpy.data.objects["LightEyes"]
    eyes.shape_key_add(name="Basis")
    joy = eyes.shape_key_add(name="Joy")
    joy.value = 0
    for p in joy.data:
        x, y, z = p.co
        side = math.copysign(1, x)
        unit = (x - side * 0.131) / 0.0355
        u = x + 0.016 * unit
        v = 0.205 * z + 0.021 - 0.044 * unit ** 2
        p.co = (u, y + 0.66 * (u * u - x * x) + 0.53 * (v * v - z * z), v)
    bake_shelter(meshes)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output / "pip.blend"), compress=True)
    review(args)


if __name__ == "__main__":
    build()

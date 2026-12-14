"""Build and inspect the Cloudline 05 postal dirigible in a background Blender process."""

import argparse
from math import cos, pi, sin, tau
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Quaternion, Vector
import numpy as np


SEED = 1905
HALF = 5.7


def arg_parser():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True, help="Destination directory")
    parser.add_argument("--review", action="store_true", help="Render three Cycles views")
    parser.add_argument("--verify", action="store_true", help="Re-export a reopened ship.blend")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])


def tint(hex_code):
    def linear(x):
        c = int(x, 16) / 255
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

    return tuple(linear(hex_code[i:i + 2]) for i in (0, 2, 4)) + (1.0,)


def material(name, color, metallic=0, roughness=0.5, glow=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = tint(color)
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = tint(color)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if glow:
        shader.inputs["Emission Color"].default_value = tint(color)
        shader.inputs["Emission Strength"].default_value = glow
    return mat


def canvas():
    """Bake the woven gasbag, stitched gores and the two-sided winged seal to UV space."""
    w, h = 2048, 1024
    rng = np.random.default_rng(SEED)
    # Supersample the stamped edges before adding thread-scale detail.
    x = (np.arange(2 * w, dtype=np.float32)[None, :] + 0.5) / (2 * w) * (2 * HALF) - HALF
    v = (np.arange(2 * h, dtype=np.float32)[:, None] + 0.5) / (2 * h)
    z = (0.25 - abs(v - 0.5)) * tau * 1.75
    ax = abs(x)
    az = abs(z)
    red = (173, 55, 35)
    dark = (36, 58, 63)
    gold = (223, 155, 64)
    milk = (255, 235, 195)
    surface = np.full((2 * h, 2 * w, 3), (241, 212, 162), np.float32)

    def ink(mask, color):
        np.copyto(surface, np.array(color, np.float32), where=mask[..., None])

    # Broad canvas gores, red reinforcement at nose and tail, and thin sewn piping.
    ink(az < 1.36, milk)
    ink((az > 1.23) & (az < 1.62), red)
    ink((az > 1.68) & (az < 1.735), dark)
    ink((az > 1.23) & (az < 1.285), gold)
    ink(z < -2.18, dark)
    ink((z > -2.25) & (z < -2.20), gold)
    rim = ax + 0.24 * np.cos(z * 2.25) * (az < 2.13)
    ink(rim > 3.74, red)
    ink(abs(rim - 3.63) < 0.036, gold)
    ink(abs(rim - 3.84) < 0.038, milk)
    ink(ax > 4.93, dark)
    ink(abs(ax - 4.93) < 0.068, gold)
    ink(abs(ax - 5.06) < 0.034, milk)
    ink((az < 0.115) & (ax > 2.76), dark)
    ink((az < 0.039) & (ax > 2.76), gold)

    # Winged seal drawn from simple inks, with no fonts or borrowed artwork.
    left = abs(x - 0.25)
    radius = np.hypot(left, z)
    for i in range(4):
        top = 0.57 - i * 0.227 + left * 0.05
        wing = (left < 2.82 - i * 0.36 + (z - top) * 0.9) & (z < top) & (z > top - 0.176)
        ink(wing, dark)
        ink(wing & (z > top - 0.063), gold)
    for r, c in [(1.018, dark), (0.962, gold), (0.913, milk), (0.859, dark), (0.814, red)]:
        ink(radius < r, c)
    ink((left < 0.615) & (az < 0.413), dark)
    ink((left < 0.57) & (az < 0.368), milk)
    ink((left < 0.57) & (z < 0.072) & (abs(z - 0.09 + 0.78 * left) < 0.027), gold)
    ink((left < 0.60) & (abs(z + 0.092 - 0.79 * left) < 0.046), red)
    for d in (-0.615, 0.615):
        ink(left + abs(z - d) < 0.104, milk)

    # Vary the cloth dye by gore. Warps and stitches are baked into the same map.
    surface = surface.reshape(h, 2, w, 2, 3).mean(axis=(1, 3))
    x, v = x[:, ::2], v[::2]
    phase = v * 24
    seams = abs(np.mod(phase + 0.5, 1) - 0.5)
    grain = rng.normal(0, 1.9, (h, w)).astype(np.float32)
    grain += 2.1 * np.sin(x * 397) + 1.8 * np.sin(v * 2700)
    grain += 2.8 * np.sin(phase * 51 + np.sin(x * 11)) * np.exp(-10 * seams)
    grain -= 19 * np.exp(-55 * seams) + 12 * np.exp(-11 * seams)
    grain += 7 * np.sin(np.floor(phase) * 2.3)
    grain += 7 * (np.sin(x * 112) > 0.3) * np.exp(-160 * abs(seams - 0.061))
    for fx, fz in ((1.4, 6), (4, 23), (11, 59), (34, 108)):
        grain += 2.1 * np.sin(x * fx + 0.6 * np.cos(phase * fz / 15)) * np.cos(v * fz + x)
    rgba = np.ones((h, w, 4), np.float32)
    rgba[:, :, :3] = np.clip((surface + grain[..., None]) / 255, 0, 1)

    image = bpy.data.images.new("Shipyard • winged linen", width=w, height=h, alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = "JPEG"
    with TemporaryDirectory() as folder:
        image.filepath_raw = str(Path(folder) / "winged-linen.jpg")
        image.save(quality=84)
        image.pack()
    image.filepath_raw = "//winged-linen.jpg"
    for packed in image.packed_files:
        packed.filepath = image.filepath_raw

    mat = material("Aerostat", "ffedcb", roughness=0.76)
    tree = mat.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.location = (-480, 340)
    tex.image = image
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    return mat


class Part:
    """Build indexed faces in set space, then move their origin to the assembly pivot."""

    def __init__(self, name, pivot=(0, 0, 0)):
        self.name = name
        self.pivot = Vector(pivot)
        self.points, self.faces, self.surfaces, self.indices, self.smooth, self.uvs = [], [], [], [], [], []

    def points_at(self, points):
        start = len(self.points)
        self.points.extend([Vector(p) - self.pivot for p in points])
        return list(range(start, len(self.points)))

    def face(self, indices, mat, smooth=False, uv=None):
        self.faces.append(indices)
        if mat not in self.surfaces:
            self.surfaces.append(mat)
        self.indices.append(self.surfaces.index(mat))
        self.smooth.append(smooth)
        self.uvs.append(uv)

    def rail(self, a, b, radius, mat, n=7, end_radius=None):
        """A tapered turned part on an arbitrary axis."""
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        t = axis.orthogonal().normalized()
        s = axis.cross(t)
        circle = [t * cos(i * tau / n) + s * sin(i * tau / n) for i in range(n)]
        front = self.points_at([a + d * radius for d in circle])
        back = self.points_at([b + d * (radius if end_radius is None else end_radius) for d in circle])
        for i in range(n):
            self.face((front[i - 1], front[i], back[i], back[i - 1]), mat, True)
        self.face(front[::-1], mat)
        self.face(back, mat)

    def panel(self, ring, delta, mat):
        """Create a solid from a convex rim and thickness vector."""
        points = [Vector(p) for p in ring]
        offset = Vector(delta)
        if (points[1] - points[0]).cross(points[2] - points[0]).dot(offset) < 0:
            points.reverse()
        a = self.points_at(points)
        b = self.points_at([p + offset for p in points])
        for i in range(len(a)):
            self.face((a[i - 1], a[i], b[i], b[i - 1]), mat)
        self.face(a[::-1], mat)
        self.face(b, mat)

    def block(self, center, size, mat):
        x, y, z = center
        dx, dy, dz = (s / 2 for s in size)
        self.panel(
            [(x - dx, y - dy, z - dz), (x + dx, y - dy, z - dz),
             (x + dx, y + dy, z - dz), (x - dx, y + dy, z - dz)],
            (0, 0, 2 * dz), mat,
        )

    def create(self, bevel=0):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        for mat in self.surfaces:
            mesh.materials.append(mat)
        mesh.update()
        layer = mesh.uv_layers.new(name="Canvas")
        for poly, idx, rounded, uv in zip(mesh.polygons, self.indices, self.smooth, self.uvs):
            poly.material_index = idx
            poly.use_smooth = rounded
            if uv is None:
                # The smaller components have a local planar projection for repainting.
                axes = sorted(range(3), key=lambda a: abs(poly.normal[a]))[:2]
                uv = [(self.points[i][axes[0]], self.points[i][axes[1]]) for i in poly.vertices]
            for loop, coords in zip(poly.loop_indices, uv):
                layer.data[loop].uv = coords
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = self.pivot
        if bevel:
            modifier = obj.modifiers.new("Rounded joinery", "BEVEL")
            modifier.width = bevel
            modifier.segments = 2
            modifier.limit_method = "ANGLE"
            modifier.angle_limit = 0.73
            modifier.harden_normals = True
            obj.modifiers.new("Weighted panel normals", "WEIGHTED_NORMAL")
        return obj


def radius(x):
    u = x / HALF
    return 1.74 * max(0, 1 - u * u) ** 0.455 * (1 + 0.21 * u)


def skin_point(x, a, margin=0):
    r = radius(x) * (1 - 0.006 * cos(a * 24)) + margin
    return x, -r * cos(a), r * sin(a)


def envelope(brass, iron, red):
    shell = Part("Envelope")
    cloth = canvas()
    rx, ry = 40, 96
    rings = []
    for i in range(rx + 1):
        x = HALF * sin(pi * (i / rx - 0.5)) * 0.99998
        rings.append(shell.points_at([skin_point(x, j * tau / ry - pi / 2) for j in range(ry)]))
        if not i:
            continue
        lo = shell.points[rings[i - 1][0]].x / (HALF * 2) + 0.5
        hi = x / (HALF * 2) + 0.5
        for j in range(ry):
            k = (j + 1) % ry
            shell.face(
                (rings[i - 1][j], rings[i][j], rings[i][k], rings[i - 1][k]), cloth, True,
                ((lo, j / ry), (hi, j / ry), (hi, (j + 1) / ry), (lo, (j + 1) / ry)),
            )
    shell.create()
    hoops = Part("Suspension hoops")
    for x in (-4.9, -3.48, -2.88, -1.63, 1.81, 3.41, 4.08, 4.89):
        for j in range(48):
            a, b = tau * j / 48, tau * (j + 1) / 48
            thickness = 0.031 if abs(x) > 3 else 0.014
            points = hoops.points_at([
                skin_point(x - thickness, a, 0.026), skin_point(x + thickness, a, 0.026),
                skin_point(x + thickness, b, 0.026), skin_point(x - thickness, b, 0.026),
            ])
            hoops.face(points, brass if abs(x) > 3 else iron, True)
    for sign in (-1, 1):
        for x1, x2, r1, r2, metal in (
            (5.53, 5.62, 0.54, 0.46, brass), (5.61, 5.72, 0.46, 0.23, red),
            (5.71, 5.79, 0.24, 0.10, brass), (5.78, 5.91, 0.086, 0.055, iron),
        ):
            scale = 1 + 0.18 * sign
            hoops.rail((x1 * sign, 0, 0), (x2 * sign, 0, 0), r1 * scale, metal, 24, r2 * scale)
    hoops.create()


def tail(cream, red, iron, brass):
    fins = Part("Tailplanes")
    for k in range(4):
        rot = Quaternion((1, 0, 0), k * pi / 2)

        def panel(points, material):
            ring = [rot @ Vector((x, -0.057, z)) for x, z in points]
            fins.panel(ring, rot @ Vector((0, 0.114, 0)), material)

        panel([(-5.8, 0.18), (-5.5, 1.2), (-4.94, 1.25), (-4.91, 0.18)], red)
        panel([(-5.5, 1.19), (-5.22, 2.03), (-4.93, 2.03), (-4.94, 1.25)], red)
        panel([(-4.89, 0.32), (-4.91, 2.03), (-4.68, 2.03), (-3.38, 0.9)], cream)
        panel([(-4.69, 2.03), (-4.19, 1.60), (-3.38, 0.89), (-3.41, 1.19), (-4.31, 2.03)], red)
        for x, a, b in ((-4.91, 0.42, 2.04), (-4.53, 0.79, 1.93), (-4.16, 0.88, 1.62)):
            for side in (-1, 1):
                fins.rail(rot @ Vector((x, 0.058 * side, a)), rot @ Vector((x, 0.058 * side, b)),
                          0.014, brass if x == -4.91 else iron, 5)
        fins.rail(rot @ Vector((-5.25, 0, 2.03)), rot @ Vector((-4.31, 0, 2.03)), 0.04, brass)
        fins.rail(rot @ Vector((-4.40, 0.015, 1.94)), rot @ Vector((-3.57, 0.88, 0.96)), 0.018, iron, 5)
    fins.create(0.009)


def deck_profile(z, xoffset=0, y=0.55):
    return [
        (-2.11 + xoffset, -y * 0.47, z), (-1.75 + xoffset, -y, z),
        (1.86 + xoffset, -y, z), (2.18 + xoffset, -y * 0.43, z),
        (2.18 + xoffset, y * 0.43, z), (1.86 + xoffset, y, z),
        (-1.75 + xoffset, y, z), (-2.11 + xoffset, y * 0.47, z),
    ]


def gondola(red, iron, brass, wood, windows, green):
    cabin = Part("Gondola")
    for z, y, h, mat in (
        (-3.09, 0.43, 0.12, red), (-3.00, 0.53, 0.08, brass),
        (-2.94, 0.57, 0.13, wood), (-2.82, 0.56, 0.040, brass),
        (-2.79, 0.528, 0.32, iron), (-2.48, 0.57, 0.066, green),
        (-2.42, 0.59, 0.046, brass), (-2.38, 0.54, 0.049, red),
    ):
        cabin.panel(deck_profile(z, y=y), (0, 0, h), mat)
    for sign in (-1, 1):
        for i in range(13):
            x = -1.55 + 0.27 * i
            cabin.block((x, sign * 0.532, -2.634), (0.196, 0.019, 0.214), windows)
        for x in (-1.76, -1.12, 0.14, 1.31, 1.84):
            cabin.block((x, sign * 0.588, -2.63), (0.06, 0.063, 0.52), red)
        cabin.rail((-1.74, sign * 0.602, -2.83), (1.85, sign * 0.602, -2.83), 0.033, brass)
        cabin.rail((-1.74, sign * 0.548, -2.59), (1.85, sign * 0.548, -2.59), 0.013, wood, 5)
        for x in (-2.09, 2.15):
            cabin.block((x + 0.009, sign * 0.119, -2.63), (0.12, 0.166, 0.188), windows)
    cabin.block((0.09, 0, -3.095), (3.05, 0.31, 0.136), green)
    for x in (0.63, -1.06):
        cabin.block((x, 0, -2.253), (0.77, 0.86, 0.16), wood)
        cabin.block((x, 0, -2.156), (0.80, 0.91, 0.046), brass)
    cabin.create(0.008)

    rig = Part("Standing rigging")
    for sign in (-1, 1):
        y = sign * 0.548
        for x1, x2 in ((-3.48, -1.71), (-2.88, -1.59), (-1.63, -1.25),
                       (1.81, 1.24), (3.41, 1.53), (4.08, 1.81)):
            angle = 1.14 if x1 == 4.08 else 0.83
            a = skin_point(x1, -angle if sign < 0 else -pi + angle, 0.015)
            b = (x2, y, -2.38)
            rig.rail(a, b, 0.0135, iron, 5)
            rig.rail(a, (x2 * 0.43, y, -2.38), 0.011, brass, 5)
            rig.rail(a, Vector(a).lerp(Vector(b), 0.088), 0.044, brass, 6, 0.024)
        for i in range(10):
            x = -1.75 + 0.4 * i
            rig.rail((x, y, -2.39), (x, y, -2.16), 0.015, iron, 5)
        rig.rail((-1.75, y, -2.16), (1.86, y, -2.16), 0.017, brass, 6)
    for x in (-1.71, -1.42, 0.43, 0.76):
        for sign in (-1, 1):
            rig.rail((x, sign * 0.39, -2.43), (x + 0.14, sign * 0.44, -1.50), 0.049, iron)
    for sign in (-1, 1):
        for i in range(5):
            z = -2.29 + i * 0.128
            rig.rail((-0.86, sign * 0.531, z), (-0.58, sign * 0.531, z), 0.013, brass, 5)
        for x in (-0.86, -0.58):
            rig.rail((x, sign * 0.537, -2.37), (x, sign * 0.537, -1.63), 0.016, brass, 5)
    for x in (-1.42, -0.98, 0.16, 0.78, 1.46):
        rig.block((x, 0, -3.099), (0.047, 0.831, 0.056), brass)
        for sign in (-1, 1):
            rig.rail((x, sign * 0.39, -3.10), (x, sign * 0.54, -2.89), 0.025, brass, 5)
    for sign in (-1, 1):
        for i in range(11):
            x = -1.52 + i * 0.321
            rig.rail((x, sign * 0.561, -2.903), (x, sign * 0.589, -2.903), 0.021, brass, 6)
        rig.rail((-1.47, sign * 0.28, -3.14), (1.59, sign * 0.28, -3.14), 0.021, iron)
    rig.create()


def engines(wood, red, green, brass, iron, cream, lamps):
    engines = Part("Twin engines")
    for sign, name in ((-1, "Port"), (1, "Starboard")):
        y, z = 1.28 * sign, -2.11
        for x in (-1.26, -0.62):
            engines.rail((x, sign * 0.44, -2.41), (x, y, z), 0.057, iron)
            engines.rail((x + 0.43, sign * 0.46, -2.37), (x, y, z), 0.033, brass)
            engines.rail((x * 1.11, sign * 1.06, -0.82), (x, y, z), 0.014, iron, 6)
        for a, b, r, end, mat in (
            (-1.63, -1.43, 0.062, 0.152, brass),
            (-1.42, -1.32, 0.14, 0.18, red),
            (-1.32, -0.74, 0.179, 0.226, green),
            (-0.75, -0.65, 0.229, 0.227, brass),
            (-0.66, -0.39, 0.183, 0.147, iron),
            (-0.40, -0.31, 0.14, 0.062, red),
        ):
            engines.rail((a, y, z), (b, y, z), r, mat, 14, end)
        for i in range(5):
            a = -0.64 + 0.054 * i
            engines.rail((a, y, z), (a + 0.021, y, z), 0.20 - 0.007 * i, brass, 12)
        pivot = (-1.58, y, z)
        rotor = Part("Propeller" + name, pivot)
        # Opposite blade pitch keeps both counter-rotating shafts pulling forward.
        pitch = sign * 0.31
        for i in range(3):
            q = Quaternion((1, 0, 0), tau * i / 3)

            def blade_panel(points, mat):
                verts = [q @ Vector((-0.018 + u * pitch, u, v)) + Vector(pivot) for u, v in points]
                rotor.panel(verts, (0.036, 0, 0), mat)

            blade_panel([(-0.032, 0), (-0.011, 0.44), (0.144, 0.44), (0.06, 0)], wood)
            blade_panel([(-0.011, 0.44), (0.038, 0.546), (0.142, 0.546), (0.144, 0.44)], cream)
            blade_panel([(0.038, 0.546), (0.069, 0.587), (0.115, 0.587), (0.142, 0.546)], red)
        rotor.rail((-1.73, y, z), (-1.49, y, z), 0.06, brass, 14, 0.123)
        rotor.create(0.008)
        engines.rail((-1.11, y + sign * 0.165, z), (-1.11, y + sign * 0.221, z), 0.052, lamps, 8)
    engines.create()


def pennant(brass, red, cream, lamps):
    pole = Part("Postal mast")
    pole.rail((-2.03, 0, -2.53), (-2.64, 0, -1.57), 0.026, brass, 8)
    pole.rail((-2.64, 0, -1.60), (-2.68, 0, -1.55), 0.048, brass, 10)
    for sign in (-1, 1):
        pole.rail((2.02, 0.255 * sign, -2.43), (2.02, 0.255 * sign, -2.24), 0.026, brass, 6)
        pole.rail((2.02, 0.255 * sign, -2.24), (2.02, 0.255 * sign, -2.13), 0.058, lamps, 10)
    pole.create()
    flag = Part("MailPennant", (-2.6, 0, -1.61))
    columns = []
    for i in range(15):
        t = i / 14
        x, y, z = -2.60 - 1.13 * t, sin(t * 7) * 0.075, -1.62 - 0.14 * t + sin(t * 6) * 0.04
        columns.append(flag.points_at([(x + d * 0.63, y, z - d * (1.0 - 0.17 * t)) for d in (0, 0.12, 0.23, 0.35)]))
        if i:
            for j in range(3):
                ids = (columns[i - 1][j], columns[i][j], columns[i][j + 1], columns[i - 1][j + 1])
                flag.face(ids[::-1], cream if j == 1 and i <= 9 else red, True)
    flag.create()
    light = Part("SignalLamp", (2.29, 0, -2.625))
    light.rail((2.08, 0, -2.625), (2.265, 0, -2.625), 0.13, brass, 16, 0.114)
    light.rail((2.264, 0, -2.625), (2.326, 0, -2.625), 0.101, lamps, 16, 0.076)
    light.create()


def build():
    iron = material("Rigging", "24303b", 0.35)
    cream = material("Canvas", "f8dbad", 0.03)
    red = material("Vermilion", "c04429", 0.20)
    brass = material("Fittings", "dc9d49", 0.75, 0.31)
    green = material("Verdigris", "35716c", 0.53)
    timber = material("Walnut", "854b32", 0.05)
    windows = material("Cabin lights", "ffb351", 0.12, 0.3, 2.4)
    lamps = material("Running lights", "fff3c6", 0.0, 0.15, 5.2)
    envelope(brass, iron, red)
    tail(cream, red, iron, brass)
    gondola(red, iron, brass, timber, windows, green)
    engines(timber, red, green, brass, iron, cream, lamps)
    pennant(brass, red, cream, lamps)


def export(output):
    scene = bpy.context.scene
    moving = ("PropellerPort", "PropellerStarboard", "SignalLamp", "MailPennant")
    for name in (*moving, "Envelope"):
        assert scene.objects[name].type == "MESH"
    for obj in scene.objects:
        assert obj.type == "MESH" and obj.data.uv_layers
        assert obj.parent is None and (obj.name in moving or obj.location.length < 1e-5), obj.name
        assert obj.matrix_world.to_quaternion().angle < 1e-5, obj.name
        assert (obj.scale - Vector((1, 1, 1))).length < 1e-5, obj.name
    assert "Running lights" in scene.objects["SignalLamp"].data.materials
    image = next(n.image for n in bpy.data.materials["Aerostat"].node_tree.nodes if n.type == "TEX_IMAGE")
    assert image.packed_file and image.size[:] == (2048, 1024)
    assert all(packed.filepath.startswith("//") for packed in image.packed_files)
    # Preserve the editable bevels at full resolution in the source. The distant
    # mailship uses one chamfer per panel in play.
    bevels = [mod for obj in scene.objects for mod in obj.modifiers if mod.type == "BEVEL"]
    full = [mod.segments for mod in bevels]
    try:
        for mod in bevels:
            mod.segments = 1
        bpy.ops.export_scene.gltf(
            filepath=str(output / "ship.glb"), export_format="GLB", use_active_scene=True,
            export_yup=True, export_apply=True, export_image_format="AUTO", export_animations=False,
            export_materials="EXPORT", export_cameras=False, export_lights=False,
        )
    finally:
        for mod, segments in zip(bevels, full):
            mod.segments = segments
    print("Exported", len(scene.objects), "ship assemblies to", output)


def proof(output):
    """The rig is added only after saving the canonical model and exporting its GLB."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (0.105, 0.145, 0.219)
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 1600, 850
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"

    def aim(obj, xyz, target):
        obj.location = xyz
        obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

    for at, color, power in [
        ((-3, -7, 8), (1.0, 0.78, 0.53), 2050),
        ((4, 6, 5), (1.0, 0.56, 0.23), 2950),
        ((6, -4, -3), (0.6, 0.83, 1.0), 440),
        ((-7, 3, -0.8), (0.43, 0.57, 1.0), 630),
    ]:
        data = bpy.data.lights.new("Softbox", "AREA")
        data.energy, data.color, data.size = power, color, 5.0
        lamp = bpy.data.objects.new("Light", data)
        scene.collection.objects.link(lamp)
        aim(lamp, at, (0, 0, -0.25))
    camera = bpy.data.objects.new("Proof", bpy.data.cameras.new("Inspection"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    for name, xyz, target, lens in (
        ("launch", (10.6, -15.6, -4.6), (0.8, 0, -0.62), 58),
        ("profile", (1.4, -20.0, 0.8), (0, 0, -0.48), 54),
        ("engine", (-6.3, -6.4, -3.7), (-0.82, -0.4, -1.81), 56),
    ):
        aim(camera, xyz, target)
        camera.data.lens = lens
        scene.render.filepath = str(output / f"ship-{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    args = arg_parser()
    if not bpy.app.background:
        raise RuntimeError("Run this generator in an isolated background Blender process.")
    output = args.output.resolve()
    output.mkdir(exist_ok=True, parents=True)
    if not args.verify:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.name = "Cloudline 05"
        scene.unit_settings.system = "METRIC"
        build()
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(output / "ship.blend"), compress=True)
    export(output)
    if args.review:
        proof(output)


if __name__ == "__main__":
    main()

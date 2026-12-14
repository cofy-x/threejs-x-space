"""Small workshop for turned parts, rolled edges and formed wire.

Coordinates in the recipe match Three.js. The conversion into Blender's Z-up
coordinates happens once, when a rigid part is linked to its parent.
"""

import math

import bpy
from mathutils import Vector

from pip_assets import atlas_uv


CREAM = "Porcelain"
RED = "Express red"
GOLD = "Burnished brass"
STEEL = "Blue steel"
LEATHER = "Saddle leather"
DARK = "Oiled leather"
EDGE = "Amber binding"
THREAD = "Stitch"
SOLE = "Rubber"
SILVER = "Nickel"
BRONZE = "Blackened copper"
IRON = "Furnace"
GLASS = "Night glass"
PAPER = "Postal card"
SEAL = "Wax seal"
LAMP = "Filament"


def blender(p):
    return p[0], -p[2], p[1]


def orient(x, y, z, axis):
    if axis == "Y":
        return x, y, z
    if axis == "Z":
        return x, -z, y
    return y, -x, z


def corners(rx, rz, radius, cuts):
    r = min(radius, rx * 0.995, rz * 0.995)
    for corner, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for k in range(cuts + 1):
            a = (corner + k / cuts) * math.pi / 2
            yield sx * (rx - r) + math.cos(a) * r, sz * (rz - r) + math.sin(a) * r


class Joint:
    def __init__(self, name, origin=(0, 0, 0), parent=None):
        self.origin = Vector(origin)
        self.obj = bpy.data.objects.new(name, bpy.data.meshes.new(name + " assembly") if parent else None)
        bpy.context.scene.collection.objects.link(self.obj)
        if parent:
            self.obj.parent = parent.obj
            self.obj.location = blender(self.origin - parent.origin)
        else:
            self.obj.empty_display_size = 0.12
        self.vertices, self.faces, self.colors, self.smooth, self.uvs = [], [], [], [], []

    def finish(self):
        mesh = self.obj.data
        mesh.from_pydata(self.vertices, [], self.faces)
        finishes = list(dict.fromkeys(self.colors))
        for finish in finishes:
            mesh.materials.append(bpy.data.materials[finish])
        uv = mesh.uv_layers.new(name="Workshop")
        for face, name, smooth, coords in zip(mesh.polygons, self.colors, self.smooth, self.uvs):
            face.material_index = finishes.index(name)
            face.use_smooth = smooth
            for i, (u, v) in zip(face.loop_indices, coords):
                uv.data[i].uv = atlas_uv(name, u, v)
        mesh.update()
        return self.obj

    def loft(self, finish, rows, caps=True, closed=False):
        """Skin equal-perimeter loops, splitting UVs on the least visible edge."""
        offset = len(self.vertices)
        n = len(rows[0])
        for ring in rows:
            self.vertices.extend(blender(Vector(p) - self.origin) for p in ring)

        def face(indices, coords, smooth=True):
            self.faces.append(indices)
            self.colors.append(finish)
            self.smooth.append(smooth)
            self.uvs.append(coords)

        steps = len(rows) if closed else len(rows) - 1
        for i in range(steps):
            a, b = offset + i * n, offset + ((i + 1) % len(rows)) * n
            v, w = i / steps, (i + 1) / steps
            for j in range(n):
                k = (j + 1) % n
                u, t = j / n, (j + 1) / n
                face((a + j, b + j, b + k, a + k), ((u, v), (u, w), (t, w), (t, v)))
        if caps and not closed:
            for i in (0, steps):
                ring = rows[i]
                # Project to a local plane, including on inclined end caps.
                origin = Vector(ring[0])
                d = (Vector(ring[n // 2]) - origin).normalized()
                cross = Vector(ring[n // 4]) - origin
                cross = (cross - d * cross.dot(d)).normalized()
                uv = [(Vector(p) - origin).dot(d) for p in ring]
                vv = [(Vector(p) - origin).dot(cross) for p in ring]
                left, bottom = min(uv), min(vv)
                sx, sy = max(max(uv) - left, 1e-8), max(max(vv) - bottom, 1e-8)
                ids = range(n) if i == 0 else range(n - 1, -1, -1)
                face(tuple(offset + i * n + j for j in ids),
                     [((uv[j] - left) / sx, (vv[j] - bottom) / sy) for j in ids], False)

    def shell(self, finish, at, profile, axis="Y", cuts=3, warp=None):
        rows = []
        for y, width, depth, r in profile:
            ring = []
            for x, z in corners(width / 2, depth / 2, r, cuts):
                p = Vector(at) + Vector(orient(x, y, z, axis))
                ring.append(warp(*p) if warp else p)
            rows.append(ring)
        self.loft(finish, rows)

    def plate(self, finish, at, size, r, bevel=None, axis="Z", cuts=2, warp=None):
        w, h, d = size
        if axis == "Z":
            h, d = d, h
        if axis == "X":
            w, h = h, w
        b = min(bevel if bevel is not None else r * 0.37, h * 0.46, min(w, d) * 0.43)
        if b > 0:
            steps = [(-h / 2, b), (-h / 2 + b * 0.29, b * 0.29), (-h / 2 + b, 0),
                     (h / 2 - b, 0), (h / 2 - b * 0.29, b * 0.29), (h / 2, b)]
        else:
            steps = [(-h / 2, 0), (h / 2, 0)]
        self.shell(finish, at, [(y, w - 2 * delta, d - 2 * delta, max(0.0001, r - delta))
                                for y, delta in steps], axis, cuts, warp)

    def lathe(self, finish, at, profile, axis="Y", segments=16, warp=None):
        rows = []
        for level, radius in profile:
            ring = []
            for i in range(segments):
                angle = i * math.tau / segments
                x, z = radius * math.cos(angle), radius * math.sin(angle)
                p = Vector(at) + Vector(orient(x, level, z, axis))
                ring.append(warp(*p) if warp else p)
            rows.append(ring)
        self.loft(finish, rows)

    def drum(self, finish, at, r, depth, axis="Y", bevel=0.003, segments=14, warp=None):
        b = min(bevel, r * 0.45, depth * 0.42)
        h = depth * 0.5
        profile = [(-h, r - b), (-h + b, r), (h - b, r), (h, r - b)] if b else [(-h, r), (h, r)]
        self.lathe(finish, at, profile, axis, segments, warp)

    def ball(self, finish, at, radii, segments=12, steps=7, warp=None):
        rx, ry, rz = radii

        def shape(x, y, z):
            p = at[0] + rx * x, at[1] + ry * y, at[2] + rz * z
            return warp(*p) if warp else p

        self.lathe(finish, (0, 0, 0),
                   [(math.sin(a), math.cos(a)) for a in
                    [(i / steps - 0.5) * (math.pi - 0.075) for i in range(steps + 1)]],
                   segments=segments, warp=shape)

    def strand(self, finish, path, radius, segments=6, closed=False):
        rows = []
        x = None
        for i, p in enumerate(path):
            previous = path[(i - 1) % len(path)] if i or closed else p
            after = path[(i + 1) % len(path)] if i + 1 < len(path) or closed else p
            d = (Vector(after) - Vector(previous)).normalized()
            if x is None:
                x = Vector((1, 0, 0)) if abs(d.x) < 0.85 else Vector((0, 0, 1))
            z = x.cross(d).normalized()
            x = d.cross(z).normalized()
            r = radius[i] if isinstance(radius, list) else radius
            rows.append([Vector(p) + r * (x * math.cos(math.tau * j / segments)
                                          + z * math.sin(math.tau * j / segments))
                         for j in range(segments)])
        self.loft(finish, rows, closed=closed)

    def ring(self, finish, at, r, tube, axis="Y", segments=24, warp=None, cuts=6):
        path = []
        for i in range(segments):
            angle = i * math.tau / segments
            p = Vector(at) + Vector(orient(r * math.cos(angle), 0, r * math.sin(angle), axis))
            path.append(warp(*p) if warp else p)
        self.strand(finish, path, tube, cuts, True)

    def screw(self, at, axis="Z", side=1, r=0.009, finish=GOLD, slot=True):
        self.drum(finish, at, r, r * 0.7, axis, 0.002, 9)
        if slot:
            angle = sum(at) * 23.0
            self.strand(IRON, [Vector(at) + Vector(orient(math.cos(angle) * s * r,
                                                           side * r * 0.33,
                                                           math.sin(angle) * s * r, axis))
                               for s in (-0.72, 0.72)], r * 0.125, 4)

    def stamp(self, finish, value, at, height, back=False):
        """Hand-drawn numerals and letters on die-cut plaques."""
        strokes = {
            "0": [(0.3, 1), (0.55, 0.88), (0.55, 0.14), (0.3, 0), (0.03, 0.14),
                  (0.03, 0.88), (0.3, 1)],
            "5": [(0.58, 1), (0, 1), (0, 0.55), (0.4, 0.55), (0.57, 0.42),
                  (0.57, 0.13), (0.44, 0), (0.02, 0)],
            "P": [(0, 0), (0, 1), (0.4, 1), (0.58, 0.86), (0.58, 0.63), (0.4, 0.5), (0, 0.5)],
            "I": [(0.29, 0), (0.29, 1)],
        }
        for i, char in enumerate(value):
            offset = (i - (len(value) - 1) / 2) * 0.87 - 0.29
            self.strand(finish, [(at[0] + (-1 if back else 1) * (x + offset) * height,
                                  at[1] + (y - 0.5) * height, at[2])
                                 for x, y in strokes[char]], height * 0.079, 5)

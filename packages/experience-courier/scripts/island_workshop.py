"""Mesh, UV and cavity-baking tools for the postal architecture.

Dimensions in the recipes are the same Y-up units used in the playable set.
No external Python packages or fonts are needed inside Blender.
"""

from contextlib import contextmanager
from functools import lru_cache
from math import cos, pi, sin, sqrt, tau
from random import Random

import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

SEED = 1905
rng = Random(SEED)
ORIGIN = (0, 0, 0)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
MATERIALS = {
    # Material name, metal fraction and surface roughness. The browser
    # supplies tileable texture detail over the baked base colours.
    "wood": (0, 0.68),
    "plaster": (0, 0.83),
    "stone": (0, 0.78),
    "iron": (0.72, 0.45),
    "copper": (0.63, 0.48),
    "brass": (0.8, 0.3),
    "tile": (0, 0.52),
    "paint": (0.15, 0.51),
    "fabric": (0, 0.87),
    "pane": (0.13, 0.18),
    "lamp": (0.08, 0.19),
    "glass": (0.42, 0.16),
}


def blender_axes(position):
    x, y, z = position
    return x, -z, y


@lru_cache(None)
def colour(code):
    def linear(v):
        return v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(linear(int(code[j : j + 2], 16) / 255) for j in (0, 2, 4))


@lru_cache(None)
def material(key):
    m = bpy.data.materials.new("Workshop." + key)
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    v = m.node_tree.nodes.new("ShaderNodeVertexColor")
    v.location = (-240, 230)
    v.layer_name = "Patina"
    m.node_tree.links.new(v.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Metallic"].default_value, p.inputs["Roughness"].default_value = MATERIALS[key]
    if key in ("pane", "lamp"):
        m.node_tree.links.new(v.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1.3 if key == "pane" else 2.5
    return m


def empty(name, offset, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = blender_axes(offset)
    obj.empty_display_size = 0.28
    return obj


class Joinery:
    """One editable mesh for each assembly. Use local frames for repeated parts."""

    def __init__(self, name, parent, offset=ORIGIN, edge=0):
        self.name, self.parent, self.offset, self.edge = name, parent, offset, edge
        self.transform = Matrix.Identity(4)
        self.vertices, self.faces, self.surface, self.finish, self.smooth = [], [], [], [], []

    @contextmanager
    def local(self, position=ORIGIN, angle=ORIGIN, scale=(1, 1, 1)):
        before = self.transform
        rotation = angle if isinstance(angle, Matrix) else Euler(angle).to_matrix()
        self.transform = before @ Matrix.LocRotScale(Vector(position), rotation, Vector(scale))
        try:
            yield
        finally:
            self.transform = before

    def part(self, vertices, faces, material_key, tint, smooth=False):
        offset = len(self.vertices)
        rgb = colour(tint)
        for pos in vertices:
            point = self.transform @ Vector(pos)
            self.vertices.append(blender_axes(point))
            x, y, z = point
            # Exposed tile lips bleach faster than the bed under the overlap.
            # A little colour variation within each timber catches the light.
            wear = 0.49 * sin(x * 2.14 - z * 3.78) + 0.5 * sin(y * 4.21 + z * 5.22)
            if material_key == "tile" and self.name == "PostRoof":
                factor = 0.81 + max(0, min(1, pos[1] / 0.063)) * 0.29
                lip = (0.033, 0.013, 0.006) if pos[1] > 0.046 else (0, 0, 0)
                self.finish.append(tuple(min(1, t + c * factor) for t, c in zip(lip, rgb)))
            elif material_key in ("wood", "stone", "plaster"):
                damp = max(0, 0.39 - y)
                factor = 1 + 0.118 * wear - damp * 0.557
                self.finish.append(tuple(min(1, c * factor) for c in rgb))
            elif material_key == "pane":
                self.finish.append(tuple(c * (0.861 + 0.128 * wear) for c in rgb))
            else:
                self.finish.append(rgb)
        for k, face in enumerate(faces):
            self.faces.append(tuple(i + offset for i in face))
            self.surface.append(material_key)
            self.smooth.append(smooth is True or (smooth and k < smooth))

    def box(self, pos, size, mat, tint, rotation=ORIGIN):
        x, y, z = (s * 0.5 for s in size)
        with self.local(pos, rotation):
            self.part(
                [
                    (-x, -y, -z),
                    (x, -y, -z),
                    (x, y, -z),
                    (-x, y, -z),
                    (-x, -y, z),
                    (x, -y, z),
                    (x, y, z),
                    (-x, y, z),
                ],
                [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (3, 0, 4, 7), (1, 2, 6, 5)],
                mat,
                tint,
            )

    def beam(self, a, b, width, depth, mat, tint):
        span = Vector(b) - Vector(a)
        frame = Y.rotation_difference(span.normalized()).to_matrix()
        self.box(Vector(a) + span * 0.5, (width, span.length, depth), mat, tint, frame)

    def panel(self, points, z, thickness, mat, tint):
        # XY profile, counter-clockwise as seen from +Z.
        n = len(points)
        self.part(
            [(x, y, v) for v in (z - thickness * 0.5, z + thickness * 0.5) for x, y in points],
            [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            + [tuple(reversed(range(n))), tuple(range(n, 2 * n))],
            mat,
            tint,
        )

    def lathe(self, center, profile, mat, tint, n=18, smooth=True, caps=True):
        with self.local(center):
            vertices = [(r * cos(i * tau / n), y, r * sin(i * tau / n)) for r, y in profile for i in range(n)]
            sides = (len(profile) - 1) * n
            faces = [
                (i, i + n, i + n + j, i + j) for i in range(sides) for j in (1 if (i + 1) % n else 1 - n,)
            ]
            if caps:
                faces += [tuple(range(n)), tuple(reversed(range(sides, sides + n)))]
            self.part(vertices, faces, mat, tint, sides if smooth else False)

    def cyl(self, pos, radius, height, mat, tint, n=12, taper=None):
        self.lathe(
            pos,
            [(radius, -height * 0.5), (taper if taper is not None else radius, height * 0.5)],
            mat,
            tint,
            n,
        )

    def rod(self, a, b, radius, mat, tint, n=8):
        span = Vector(b) - Vector(a)
        with self.local(Vector(a) + span * 0.5, Y.rotation_difference(span.normalized()).to_matrix()):
            self.cyl(ORIGIN, radius, span.length, mat, tint, n)

    def sphere(self, center, radius, mat, tint, n=12, rings=6):
        self.lathe(
            center,
            [
                (radius * max(0.01, sin(pi * j / rings)), -radius * cos(pi * j / rings))
                for j in range(rings + 1)
            ],
            mat,
            tint,
            n,
        )

    def ring(self, pos, radius, tube, mat, tint, n=20, sides=6):
        self.lathe(
            pos,
            [(radius + tube * cos(tau * i / sides), tube * sin(tau * i / sides)) for i in range(sides + 1)],
            mat,
            tint,
            n,
            caps=False,
        )

    def build(self):
        mesh = bpy.data.meshes.new(self.name + ".Joinery")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = self.parent
        obj.location = blender_axes(self.offset)
        slots = list(dict.fromkeys(self.surface))
        for key in slots:
            mesh.materials.append(material(key))
        uv_map = mesh.uv_layers.new(name="Cut grain")
        for face, key, smooth in zip(mesh.polygons, self.surface, self.smooth):
            face.material_index = slots.index(key)
            face.use_smooth = bool(smooth)
            # Grain follows the long edge of each board. Stone and plaster keep
            # a consistent world-space projection across mortar seams.
            if key == "wood":
                v = [Vector(self.vertices[i]) for i in face.vertices]
                u = max((v[i] - v[i - 1] for i in range(len(v))), key=lambda a: a.length_squared)
                u.normalize()
            else:
                u = X if abs(face.normal.x) < 0.82 else Y
            v = face.normal.cross(u).normalized()
            for index in face.loop_indices:
                p = Vector(self.vertices[mesh.loops[index].vertex_index])
                uv_map.data[index].uv = (p.dot(u) / 1.6, p.dot(v) / 1.6)
        colour_layer = mesh.color_attributes.new(name="Patina", type="BYTE_COLOR", domain="POINT")
        mesh.color_attributes.active_color = colour_layer
        colour_layer.data.foreach_set("color", [c for rgb in self.finish for c in (*rgb, 1.0)])
        if self.edge:
            bevel = obj.modifiers.new("Gently worn arrises", "BEVEL")
            bevel.width = self.edge
            bevel.segments = 1
            bevel.harden_normals = True
            bevel.angle_limit = 0.72
            normal = obj.modifiers.new("Broad plane normals", "WEIGHTED_NORMAL")
            normal.keep_sharp = True
        return obj


def cavity_bake(objects, samples=24):
    """Bake finite-radius visibility and a warm ground bounce into vertex colour."""
    positions = []
    faces = []
    for obj in objects:
        if obj.type != "MESH":
            continue
        offset = len(positions)
        positions.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        faces.extend(tuple(i + offset for i in poly.vertices) for poly in obj.data.polygons)
    tree = BVHTree.FromPolygons(positions, faces)
    directions = []
    for i in range(samples):
        h = 1 - 2 * (i + 0.5) / samples
        r = sqrt(1 - h * h)
        directions.append(Vector((r * cos(i * 2.39996), r * sin(i * 2.39996), h)))
    for obj in objects:
        if obj.type != "MESH":
            continue
        data = obj.data.color_attributes["Patina"].data
        rgb = []
        for point, value in zip(obj.data.vertices, data):
            normal = (obj.matrix_world.to_3x3() @ point.normal).normalized()
            location = obj.matrix_world @ point.co + normal * 0.009
            weight = 0
            for direction in directions:
                cosine = direction.dot(normal)
                if cosine <= 0:
                    continue
                distance = tree.ray_cast(location, direction, 0.55)[3]
                if distance is not None:
                    weight += cosine * (1 - distance / 0.55) ** 0.7
            ao = max(0.5, 1 - weight * (2.25 / samples))
            warm = 0.055 * (1 - normal.z)
            rgb.extend(
                (
                    min(1, value.color[0] * (ao + warm)),
                    value.color[1] * ao,
                    value.color[2] * (ao - warm * 0.55),
                    1,
                )
            )
        data.foreach_set("color", rgb)

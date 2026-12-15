"""Hard-surface construction in metres. The shaft points up Z toward the lens in Three.js."""

from math import cos, pi, radians, sin, tau

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector as V

ZERO = (0, 0, 0)
Z = V((0, 0, 1))
TO_BLENDER = Matrix.Rotation(pi / 2, 3, "X")


def polar(r, a, z):
    """Azimuth runs clockwise from the top of the intake."""
    return V((r * sin(a), r * cos(a), z))


def assembly(parent, name, origin=ZERO):
    node = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(node)
    node.empty_display_type = "PLAIN_AXES"
    node.empty_display_size = 0.09
    node.parent = parent
    node.location = TO_BLENDER @ V(origin)
    return node


def ring(center, axis, radius, sides):
    x = axis.orthogonal().normalized()
    y = axis.cross(x)
    return [center + radius * (x * cos(tau * i / sides) + y * sin(tau * i / sides)) for i in range(sides)]


class Stock:
    """Group solids by assembly, keep UVs and hard edges, instance whole patterns."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.slots = []
        self.indices = []
        self.uv = {}
        self.bevels = {}

    def add(self, material, points, faces, bevel=0, uv=None):
        offset = len(self.vertices)
        self.vertices.extend(TO_BLENDER @ V(p) for p in points)
        if uv is not None:
            self.uv.update({offset + i: value for i, value in enumerate(uv)})
        if bevel:
            self.bevels.update(dict.fromkeys(range(offset, len(self.vertices)), bevel))
        names = material if isinstance(material, list) else [material] * len(faces)
        assert len(names) == len(faces)
        for name, face in zip(names, faces):
            if name not in self.slots:
                self.slots.append(name)
            self.faces.append(tuple(offset + i for i in face))
            self.indices.append(self.slots.index(name))

    def loft(self, material, rings, bevel=0, loop=False, uv=None):
        n, m = len(rings[0]), len(rings)
        assert all(len(row) == n for row in rings)
        faces = []
        for i in range(m if loop else m - 1):
            a, b = i * n, (i + 1) % m * n
            for j in range(n):
                k = (j + 1) % n
                faces.append((a + j, a + k, b + k, b + j))
        if not loop:
            faces += [tuple(reversed(range(n))), tuple(range((m - 1) * n, m * n))]
        self.add(material, [v for row in rings for v in row], faces, bevel, uv)

    def lathe(self, material, profile, steps=96, start=0, arc=tau, bevel=0):
        """Revolve a closed, non-self-intersecting (z, radius) outline. Cap partial arcs."""
        loop = abs(arc - tau) < 1e-6
        angles = [start + arc * i / steps for i in range(steps + int(not loop))]
        rows = [[polar(r, a, z) for z, r in profile] for a in angles]
        self.loft(material, rows, bevel, loop)

    def band(self, material, z, r, depth, inner, steps=96, start=0, arc=tau, bevel=0):
        a, b = z - depth / 2, z + depth / 2
        self.lathe(material, [(a, r), (b, r), (b, inner), (a, inner)], steps, start, arc, bevel)

    def sleeve(self, material, r, dz, z, thickness, angle, span, steps=8, bevel=0):
        self.band(material, z, r, dz, r - thickness, steps, angle - span / 2, span, bevel)

    def box(self, material, center, size, bevel=0, rotation=ZERO):
        x, y, z = V(size) / 2
        q, c = Euler(rotation).to_matrix(), V(center)
        self.loft(
            material,
            [[c + q @ V(p) for p in ((x, y, h), (-x, y, h), (-x, -y, h), (x, -y, h))] for h in (-z, z)],
            bevel,
        )

    def brick(self, material, r, angle, z, size, bevel=0):
        self.box(material, polar(r, angle, z), size, bevel, (0, 0, -angle))

    def beam(self, material, a, b, width, depth, bevel=0):
        a, b = V(a), V(b)
        self.box(material, (a + b) / 2, (width, depth, (a - b).length), bevel, (b - a).to_track_quat("Z", "Y").to_euler())

    def plate(self, material, profile, depth, bevel=0):
        d = V(depth) * 0.5
        self.loft(material, [[V(p) + side * d for p in profile] for side in (-1, 1)], bevel)

    def cylinder(self, material, a, b, r, sides=16, bevel=0, end=None):
        a, b = V(a), V(b)
        axis = (b - a).normalized()
        assert axis.length > 0
        self.loft(material, [ring(a, axis, r, sides), ring(b, axis, r if end is None else end, sides)], bevel)

    def stud(self, material, r, a, z, height=0.013, radius=0.012, sides=6, axial=False):
        base = polar(r, a, z)
        self.cylinder(material, base, base + height * (Z if axial else polar(1, a, 0)), radius, sides)

    def hose(self, material, path, r, sides=8, port=None):
        """Parallel-transport a round section through straight runs and formed elbows."""
        points = [V(path[0])]
        for a, b, c in zip(path, path[1:], path[2:]):
            a, b, c = V(a), V(b), V(c)
            setback = min(0.42 * (a - b).length, 0.42 * (b - c).length, 4 * r)
            p = b + setback * (a - b).normalized()
            q = b + setback * (c - b).normalized()
            for t in (0, 1 / 3, 2 / 3, 1):
                points.append((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q)
        points.append(V(path[-1]))
        previous = (points[1] - points[0]).normalized()
        x = previous.orthogonal().normalized()
        rings = []
        for i, p in enumerate(points):
            z = (points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]).normalized()
            x = previous.rotation_difference(z) @ x
            y = z.cross(x)
            rings.append([p + r * (x * cos(tau * k / sides) + y * sin(tau * k / sides)) for k in range(sides)])
            previous = z
        self.loft(material, rings)
        if port:
            for start, stop in ((path[0], path[1]), (path[-1], path[-2])):
                a, axis = V(start), (V(stop) - V(start)).normalized()
                self.cylinder(port, a, a + axis * 2.2 * r, r * 1.78, 6)
                self.cylinder(material, a + axis * 2.2 * r, a + axis * 3.3 * r, r * 1.34, sides)

    def finish(self, parent, name, angles=None, positions=None, weighted=False):
        """One editable mesh with linked instances. Runtime export compacts the arrays."""
        mesh = bpy.data.meshes.new(name)
        for slot in self.slots:
            mesh.materials.append(bpy.data.materials[slot])
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.polygons.foreach_set("material_index", self.indices)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.verts.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if self.bevels:
            assert not self.uv
            groups = {}
            for e in bm.edges:
                bevel = self.bevels.get(e.verts[0].index)
                if bevel and e.calc_face_angle(0) > 0.55:
                    groups.setdefault(bevel, []).append(e)
            for amount, edges in groups.items():
                bmesh.ops.bevel(
                    bm, geom=edges, offset=amount, segments=1, affect="EDGES",
                    clamp_overlap=True, loop_slide=True,
                )
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            # Bevel inserts equivalent faces in a variable order. Cycles samples
            # and Meshopt indices depend on that order, so stabilize it first.
            bm.verts.index_update()
            ordered = sorted(bm.faces, key=lambda f: tuple(v.index for v in f.verts))
            for i, face in enumerate(ordered):
                face.index = i
            bm.faces.sort()
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = e.calc_face_angle(0) < (radians(68) if self.bevels else radians(46))
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        layer = mesh.uv_layers.new(name="Machining")
        for f in mesh.polygons:
            axis = max(range(3), key=lambda k: abs(f.normal[k]))
            for i in f.loop_indices:
                j = mesh.loops[i].vertex_index
                p = mesh.vertices[j].co
                layer.data[i].uv = self.uv.get(j, (p[(axis + 1) % 3], p[(axis + 2) % 3]))
        instances = list(angles) if angles is not None else [0] * (len(positions) if positions else 1)
        if len(instances) > 1:
            parent = assembly(parent, name + "Array")
        result = []
        for i, angle in enumerate(instances):
            obj = bpy.data.objects.new(name, mesh)
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = parent
            obj.rotation_euler.y = angle
            if positions:
                obj.location = TO_BLENDER @ V(positions[i])
            if weighted and len(instances) == 1:
                mod = obj.modifiers.new("Bevel reflections", "WEIGHTED_NORMAL")
                mod.keep_sharp = True
                mod.weight = 45
            result.append(obj)
        return result

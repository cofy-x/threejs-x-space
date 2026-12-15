"""Blender hard-surface primitives. Author in Y-up millimeters, pass a unit scale."""

from math import cos, hypot, pi, sin, tau

import bpy
import numpy as np
from mathutils import Matrix, Vector, geometry


AXES = {
    "x": Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))),
    "y": Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0))),
    "z": Matrix.Identity(3),
}


def xyz(p, scale):
    return Vector((p[0] * scale, -p[2] * scale, p[1] * scale))


def along(axis):
    if isinstance(axis, str):
        return AXES[axis]
    if isinstance(axis, Matrix):
        return axis
    return Vector(axis).to_track_quat('Z', 'Y').to_matrix()


def rz(angle):
    return Matrix.Rotation(angle, 3, "Z")


def circle(x, y, radius, n=24, offset=0):
    return [(x + radius * cos(offset + i * tau / n), y + radius * sin(offset + i * tau / n))
            for i in range(n)]


def rect(width, height, corner=0, steps=3, x=0, y=0):
    if not corner:
        return [(x + a * width / 2, y + b * height / 2) for a, b in [(1, 1), (-1, 1), (-1, -1), (1, -1)]]
    rx = width / 2 - corner
    ry = height / 2 - corner
    points = []
    for quadrant, (a, b) in enumerate([(rx, ry), (-rx, ry), (-rx, -ry), (rx, -ry)]):
        for i in range(steps + 1):
            angle = (quadrant + i / steps) * pi / 2
            point = (x + a + corner * cos(angle), y + b + corner * sin(angle))
            if not points or hypot(points[-1][0] - point[0], points[-1][1] - point[1]) > 1e-5:
                points.append(point)
    if hypot(points[0][0] - points[-1][0], points[0][1] - points[-1][1]) < 1e-5:
        points.pop()
    return points


def rotate(points, a):
    return [(cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y) for x, y in points]


def orient(points, reverse):
    # Outer contour counterclockwise. Windows run the other way.
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(points[-1:] + points[:-1], points))
    return list(reversed(points)) if (area < 0) != reverse else points


def inset(points, delta):
    if not delta:
        return points
    result = []
    for i, p in enumerate(points):
        u = Vector(p) - Vector(points[i - 1])
        v = Vector(points[(i + 1) % len(points)]) - Vector(p)
        u.normalize()
        v.normalize()
        offset = (u + v) * (delta / (1 + u.dot(v)))
        result.append((p[0] - offset.y, p[1] + offset.x))
    return result


def bezier(*points, steps=16):
    """A chain of cubic spans. Adjacent spans share a knot."""
    path = []
    for i in range(0, len(points) - 1, 3):
        p, a, b, q = [Vector(v) for v in points[i:i+4]]
        for j in range(steps):
            t = j / steps
            path.append(p * (1-t)**3 + a * (3 * (1-t)**2 * t) + b * (3 * (1-t) * t*t) + q * t**3)
    return path + [Vector(points[-1])]


def rounded_route(points, radius, steps=8):
    """Bend a polyline with quadratic spans, retaining its straight sections."""
    pts = [Vector(p) for p in points]
    out = [pts[0]]
    for a, p, b in zip(pts, pts[1:], pts[2:]):
        r = min(radius, (p-a).length * 0.48, (b-p).length * 0.48)
        x = p + (a-p).normalized() * r
        y = p + (b-p).normalized() * r
        for i in range(steps + 1):
            t = i / steps
            out.append(x * (1-t)**2 + p * (2 * t * (1-t)) + y * t**2)
    return out + [pts[-1]]


class Mesh:
    """A named, independently editable part. Keep UV seams on the loop domain."""

    def __init__(self, name, *, scale):
        self.scale = scale
        self.name = name
        self.vertices = []
        self.faces = []
        self.slots = {}
        self.materials = []
        self.uv = []
        self.data = None

    def vertex(self, point):
        self.vertices.append(xyz(point, self.scale))
        return len(self.vertices) - 1

    def face(self, mat, ids, uv):
        self.faces.append(ids)
        self.materials.append(self.slots.setdefault(mat, len(self.slots)))
        self.uv.extend(uv)

    def stitch(self, mat, lower, upper, circumference, start, end):
        n = max(len(lower), len(upper))
        for i in range(n):
            j = (i + 1) % n
            u = circumference * i / n
            v = circumference * (i + 1) / n
            if len(lower) == 1:
                self.face(mat, (lower[0], upper[j], upper[i]), (((u+v)/2, start), (v, end), (u, end)))
            elif len(upper) == 1:
                self.face(mat, (lower[i], lower[j], upper[0]), ((u, start), (v, start), ((u+v)/2, end)))
            else:
                self.face(mat, (lower[i], lower[j], upper[j], upper[i]),
                          ((u, start), (v, start), (v, end), (u, end)))

    def turn(self, mat, center, profile, axis="z", n=36, offset=0):
        """Revolve a closed radius/axial profile. Outside runs from back to front."""
        position = Vector(center)
        basis = along(axis)
        unit = circle(0, 0, 1, n, offset)
        rows = []
        for radius, z in profile:
            if radius == 0:
                rows.append([self.vertex(position + basis @ Vector((0, 0, z)))])
            else:
                rows.append([self.vertex(position + basis @ Vector((radius*x, radius*y, z))) for x, y in unit])
        circumference = max(p[0] for p in profile) * tau
        v = 0
        for i, a in enumerate(profile):
            j = (i + 1) % len(rows)
            b = profile[j]
            if a[0] or b[0]:
                next_v = v + hypot(b[0] - a[0], b[1] - a[1])
                mark = len(self.uv)
                self.stitch(mat, rows[i], rows[j], circumference, v, next_v)
                if a[1] == b[1]:
                    # A circular fan needs planar UVs. Cylindrical coordinates
                    # pinch the tangent at the axis on a machined flat face.
                    indices = {k: (radius*x, radius*y)
                               for row, radius in ((rows[i], a[0]), (rows[j], b[0]))
                               for k, (x, y) in zip(row, unit)}
                    self.uv[mark:] = [indices[k] for face in self.faces[-n:] for k in face]
                v = next_v

    def tube(self, mat, center, radius, length, axis="z", *, hole=0, bevel=0, n=24, offset=0):
        d = length / 2
        c = min(bevel, d * 0.92, (radius - hole) * 0.45)
        if c:
            profile = [(radius-c, -d), (radius, -d+c), (radius, d-c), (radius-c, d)]
            if hole:
                profile += [(hole+c, d), (hole, d-c), (hole, -d+c), (hole+c, -d)]
            else:
                profile += [(0, d), (0, -d)]
        else:
            profile = [(radius, -d), (radius, d), (hole, d), (hole, -d)]
        self.turn(mat, center, profile, axis, n, offset)

    def sweep(self, mat, path, radius, n=12, *, bore=0):
        """Parallel-transport a circular section along a three-dimensional bend."""
        points = [Vector(p) for p in path]
        normals = [(points[min(i+1, len(path)-1)] - points[max(0, i-1)]).normalized()
                   for i in range(len(points))]
        u = normals[0].orthogonal().normalized()
        rows = []
        sections = []
        xy = circle(0, 0, 1, n)
        for i, tangent in enumerate(normals):
            if i:
                u = normals[i-1].rotation_difference(tangent) @ u
            v = tangent.cross(u)
            sections.append([u*x + v*y for x, y in xy])
        indices = list(range(len(path))) + ([*reversed(range(len(path)))] if bore else [len(path)-1, 0])
        for j, i in enumerate(indices):
            r = radius if j < len(path) else bore
            rows.append([self.vertex(points[i] + r * axis) for axis in sections[i]]
                        if r else [self.vertex(points[i])])
        v = 0
        for i, a in enumerate(indices):
            j = (i+1) % len(indices)
            b = indices[j]
            if len(rows[i]) == len(rows[j]) == 1:
                continue
            next_v = v + ((points[a] - points[b]).length if a != b else radius - bore)
            self.stitch(mat, rows[i], rows[j], tau*radius, v, next_v)
            v = next_v

    def plate(self, mat, center, contour, depth, axis="z", *, holes=(), bevel=0):
        """Solid plate, bevels on both lips and real through holes."""
        base = Vector(center)
        basis = along(axis)
        outlines = [orient(c, i != 0) for i, c in enumerate([contour, *holes])]
        d = depth / 2
        b = min(bevel, d * .95)
        layers = [(-d, b), (-d+b, 0), (d-b, 0), (d, b)] if b else [(-d, 0), (d, 0)]
        ends = [[], []]
        flat = []
        for outline in outlines:
            length = sum(hypot(p[0]-q[0], p[1]-q[1]) for p, q in zip(outline[-1:]+outline[:-1], outline))
            rows = []
            for j, (z, step) in enumerate(layers):
                loop = inset(outline, step)
                ids = [self.vertex(base + basis @ Vector((x, y, z))) for x, y in loop]
                if not j:
                    flat.append([Vector(p) for p in loop])
                    ends[0].extend(ids)
                if j == len(layers) - 1:
                    ends[1].extend(ids)
                if j:
                    self.stitch(mat, rows[-1], ids, length, layers[j-1][0], z)
                rows.append(ids)
        uv = [tuple(p) for c in flat for p in c]
        # Preserve every rim edge even for long, collinear rows of bores.
        contours = []
        start = 0
        for i, loop in enumerate(flat):
            outline = list(range(start, start + len(loop)))
            contours.append(outline[::-1] if i else outline)
            start += len(loop)
        _, _, triangles, ids, _, owners = geometry.delaunay_2d_cdt(
            [Vector(p) for p in uv], [], contours, 1, .00001)
        if len(ids) != len(uv) or not all(len(c) == 1 for c in ids):
            raise ValueError(f"Intersecting wall on {self.name}")
        for face, region in zip(triangles, owners):
            if region != [0]:
                continue
            tri = [ids[j][0] for j in face]
            for i, order in enumerate((tri[::-1], tri)):
                self.face(mat, tuple(ends[i][k] for k in order), tuple(uv[k] for k in order))

    def block(self, mat, center, size, corner=1, bevel=.4, steps=2, axis="z"):
        x, y, z = size
        self.plate(mat, center, rect(x, y, min(corner, x/2, y/2), steps), z, axis, bevel=bevel)

    def bolt(self, center, radius=4.3, axis="z", *, mat="Bright", head=True, washer=True):
        p = Vector(center)
        basis = along(axis)
        normal = basis.col[2]
        if washer:
            self.tube("Steel", p + normal * (.08 * radius), radius * 1.24, radius * .19, basis, n=12)
        if head:
            self.turn(mat, p, [(radius, .14*radius), (radius, .85*radius), (.83*radius, radius),
                               (.46*radius, radius), (.46*radius, .55*radius), (0, .55*radius), (0, .14*radius)],
                      basis, n=6)
        else:
            self.tube(mat, p + normal * radius * .52, radius, radius * .82, basis, n=6, bevel=radius * .09)

    def bake(self):
        if self.data:
            return self.data
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.vertices, [], self.faces, shade_flat=False)
        for mat in self.slots:
            data.materials.append(bpy.data.materials[mat])
        data.polygons.foreach_set("material_index", np.array(self.materials, dtype=np.int32))
        data.set_sharp_from_angle(angle=0.71)
        layer = data.uv_layers.new(name="Toolpath")
        layer.uv.foreach_set("vector", np.asarray(self.uv, dtype=np.float32).ravel() / 80)
        data.update()
        self.data = data
        self.vertices.clear()
        self.faces.clear()
        self.uv.clear()
        return data


def attach(parent, name, mesh=None, pos=(0, 0, 0), rot=0, *, scale):
    obj = bpy.data.objects.new(name, mesh.bake() if mesh else None)
    bpy.context.scene.collection.objects.link(obj)
    if not mesh:
        obj.empty_display_size = .12
    obj.parent = parent
    obj.location = xyz(pos, scale)
    obj.rotation_euler[1] = -rot
    return obj


def drive(obj, channel, axis, law):
    curve = obj.driver_add(channel, axis)
    curve.driver.type = 'SCRIPTED'
    curve.driver.expression = law

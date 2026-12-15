"""Small-scale watchmaking operations. Dimensions in centimetres, dial facing +Z."""

from math import cos, sin, tau
import json
from pathlib import Path

import bpy
from mathutils import Vector
import shapely as sh
from shapely.affinity import rotate, translate
from shapely.geometry import Polygon, Point, LineString, box


TRAIN = json.loads((Path(__file__).resolve().parents[2] / "src/pieces/tourbillon/train.json").read_text())
AXES = {key: tuple(value) for key, value in TRAIN["axes"].items()}
groups = {}
origin = (0, 0)


def polar(radius, angle, center=origin):
    return center[0] + radius * cos(angle), center[1] + radius * sin(angle)


def disk(center, radius, n=48):
    return Point(center).buffer(radius, quad_segs=n // 4)


def sector(center, inner, outer, a, b, n=36):
    return Polygon([polar(r, a + (b - a) * i / n, center)
                    for r, seq in ((inner, range(n, -1, -1)), (outer, range(n + 1)))
                    for i in seq])


def bezier(a, b, c, d, n=18):
    return [tuple((1 - t) ** 3 * i + 3 * t * (1 - t) ** 2 * j
                  + 3 * t * t * (1 - t) * k + t ** 3 * l
                  for i, j, k, l in zip(a, b, c, d))
            for t in (step / n for step in range(n + 1))]


def path(*segments):
    """Join straight edges and cubic curves."""
    points = [segments[0]]
    for part in segments[1:]:
        if len(part) == 3:
            points.extend(bezier(points[-1], *part)[1:])
        else:
            points.append(part)
    return points


def stroke(points, width, n=6, cap="round"):
    return LineString(points).buffer(width / 2, quad_segs=n, cap_style=cap)


def round_corners(shape, radius, n=4):
    return shape.buffer(radius, quad_segs=n).buffer(-2 * radius, quad_segs=n).buffer(radius, quad_segs=n)


def turn(shape, angle, center=origin):
    return rotate(shape, angle, origin=center, use_radians=True)


def group(name, xy=None, parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "CIRCLE"
    obj.empty_display_size = .075
    obj.location = (*(xy if xy is not None else AXES.get(name, origin)), 0)
    if parent:
        obj.parent = groups[parent]
    bpy.context.scene.collection.objects.link(obj)
    groups[name] = obj
    return obj


def mesh(parent, name, material, vertices, faces, *, sharp=.65, uv=None):
    """Create a closed part. Material may be a string or a per-face list."""
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces, shade_flat=False)
    data.update()
    if isinstance(material, str):
        data.materials.append(bpy.data.materials[material])
    else:
        names = list(dict.fromkeys(material))
        for value in names:
            data.materials.append(bpy.data.materials[value])
        data.polygons.foreach_set("material_index", [names.index(value) for value in material])
    if sharp is not None:
        data.set_sharp_from_angle(angle=sharp)
    surface = data.uv_layers.new(name="Machining")
    # Broad surfaces take the same planar projection across adjacent bridges.
    # Side walls use the dominant face plane, or explicit strip UVs on the strap.
    coordinates = []
    for poly in data.polygons:
        if uv is not None:
            for vertex in poly.vertices:
                coordinates.extend(uv[vertex])
        else:
            major = max(range(3), key=lambda i: abs(poly.normal[i]))
            a, b = ((1, 2), (0, 2), (0, 1))[major]
            for vertex in poly.vertices:
                p = vertices[vertex]
                coordinates.extend((p[a] + .5, p[b] + .5))
    surface.data.foreach_set("uv", coordinates)
    obj = bpy.data.objects.new(name, data)
    obj.parent = groups[parent]
    bpy.context.scene.collection.objects.link(obj)
    return obj


def plate(parent, name, face, shape, z0, z1, bevel=0, edge=None, *, back=None):
    """Mill through a profile and its apertures, then cut a 45° polished edge.

    Both bevel lips are triangulated as the footprint minus an inward offset.
    This keeps curved shoulders, pierced wheels and tiny tooth corners watertight.
    """
    assert z1 > z0 and z1 - z0 > 2 * bevel, (name, z0, z1, bevel)
    base = sh.orient_polygons(sh.set_precision(shape, .000001))
    if not base.is_valid or base.is_empty:
        raise ValueError(f"{name}: {sh.is_valid_reason(base)}")
    if bevel:
        cap = sh.set_precision(base.buffer(-bevel, join_style="mitre", mitre_limit=3), .000001)
        if cap.is_empty:
            raise ValueError(f"{name} lacks space for its {bevel} bevel")
        lip = base - cap
    else:
        cap = base
        lip = None
    vertices, faces, finishes = [], [], []
    index = {}
    boundary = set()

    def vertex(p, z):
        key = (*p, z)
        if key not in index:
            index[key] = len(vertices)
            vertices.append(key)
        return index[key]

    for fragment in sh.get_parts(base):
        for loop in (fragment.exterior, *fragment.interiors):
            coords = list(loop.coords)
            boundary.update(coords)
            for p, q in zip(coords[:-1], coords[1:]):
                faces.append((vertex(p, z0 + bevel), vertex(q, z0 + bevel),
                              vertex(q, z1 - bevel), vertex(p, z1 - bevel)))
                finishes.append(edge or face)

    for shape2, is_lip in ((cap, False), (lip, True)):
        if shape2 is None:
            continue
        polygons = sh.orient_polygons(sh.constrained_delaunay_triangles(shape2))
        for tri in sh.get_parts(polygons):
            coords = list(tri.exterior.coords)[:3]
            faces.append(tuple(vertex(p, z1 - (bevel if is_lip and p in boundary else 0)) for p in coords))
            faces.append(tuple(vertex(p, z0 + (bevel if is_lip and p in boundary else 0)) for p in reversed(coords)))
            finishes.extend((edge or face, edge or face) if is_lip else (face, back or face))
    return mesh(parent, name, finishes, vertices, faces, sharp=.58)


def lathe(parent, name, material, profile, n=64, *, center=origin, axis="Z",
          offset=0, pattern=None, sharp=.65):
    """Revolve a closed counterclockwise meridional profile, with optional fluting."""
    vertices, rings, faces, finishes = [], [], [], []
    for i, (r, z) in enumerate(profile):
        row = []
        for j in range(1 if r == 0 else n):
            angle = offset + tau * j / n
            radius = pattern(i, j, r, angle) if pattern else r
            a, b = polar(radius, angle, center)
            row.append(len(vertices))
            vertices.append((a, b, z) if axis == "Z" else (z, a, b))
        rings.append(row * n if r == 0 else row)
    for i, (a, b) in enumerate(zip(rings, rings[1:] + rings[:1])):
        for j in range(n):
            quad = tuple(dict.fromkeys((a[j-1], a[j], b[j], b[j-1])))
            if len(quad) >= 3:
                faces.append(quad)
                finishes.append(material if isinstance(material, str) else material[i])
    return mesh(parent, name, finishes, vertices, faces, sharp=sharp)


def ring(parent, name, material, center, inner, outer, z0, z1, bevel=0, n=48, axis="Z"):
    assert outer > inner and min(outer - inner, z1 - z0) > 2 * bevel, (name, inner, outer, z0, z1, bevel)
    if bevel:
        profile = [(outer - bevel, z0), (outer, z0 + bevel), (outer, z1 - bevel), (outer - bevel, z1)]
        if inner:
            profile.extend([(inner + bevel, z1), (inner, z1 - bevel), (inner, z0 + bevel), (inner + bevel, z0)])
        else:
            profile.extend([(0, z1), (0, z0)])
    else:
        profile = [(outer, z0), (outer, z1), (inner, z1), (inner, z0)]
    return lathe(parent, name, material, profile, n, center=center, axis=axis)


def tube(parent, name, material, points, radius, n=8):
    vertices, faces = [], []
    points = [Vector(p) for p in points]
    u = None
    for i, point in enumerate(points):
        tangent = (points[min(len(points)-1, i+1)] - points[max(0, i-1)]).normalized()
        u = tangent.orthogonal().normalized() if u is None else (u - u.dot(tangent) * tangent).normalized()
        v = tangent.cross(u)
        for j in range(n):
            angle = tau * j / n
            vertices.append(tuple(point + radius * (u * cos(angle) + v * sin(angle))))
            if i:
                offset = (i-1) * n
                a, b = offset + (j-1) % n, offset + j
                faces.append((a, b, b+n, a+n))
    faces.extend([tuple(range(n-1, -1, -1)), tuple(range(len(vertices)-n, len(vertices)))])
    return mesh(parent, name, material, vertices, faces, sharp=1.2)


def screw(parent, center, z, r=.04, angle=.2, side=1, color="Blue"):
    """A foundation, a flat-bottomed slot and two bevelled cap lands."""
    h = .28 * r
    low, high = sorted((z, z + side * h))
    ring(parent, "Countersink", "Black", center, 0, r * 1.09, low, high, r * .08, 24)
    slot = disk(origin, r, 24) - box(-r * 1.2, -.105*r, r * 1.2, .105*r)
    low, high = sorted((z + side*h, z + side*h*2))
    plate(parent, "Slotted screw", color, translate(turn(slot, angle), *center),
          low, high, bevel=.082 * r, edge=color)


def jewel(parent, center, z, r=.045, side=1, cap=False, n=32):
    """A sink, a rose chaton, and a ruby with an oil well around its steel pivot."""
    def turned(name, finish, rows):
        profile = [(x*r, z + y*r*side) for x, y in rows]
        lathe(parent, name, finish, profile[::side], n, center=center)
    turned("Brilliant cut sink", "Mirror", [(1.54, -.3), (1.54, .05), (1.48, .15),
                                         (1.23, -.015), (1.05, -.015), (1.05, -.3)])
    turned("Gold chaton", "Gilt", [(1.23, -.28), (1.23, .08), (1.12, .2), (1.03, .2),
                                   (.95, .13), (.95, -.28)])
    turned("Ruby bearing", "Corundum", [(1, -.38), (1, .1), (.94, .20), (.85, .248), (.62, .27),
                                         (.49, .235), (.28, .08), (.21, .08), (.21, -.38)])
    turned("Polished pivot", "Mirror", [(.207, -.42), (.207, .09), (.154, .145), (0, .145), (0, -.42)])
    if cap:
        turned("Cap jewel", "Corundum", [(.73, .275), (.73, .351), (.62, .435),
                                          (.37, .456), (0, .456), (0, .275)])

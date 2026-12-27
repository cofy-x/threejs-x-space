"""Sculpt, paint, pack and export the original Octo character in Blender 5.2.

Run in a separate background process. See docs/blender/README.md for commands.
The geometry recipe uses the browser's Y-up, +Z-facing coordinate system.
"""

import argparse
import heapq
import math
import os
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

# Permit invoking Blender from any directory.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from octo_pigment import bake_iris, bake_skin, mix, paint, smooth  # noqa: E402

PIVOT = np.array((0, 0.76, 0))
XFORM = np.array(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
EYE_RADIUS = 0.313
EYES = (
    ("EyeLeft", np.array((-0.524, 1.498, 0.493)), np.array((-0.415, -0.166, 0.895))),
    ("EyeRight", np.array((0.43, 1.625, 0.492)), np.array((0.376, -0.188, 0.907))),
)
TWO_PI = math.tau
FUNNEL_ROOT = np.array((-0.417, 1.071, -0.421))


def unit(v):
    return v / np.linalg.norm(v)


def frame(axis):
    forward = unit(axis)
    right = unit(np.cross((0, 1, 0), forward))
    return np.array((right, np.cross(forward, right), forward))


def empty(name, parent=None, position=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = np.asarray(position) @ XFORM
    obj.empty_display_size = 0.065
    return obj


def rings(name, rows, parent, center=PIVOT):
    """Join cross-sections, oriented around the array's first axis."""
    count, segments = len(rows), len(rows[0])
    points = np.asarray(rows).reshape((-1, 3))
    quads = []
    for i in range(count - 1):
        for j in range(segments):
            a, b = i * segments + j, i * segments + (j + 1) % segments
            quads.append((a, b, b + segments, a + segments))
    quads.extend((tuple(reversed(range(segments))), tuple(range((count - 1) * segments, count * segments))))
    data = bpy.data.meshes.new(name)
    data.from_pydata((points - center) @ XFORM, [], quads)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def curve(profile, steps=4):
    """Interpolate a list of sections along a nonuniform sculpting profile."""
    result = []
    points = [np.array(v) for v in (profile[0], *profile, profile[-1])]
    for a, b, c, d in zip(points, points[1:], points[2:], points[3:]):
        for t in np.arange(steps) / steps:
            result.append(
                b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))
            )
    result.append(points[-1])
    return result


def main_forms(mantle):
    # A single sweep from the collar to the soft, off-axis apex. Each
    # section specifies height, radii and the center in the horizontal plane.
    profile = [
        (0.363, 0.32, 0.30, 0, -0.03),
        (0.405, 0.54, 0.51, 0, -0.035),
        (0.48, 0.632, 0.60, 0, -0.014),
        (0.6, 0.621, 0.627, 0, 0.012),
        (0.73, 0.59, 0.592, 0, 0.015),
        (0.875, 0.565, 0.562, -0.01, 0.022),
        (0.995, 0.619, 0.607, -0.034, -0.021),
        (1.14, 0.769, 0.772, -0.068, -0.103),
        (1.37, 0.897, 0.907, -0.095, -0.189),
        (1.64, 0.97, 0.998, -0.13, -0.257),
        (1.89, 0.938, 0.978, -0.155, -0.303),
        (2.125, 0.834, 0.885, -0.191, -0.327),
        (2.309, 0.672, 0.719, -0.217, -0.349),
        (2.448, 0.477, 0.513, -0.228, -0.363),
        (2.531, 0.269, 0.289, -0.238, -0.369),
        (2.557, 0.125, 0.131, -0.241, -0.373),
        (2.564, 0.026, 0.027, -0.243, -0.374),
    ]
    t = np.arange(144) * TWO_PI / 144
    rows = []
    for y, rx, rz, cx, cz in curve(profile):
        # The gentle tilt continues the line through the two eye centers.
        lobe = np.exp(-((y - 0.536) / 0.204) ** 2) * (0.03 - 0.035 * np.cos(8 * t))
        x = cx + (rx + lobe) * np.sin(t)
        z = cz + (rz + lobe) * np.cos(t)
        tilt = smooth(0.84, 1.41, y) * (1 - smooth(1.79, 2.56, y))
        height = y + tilt * (0.127 * (x - cx) - 0.036 * (z - cz))
        rows.append(np.stack((x, height, z), axis=1))
    return rings("OctoSkin", rows, mantle)


def shoulders(mantle):
    """Continue each arm's dorsal ridge up into the collar."""
    # Center and radius along the first few sections of each arm. The two
    # high shoulders turn outwards around the cube. The others fan down to
    # the sand. Ends taper inside the moving arm, clear of its first cups.
    left = [
        (-0.094, 0.809, 0.276, 0.308),
        (-0.153, 0.733, 0.388, 0.302),
        (-0.196, 0.68, 0.453, 0.269),
        (-0.267, 0.632, 0.53, 0.243),
        (-0.36, 0.592, 0.61, 0.194),
        (-0.433, 0.574, 0.667, 0.135),
    ]
    right = [
        (0.094, 0.809, 0.276, 0.308),
        (0.153, 0.732, 0.38, 0.302),
        (0.196, 0.685, 0.445, 0.269),
        (0.271, 0.656, 0.502, 0.243),
        (0.393, 0.65, 0.55, 0.191),
        (0.465, 0.644, 0.576, 0.136),
    ]
    anchors = [
        [
            (0.292, 0.723, 0.134, 0.303),
            (0.366, 0.646, 0.183, 0.3),
            (0.452, 0.532, 0.226, 0.284),
            (0.541, 0.426, 0.268, 0.252),
            (0.631, 0.312, 0.324, 0.197),
            (0.705, 0.237, 0.38, 0.127),
        ],
        [
            (0.296, 0.716, -0.102, 0.28),
            (0.404, 0.613, -0.145, 0.283),
            (0.507, 0.49, -0.166, 0.265),
            (0.616, 0.367, -0.168, 0.232),
            (0.741, 0.284, -0.147, 0.175),
            (0.831, 0.227, -0.115, 0.104),
        ],
        [
            (0.16, 0.712, -0.28, 0.28),
            (0.21, 0.638, -0.367, 0.277),
            (0.255, 0.541, -0.446, 0.258),
            (0.304, 0.47, -0.523, 0.232),
            (0.357, 0.407, -0.603, 0.189),
            (0.418, 0.353, -0.683, 0.126),
        ],
    ]
    t = np.arange(36) * TWO_PI / 36
    profiles = [np.asarray(left), np.asarray(right)]
    for profile in anchors:
        profiles.extend(np.asarray(profile) * [s, 1, 1, 1] for s in (-1, 1))
    for profile in profiles:
        spline = np.array(curve(profile))
        rows = []
        for (x, y, z, r), axis in zip(spline, np.gradient(spline[:, :3], axis=0)):
            local = np.stack((r * np.cos(t), r * np.sin(t), np.zeros_like(t)), axis=1)
            rows.append((x, y, z) + local @ frame(axis))
        rings("Arm ridge", rows, mantle)


def eyelid(mantle, center, forward, side):
    # A narrow turned-in lip in contact with the sphere, followed by a
    # broad transition into the cheek. Keep a little more tissue above.
    axes = frame(forward)
    sections = [
        (0.122, 0.122, 0.045),
        (0.205, 0.192, 0.111),
        (0.24, 0.229, 0.168),
        (0.26, 0.249, 0.187),
        (0.281, 0.269, 0.188),
        (0.314, 0.302, 0.166),
        (0.369, 0.35, 0.09),
        (0.435, 0.414, -0.037),
        (0.453, 0.436, -0.148),
        (0.355, 0.352, -0.273),
        (0.195, 0.198, -0.32),
    ]
    t = np.arange(112) * TWO_PI / 112
    c, s = np.cos(t), np.sin(t)
    rows = []
    for rx, ry, z in curve(sections):
        outer = smooth(0.268, 0.45, rx)
        x = rx * c * (1 - 0.025 * s) - 0.026 * outer * side
        y = ry * s + 0.01 * c - 0.036 * outer * np.maximum(-s, 0)
        depth = z + 0.015 * s * s + 0.009 * s - outer * 0.048 * side * c
        rows.append(center + np.stack((x, y, depth), axis=1) @ axes)
    rings("Soft orbital rim", rows, mantle)


FUNNEL_AXES = frame(np.array((-0.683, -0.72, 0.112)))


def funnel(mantle):
    # A single siphon tucked into the crease at the left side of the mantle.
    # Continue around the lip into its lumen, well below the closing edge.
    t = np.arange(52) * TWO_PI / 52
    rows = []
    for z, rx, ry in curve(
        [
            (-0.117, 0.112, 0.082),
            (-0.04, 0.155, 0.131),
            (0.048, 0.153, 0.139),
            (0.121, 0.139, 0.115),
            (0.176, 0.11, 0.097),
            (0.214, 0.097, 0.078),
            (0.235, 0.088, 0.058),
            (0.246, 0.078, 0.045),
            (0.246, 0.067, 0.032),
            (0.22, 0.058, 0.019),
            (0.164, 0.064, 0.037),
            (0.106, 0.088, 0.041),
            (0.069, 0.059, 0.028),
        ]
    ):
        x = rx * np.cos(t)
        y = ry * np.sin(t) - x * 0.25 + 0.004 * np.sin(3 * t)
        # Turn the opening under the sheltering fold.
        x -= 0.024 * smooth(0.04, 0.233, z)
        local = np.stack((x, y, z + 0.007 * np.sin(t + 1.4)), axis=1)
        rows.append(FUNNEL_ROOT + local @ FUNNEL_AXES)
    rings("Siphon", rows, mantle)


def siphon_mask(points):
    x, y, z = ((points - FUNNEL_ROOT) @ FUNNEL_AXES.T).T
    radius = np.hypot(x + 0.024 * smooth(0.04, 0.233, z), 1.07 * (y + 0.25 * x))
    mask = smooth(0.052, 0.153, z) * (1 - smooth(0.138, 0.168, radius))
    return mask, x, y, z


def sculpt(body, stage):
    # Merge the flared collar, mantle, siphon and orbital rims. Smoothing
    # softens the cheek transitions before reducing the triangle count.
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.parent == body.parent:
            o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.data.remesh_voxel_size = 0.018 if stage == "blockout" else 0.0085
    bpy.ops.object.voxel_remesh()
    smooth_pass(body, 11 if stage == "blockout" else 46, 0.62)
    budget = 30000 if stage == "blockout" else 68000
    # The freckles need more samples than the smooth crown around them.
    # Protect this small patch when decimating, then discard the mask.
    x, y, z = coords(body).T
    keep = (x < -0.44) & (y > 1.85) & (y < 2.21) & (z > -0.45)
    detail = body.vertex_groups.new(name="Flank pigment")
    detail.add(np.flatnonzero(keep).tolist(), 1, "REPLACE")
    modifier = body.modifiers.new("Retain high curvature", "DECIMATE")
    modifier.vertex_group = detail.name
    modifier.invert_vertex_group = True
    modifier.vertex_group_factor = 16
    modifier.ratio = min(1, budget / (len(body.data.polygons) * 2))
    modifier.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    body.vertex_groups.remove(body.vertex_groups["Flank pigment"])
    for face in body.data.polygons:
        face.use_smooth = True
    body.data.update()


def smooth_pass(obj, count, factor):
    modifier = obj.modifiers.new("Soften transitions", "SMOOTH")
    modifier.factor = factor
    modifier.iterations = count
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def coords(obj):
    p = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get("co", p)
    return p.reshape((-1, 3)) @ XFORM.T + PIVOT


def skin_uv(body):
    data = body.data
    layers = data.uv_layers
    for layer in list(layers):
        layers.remove(layer)
    layers.new(name="SkinUV")
    # Cut the UV seam along the hidden back from collar to crown. A single
    # connected island preserves the pattern across the eyes and forehead.
    p = coords(body)
    a = np.argmin(np.linalg.norm(p - [0, 0.385, 0.12], axis=1))
    b = np.argmin(np.linalg.norm(p - [-0.243, 2.56, -0.37], axis=1))
    edges = np.empty(2 * len(data.edges), np.int32)
    data.edges.foreach_get("vertices", edges)
    edges = edges.reshape((-1, 2))
    mid = p[edges].mean(axis=1)
    length = np.linalg.norm(p[edges[:, 1]] - p[edges[:, 0]], axis=1)
    penalty = 8 * np.abs(mid[:, 0] + 0.14 * mid[:, 1]) + 10 * np.maximum(mid[:, 2], 0)
    graph = [[] for _ in p]
    for i, ((u, v), cost) in enumerate(zip(edges, length * (1 + penalty))):
        graph[u].append((v, cost, i))
        graph[v].append((u, cost, i))
    distances = np.full(len(p), np.inf)
    distances[a] = 0
    queue = [(0, a)]
    paths = {}
    while queue:
        d, u = heapq.heappop(queue)
        if u == b:
            break
        if d > distances[u]:
            continue
        for v, cost, i in graph[u]:
            if d + cost < distances[v]:
                paths[v] = (u, i)
                distances[v] = d + cost
                heapq.heappush(queue, (d + cost, v))
    while b != a:
        b, i = paths[b]
        data.edges[i].use_seam = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="CONFORMAL", margin=0.0001)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = layers.active
    tex = np.empty(2 * len(data.loops), np.float32)
    uv.data.foreach_get("uv", tex)
    tex = tex.reshape((-1, 2))
    tris = np.array([poly.loop_indices[:] for poly in data.polygons])
    a, b, c = tex[tris].transpose(1, 0, 2)
    area = abs((b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]).sum() * 0.5
    scale = np.sqrt(sum(poly.area for poly in data.polygons) / max(0.001, area))
    uv.data.foreach_set("uv", np.ascontiguousarray(tex * scale, dtype=np.float32).ravel())


def inhale(body):
    body.shape_key_add(name="Basis")
    shape = body.shape_key_add(name="Inhale")
    p = coords(body)
    x, y, z = p.T
    # Localized expansion, with the trailing lower lobe relaxing downward.
    # The orbital saddle and eight attachment points remain stationary.
    weight = (1 - smooth(-0.74, 0.034, z)) * smooth(0.68, 1.34, y)
    delta = (p - (-0.175, 1.74, -0.26)) * (0.051, 0.06, 0.042)
    delta[:, 1] -= 0.013 * (1 - smooth(0.9, 1.8, y))
    mask, _, y, z = siphon_mask(p)
    # The siphon relaxes into a slit while the sac expands.
    flex = -0.193 * mask * y * smooth(0.14, 0.23, z)
    value = (p - PIVOT + weight[:, None] * delta + flex[:, None] * FUNNEL_AXES[1]) @ XFORM
    shape.value = 0.51
    shape.data.foreach_set("co", np.ascontiguousarray(value, dtype=np.float32).ravel())


def focus(body):
    # The eyelid margin slides over the spherical cornea. Pull the upper
    # tissue slightly farther than the lower, without opening a seam.
    shape = body.shape_key_add(name="Focus", from_mix=False)
    shape.value = 0.0
    p = coords(body)
    result = p.copy()
    for _, center, axis in EYES:
        basis = frame(axis)
        x, y, z = ((p - center) @ basis.T).T
        weight = (1 - smooth(0.259, 0.43, np.hypot(x, y))) * smooth(0.024, 0.156, z)
        dy = (-0.39 * y - 0.024) * weight
        # Preserve radial distance as the lip slides along the cornea.
        dz = np.sqrt(np.maximum(z * z - dy * (2 * y + dy), 0)) - np.abs(z)
        result += dy[:, None] * basis[1] + dz[:, None] * basis[2]
    value = (result - PIVOT) @ XFORM
    shape.data.foreach_set("co", np.ascontiguousarray(value, dtype=np.float32).ravel())


def eyes(mantle, mat):
    # Share the closed globe between the two independently posed eyes.
    # The refraction shader uses a planar projection under the skin aperture.
    t = np.arange(72) * TWO_PI / 72
    rows = []
    for phi in np.linspace(0.001, math.pi - 0.001, 37):
        r = math.sin(phi)
        rows.append(
            EYE_RADIUS * np.stack((r * np.cos(t), r * np.sin(t), np.full_like(t, math.cos(phi))), axis=1)
        )
    globe = rings("Cornea", rows, mantle, (0, 0, 0))
    data = globe.data
    layer = data.uv_layers.new(name="IrisUV")
    for loop in data.loops:
        v = data.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (0.5 + v.x / (2 * EYE_RADIUS), 0.5 + v.z / (2 * EYE_RADIUS))
    for face in data.polygons:
        face.use_smooth = True
    data.materials.append(mat)
    for i, (name, center, forward) in enumerate(EYES):
        pivot = empty(name, mantle, center - PIVOT)
        pivot.rotation_mode = "QUATERNION"
        # Keep the pupil horizontal in world space.
        pivot.rotation_quaternion = Matrix(XFORM.T @ frame(forward).T @ XFORM).to_quaternion()
        obj = globe if i == 0 else globe.copy()
        if i:
            bpy.context.scene.collection.objects.link(obj)
        obj.name = name + "Cornea"
        obj.parent = pivot


def material(name):
    mat = bpy.data.materials.new(name)
    mat.use_backface_culling = True
    settings = mat.node_tree.nodes
    shader = next(n for n in settings if n.type == "BSDF_PRINCIPLED")
    return mat, shader


def build(stage):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.name = "Octo • Tidepool study"
    root = empty("Octo")
    mantle = empty("OctoMantle", root, PIVOT)
    body = main_forms(mantle)
    shoulders(mantle)
    for (_, center, axis), side in zip(EYES, (-1, 1)):
        eyelid(mantle, center, axis, side)
    funnel(mantle)
    print("Fusing the mantle and orbital rims", flush=True)
    sculpt(body, stage)
    print("Unwrapping the mantle", flush=True)
    skin_uv(body)
    inhale(body)
    focus(body)
    skin, node = material("Chromatophores")
    body.data.materials.append(skin)
    colors = body.data.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    points = coords(body)
    pigment = paint(points, EYES, frame)
    mask, x, y, z = siphon_mask(points)
    tissue = mix((0.621, 0.115, 0.027), (0.811, 0.26, 0.078), smooth(0.154, 0.246, z))
    inside = 1 - smooth(0.048, 0.079, np.hypot(x + 0.024, (y + 0.25 * x) * 2))
    tissue = mix(tissue, (0.082, 0.015, 0.006), inside * (1 - smooth(0.208, 0.241, z)))
    pigment = mix(pigment, tissue, mask)
    rgba = np.c_[pigment, np.ones(len(pigment))]
    colors.data.foreach_set("color", np.ascontiguousarray(rgba, dtype=np.float32).ravel())
    print("Baking chromatophores and iris", flush=True)
    bake_skin(skin, node, 256 if stage == "blockout" else 1024)
    iris, iris_node = material("Amber iris")
    bake_iris(iris, iris_node, 512)
    eyes(mantle, iris)
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                window = area.spaces.active
                window.region_3d.view_distance = 3.75
                window.region_3d.view_location = (0.0, 0.2, 1.25)
                window.region_3d.view_rotation = Vector((-0.46, -1, 0.22)).to_track_quat("Z", "Y")
                window.overlay.show_overlays = False
                window.shading.type = "MATERIAL"
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    return body


def export(out):
    out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    root = bpy.context.scene.objects.get("Octo")
    if root is None:
        raise RuntimeError("Open the Octo authoring scene before using --from-scene.")
    hierarchy = (root, *root.children_recursive)
    for obj in hierarchy:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        use_selection=True,
        use_active_scene=True,
        export_yup=True,
        export_apply=False,
        export_normals=True,
        export_animations=False,
        export_morph=True,
        export_morph_normal=False,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        export_texcoords=True,
        export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
        export_image_format="WEBP",
        export_image_quality=93,
    )
    triangles = sum(
        len(f.vertices) - 2 for obj in hierarchy if obj.type == "MESH" for f in obj.data.polygons
    )
    print({"triangles": triangles, "bytes": out.stat().st_size, "destination": str(out)}, flush=True)


def review(directory):
    directory.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 900, 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("Aquatic fill")
    world.color = (0.09, 0.23, 0.31)
    scene.world = world

    def point(o, position, target):
        o.location = np.array(position) @ XFORM
        direction = Vector(np.array(target) @ XFORM) - o.location
        o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    for location, color, power, width in (
        ((2.3, 4.1, 2.1), (1, 0.82, 0.63), 204, 1.2),
        ((-2.0, 2.4, 2.7), (0.63, 0.82, 1), 76, 1.5),
        ((0.28, 3.1, -1.8), (0.45, 0.91, 1), 115, 1.1),
    ):
        bpy.ops.object.light_add(type="AREA")
        light = bpy.context.object
        light.data.energy, light.data.size, light.data.color = power, width, color
        point(light, location, (0, 1.45, 0))
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.lens = 59
    for name, pos, target in (
        ("portrait", (-2.01, 1.81, 4.03), (-0.085, 1.458, -0.16)),
        ("profile", (-4.7, 1.67, 0.7), (-0.17, 1.45, -0.283)),
        ("detail", (-1.35, 1.71, 1.7), (-0.428, 1.47, 0.406)),
        ("front", (0.215, 2.43, 4.15), (-0.156, 1.455, -0.18)),
    ):
        point(scene.camera, pos, target)
        scene.render.filepath = str(directory / (name + ".png"))
        bpy.ops.render.render(write_still=True)


def main():
    if not bpy.app.background:
        raise RuntimeError("Run this generator in its own Blender background process.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stage", choices=["blockout", "final"], default="final")
    parser.add_argument("--from-scene", action="store_true")
    parser.add_argument("--output", type=Path, default=os.environ.get("OCTO_OUTPUT"))
    parser.add_argument("--source", type=Path)
    parser.add_argument("--review", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    if not (args.output or args.source or args.review):
        parser.error("Specify an explicit --output GLB, --source .blend or --review directory.")
    if not args.from_scene:
        build(args.stage)
    if args.source:
        args.source.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(args.source.resolve()), compress=True)
    if args.output:
        export(args.output.resolve())
    if args.review:
        review(args.review.resolve())


if __name__ == "__main__":
    main()

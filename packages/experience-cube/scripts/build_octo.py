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
from octo_pigment import bake_iris, bake_skin, mix, noise3, paint, papillae, smooth  # noqa: E402

PIVOT = np.array((0, 0.76, 0))
XFORM = np.array(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
EYES = (
    ("EyeLeft", np.array((-0.478, 1.497, 0.349)), np.array((-0.54, -0.118, 0.84))),
    ("EyeRight", np.array((0.474, 1.423, 0.292)), np.array((0.611, -0.13, 0.78))),
)
TWO_PI = math.tau
FUNNEL_ROOT = np.array((-0.536, 1.129, -0.089))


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
    # The head and arms are in front of the larger, oblique mantle sac.
    # Profiles give height, horizontal radii, then the drifting center.
    head = [
        (0.377, 0.34, 0.31, 0, -0.03),
        (0.405, 0.55, 0.52, 0, -0.035),
        (0.48, 0.632, 0.60, 0, -0.014),
        (0.6, 0.621, 0.627, 0, 0.012),
        (0.73, 0.59, 0.592, 0, 0.015),
        (0.91, 0.542, 0.519, -0.003, 0.043),
        (1.17, 0.551, 0.493, -0.018, 0.072),
        (1.39, 0.618, 0.459, -0.018, 0.072),
        (1.57, 0.612, 0.427, -0.032, 0.047),
        (1.68, 0.528, 0.322, -0.034, 0.013),
        (1.748, 0.285, 0.193, -0.046, -0.044),
        (1.764, 0.095, 0.074, -0.086, -0.066),
    ]
    sac = [
        (0.82, 0.157, 0.18, -0.283, -0.63),
        (0.87, 0.294, 0.328, -0.325, -0.64),
        (1.0, 0.498, 0.514, -0.332, -0.652),
        (1.2, 0.637, 0.643, -0.301, -0.631),
        (1.47, 0.717, 0.746, -0.237, -0.576),
        (1.71, 0.724, 0.778, -0.197, -0.512),
        (1.874, 0.663, 0.719, -0.188, -0.45),
        (2.018, 0.545, 0.617, -0.201, -0.438),
        (2.149, 0.376, 0.433, -0.245, -0.463),
        (2.217, 0.202, 0.24, -0.29, -0.51),
        (2.244, 0.05, 0.051, -0.321, -0.56),
    ]
    t = np.arange(128) * TWO_PI / 128
    rows = []
    for y, rx, rz, cx, cz in curve(sac):
        # A slightly flattened dome with a lowered, heavier left flank.
        wave = 0.021 * np.sin(3 * t + y * 2.7) + 0.012 * np.sin(5 * t + y * 3.5 + 0.72)
        xx = cx + rx * np.sin(t) * (1 + wave)
        zz = cz + rz * np.cos(t) * (1 + wave) + 0.126 * (xx - cx)
        yy = y + (xx - cx) * 0.12 + (zz - cz) * 0.041 + rx * 0.013 * np.sin(7 * t + y * 4)
        rows.append(np.stack((xx, yy, zz), axis=1))
    body = rings("OctoSkin", rows, mantle)

    rows = []
    for y, rx, rz, cx, cz in curve(head):
        # Eight arm muscles continue up the flared collar. The front pair
        # rise higher around the puzzle than the four legs on the substrate.
        lobe = np.zeros_like(t)
        for a, lift in ((0.37, 0.65), (1.1, 0.47), (1.92, 0.43), (2.63, 0.49)):
            for s in [-1, 1]:
                delta = t - s * a - 0.09 * (y - 0.55)
                dr = np.arctan2(np.sin(delta), np.cos(delta))
                lobe += 0.129 * np.exp(-((dr / 0.292) ** 2) - ((y - lift) / 0.265) ** 2)
        ridges = 0.011 * np.sin(14 * t + 6 * y) + 0.007 * np.cos(9 * t - 6 * y)
        lobe = lobe + ridges - 0.035 * np.exp(-(((y - 0.65) / 0.27) ** 2))
        yy = y + 0.037 * np.sin(t + 0.33) + 0.019 * np.sin(3 * t - y * 2)
        rows.append(np.stack((cx + (rx + lobe) * np.sin(t), yy, cz + (rz + lobe) * np.cos(t)), axis=1))
    rings("Arm crown", rows, mantle)
    return body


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


def horn(parent, start, direction, scale):
    """Supraocular papillae terminate in fine, softly kinked points."""
    axis = frame(direction)
    rows = []
    t = np.arange(24) * TWO_PI / 24
    for z, width, x in curve(
        [
            (0, 0.077, 0),
            (0.064, 0.073, 0),
            (0.132, 0.052, 0.008),
            (0.166, 0.035, 0.002),
            (0.195, 0.028, -0.011),
            (0.213, 0.021, -0.019),
            (0.222, 0.004, -0.021),
        ]
    ):
        w = scale * width * (1 + np.sin(5 * t + 7 * z) * 0.134)
        local = np.stack(
            (w * np.cos(t) + scale * x, w * np.sin(t) * 0.844, np.full_like(t, z * scale)), axis=1
        )
        rows.append(start + local @ axis)
    return rings("Supraocular papilla", rows, parent)


def eyelid(mantle, center, forward, side):
    axes = frame(forward)
    # From the buried inner lip out over the orbit. The vertical offsets
    # tighten the crease over the iris and stack thinner folds beneath it.
    sections = [
        (0.116, 0.073, 0.056, 0, 0),
        (0.127, 0.085, 0.133, 0.005, 0.0),
        (0.136, 0.097, 0.151, 0.006, 0.0),
        (0.145, 0.11, 0.157, 0.011, 0.0),
        (0.156, 0.125, 0.153, 0.02, 0.0),
        (0.171, 0.15, 0.138, 0.022, 0.004),
        (0.182, 0.163, 0.122, 0.016, 0.007),
        (0.195, 0.18, 0.121, 0.029, 0.01),
        (0.221, 0.201, 0.105, 0.03, 0.01),
        (0.247, 0.223, 0.082, 0.033, 0.012),
        (0.263, 0.246, 0.081, 0.028, 0.013),
        (0.279, 0.266, 0.054, 0.024, 0.014),
        (0.289, 0.283, 0.028, 0.018, 0.015),
        (0.318, 0.305, -0.018, 0.021, 0.014),
        (0.335, 0.319, -0.073, 0.013, 0.018),
        (0.297, 0.312, -0.234, 0, 0),
        (0.194, 0.214, -0.30, 0, 0),
    ]
    theta = np.arange(112) * TWO_PI / 112
    c, s = np.cos(theta), np.sin(theta)
    rows = []
    for rx, ry, z, hood, offset in curve(sections):
        irregular = 0.07 * np.sin(3 * theta + 0.3 * side + 9 * rx) + 0.027 * np.sin(6 * theta + 19 * rx)
        outer = smooth(0.145, 0.31, rx)
        margin = 1 + irregular * (0.24 + outer * 0.58)
        y = (
            ry * s * margin * (1 - 0.088 * c * c)
            + offset
            - 0.011 * c * side
            + 0.004 * np.sin(theta * 3 + side * 0.4)
        )
        x = rx * c * margin * (1 - 0.052 * s) + 0.008 * np.cos(theta * 2) - 0.007 * side
        depth = z + hood * np.maximum(0, s) + 0.022 * outer * np.sin(3 * theta + side * 2)
        # Orbital skin fans down into the neck on the loaded side. Stagger
        # the apron to break any continuous ring beneath the eye.
        apron = outer * np.maximum(0, -s)
        y -= apron * (0.169 + 0.096 * c * side)
        x += outer * (-side * 0.051 + 0.017 * np.sin(5 * theta + side))
        depth -= 0.019 * outer * side * c + 0.019 * apron * np.sin(5 * theta + 17 * rx)
        rows.append(center + np.stack((x, y, depth), axis=1) @ axes)
    # Close the stalk across the sunk rear surface. The inner part of this
    # surface is entirely inside the globe, exposing just the iris.
    rings("Orbital tissue", rows, mantle)
    crest = center + 0.182 * axes[1] + 0.009 * axes[2] + side * 0.036 * axes[0]
    horn(mantle, crest, (side * 0.36, 0.86, 0.33), 0.921 if side < 0 else 0.78)
    horn(mantle, crest - side * 0.103 * axes[0], (side * 0.18, 0.95, 0.171), 0.62)
    horn(mantle, crest + side * 0.103 * axes[0] - axes[1] * 0.053, (side * 0.71, 0.74, 0.5), 0.65)


FUNNEL_AXES = frame(np.array((-0.614, -0.693, 0.416)))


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
    # All flesh (including the lid margins) becomes a single water-tight
    # surface. Displacement is performed before adaptive reduction.
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.parent == body.parent:
            o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.data.remesh_voxel_size = 0.015 if stage == "blockout" else 0.0085
    bpy.ops.object.voxel_remesh()
    smooth_pass(body, 7 if stage == "blockout" else 14, 0.57)
    p = coords(body)
    x, y, z = p.T
    normals = normals_of(body)
    if stage != "blockout":
        dorsal = smooth(0.86, 1.91, y - 0.2 * z)
        rough = noise3(p * 7.6, 92)
        broken = noise3(p * 18.7, 30)
        # Longitudinal folds comb towards the apex. Break their edges into
        # isolated warty papillae, retaining quiet skin between clusters.
        streak = (p + 0.021 * rough[:, None]) * [19.0, 11.0, 14.0]
        corrugation = noise3(streak, 111)
        amp = 0.009 + 0.022 * dorsal
        detail = amp * (0.38 * corrugation + 0.7 * np.maximum(0, broken) ** 1.8)
        detail += 0.012 * noise3(p * 6.4, 8) + 0.005 * noise3(p * 29, 13)
        # The sac sags in broad irregular folds where it turns under.
        rear = smooth(0.16, 0.67, -z - 0.34 * x) * smooth(0.98, 1.22, y)
        sag = noise3((p + 0.027 * rough[:, None]) * [5.0, 8.6, 4.6], 114)
        crease = np.exp(-((sag / 0.126) ** 2))
        detail += rear * (0.023 * sag - 0.014 * crease + 0.006 * broken)
        for _, center, axis in EYES:
            local = (p - center) @ frame(axis).T
            r = np.hypot(local[:, 0], local[:, 1] * 1.07)
            # Break up the radial folds without disrupting the narrow margin.
            weight = (1 - smooth(0.20, 0.46, r)) * smooth(-0.18, 0.07, local[:, 2])
            fold_radius = r - 0.094 * np.maximum(-local[:, 1], 0)
            ripple = np.sin(115 * fold_radius + 2.27 * rough + broken * 0.62 + local[:, 0] * 4)
            detail = detail * (1 - 0.58 * weight) + 0.007 * weight * ripple
            # Stretched pleats spread from the lower lid on each cheek.
            cheek = smooth(0.145, 0.244, -local[:, 1]) * (1 - smooth(0.275, 0.49, -local[:, 1]))
            cheek *= smooth(-0.16, 0.07, local[:, 2]) * (1 - smooth(0.13, 0.287, abs(local[:, 0])))
            detail += 0.011 * cheek * np.sin(106 * fold_radius + 1.9 * rough + 0.7 * broken)
            detail *= 1 - 0.97 * weight * (1 - smooth(0.135, 0.204, r))
        detail += 0.018 * papillae(p)
        mask, _, _, _ = siphon_mask(p)
        detail *= 1 - 0.93 * mask
        p += detail[:, None] * normals
        body.data.vertices.foreach_set(
            "co", np.ascontiguousarray((p - PIVOT) @ XFORM, dtype=np.float32).ravel()
        )
        body.data.update()
        smooth_pass(body, 2, 0.39)
    # Target expressed as triangles. Remesh returns mostly quads.
    budget = 37000 if stage == "blockout" else 92000
    modifier = body.modifiers.new("Retain raised edges", "DECIMATE")
    modifier.ratio = min(1, budget / (len(body.data.polygons) * 2))
    modifier.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=modifier.name)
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


def normals_of(obj):
    n = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get("normal", n)
    return n.reshape((-1, 3)) @ XFORM.T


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
    b = np.argmin(np.linalg.norm(p - [-0.26, 2.24, -0.31], axis=1))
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
    weight = (1 - smooth(-0.82, 0.069, z)) * smooth(0.68, 1.34, y)
    delta = (p - (-0.237, 1.49, -0.36)) * (0.051, 0.06, 0.042)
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
        weight = (1 - smooth(0.148, 0.256, np.hypot(x, y))) * smooth(0.036, 0.122, z)
        dy = (-0.161 * y - 0.007) * weight
        dz = -dy * y / np.maximum(z, 0.129)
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
            0.175 * np.stack((r * np.cos(t), r * np.sin(t), np.full_like(t, math.cos(phi))), axis=1)
        )
    globe = rings("Cornea", rows, mantle, (0, 0, 0))
    data = globe.data
    layer = data.uv_layers.new(name="IrisUV")
    for loop in data.loops:
        v = data.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (0.5 + v.x / 0.35, 0.5 + v.z / 0.35)
    for face in data.polygons:
        face.use_smooth = True
    data.materials.append(mat)
    for i, (name, center, forward) in enumerate(EYES):
        pivot = empty(name, mantle, center - PIVOT)
        pivot.rotation_mode = "QUATERNION"
        # Keep the slit horizontal in world space.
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
    print("Remeshing and shaping orbital folds", flush=True)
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
    scene.camera.data.lens = 70
    for name, pos, target in (
        ("portrait", (-2.01, 1.81, 4.03), (-0.085, 1.322, -0.16)),
        ("profile", (-4.7, 1.67, 0.7), (-0.17, 1.322, -0.283)),
        ("detail", (-1.35, 1.71, 1.7), (-0.428, 1.47, 0.406)),
        ("front", (0.215, 2.43, 4.15), (-0.156, 1.32, -0.18)),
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

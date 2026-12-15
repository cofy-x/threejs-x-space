"""Build an isolated, animated Hangar 04 machine in Blender. See docs/blender/README.md."""

import argparse
import importlib
import json
import math
import re
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler
from mathutils import Quaternion as Q
from mathutils import Vector as V

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
FPS = 30
DURATION = {"vortex": 9, "titan": 12, "seraph": 10, "onyx": 10}
FINISHES = json.loads((HERE.parent / "src" / "assets" / "finishes.json").read_text())
TO_BLENDER = Q((1, 0, 0), pi / 2)
FROM_BLENDER = TO_BLENDER.inverted()
ZERO = (0, 0, 0)


def ease(start, end, t):
    u = min(1, max(0, (t - start) / (end - start)))
    return u * u * (3 - 2 * u)


def pulse(start, end, t):
    return sin(pi * min(1, max(0, (t - start) / (end - start))))


def mix(a, b, u):
    return a + (b - a) * u


def rot(x=0, y=0, z=0):
    return Euler((x, y, z), "XYZ").to_quaternion()


def aim(a, b, axis="Y", up="Z"):
    return (V(b) - V(a)).to_track_quat(axis, up)


def as_quat(value):
    if isinstance(value, Q):
        return value.copy()
    return Q() if value is None else rot(*value)


def srgb(c):
    x = int(c, 16) / 255
    return x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4


def make_material(name, values):
    swatch, metal, roughness, coat, *emission = values
    color = [srgb(swatch[i : i + 2]) for i in (1, 3, 5)] + [1]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.metallic = metal
    mat.roughness = roughness
    shader = mat.node_tree.nodes.get("Principled BSDF").inputs
    shader["Base Color"].default_value = color
    shader["Metallic"].default_value = metal
    shader["Roughness"].default_value = roughness
    shader["Coat Weight"].default_value = coat
    shader["Coat Roughness"].default_value = 0.125
    if emission:
        shader["Emission Color"].default_value = color
        shader["Emission Strength"].default_value = emission[0]
    if name in ("glass", "lens"):
        shader["Transmission Weight"].default_value = 0.82
        shader["Alpha"].default_value = 0.52 if name == "glass" else 0.21
    return mat


def basis(axis):
    z = V(axis).normalized()
    x = z.orthogonal().normalized()
    return x, z.cross(x), z


def ring(c, x, y, r, n):
    return [c + r * (cos(tau * i / n) * x + sin(tau * i / n) * y) for i in range(n)]


class Part:
    """One articulated object with its pivot already in its own local space."""

    def __init__(self, rig, name, parent=None, pos=ZERO, rot=None, layer=0, explode=ZERO, track=None):
        self.name, self.parent, self.rig = name, parent, rig
        self.layer, self.explode, self.track = layer, tuple(explode), track
        self.rest, self.rest_q = V(pos), as_quat(rot)
        self.pose()
        self.trim_limit = 0.135 if rig.name == "titan" else 0.066
        self.shapes = []
        self.keys = []

    def pose(self, pos=None, rot=None):
        self.p = V(pos) if pos is not None else self.rest.copy()
        self.q = as_quat(rot) if rot is not None else self.rest_q.copy()
        return self

    @property
    def rotation(self):
        return self.parent.rotation @ self.q if self.parent else self.q.copy()

    def world(self, local_xyz=ZERO):
        v = self.p + self.q @ V(local_xyz)
        return self.parent.world(v) if self.parent else v

    def local(self, world_xyz):
        v = self.parent.local(world_xyz) if self.parent else V(world_xyz)
        return self.q.inverted() @ (v - self.p)

    def mesh(self, mat, verts, faces, bevel=0, segments=2, smooth=False):
        assert mat in self.rig.swatches, (self.name, mat)
        self.shapes.append((mat, [V(p) for p in verts], [list(f) for f in faces], bevel, segments, smooth))

    def loft(self, mat, rings, bevel=0, segments=2, smooth=False, caps=True):
        rings = [list(r) for r in rings]
        n = len(rings[0])
        assert n >= 3 and len(rings) >= 2 and all(len(r) == n for r in rings)
        faces = []
        for k in range(0, (len(rings) - 1) * n, n):
            for i in range(n):
                a, b = k + i, k + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        if caps:
            faces += [tuple(reversed(range(n))), tuple(range((len(rings) - 1) * n, len(rings) * n))]
        self.mesh(mat, [v for r in rings for v in r], faces, bevel, segments, smooth)

    def prism(self, mat, points, depth, bevel=0, segments=2):
        h = V(depth) / 2
        self.loft(mat, [[V(p) - h for p in points], [V(p) + h for p in points]], bevel, segments)

    def box(self, mat, center, size, bevel=0, rot=None, segments=2):
        q = as_quat(rot)
        c = V(center)
        x, y, z = V(size) / 2
        self.loft(
            mat,
            [[c + q @ V(p) for p in ((-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h))] for h in (-z, z)],
            bevel,
            segments,
        )

    def cyl(self, mat, a, b, r, r2=None, n=16, bevel=0):
        a, b = V(a), V(b)
        x, y, _ = basis(b - a)
        self.loft(mat, [ring(a, x, y, r, n), ring(b, x, y, r if r2 is None else r2, n)], bevel, 1, True)

    def torus(self, mat, center, axis, radius, tube, n=32, sides=8):
        x, y, z = basis(axis)
        verts, faces = [], []
        for i in range(n):
            d = x * cos(tau * i / n) + y * sin(tau * i / n)
            verts.extend(ring(V(center) + radius * d, d, z, tube, sides))
            for j in range(sides):
                j2 = (j + 1) % sides
                a, b = i * sides, (i + 1) % n * sides
                faces.append([a + j, b + j, b + j2, a + j2])
        self.mesh(mat, verts, faces, smooth=True)

    def tube(self, mat, points, radius, n=8, smooth=0):
        path = [V(p) for p in points]
        if smooth > 1:
            samples = []
            for i, b in enumerate(path[:-1]):
                a, c, d = path[max(0, i - 1)], path[i + 1], path[min(len(path) - 1, i + 2)]
                for k in range(smooth):
                    u = k / smooth
                    samples.append(
                        0.5
                        * (
                            2 * b
                            + (c - a) * u
                            + (2 * a - 5 * b + 4 * c - d) * u * u
                            + (-a + 3 * b - 3 * c + d) * u * u * u
                        )
                    )
            path = samples + [path[-1]]
        # Parallel transport keeps the cross-section stable on near-vertical hoses.
        x, _, prev = basis(path[1] - path[0])
        rows = []
        for i, p in enumerate(path):
            tangent = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized()
            x = prev.rotation_difference(tangent) @ x
            rows.append(ring(p, x, tangent.cross(x), radius, n))
            prev = tangent
        self.loft(mat, rows, smooth=True)

    def bolt(self, center, axis, r=0.025, mat="steel"):
        x, y, z = basis(axis)
        c = V(center)
        self.cyl(mat, c - 0.14 * r * z, c + 0.21 * r * z, r, 0.91 * r, 10)
        self.cyl("ink", c + 0.20 * r * z, c + 0.23 * r * z, 0.46 * r, n=6)


class Rig:
    def __init__(self, name, draft=False):
        self.name, self.draft = name, draft
        self.position_tolerance = 0.00012
        self.rotation_tolerance = 0.00015
        self.parts = {}
        self.swatches = FINISHES["all"] | FINISHES[name]
        self.materials = {}

    def part(self, name, parent=None, pos=ZERO, rot=None, layer=0, explode=ZERO, track=None):
        assert name not in self.parts and re.fullmatch("[a-zA-Z_][a-zA-Z0-9_]{0,61}", name), name
        p = Part(self, name, parent, pos, rot, layer, explode, track)
        self.parts[name] = p
        return p

    def animate(self, pose):
        n = DURATION[self.name] * FPS
        for i in range(n + 1):
            for part in self.parts.values():
                part.pose()
            pose(i / n)
            for part in self.parts.values():
                q = part.q.normalized()
                if part.keys and q.dot(part.keys[-1][1]) < 0:
                    q.negate()
                if not all(math.isfinite(c) for c in (*part.p, *q)):
                    raise ValueError(f"Invalid transform at {i} in {part.name}")
                part.keys.append((part.p.copy(), q))


def solid(part, material, verts, faces, width, segments, rounded):
    """Cut only hard edges. Keep a bevel mask and removable microdetail islands."""
    bm = bmesh.new()
    points = [bm.verts.new((v.x, -v.z, v.y)) for v in verts]
    for face in faces:
        bm.faces.new([points[i] for i in face])
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.000005)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    if not bm.faces:
        raise ValueError(f"Degenerate mesh on {part.name}")
    cut = set()
    if width > 0 and not part.rig.draft:
        edges = [e for e in bm.edges if e.calc_face_angle(0) > (0.56 if rounded else 0.27)]
        if edges:
            result = bmesh.ops.bevel(
                bm,
                geom=edges,
                offset=width,
                segments=segments,
                clamp_overlap=True,
                profile=0.5,
                affect="EDGES",
            )
            cut.update(result["faces"])
            bm.normal_update()
    bm.verts.index_update()
    coords = [tuple(p.co) for p in bm.verts]
    size = sum((max(c) - min(c)) ** 2 for c in zip(*coords)) ** 0.5
    fine = size < part.trim_limit and material not in (
        "eye",
        "light",
        "led",
        "tail",
        "warning",
        "lens",
    )
    sharp = set()
    for e in bm.edges:
        angle = e.calc_face_angle(0)
        if angle > (1.15 if rounded or cut else 0.45):
            sharp.add(tuple(sorted(v.index for v in e.verts)))
    loops = [([v.index for v in f.verts], f in cut) for f in bm.faces]
    bm.free()
    return coords, loops, sharp, fine


def make_object(part):
    data = None
    if part.shapes:
        vertices, faces, seams, slots, indices, cutters, fine_detail = [], [], set(), [], [], [], []
        for mat, verts, polygons, width, segments, rounded in part.shapes:
            coords, loops, sharp, fine = solid(part, mat, verts, polygons, width, segments, rounded)
            base = len(vertices)
            vertices.extend(coords)
            seams.update((a + base, b + base) for a, b in sharp)
            if mat not in slots:
                slots.append(mat)
            idx = slots.index(mat)
            for f, is_bevel in loops:
                faces.append([i + base for i in f])
                cutters.append(is_bevel)
                indices.append(idx)
                fine_detail.append(fine)
        data = bpy.data.meshes.new(part.name)
        data.from_pydata(vertices, [], faces, shade_flat=False)
        data.update()
        for mat in slots:
            if mat not in part.rig.materials:
                part.rig.materials[mat] = make_material(mat, part.rig.swatches[mat])
            data.materials.append(part.rig.materials[mat])
        data.polygons.foreach_set("material_index", indices)
        for edge in data.edges:
            if edge.key in seams:
                edge.use_edge_sharp = True
        data.attributes.new("machined", "BOOLEAN", "FACE").data.foreach_set("value", cutters)
        data.attributes.new("micro", "BOOLEAN", "FACE").data.foreach_set("value", fine_detail)
        # Physical projection, one tile per metre. Preserve the scale of the
        # stock between machines, including cabin glazing and machined fittings.
        texture = data.uv_layers.new(name="Metres")
        uv = []
        for face in data.polygons:
            normal = face.normal
            i = max(range(3), key=lambda j: abs(normal[j]))
            a, b = (i + 1) % 3, (i + 2) % 3
            for v in face.vertices:
                p = vertices[v]
                uv.extend((p[a], p[b]))
        texture.data.foreach_set("uv", uv)
    obj = bpy.data.objects.new(part.name, data)
    bpy.context.collection.objects.link(obj)
    if part.parent:
        obj.parent = bpy.data.objects[part.parent.name]
    obj.rotation_mode = "QUATERNION"
    obj["layer"] = part.layer
    obj["explode"] = [float(a) for a in part.explode]
    if part.track:
        obj["track"] = list(part.track)
    if data:
        normals = obj.modifiers.new("Area weighted • keep hard seams", "WEIGHTED_NORMAL")
        normals.weight = 50
        normals.keep_sharp = True
    else:
        obj.empty_display_size = 0.10
        obj.empty_display_type = "PLAIN_AXES"
    return obj


def simplify_keys(values, tolerance):
    """Reduce only the interpolation error. Keep brief impacts and contact holds."""
    indices = {0, len(values) - 1}
    is_q = isinstance(values[0], Q)

    def split(i, j):
        if j <= i + 1:
            return
        a, b = values[i], values[j]
        pick, worst = -1, tolerance * tolerance
        for k in range(i + 1, j):
            u = (k - i) / (j - i)
            v = a.slerp(b, u) if is_q else a.lerp(b, u)
            diff = v - values[k]
            error = diff.dot(diff)
            if is_q and a.dot(b) < 0.995:
                # Blender normalizes the component curves. glTF slerps.
                # Bound their difference on spinning rotors as well.
                linear = (a * (1 - u) + b * u).normalized() - values[k]
                error = max(error, linear.dot(linear))
            if error > worst:
                worst, pick = error, k
        if pick >= 0:
            indices.add(pick)
            split(i, pick)
            split(pick, j)

    split(0, len(values) - 1)
    if len(indices) == 2 and (values[0] - values[-1]).dot(values[0] - values[-1]) < 1.0e-12:
        return [0]
    return sorted(indices)


def curves(obj):
    if not obj.animation_data or not obj.animation_data.action:
        return []
    layer = obj.animation_data.action.layers[0]
    return layer.strips[0].channelbags[0].fcurves


def key_part(obj, part):
    positions, rotations = zip(*part.keys)
    for values, path in ((positions, "location"), (rotations, "rotation_quaternion")):
        tolerance = part.rig.position_tolerance if path == "location" else part.rig.rotation_tolerance
        keys = simplify_keys(values, tolerance)
        for k in keys:
            value = TO_BLENDER @ values[k]
            if path != "location":
                value = value @ FROM_BLENDER
            setattr(obj, path, value)
            if len(keys) > 1:
                obj.keyframe_insert(data_path=path, frame=k + 1)
    for curve in curves(obj):
        for point in curve.keyframe_points:
            point.interpolation = "LINEAR"


def create(name, draft):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rig = Rig(name, draft)
    module = importlib.import_module(name)
    pose = module.build(rig)
    rig.animate(pose)
    print(
        f"{name}: {len(rig.parts)} links, {sum(len(p.shapes) for p in rig.parts.values())} solids",
        flush=True,
    )
    scene = bpy.context.scene
    scene["machine"] = name
    scene["draft"] = draft
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 1, 1 + DURATION[name] * FPS
    for part in rig.parts.values():
        obj = make_object(part)
        key_part(obj, part)
        part.shapes.clear()
    scene.frame_set(1)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    return scene


def preview(scene, times, out, size, direction, samples):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.resolution_x = size
    scene.render.resolution_y = int(size * 0.82)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("Review sky")
    scene.world = world
    world.color = (0.23, 0.27, 0.35)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 63
    scene.camera = camera
    bpy.ops.mesh.primitive_plane_add(size=200)
    plane = bpy.context.object
    plane.data.materials.append(make_material("Deck", ["#394049", 0.16, 0.4, 0]))
    for x, y, z, w, h, power, color in [
        (4, 6, 2, 6, 1.2, 860, (1, 0.95, 0.89)),
        (-3, 2, -3, 1, 6, 900, (0.57, 0.75, 1)),
        (4, 2, -5, 1.5, 5, 520, (1, 0.65, 0.35)),
        (-5, 3, 5, 3, 5, 650, (0.8, 0.91, 1)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=(x, -z, y))
        obj = bpy.context.object
        obj.rotation_euler = (V((0, 0, 1.8)) - obj.location).to_track_quat("-Z", "Y").to_euler()
        obj.data.shape, obj.data.size, obj.data.size_y = "RECTANGLE", w, h
        obj.data.energy, obj.data.color = power, color
    for t in times:
        scene.frame_set(1 + round((scene.frame_end - 1) * t))
        bpy.context.view_layer.update()
        points = [
            obj.matrix_world @ V(c)
            for obj in scene.objects
            if obj.type == "MESH" and obj != plane
            for c in obj.bound_box
        ]
        axis = (TO_BLENDER @ V(direction)).normalized()
        q = (-axis).to_track_quat("-Z", "Y")
        transformed = [q.inverted() @ p for p in points]
        center = V([(min(u) + max(u)) / 2 for u in zip(*transformed)])
        distance = max(
            (v.z - center.z)
            + 1.14 * max(abs(v.x - center.x), abs(v.y - center.y) / 0.82) / math.tan(camera.data.angle / 2)
            for v in transformed
        )
        camera.location = q @ (center + V((0, 0, distance)))
        camera.rotation_euler = q.to_euler()
        scene.render.filepath = str(out / f"{scene['machine']}-{t:.3f}.png")
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("name", choices=list(DURATION))
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--draft", action="store_true")
    parser.add_argument("--source", type=Path, help="Re-export an edited .blend")
    parser.add_argument("--render", nargs="+", type=float)
    parser.add_argument("--size", type=int, default=1000)
    parser.add_argument("--samples", type=int, default=6)
    parser.add_argument("--view", nargs=3, type=float, default=(0.78, 0.38, 1))
    parser.add_argument("--no-export", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    out = args.out.resolve()
    blend = out / "docs" / "blender" / (args.name + ".blend")
    glb = out / "src" / "assets" / (args.name + ".glb")
    blend.parent.mkdir(parents=True, exist_ok=True)
    glb.parent.mkdir(parents=True, exist_ok=True)
    if args.source:
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
        scene = bpy.context.scene
        assert scene["machine"] == args.name
    else:
        if args.draft and out == HERE.parent:
            raise ValueError("Draft builds need a separate output directory")
        scene = create(args.name, args.draft)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True, check_existing=False)
    if not args.no_export:
        from export_machine import export

        export(scene, glb)
    if args.render:
        preview(scene, args.render, out, args.size, args.view, args.samples)


if __name__ == "__main__":
    sys.modules["forge"] = sys.modules[__name__]
    main()

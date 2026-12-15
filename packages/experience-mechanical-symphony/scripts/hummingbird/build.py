"""Build, reopen, pose and export the sixteen-second clockwork score."""

import argparse
import importlib
import json
from collections import Counter
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy
import bmesh
import numpy as np
from mathutils import Vector


ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True


def options():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--source", type=Path, help="Build a new compressed source")
    source.add_argument("--from-scene", action="store_true", help="Use the open Blender file")
    parser.add_argument("--deps", type=Path, help="Directory with the Shapely 2.1 wheel")
    parser.add_argument("--runtime", type=Path, help="Destination for transfer.glb and surface maps")
    parser.add_argument("--review", type=Path, help="Destination for the reference photographs")
    parser.add_argument("--views", default="hero,flight,contact,drum,back")
    parser.add_argument("--parts", default="bird,flower,drive,cabinet")
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--width", type=int, default=1536)
    parser.add_argument("--check", action="store_true", help="Audit pivots and watertight meshes")
    parser.add_argument("--quick", action="store_true", help="Omit vertex occlusion for lighting tests")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not bpy.app.background:
        parser.error("Use a new background process")
    if args.deps:
        sys.path.insert(0, str(args.deps.resolve()))
    if args.runtime:
        args.runtime.mkdir(parents=True, exist_ok=True)
    return args


def animate(obj, curves):
    """Native quaternion and location curves with editable linear keys."""
    obj.rotation_mode = "QUATERNION"
    obj.location = [v[0] for v in curves[:3]]
    obj.rotation_quaternion = [v[0] for v in curves[3:7]]
    obj.scale.y = curves[7][0]
    if all(len(curve) == 1 for curve in curves):
        return
    action = bpy.data.actions.new(obj.name + " · Performance")
    slot = action.slots.new("OBJECT", obj.name)
    layer = action.layers.new("Concert")
    channels = layer.strips.new(type="KEYFRAME").channelbag(slot, ensure=True)
    for i, values in enumerate(curves):
        if len(values) == 1:
            continue
        field = "location" if i < 3 else "rotation_quaternion" if i < 7 else "scale"
        component = i if i < 3 else i-3 if i < 7 else 1
        curve = channels.fcurves.new(field, index=component)
        points = [(frame+1, val) for frame, val in enumerate(values)
                  if frame in (0, len(values)-1) or values[frame-1] != val or values[frame+1] != val]
        curve.keyframe_points.add(len(points))
        curve.keyframe_points.foreach_set("co", np.asarray(points, dtype="f").ravel())
        for key in curve.keyframe_points:
            key.interpolation = "LINEAR"
        curve.update()
    obj.animation_data_create()
    obj.animation_data.action = action
    obj.animation_data.action_slot = slot


def model(args):
    from jeweller import groups
    import palette
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.unit_settings.scale_length = .05
    with TemporaryDirectory() as directory:
        temp = Path(directory)
        timeline = temp / "timeline.json"
        subprocess.run(["node", str(ROOT / "timeline.mjs"), str(timeline)], check=True)
        data = json.loads(timeline.read_text())
        palette.develop(args.runtime or temp)
    scene.frame_start = 1
    scene.frame_end = data["frames"]
    scene.render.fps = data["fps"]
    for name, info in data["joints"].items():
        obj = bpy.data.objects.new(name, None)
        obj.empty_display_type = "PLAIN_AXES"
        obj.empty_display_size = .081
        if info["parent"]:
            obj.parent = groups[info["parent"]]
        scene.collection.objects.link(obj)
        groups[name] = obj
        animate(obj, info["curves"])
    scene.frame_set(1)
    bpy.context.view_layer.update()
    for item in args.parts.split(","):
        print("Authoring", item, flush=True)
        module = importlib.import_module(item)
        module.build(data)
    # One source collection per physical subassembly.
    categories = {}
    for obj in list(scene.objects):
        parent = obj.parent if obj.type == "MESH" else obj
        if parent.name not in categories:
            coll = bpy.data.collections.new(parent.name)
            scene.collection.children.link(coll)
            categories[parent.name] = coll
        scene.collection.objects.unlink(obj)
        categories[parent.name].objects.link(obj)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.overlay.show_extras = False
                view.shading.color_type = "MATERIAL"
                view.shading.show_cavity = True
                view.region_3d.view_rotation = Vector((-.29, -.16, -1)).to_track_quat("-Z", "Y")
                view.region_3d.view_distance = 6.47
                view.region_3d.view_location = (0, -.1, 0)
    args.source.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.source.resolve()), compress=True)


def audit():
    counts = Counter()
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in scene.objects:
        if obj.type != "MESH" or obj.get("tool"):
            continue
        evaluated = obj.evaluated_get(graph)
        solid = bmesh.new()
        solid.from_mesh(evaluated.data)
        errors = sum(1 for e in solid.edges if not e.is_manifold or not e.is_contiguous)
        if errors or solid.calc_volume(signed=True) <= 0:
            raise ArithmeticError(f"{obj.name} has {errors} non-solid edges or reversed winding")
        counts[obj.parent.name] += sum(len(face.verts)-2 for face in solid.faces)
        solid.free()
    for image in bpy.data.images:
        if image.source == "FILE" and not image.packed_file:
            raise RuntimeError(f"Missing {image.name}")
    for name in ("Cylinder", "Yoke", "Head", "WingRight", "Flower", "LiftFollower", "Reed0"):
        if name not in scene.objects:
            raise RuntimeError(f"Missing pivot {name}")
    print("Authored triangles", sum(counts.values()), counts, flush=True)


def run():
    args = options()
    if args.source:
        model(args)
    if args.check:
        audit()
    if args.review:
        from lighting import photograph
        photograph(args)
    if args.runtime:
        sys.path.insert(0, str(ROOT.parent / "tourbillon"))
        from transfer import export
        from runtime import metalwork
        bpy.context.scene.frame_set(1)
        export(args, credit="OPUS VI · MIT", exclude=("Pins", "Coil"),
               fixed_parts=("Cabinet", "Comb", "Perch", "Branch", "Bearings"),
               glass=("Glazing",), prepare=metalwork)


if __name__ == "__main__":
    run()

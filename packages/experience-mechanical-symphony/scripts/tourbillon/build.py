"""Build or re-export OPUS III. Run only in a dedicated background Blender process."""

import argparse
from collections import Counter
import json
from math import sin, cos, tau, pi
from pathlib import Path
import sys

import bpy
import bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree


def params():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--deps", type=Path, help="Isolated Shapely wheel directory for a procedural build")
    parser.add_argument("--source", type=Path, help="New compressed .blend")
    parser.add_argument("--from-scene", action="store_true", help="Use the file opened by Blender")
    parser.add_argument("--runtime", type=Path, help="Directory for the GLB and surface plates")
    parser.add_argument("--review", type=Path, help="Directory for Cycles reference photographs")
    parser.add_argument("--views", default="hero,macro,back")
    parser.add_argument("--width", type=int, default=1536)
    parser.add_argument("--samples", type=int, default=32)
    parser.add_argument("--quick", action="store_true", help="Omit the vertex occlusion pass")
    parser.add_argument("--check", action="store_true", help="Audit closed meshes and mechanical clearances")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not bpy.app.background:
        parser.error("Use --background so no working scene is modified")
    if args.from_scene == bool(args.source):
        parser.error("Specify exactly one of --source or --from-scene")
    return args


ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True
args = params()
if args.deps:
    sys.path.insert(0, str(args.deps.resolve()))


def driver(obj, field, expr, channel=None):
    d = (obj.driver_add(field) if channel is None else obj.driver_add(field, channel)).driver
    d.expression = expr
    return d


def rig():
    from atelier import TRAIN, groups
    # Native simple-expression drivers need no auto-run or external Python on reopen.
    scene = bpy.context.scene
    scene.render.fps = 120
    scene.frame_start, scene.frame_end = 1, 7201
    t = "(36571+(frame-1)/120)"
    phase = f"(8*{t})"
    lift = f"min(1,({phase}-floor({phase}))/.046)"
    steps = f"(floor({phase})+{lift}**2*(3-2*{lift}))"
    balance = f"(-4.25*sin(pi*({phase}-.023)))"
    moves = {"Carriage": -60, "Escape": -60/16, "Centre": -3600,
             "Third": 480, "Cannon": -3600, "Motion": 10800, "Hour": -43200, "Drum": 28800}
    for parent, period in moves.items():
        driver(groups[parent], "rotation_euler", f"{steps}*{tau/(8*period)}", 2)
    driver(groups["Balance"], "rotation_euler", balance, 2)
    driver(groups["Fork"], "rotation_euler",
           f"(.1745329252*({lift}**2*(3-2*{lift})-.5))*(1-2*(floor({phase})%2))", 2)
    groups["Click"].rotation_euler.z = .076 - .212 * TRAIN["ratchetPhase"]
    groups["Leaf"].rotation_euler.z = groups["Click"].rotation_euler.z * .17
    groups["Reserve"].rotation_euler.z = -2.09 + .7 * 2.945
    spec = TRAIN["hairspring"]
    hair = bpy.data.objects["hairspring"]
    hair.shape_key_add(name="Basis")
    width = spec["outer"] - spec["inner"]
    for i in range(-16, 17):
        if not i:
            continue
        pose = hair.shape_key_add(name=f"Oscillation {i:+d}")
        angle = i*4.25/16
        turns = spec["turns"] + angle/tau
        shift = 6 * (spec["integral"] / turns - spec["inner"] - width/2)
        for j, point in enumerate(pose.data):
            s = (j//4) / (len(pose.data)//4 - 1)
            radius = spec["inner"] + s * (width + shift * (1-s))
            r = radius + (1 if j%4 in (1, 2) else -1) * spec["gauge"]/2
            a = spec["angle"] + tau * turns * (1-s)
            point.co.x = r*cos(a)
            point.co.y = r*sin(a)
        driver(pose, "value", f"max(0,1-abs({balance}*{16/4.25}-({i})))")
    scene.frame_set(1)
    bpy.context.view_layer.update()


def make():
    import atelier
    import surfaces
    import wheels
    import bridges
    import escapement
    import dial
    import housing
    from tempfile import TemporaryDirectory

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.unit_settings.scale_length = .01
    with TemporaryDirectory() as folder:
        surfaces.develop(args.runtime or Path(folder))
    for key in atelier.AXES:
        atelier.group(key, parent="Carriage" if key in ("Escape", "Fork", "Balance") else None)
    atelier.group("OuterSpring", parent="Drum")
    atelier.group("Hairspring", parent="Carriage")
    atelier.group("UpperCage", parent="Carriage")
    for key in ("Case", "Bezel", "Caseback", "Crystal", "RearCrystal", "Strap", "Dial",
                "Bridges", "BackPlate", "Plate", "Crown"):
        atelier.group(key)
    pairs = wheels.layout()
    wheels.test_meshes(pairs)
    wheels.barrel(pairs)
    wheels.going_train(pairs)
    wheels.winding(pairs)
    escapement.build()
    bridges.main_plate()
    bridges.rear_plate()
    bridges.bridges()
    dial.chapter()
    dial.reserve()
    dial.hands()
    housing.build()
    rig()
    # One collection for each editable assembly. Boolean tools live with their owners.
    categories = {}
    for obj in list(bpy.context.scene.objects):
        parent = obj.parent if obj.type == "MESH" else obj
        if parent.name not in categories:
            collection = bpy.data.collections.new(parent.name)
            scene.collection.children.link(collection)
            categories[parent.name] = collection
        scene.collection.objects.unlink(obj)
        categories[parent.name].objects.link(obj)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            view = area.spaces.active
            view.overlay.show_extras = False
            view.shading.color_type = "MATERIAL"
            view.shading.show_cavity = True
            view.region_3d.view_rotation = Vector((-.28, .23, -1)).to_track_quat("-Z", "Y")
            view.region_3d.view_distance = 7.1
            view.region_3d.view_location = (0, 0, .08)
    args.source.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.source.resolve()), compress=True)


def inspect_train():
    train = json.loads((ROOT.parents[1] / "src/pieces/tourbillon/train.json").read_text())
    scene = bpy.context.scene
    for name, (x, y) in train["axes"].items():
        obj = scene.objects[name]
        if (obj.location - Vector((x, y, 0))).length > 1e-5:
            raise ArithmeticError(f"Pivot {name} moved relative to train.json")
    if not scene.objects["hairspring"].data.shape_keys:
        raise RuntimeError("Missing hairspring deformation")
    for name in ("Fork", "Balance", "Escape"):
        if scene.objects[name].parent != scene.objects["Carriage"]:
            raise RuntimeError(f"Expected {name} in the carriage frame")

    def conical(name, angle, axis):
        obj = scene.objects[name]
        transform = obj.matrix_world @ Matrix.Rotation(angle, 4, axis)
        points = [transform @ v.co for v in obj.data.vertices]
        triangles = [t.vertices[:] for t in obj.data.loop_triangles]
        return BVHTree.FromPolygons(points, triangles, all_triangles=True)

    first, second = train["bevel"]
    for j in range(64):
        phase = j * tau / 64
        pinion = conical("Matched bevel pinion", -phase/first, "X")
        driven = conical("Matched bevel pinion.001", phase/second, "Z")
        if pinion.overlap(driven):
            raise ArithmeticError(f"The conical pair intersects at {j}/64 of a pitch")


def audit():
    inspect_train()
    counts = Counter()
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or obj.get("tool"):
            continue
        evaluated = obj.evaluated_get(graph)
        bm = bmesh.new()
        bm.from_mesh(evaluated.data)
        failures = sum(1 for e in bm.edges if not e.is_manifold or not e.is_contiguous)
        if failures or bm.calc_volume(signed=True) <= 0:
            raise ArithmeticError(f"{obj.name} has {failures} non-solid edges or reversed winding")
        counts[obj.parent.name] += sum(len(f.verts)-2 for f in bm.faces)
        bm.free()
    for image in bpy.data.images:
        if image.source == "FILE" and not image.packed_file:
            raise RuntimeError("Missing source dependency " + image.name)
    print("Authored triangles", sum(counts.values()), counts)


if not args.from_scene:
    make()
if args.check:
    audit()
if args.review:
    from lighting import review
    review(args)
if args.runtime:
    from transfer import export
    export(args, credit="OPUS III · MIT", reset_angles=True,
           exclude=("hairspring", "mainspring", "Hairspring", "OuterSpring"),
           fixed_parts=("Plate", "BackPlate", "Bridges", "Dial", "Case", "Caseback"),
           glass=("Crystal", "RearCrystal"))

"""Generate a fresh Blender asset or re-export a reviewed, editable V12 source."""

import argparse
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from drive import PITCH, bottom_end, timing_pose, valve_train
from castings import castings
from breathing import breathing
from support import accessories
from finishes import bake_contact, finishes, review
from machine import D, M, attach


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Pulse"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = .001/M
    scene.unit_settings.length_unit = 'MILLIMETERS'
    scene.frame_start = 1
    scene.frame_end = 240
    scene.render.fps = 30
    finishes()
    engine = attach(None, "Powerplant", pos=(0, D.crankY/M, 0))
    bottom_end(engine)
    banks = valve_train(engine)
    castings(engine, banks)
    breathing(engine)
    accessories(engine, banks)
    for i, f in enumerate(range(1, 241, 20)):
        index = D.firings.index(i*60)
        name = f"{'A' if index < 6 else 'B'}{index % 6 + 1}"
        scene.timeline_markers.new(name, frame=f)
    scene.frame_set(1)
    bake_contact()
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_distance = 9.3
            space.region_3d.view_location = (0, 0, 0)
            space.region_3d.view_rotation = Vector((-7, 9, -4)).to_track_quat("-Z", "Y")
            space.overlay.show_overlays = False
            space.shading.light = 'STUDIO'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.shading.cavity_type = 'WORLD'


def check():
    scene = bpy.context.scene
    scene.frame_set(1)
    tris = 0
    unique = 0
    nonmanifold = []
    for data in bpy.data.meshes:
        if not data.users:
            continue
        unique += len(data.loop_triangles)
        tris += len(data.loop_triangles) * data.users
        if not data.uv_layers:
            raise ValueError(f"{data.name} has no UVs")
        if "Contact" not in data.color_attributes:
            raise ValueError(f"{data.name} has no Cycles contact bake")
        mesh = bmesh.new()
        mesh.from_mesh(data)
        fault = [e for e in mesh.edges if not e.is_manifold or not e.is_contiguous]
        if fault:
            nonmanifold.append((data.name, len(fault), tuple(round(v/M, 3) for v in fault[0].verts[0].co)))
        if mesh.calc_volume(signed=True) <= 0:
            raise ValueError(f"Reversed normals on {data.name}")
        mesh.free()
    print(f"Pulse: {len(bpy.data.objects)} objects, {unique} unique triangles, {tris} assembled triangles")
    for item in nonmanifold:
        print("CHECK", item)
    for f in [1, 31, 61, 91, 121, 156, 208, 241]:
        scene.frame_set(f)
        for i in range(D.beltTeeth):
            for bank in "AB":
                lug = bpy.data.objects[f"Tooth{bank}{i:03}"]
                expected = timing_pose((i+(f-1)/6)%D.beltTeeth * PITCH)
                actual = lug.location.x/M, lug.location.z/M, -lug.rotation_euler.y
                if any(abs(p-q) > 1e-3 for p,q in zip(actual,expected)):
                    raise ValueError(f"{bank} tooth {i} mismatch at frame {f}: {actual} vs {expected}")
        for i, degrees in enumerate(D.firings):
            name = f"{'A' if i < 6 else 'B'}{i % 6 + 1}"
            pin = bpy.data.objects[f"Piston{name}"]
            rod = bpy.data.objects[f"Rod{name}"]
            theta = math.radians(3*(f-1)-degrees)
            tip = rod.matrix_world @ Vector((0, 0, D.rod*M))
            if (tip - pin.matrix_world.translation).length > 1e-4:
                raise ValueError(f"{name} wrist detached in frame {f}")
            if abs(rod.location.x + M*D.crank*math.sin(theta)) > 1e-5:
                raise ValueError(f"{name} crank mismatch in frame {f}")
            for side in ("I", "E"):
                valve = bpy.data.objects[f"Valve{name}{side}0"]
                spring = bpy.data.objects[f"Spring{name}{side}0"]
                alpha = (theta - math.tau - (1 if side == "I" else -1)*math.radians(D.nose))*.5
                angle = math.acos(math.cos(alpha))*180/D.halfLobe
                lift = 0 if angle > math.pi else D.lift*(.5+.5*math.cos(angle)+D.harmonic*(1-math.cos(2*angle)))
                if abs(valve.location.z + M*lift) > 1e-5 or abs(spring.scale.z-1+lift/D.springLength) > 1e-5:
                    raise ValueError(f"{name} valve {side} error in frame {f}")
    scene.frame_set(1)
    if nonmanifold:
        raise ValueError("Check the listed edges before exporting")


def sweep():
    """Check moving clearances at 12-degree intervals over a full cycle.

    Verify the timing-end cylinder as a representative of each linked assembly.
    Tangency of lobe and bucket is checked separately by the support-function test.
    """
    scene = bpy.context.scene
    pairs = {
        "PistonA1": ("Frame", "JacketA", "ChamberA1", "ValveA1I0", "ValveA1E0",
                     "PistonB1", "RodA1", "Crank"),
        "RingsA1": ("Frame", "JacketA", "ChamberA1", "ValveA1I0", "ValveA1E0",
                    "PistonB1", "RodA1", "Crank"),
        "RodA1": ("JacketA", "Frame", "RodB1"),
        "Crank": ("Frame", "JacketA", "JacketB", "Tray", "RodA1"),
        "CamAI": ("LidA", "ChestA", "TimingPlateA"),
        "CamBE": ("LidB", "ChestB", "TimingPlateB"),
        "LobeA1I0": ("LidA", "ChestA"),
        "LobeA1E1": ("LidA", "ChestA"),
        "ValveA1I0": ("JacketA", "HeadA", "ChamberA1", "ChestA", "SeatA1I0", "ValveA1E0"),
        "SpringA1I0": ("ValveA1I0", "HeadA", "ChestA"),
        "PulleyAI": ("LidA", "TimingPlateA", "Harness", "Auxiliary"),
        "PulleyBI": ("LidB", "TimingPlateB", "Harness", "Auxiliary"),
        "Dynamo": ("Alternator", "Harness", "Auxiliary"),
        "CoolingFan": ("Alternator", "Harness", "Auxiliary"),
        "Water": ("Harness", "Auxiliary"),
        "Damper": ("Harness", "Auxiliary", "BandB", "PinionB", "Crank"),
    }
    cache = {}

    def tree(name):
        item = scene.objects[name]
        if name not in cache or item.matrix_world != cache[name][0]:
            mesh = item.data
            transform = item.matrix_world.copy()
            cache[name] = (transform, BVHTree.FromPolygons(
                [transform @ v.co for v in mesh.vertices], [p.vertices for p in mesh.polygons]))
        return cache[name][1]

    for f in range(1, 241, 4):
        scene.frame_set(f)
        for assembly, neighbors in pairs.items():
            source = tree(assembly)
            for neighbor in neighbors:
                if source.overlap(tree(neighbor)):
                    raise ValueError(f"Frame {f}: {assembly} intersects {neighbor}")
    scene.frame_set(1)
    print(f"Pulse: {sum(map(len, pairs.values()))} clearances checked at 60 crank positions")


def export(path):
    # Rest pose is a single mechanical instant. The browser reconstructs all drivers.
    bpy.context.scene.frame_set(1)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format='GLB', export_yup=True, export_current_frame=True,
        export_normals=True, export_texcoords=True, export_tangents=False,
        export_animations=False, export_apply=False, export_materials='EXPORT',
        export_cameras=False, export_lights=False, export_vertex_color="ACTIVE",
        export_copyright="OPUS / threejs-x-space, MIT",
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--review", type=Path)
    parser.add_argument("--views", default="all")
    parser.add_argument("--width", type=int, default=1440)
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--from-scene", action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--sweep", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if not bpy.app.background or not (args.source or args.output or args.review or args.check or args.sweep):
        raise RuntimeError("Use a background Blender session with explicit output paths or --check.")
    if args.from_scene:
        if "Powerplant" not in bpy.context.scene.objects or args.source:
            raise ValueError("Reopen v12.blend and omit --source when re-exporting")
    elif bpy.data.filepath:
        raise RuntimeError("Use --factory-startup for a new build")
    else:
        build()
    if args.check:
        check()
    if args.sweep:
        sweep()
    if args.source:
        args.source.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(args.source.resolve()), compress=True)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        export(args.output.resolve())
    if args.review:
        review(args.review, args.width, args.samples, args.views.split(","))


if __name__ == "__main__":
    main()

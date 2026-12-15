"""Validate the reopened Blender source, including a sampled interference check."""

from collections import defaultdict
from math import cos, floor, sin, tau
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from rotors import FAN_COUNT, SPEED_RATIO, STACKS
from stand import FLOOR


LOW = ("Fan", "BoosterRotor", "LowShaft", "LowTurbineRotor")
HIGH = ("CompressorRotor", "HighShaft", "HighTurbineRotor")


def source():
    scene = bpy.context.scene
    assert scene.render.engine == "CYCLES"
    assert scene.camera.name == "hero"
    assert (scene.frame_start, scene.frame_end, scene.render.fps) == (1, 481, 30)
    assert not bpy.data.libraries
    for name in ("bay.webp", "drawn.webp"):
        image = bpy.data.images[name]
        assert image.packed_file and image.filepath.startswith("//")
    for name in ("hero", "fan", "macro", "reverse"):
        assert bpy.data.objects[name].type == "CAMERA"
    for mesh in bpy.data.meshes:
        assert not mesh.validate(verbose=False, clean_customdata=False), mesh.name
        b = bmesh.new()
        b.from_mesh(mesh)
        assert all(edge.is_manifold for edge in b.edges), mesh.name
        assert all(face.calc_area() > 1e-13 for face in b.faces), mesh.name
        assert b.calc_volume(signed=True) > 0, mesh.name
        b.free()
    assert len(bpy.data.objects["WideChordArray"].children) + 1 == FAN_COUNT
    for name, _, _, count, *rest in STACKS:
        for stage in ("Rotor", "Stator"):
            group = bpy.data.objects[name + stage]
            arrays = [x for x in group.children if x.name.endswith("Array")]
            assert len(arrays) == count, name
    scene.frame_set(1)
    trolley = bpy.data.objects["Stand"]
    floor = min((obj.matrix_world @ point.co).z for obj in trolley.children_recursive
                if obj.type == "MESH" for point in obj.data.vertices)
    assert abs(floor - FLOOR) < 1e-5
    print(f"Checked {len(bpy.data.meshes)} closed meshes, rolled contact at {floor:.4f} m", flush=True)


class Set:
    """Triangle source in the common Y-axis reference frame of the Blender file."""

    def __init__(self, objects):
        self.vertices = []
        self.faces = []
        self.names = []
        for obj in objects:
            first = len(self.vertices)
            self.vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
            self.faces.extend([first + i for i in face.vertices] for face in obj.data.polygons)
            self.names.extend([obj.name] * len(obj.data.polygons))

    def tree(self, angle=0):
        rotation = Matrix.Rotation(angle, 4, "Y")
        return BVHTree.FromPolygons([rotation @ v for v in self.vertices], self.faces)


def separate(a, b, names_a, names_b, frame):
    hit = a.overlap(b)
    if hit:
        i, j = hit[0]
        raise AssertionError(f"Contact at frame {frame} between {names_a[i]} and {names_b[j]}")


def sweep(samples=32):
    scene = bpy.context.scene
    all_parts = {o for o in bpy.data.objects["BreathEngine"].children_recursive if o.type == "MESH"}
    low, high = [
        {obj for name in names for obj in bpy.data.objects[name].children_recursive if obj.type == "MESH"}
        for names in (LOW, HIGH)
    ]
    assert low.isdisjoint(high)
    # Neighbouring foils are rigidly clocked, so a single angular pose suffices.
    rows = defaultdict(list)
    for obj in all_parts:
        if obj.data.name.startswith(("WideChord", "OutletGuide", "StructuralVane")) or (
            obj.data.name.endswith(tuple("12345678")) and
            ("Rotor" in obj.data.name or "Stator" in obj.data.name)
        ):
            rows[obj.data.name].append(obj)
    assert len(rows) == 3 + 2 * sum(params[3] for params in STACKS)
    for row in rows.values():
        a, b = Set(row[:1]), Set(row[1:])
        separate(a.tree(), b.tree(), a.names, b.names, 1)

    fan, core, idle = Set(low), Set(high), Set(all_parts - low - high)
    stationary = idle.tree()
    for i in range(samples + 1):
        # Jitter interior sample times to avoid harmonics of the blade spacing.
        t = (i + .24 * sin(2.219 * i)) / samples if i < samples else 1.
        frame = 1 + 480 * t
        scene.frame_set(floor(frame), subframe=frame % 1)
        angle = tau * t * 4
        for name in LOW + HIGH:
            value = angle * (SPEED_RATIO if name in HIGH else 1)
            obj = bpy.data.objects[name]
            axis = obj.matrix_world @ Vector((1, 0, 0))
            assert (axis - Vector((cos(value), 0, -sin(value)))).length < 3e-5, name
        slow, fast = fan.tree(angle), core.tree(angle * SPEED_RATIO)
        separate(slow, fast, fan.names, core.names, frame)
        separate(slow, stationary, fan.names, idle.names, frame)
        separate(fast, stationary, core.names, idle.names, frame)
    scene.frame_set(1)
    print(f"Checked {len(rows)} foil rows and {samples+1} poses across the two-spool cycle", flush=True)


if __name__ == "__main__":
    source()
    sweep()

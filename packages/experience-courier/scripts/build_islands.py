"""Build, inspect and export the courier island architecture in Blender 5.2.

Run in a fresh --background --factory-startup process. See docs/blender/islands.md.
"""

import argparse
import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector


def export(directory, gltfpack):
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp, "untouched.glb")
        bpy.ops.export_scene.gltf(
            filepath=str(raw),
            export_format="GLB",
            export_vertex_color="ACTIVE",
            export_cameras=False,
            export_lights=False,
            export_yup=True,
            export_apply=True,
            export_animations=False,
            use_active_scene=True,
        )
        # Keep the grain projections as floats since the runtime supplies the textures.
        subprocess.run(
            [
                gltfpack,
                "-i",
                str(raw),
                "-o",
                str(directory / "islands.glb"),
                "-kv",
                "-km",
                "-kn",
                "-vp",
                "15",
                "-vtf",
                "-v",
            ],
            check=True,
        )


def check_export(path, names):
    """Verify that compression retained the pivots and shader inputs."""
    with path.open("rb") as f:
        magic, version, size, length, chunk = struct.unpack("<4sIII4s", f.read(20))
        assert magic == b"glTF" and version == 2 and size == path.stat().st_size
        assert chunk == b"JSON"
        gltf = json.loads(f.read(length))
    nodes = {node.get("name"): node for node in gltf["nodes"]}
    moving = ["PostVane", "MillRotor", "MillPinion", "MillDrum", "TransitDome", "TransitShutter", "Refractor"]
    for key in [*names, *moving, "MillHouse", "ObservatoryMasonry"]:
        assert nodes[key]["children"], f"Missing {key} or its decompression nodes"
    triangles = 0
    for mesh in gltf["meshes"]:
        for primitive in mesh["primitives"]:
            assert {"POSITION", "NORMAL", "COLOR_0", "TEXCOORD_0"} <= primitive["attributes"].keys()
            assert gltf["materials"][primitive["material"]]["name"].startswith("Workshop.")
            triangles += gltf["accessors"][primitive["indices"]]["count"] // 3
    assert not gltf.get("images") and all("uri" not in b for b in gltf["buffers"])
    print(f"Checked {len(gltf['meshes'])} meshes and {triangles:,} triangles in {path.name}")


def review(directory, names):
    from math import cos, pi, sin, tau

    from island_workshop import blender_axes

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 36
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Mist")
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.38, 0.49, 0.64, 1)
    bg.inputs[1].default_value = 0.81
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    # A continuous studio sweep keeps the horizon out of every camera angle.
    profile = [(6 + 9 * sin(i * pi / 32), 9 - 9 * cos(i * pi / 32)) for i in range(17)] + [(15, 18)]
    sides = 64
    pts = [
        (r * cos(j * tau / sides), r * sin(j * tau / sides), z - 0.012)
        for r, z in profile
        for j in range(sides)
    ]
    faces = [tuple(range(sides))]
    for i in range(len(profile) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            faces.append((a, a + sides, b + sides, b))
    cyclorama = bpy.data.meshes.new("Cyclorama")
    cyclorama.from_pydata(pts, [], faces)
    for face in cyclorama.polygons:
        face.use_smooth = True
    floor = bpy.data.objects.new("Studio backdrop", cyclorama)
    scene.collection.objects.link(floor)
    floor.visible_shadow = False
    m = bpy.data.materials.new("Studio")
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (0.079, 0.142, 0.176, 1)
    p.inputs["Roughness"].default_value = 0.89
    floor.data.materials.append(m)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 48
    bpy.ops.object.light_add(type="SUN", location=(-7, -5, 5))
    sun = bpy.context.object
    sun.data.energy = 4.3
    sun.data.angle = 0.18
    sun.data.color = (1, 0.69, 0.39)
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA")
    rim = bpy.context.object
    rim.data.energy = 770
    rim.data.color = (1, 0.63, 0.33)
    rim.data.shape = "DISK"
    rim.data.size = 4
    for name in names:
        root = bpy.data.objects[name]
        floor.location.x = root.location.x
        for other in names:
            for o in bpy.data.objects[other].children_recursive:
                o.hide_render = other != name
        aim = root.location + Vector((0, 0, 2.38))
        if name == "SkyPost":
            aim += Vector((-0.26, 1.23, 0.11))
        if name == "WindGarden":
            aim += Vector((0, 0, 0.73))
        if name == "Observatory":
            aim += Vector((0, -0.364, -0.411))
            camera.data.lens = 58
        rim.location = aim + Vector((3, 4, 5))
        rim.rotation_euler = (aim - rim.location).to_track_quat("-Z", "Y").to_euler()
        for view, eye in [("front", (-2, 1.3, 10.8)), ("side", (-8, 5.1, 5.8)), ("back", (7, 3.2, -8))]:
            camera.location = aim + Vector(blender_axes(eye))
            camera.rotation_euler = (aim - camera.location).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = str(directory / (name + "-" + view + ".png"))
            bpy.ops.render.render(write_still=True)


def display_gallery():
    """Show the three baked assemblies together on opening the Layout workspace."""
    for screen in bpy.data.screens:
        if screen.name != "Layout":
            continue
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            viewport = area.spaces.active
            viewport.shading.color_type = "VERTEX"
            viewport.overlay.show_floor = False
            viewport.overlay.show_axis_x = False
            viewport.overlay.show_axis_y = False
            viewport.overlay.show_cursor = False
            view = viewport.region_3d
            view.view_location = (7.58, 0.25, 2.98)
            view.view_rotation = Vector((0.196, 1, -0.324)).to_track_quat("-Z", "Y")
            view.view_distance = 17.8
            view.view_perspective = "ORTHO"


def main():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from island_landmarks import build_mill, build_observatory
    from island_post import build_post
    from island_workshop import SEED, cavity_bake

    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--gltfpack", default="gltfpack")
    parser.add_argument("--review", action="store_true")
    parser.add_argument("--reexport", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    directory = args.out.resolve()
    directory.mkdir(exist_ok=True, parents=True)
    names = ["SkyPost", "WindGarden", "Observatory"]
    if not bpy.app.background:
        raise RuntimeError("Run in a separate background process")
    if not args.reexport:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.name = "Cloudline architecture"
        scene["seed"] = SEED
        parts = build_post() + build_mill() + build_observatory()
        bpy.context.view_layer.update()
        cavity_bake(parts)
        display_gallery()
        bpy.ops.wm.save_as_mainfile(filepath=str(directory / "islands.blend"), compress=True)
    for key in names:
        root = bpy.data.objects[key]
        assert root.type == "EMPTY"
        for obj in root.children_recursive:
            if obj.type == "MESH":
                assert obj.data.uv_layers and obj.data.color_attributes["Patina"]
    assert all(not img.filepath or img.packed_file for img in bpy.data.images)
    assert all(
        packed.filepath.startswith("//") or not Path(packed.filepath).is_absolute()
        for img in bpy.data.images
        for packed in img.packed_files
    )
    export(directory, args.gltfpack)
    check_export(directory / "islands.glb", names)
    if args.review:
        review(directory, names)


if __name__ == "__main__":
    main()
